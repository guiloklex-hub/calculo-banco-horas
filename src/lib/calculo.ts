/**
 * Funções puras de cálculo de banco de horas.
 * Tudo em minutos inteiros — nunca floats em horas.
 *
 * Regra principal:
 *   totalBrutoMin = (saida < entrada ? saida + 1440 : saida) - entrada
 *   almocoMin     = FIXO     => almocoDuracaoMin
 *                   DINAMICO => almocoSaidaMin - almocoEntradaMin
 *                   SEM_ALMOCO => 0
 *   trabalhadoMin = totalBrutoMin - almocoMin
 *   saldoDiaMin   = round(trabalhadoMin * multiplicador) - jornadaPadraoDiaMin
 */

import { calcularDuracaoBrutaMin, MINUTOS_POR_DIA } from "./time";

export type TipoAlmoco = "FIXO" | "DINAMICO" | "SEM_ALMOCO";

export const MULTIPLICADORES_PERMITIDOS = [1.0, 1.5, 2.0] as const;
export type Multiplicador = (typeof MULTIPLICADORES_PERMITIDOS)[number];

export interface DadosJornada {
    entradaMin: number;
    saidaMin: number;
    tipoAlmoco: TipoAlmoco;
    almocoDuracaoMin?: number | null;
    almocoEntradaMin?: number | null;
    almocoSaidaMin?: number | null;
    multiplicador: number;
    jornadaPadraoDiaMin: number;
}

export interface ResultadoJornada {
    totalBrutoMin: number;
    almocoMin: number;
    trabalhadoMin: number;
    saldoDiaMin: number;
}

/**
 * Calcula a duração efetiva de almoço de acordo com o tipo.
 * Para DINAMICO, valida que o intervalo de almoço cai dentro da jornada bruta.
 */
export function calcularAlmocoMin(
    tipo: TipoAlmoco,
    entradaMin: number,
    saidaMin: number,
    almocoDuracaoMin: number | null | undefined,
    almocoEntradaMin: number | null | undefined,
    almocoSaidaMin: number | null | undefined,
): number {
    if (tipo === "SEM_ALMOCO") return 0;

    if (tipo === "FIXO") {
        if (!Number.isInteger(almocoDuracaoMin) || (almocoDuracaoMin as number) < 0) {
            throw new Error("almocoDuracaoMin obrigatório (inteiro ≥ 0) quando tipoAlmoco=FIXO.");
        }
        return almocoDuracaoMin as number;
    }

    // DINAMICO
    if (
        !Number.isInteger(almocoEntradaMin) ||
        !Number.isInteger(almocoSaidaMin) ||
        almocoEntradaMin === null ||
        almocoSaidaMin === null ||
        almocoEntradaMin === undefined ||
        almocoSaidaMin === undefined
    ) {
        throw new Error(
            "almocoEntradaMin e almocoSaidaMin obrigatórios quando tipoAlmoco=DINAMICO.",
        );
    }

    if (almocoEntradaMin < entradaMin) {
        throw new Error("Início do almoço não pode ser anterior à entrada.");
    }

    // Ajuste para virada de meia-noite — almoço também pode passar da meia-noite.
    const saidaAjustada = saidaMin < entradaMin ? saidaMin + MINUTOS_POR_DIA : saidaMin;
    const almocoEntradaAjustada =
        almocoEntradaMin < entradaMin ? almocoEntradaMin + MINUTOS_POR_DIA : almocoEntradaMin;
    const almocoSaidaAjustada =
        almocoSaidaMin < almocoEntradaAjustada ? almocoSaidaMin + MINUTOS_POR_DIA : almocoSaidaMin;

    if (almocoSaidaAjustada > saidaAjustada) {
        throw new Error("Fim do almoço não pode ser posterior à saída.");
    }
    if (almocoSaidaAjustada <= almocoEntradaAjustada) {
        throw new Error("Fim do almoço deve ser posterior ao início.");
    }

    return almocoSaidaAjustada - almocoEntradaAjustada;
}

export function ehMultiplicadorValido(m: number): m is Multiplicador {
    return (MULTIPLICADORES_PERMITIDOS as readonly number[]).includes(m);
}

/**
 * Função principal — calcula todos os campos derivados a partir das entradas.
 * Não persiste nada, não tem efeito colateral.
 */
export function calcularJornada(dados: DadosJornada): ResultadoJornada {
    const {
        entradaMin,
        saidaMin,
        tipoAlmoco,
        almocoDuracaoMin,
        almocoEntradaMin,
        almocoSaidaMin,
        multiplicador,
        jornadaPadraoDiaMin,
    } = dados;

    if (!ehMultiplicadorValido(multiplicador)) {
        throw new Error(
            `Multiplicador inválido: ${multiplicador}. Permitidos: ${MULTIPLICADORES_PERMITIDOS.join(", ")}.`,
        );
    }
    if (!Number.isInteger(jornadaPadraoDiaMin) || jornadaPadraoDiaMin < 0) {
        throw new Error("jornadaPadraoDiaMin deve ser inteiro ≥ 0.");
    }

    const totalBrutoMin = calcularDuracaoBrutaMin(entradaMin, saidaMin);
    const almocoMin = calcularAlmocoMin(
        tipoAlmoco,
        entradaMin,
        saidaMin,
        almocoDuracaoMin,
        almocoEntradaMin,
        almocoSaidaMin,
    );

    if (almocoMin > totalBrutoMin) {
        throw new Error("Almoço maior que a jornada bruta.");
    }

    const trabalhadoMin = totalBrutoMin - almocoMin;
    const trabalhadoComMultiplicador = Math.round(trabalhadoMin * multiplicador);
    const saldoDiaMin = trabalhadoComMultiplicador - jornadaPadraoDiaMin;

    return {
        totalBrutoMin,
        almocoMin,
        trabalhadoMin,
        saldoDiaMin,
    };
}

// ============================================================================
// Reconciliação de ledger
// ============================================================================

export interface EntradaLedger {
    /** ordem cronológica de aplicação no ledger. Tem que ser estável. */
    ordem: number;
    /** tipo do lançamento — apenas informativo aqui (cálculo é por delta). */
    tipo: "AJUSTE_INICIAL" | "REGISTRO_DIA" | "AJUSTE_MANUAL";
    deltaMin: number;
}

export interface LedgerReconciliado extends EntradaLedger {
    saldoAposMin: number;
}

/**
 * Recalcula o `saldoAposMin` de cada lançamento aplicando os deltas em ordem.
 * Não muda os deltas — apenas o saldo acumulado depois de cada um.
 * Idempotente.
 */
export function reconciliarLedger(lancamentos: readonly EntradaLedger[]): LedgerReconciliado[] {
    const ordenados = [...lancamentos].sort((a, b) => a.ordem - b.ordem);
    let saldo = 0;
    const resultado: LedgerReconciliado[] = [];
    for (const entrada of ordenados) {
        saldo += entrada.deltaMin;
        resultado.push({ ...entrada, saldoAposMin: saldo });
    }
    return resultado;
}
