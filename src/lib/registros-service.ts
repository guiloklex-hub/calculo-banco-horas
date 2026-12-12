/**
 * Serviço de registros — orquestra criação/edição/exclusão de RegistroDia
 * mantendo o ledger de LancamentoSaldo consistente em uma única transação.
 *
 * Nunca chame Prisma diretamente para mutar RegistroDia fora daqui — o ledger
 * pode ficar inconsistente.
 *
 * Invariante: toda mutação chama `reconciliarLedgerCompleto(tx)` antes de
 * encerrar a transação. Isso garante que `saldoAposMin` esteja correto em todos
 * os lançamentos, independente de ordem de inserção ou drift de criadoEm.
 */

import { Prisma } from "@/generated/prisma/client";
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
 * Recalcula o `saldoAposMin` de todos os lançamentos aplicando os deltas em
 * ordem (campo `ordem`). Tx atômica.
 *
 * Ordem é monotônica e única — atribuída pelo `proximaOrdem()`.
 */
export async function reconciliarLedgerCompleto(tx: Prisma.TransactionClient): Promise<void> {
    const lancamentos = await tx.lancamentoSaldo.findMany({
        orderBy: { ordem: "asc" },
    });

    let saldo = 0;

    for (const lanc of lancamentos) {
        saldo += lanc.deltaMin;
        if (saldo !== lanc.saldoAposMin) {
            await tx.lancamentoSaldo.update({
                where: { id: lanc.id },
                data: { saldoAposMin: saldo },
            });
        }
    }

    logger.info({ saldoFinal: saldo, total: lancamentos.length }, "Ledger reconciliado");
}

/**
 * Próxima ordem disponível. Atomicidade garantida por estar sempre dentro de
 * `prisma.$transaction` e pelo @unique no campo (em colisão por race em
 * processos paralelos, a segunda escrita falha e o caller faz retry).
 */
async function proximaOrdem(tx: Prisma.TransactionClient): Promise<number> {
    const ultimo = await tx.lancamentoSaldo.findFirst({
        orderBy: { ordem: "desc" },
        select: { ordem: true },
    });
    return (ultimo?.ordem ?? 0) + 1;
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

function mapearErroPrisma(err: unknown): never {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Object.assign(new Error("Já existe registro para essa data."), {
            code: "DATA_DUPLICADA",
        });
    }
    throw err;
}

export async function criarRegistro(dados: DadosEntradaRegistro): Promise<ResultadoCriacao> {
    const { entradaMin, saidaMin, almocoEntradaMin, almocoSaidaMin, calculo } =
        montarPayload(dados);

    try {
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

            const ordem = await proximaOrdem(tx);
            await tx.lancamentoSaldo.create({
                data: {
                    ordem,
                    tipo: "REGISTRO_DIA",
                    refRegistroId: registro.id,
                    deltaMin: calculo.saldoDiaMin,
                    saldoAposMin: 0, // será corrigido na reconciliação
                    descricao: `Registro do dia ${dados.data}`,
                },
            });

            await reconciliarLedgerCompleto(tx);

            return {
                id: registro.id,
                trabalhadoMin: calculo.trabalhadoMin,
                saldoDiaMin: calculo.saldoDiaMin,
            };
        });
    } catch (err) {
        mapearErroPrisma(err);
    }
}

export async function editarRegistro(
    id: string,
    dados: DadosEntradaRegistro,
): Promise<ResultadoCriacao> {
    const { entradaMin, saidaMin, almocoEntradaMin, almocoSaidaMin, calculo } =
        montarPayload(dados);

    try {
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

            // Atualiza o lançamento referente a este registro (ordem mantida)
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
    } catch (err) {
        mapearErroPrisma(err);
    }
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
        const ordem = await proximaOrdem(tx);
        await tx.lancamentoSaldo.create({
            data: {
                ordem,
                tipo: "AJUSTE_MANUAL",
                deltaMin,
                saldoAposMin: 0, // será corrigido na reconciliação
                descricao,
            },
        });
        await reconciliarLedgerCompleto(tx);
    });
}

export async function obterSaldoAtual(): Promise<number> {
    const ultimo = await prisma.lancamentoSaldo.findFirst({
        orderBy: { ordem: "desc" },
    });
    return ultimo?.saldoAposMin ?? 0;
}
