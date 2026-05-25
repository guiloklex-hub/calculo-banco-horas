/**
 * Serviço de registros — orquestra criação/edição/exclusão de RegistroDia
 * mantendo o ledger de LancamentoSaldo consistente em uma única transação.
 *
 * Nunca chame Prisma diretamente para mutar RegistroDia fora daqui — o ledger
 * pode ficar inconsistente.
 */

import type { Prisma } from "@prisma/client";
import { calcularJornada, type TipoAlmoco } from "./calculo";
import { logger } from "./logger";
import { prisma } from "./prisma";
import { parseHoraParaMin } from "./time";

export interface DadosEntradaRegistro {
    data: string;
    entradaHora: string;
    saidaHora: string;
    tipoAlmoco: TipoAlmoco;
    almocoDuracaoMin?: number | null;
    almocoEntradaHora?: string | null;
    almocoSaidaHora?: string | null;
    isFeriadoOuFds: boolean;
    multiplicador: number;
    jornadaPadraoDiaMin: number;
    tags?: string | null;
    notas?: string | null;
}

export interface ResultadoCriacao {
    id: string;
    trabalhadoMin: number;
    saldoDiaMin: number;
}

/**
 * Recalcula o ledger inteiro a partir do AJUSTE_INICIAL.
 * Usa transação para garantir atomicidade.
 */
export async function reconciliarLedgerCompleto(tx: Prisma.TransactionClient): Promise<void> {
    const config = await tx.configuracoes.findUnique({ where: { id: "singleton" } });
    const saldoInicial = config?.saldoInicialMin ?? 6000;

    const lancamentos = await tx.lancamentoSaldo.findMany({
        orderBy: [{ criadoEm: "asc" }, { id: "asc" }],
    });

    let saldo = 0;

    for (const lanc of lancamentos) {
        // Recalcula delta do AJUSTE_INICIAL para refletir mudanças na config
        // (idempotente; em geral o delta inicial não muda)
        if (lanc.tipo === "AJUSTE_INICIAL") {
            saldo += lanc.deltaMin;
            if (saldo !== lanc.saldoAposMin) {
                await tx.lancamentoSaldo.update({
                    where: { id: lanc.id },
                    data: { saldoAposMin: saldo },
                });
            }
            continue;
        }
        saldo += lanc.deltaMin;
        if (saldo !== lanc.saldoAposMin) {
            await tx.lancamentoSaldo.update({
                where: { id: lanc.id },
                data: { saldoAposMin: saldo },
            });
        }
    }

    logger.info(
        { saldoInicial, saldoFinal: saldo, total: lancamentos.length },
        "Ledger reconciliado",
    );
}

function montarPayload(dados: DadosEntradaRegistro) {
    const entradaMin = parseHoraParaMin(dados.entradaHora);
    const saidaMin = parseHoraParaMin(dados.saidaHora);
    const almocoEntradaMin = dados.almocoEntradaHora
        ? parseHoraParaMin(dados.almocoEntradaHora)
        : null;
    const almocoSaidaMin = dados.almocoSaidaHora ? parseHoraParaMin(dados.almocoSaidaHora) : null;

    const calculo = calcularJornada({
        entradaMin,
        saidaMin,
        tipoAlmoco: dados.tipoAlmoco,
        almocoDuracaoMin: dados.almocoDuracaoMin ?? null,
        almocoEntradaMin,
        almocoSaidaMin,
        multiplicador: dados.multiplicador,
        jornadaPadraoDiaMin: dados.jornadaPadraoDiaMin,
    });

    return {
        entradaMin,
        saidaMin,
        almocoEntradaMin,
        almocoSaidaMin,
        calculo,
    };
}

export async function criarRegistro(dados: DadosEntradaRegistro): Promise<ResultadoCriacao> {
    const { entradaMin, saidaMin, almocoEntradaMin, almocoSaidaMin, calculo } =
        montarPayload(dados);

    return await prisma.$transaction(async (tx) => {
        const ja = await tx.registroDia.findUnique({ where: { data: dados.data } });
        if (ja) {
            throw Object.assign(new Error("Já existe registro para essa data."), {
                code: "DATA_DUPLICADA",
            });
        }

        const registro = await tx.registroDia.create({
            data: {
                data: dados.data,
                entradaMin,
                saidaMin,
                tipoAlmoco: dados.tipoAlmoco,
                almocoDuracaoMin:
                    dados.tipoAlmoco === "FIXO" ? (dados.almocoDuracaoMin ?? null) : null,
                almocoEntradaMin: dados.tipoAlmoco === "DINAMICO" ? almocoEntradaMin : null,
                almocoSaidaMin: dados.tipoAlmoco === "DINAMICO" ? almocoSaidaMin : null,
                isFeriadoOuFds: dados.isFeriadoOuFds,
                multiplicador: dados.multiplicador,
                jornadaPadraoDiaMin: dados.jornadaPadraoDiaMin,
                trabalhadoMin: calculo.trabalhadoMin,
                saldoDiaMin: calculo.saldoDiaMin,
                tags: dados.tags ?? null,
                notas: dados.notas ?? null,
            },
        });

        const ultimo = await tx.lancamentoSaldo.findFirst({
            orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
        });
        const saldoBase = ultimo?.saldoAposMin ?? 0;

        await tx.lancamentoSaldo.create({
            data: {
                tipo: "REGISTRO_DIA",
                refRegistroId: registro.id,
                deltaMin: calculo.saldoDiaMin,
                saldoAposMin: saldoBase + calculo.saldoDiaMin,
                descricao: `Registro do dia ${dados.data}`,
            },
        });

        return {
            id: registro.id,
            trabalhadoMin: calculo.trabalhadoMin,
            saldoDiaMin: calculo.saldoDiaMin,
        };
    });
}

export async function editarRegistro(
    id: string,
    dados: DadosEntradaRegistro,
): Promise<ResultadoCriacao> {
    const { entradaMin, saidaMin, almocoEntradaMin, almocoSaidaMin, calculo } =
        montarPayload(dados);

    return await prisma.$transaction(async (tx) => {
        const existente = await tx.registroDia.findUnique({ where: { id } });
        if (!existente) {
            throw new Error("Registro não encontrado.");
        }

        if (existente.data !== dados.data) {
            const colide = await tx.registroDia.findUnique({ where: { data: dados.data } });
            if (colide) {
                throw Object.assign(new Error("Já existe registro para essa data."), {
                    code: "DATA_DUPLICADA",
                });
            }
        }

        await tx.registroDia.update({
            where: { id },
            data: {
                data: dados.data,
                entradaMin,
                saidaMin,
                tipoAlmoco: dados.tipoAlmoco,
                almocoDuracaoMin:
                    dados.tipoAlmoco === "FIXO" ? (dados.almocoDuracaoMin ?? null) : null,
                almocoEntradaMin: dados.tipoAlmoco === "DINAMICO" ? almocoEntradaMin : null,
                almocoSaidaMin: dados.tipoAlmoco === "DINAMICO" ? almocoSaidaMin : null,
                isFeriadoOuFds: dados.isFeriadoOuFds,
                multiplicador: dados.multiplicador,
                jornadaPadraoDiaMin: dados.jornadaPadraoDiaMin,
                trabalhadoMin: calculo.trabalhadoMin,
                saldoDiaMin: calculo.saldoDiaMin,
                tags: dados.tags ?? null,
                notas: dados.notas ?? null,
            },
        });

        // Atualiza o lançamento referente a este registro
        const lanc = await tx.lancamentoSaldo.findFirst({
            where: { refRegistroId: id, tipo: "REGISTRO_DIA" },
        });
        if (lanc) {
            await tx.lancamentoSaldo.update({
                where: { id: lanc.id },
                data: {
                    deltaMin: calculo.saldoDiaMin,
                    descricao: `Registro do dia ${dados.data} (editado)`,
                },
            });
        }

        await reconciliarLedgerCompleto(tx);

        return {
            id,
            trabalhadoMin: calculo.trabalhadoMin,
            saldoDiaMin: calculo.saldoDiaMin,
        };
    });
}

export async function excluirRegistro(id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
        const existente = await tx.registroDia.findUnique({ where: { id } });
        if (!existente) {
            throw new Error("Registro não encontrado.");
        }
        // Cascade delete dos lançamentos via FK
        await tx.registroDia.delete({ where: { id } });
        await reconciliarLedgerCompleto(tx);
    });
}

export async function criarAjusteManual(deltaMin: number, descricao: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
        const ultimo = await tx.lancamentoSaldo.findFirst({
            orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
        });
        const saldoBase = ultimo?.saldoAposMin ?? 0;

        await tx.lancamentoSaldo.create({
            data: {
                tipo: "AJUSTE_MANUAL",
                deltaMin,
                saldoAposMin: saldoBase + deltaMin,
                descricao,
            },
        });
    });
}

export async function obterSaldoAtual(): Promise<number> {
    const ultimo = await prisma.lancamentoSaldo.findFirst({
        orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
    });
    return ultimo?.saldoAposMin ?? 0;
}
