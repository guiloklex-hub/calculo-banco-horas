/**
 * Formatadores de saldo e duração — sempre a partir de minutos inteiros.
 */

/**
 * Formata um saldo (em minutos, pode ser negativo) como "+12h30" ou "-2h15".
 * Zero é representado como "+0h00".
 */
export function formatarSaldo(min: number): string {
    if (!Number.isInteger(min)) {
        throw new Error("formatarSaldo: min precisa ser inteiro.");
    }
    const sinal = min < 0 ? "-" : "+";
    const abs = Math.abs(min);
    const horas = Math.floor(abs / 60);
    const minutos = abs % 60;
    return `${sinal}${horas}h${String(minutos).padStart(2, "0")}`;
}

/**
 * Formata uma duração (não-negativa) como "8h30" — sem sinal.
 */
export function formatarDuracao(min: number): string {
    if (!Number.isInteger(min) || min < 0) {
        throw new Error("formatarDuracao: min precisa ser inteiro ≥ 0.");
    }
    const horas = Math.floor(min / 60);
    const minutos = min % 60;
    return `${horas}h${String(minutos).padStart(2, "0")}`;
}

/**
 * Formata uma data ISO YYYY-MM-DD em pt-BR como "dd/MM/yyyy".
 */
export function formatarDataBR(data: string): string {
    const partes = data.split("-");
    const y = partes[0];
    const m = partes[1];
    const d = partes[2];
    if (!y || !m || !d) return data;
    return `${d}/${m}/${y}`;
}

/**
 * Formata uma data ISO YYYY-MM-DD como dia da semana abreviado em pt-BR.
 * Usa fuso UTC para evitar problemas de timezone — a data é interpretada
 * como meia-noite UTC.
 */
const DIAS_SEMANA: readonly string[] = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export function diaDaSemana(data: string): string {
    const partes = data.split("-").map(Number);
    const yyyy = partes[0];
    const mm = partes[1];
    const dd = partes[2];
    if (yyyy === undefined || mm === undefined || dd === undefined) return "";
    const d = new Date(Date.UTC(yyyy, mm - 1, dd));
    const idx = d.getUTCDay();
    return DIAS_SEMANA[idx] ?? "";
}
