"use server";

import { revalidatePath } from "next/cache";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { reconciliarLedgerCompleto } from "@/lib/registros-service";
import { getErrorInfo } from "@/lib/utils";
import { type BackupExport, zBackupExport } from "@/lib/zod-schemas";
import type { ResultadoAcao } from "@/types";

export async function exportarBackupAction(): Promise<ResultadoAcao<BackupExport>> {
    await exigirSessao();

    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    if (!config) {
        return { sucesso: false, mensagem: "Configurações não encontradas." };
    }

    const registros = await prisma.registroDia.findMany({ orderBy: { data: "asc" } });
    const lancamentos = await prisma.lancamentoSaldo.findMany({
        orderBy: [{ criadoEm: "asc" }, { id: "asc" }],
        include: { registro: { select: { data: true } } },
    });

    const payload: BackupExport = {
        versao: 1,
        geradoEm: new Date().toISOString(),
        configuracoes: {
            jornadaPadraoMin: config.jornadaPadraoMin,
            saldoInicialMin: config.saldoInicialMin,
            fusoHorario: config.fusoHorario,
        },
        registros: registros.map((r) => ({
            data: r.data,
            entradaMin: r.entradaMin,
            saidaMin: r.saidaMin,
            tipoAlmoco: r.tipoAlmoco,
            almocoDuracaoMin: r.almocoDuracaoMin,
            almocoEntradaMin: r.almocoEntradaMin,
            almocoSaidaMin: r.almocoSaidaMin,
            isFeriadoOuFds: r.isFeriadoOuFds,
            multiplicador: r.multiplicador,
            jornadaPadraoDiaMin: r.jornadaPadraoDiaMin,
            trabalhadoMin: r.trabalhadoMin,
            saldoDiaMin: r.saldoDiaMin,
            tags: r.tags,
            notas: r.notas,
            criadoEm: r.criadoEm.toISOString(),
        })),
        lancamentos: lancamentos.map((l) => ({
            tipo: l.tipo,
            refData: l.registro?.data ?? null,
            deltaMin: l.deltaMin,
            saldoAposMin: l.saldoAposMin,
            descricao: l.descricao,
            criadoEm: l.criadoEm.toISOString(),
        })),
    };

    await registrarAudit({
        acao: "BACKUP_EXPORTADO",
        entidade: "Backup",
        payload: { registros: payload.registros.length, lancamentos: payload.lancamentos.length },
    });

    return { sucesso: true, dado: payload };
}

export interface DiffBackup {
    configuracoes: { antes: number; depois: number; campo: string }[];
    registrosTotal: number;
    lancamentosTotal: number;
}

export async function importarBackupAction(
    input: unknown,
    confirmar: boolean,
): Promise<ResultadoAcao<DiffBackup>> {
    await exigirSessao();

    const parsed = zBackupExport.safeParse(input);
    if (!parsed.success) {
        return { sucesso: false, mensagem: parsed.error.issues[0]?.message ?? "Backup inválido." };
    }

    const dados = parsed.data;

    if (!confirmar) {
        return {
            sucesso: true,
            dado: {
                configuracoes: [
                    {
                        campo: "jornadaPadraoMin",
                        antes: 0,
                        depois: dados.configuracoes.jornadaPadraoMin,
                    },
                    {
                        campo: "saldoInicialMin",
                        antes: 0,
                        depois: dados.configuracoes.saldoInicialMin,
                    },
                ],
                registrosTotal: dados.registros.length,
                lancamentosTotal: dados.lancamentos.length,
            },
        };
    }

    try {
        await prisma.$transaction(async (tx) => {
            await tx.lancamentoSaldo.deleteMany({});
            await tx.registroDia.deleteMany({});

            await tx.configuracoes.upsert({
                where: { id: "singleton" },
                update: {
                    jornadaPadraoMin: dados.configuracoes.jornadaPadraoMin,
                    saldoInicialMin: dados.configuracoes.saldoInicialMin,
                    fusoHorario: dados.configuracoes.fusoHorario,
                },
                create: {
                    id: "singleton",
                    jornadaPadraoMin: dados.configuracoes.jornadaPadraoMin,
                    saldoInicialMin: dados.configuracoes.saldoInicialMin,
                    fusoHorario: dados.configuracoes.fusoHorario,
                },
            });

            const mapaDataParaId = new Map<string, string>();
            for (const reg of dados.registros) {
                const novo = await tx.registroDia.create({
                    data: {
                        data: reg.data,
                        entradaMin: reg.entradaMin,
                        saidaMin: reg.saidaMin,
                        tipoAlmoco: reg.tipoAlmoco,
                        almocoDuracaoMin: reg.almocoDuracaoMin,
                        almocoEntradaMin: reg.almocoEntradaMin,
                        almocoSaidaMin: reg.almocoSaidaMin,
                        isFeriadoOuFds: reg.isFeriadoOuFds,
                        multiplicador: reg.multiplicador,
                        jornadaPadraoDiaMin: reg.jornadaPadraoDiaMin,
                        trabalhadoMin: reg.trabalhadoMin,
                        saldoDiaMin: reg.saldoDiaMin,
                        tags: reg.tags,
                        notas: reg.notas,
                        criadoEm: new Date(reg.criadoEm),
                    },
                });
                mapaDataParaId.set(reg.data, novo.id);
            }

            for (let i = 0; i < dados.lancamentos.length; i++) {
                const lanc = dados.lancamentos[i];
                if (!lanc) continue;
                await tx.lancamentoSaldo.create({
                    data: {
                        ordem: i + 1,
                        tipo: lanc.tipo,
                        refRegistroId: lanc.refData
                            ? (mapaDataParaId.get(lanc.refData) ?? null)
                            : null,
                        deltaMin: lanc.deltaMin,
                        saldoAposMin: lanc.saldoAposMin,
                        descricao: lanc.descricao,
                        criadoEm: new Date(lanc.criadoEm),
                    },
                });
            }

            await reconciliarLedgerCompleto(tx);
        });

        await registrarAudit({
            acao: "BACKUP_IMPORTADO",
            entidade: "Backup",
            payload: { registros: dados.registros.length, lancamentos: dados.lancamentos.length },
        });

        revalidatePath("/");
        revalidatePath("/historico");

        return {
            sucesso: true,
            dado: {
                configuracoes: [],
                registrosTotal: dados.registros.length,
                lancamentosTotal: dados.lancamentos.length,
            },
        };
    } catch (err: unknown) {
        const info = getErrorInfo(err);
        logger.error({ err }, "Falha ao importar backup");
        return { sucesso: false, mensagem: info.message };
    }
}
