/**
 * Conversões entre HH:MM e minutos inteiros desde 00:00.
 * Toda aritmética do projeto é feita em minutos inteiros — nunca floats.
 */

const HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
export const MINUTOS_POR_DIA = 1440;

export function ehHoraValida(valor: string): boolean {
    return HH_MM_REGEX.test(valor);
}

export function parseHoraParaMin(hora: string): number {
    if (!ehHoraValida(hora)) {
        throw new Error(`Horário inválido: "${hora}". Use o formato HH:MM (00:00–23:59).`);
    }
    const partes = hora.split(":");
    const hh = Number(partes[0]);
    const mm = Number(partes[1]);
    return hh * 60 + mm;
}

export function minParaHora(min: number): string {
    if (!Number.isInteger(min) || min < 0 || min >= MINUTOS_POR_DIA) {
        throw new Error(
            `Minuto inválido: ${min}. Esperado inteiro em [0, ${MINUTOS_POR_DIA - 1}].`,
        );
    }
    const hh = Math.floor(min / 60);
    const mm = min % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/**
 * Calcula a duração bruta de uma jornada em minutos, tratando virada de meia-noite.
 * Se a saída for menor que a entrada, assume que passou da meia-noite (+1440).
 * Se entrada == saída lança — interpretação ambígua (0 ou 24h).
 */
export function calcularDuracaoBrutaMin(entradaMin: number, saidaMin: number): number {
    if (!Number.isInteger(entradaMin) || !Number.isInteger(saidaMin)) {
        throw new Error("entradaMin e saidaMin devem ser inteiros.");
    }
    if (entradaMin < 0 || entradaMin >= MINUTOS_POR_DIA) {
        throw new Error(`entradaMin fora do intervalo [0, ${MINUTOS_POR_DIA - 1}]: ${entradaMin}.`);
    }
    if (saidaMin < 0 || saidaMin >= MINUTOS_POR_DIA) {
        throw new Error(`saidaMin fora do intervalo [0, ${MINUTOS_POR_DIA - 1}]: ${saidaMin}.`);
    }
    if (entradaMin === saidaMin) {
        throw new Error("Entrada e saída iguais — jornada de 0 minutos não é aceita.");
    }
    const saidaAjustada = saidaMin < entradaMin ? saidaMin + MINUTOS_POR_DIA : saidaMin;
    return saidaAjustada - entradaMin;
}

/**
 * Valida o formato ISO YYYY-MM-DD (sem checar se a data existe).
 */
const DATA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export function ehDataValida(data: string): boolean {
    if (!DATA_REGEX.test(data)) return false;
    const partes = data.split("-").map(Number);
    const yyyy = partes[0];
    const mm = partes[1];
    const dd = partes[2];
    if (yyyy === undefined || mm === undefined || dd === undefined) return false;
    if (mm < 1 || mm > 12) return false;
    if (dd < 1 || dd > 31) return false;
    const d = new Date(Date.UTC(yyyy, mm - 1, dd));
    return d.getUTCFullYear() === yyyy && d.getUTCMonth() === mm - 1 && d.getUTCDate() === dd;
}
