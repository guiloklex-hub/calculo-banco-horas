import type { LancamentoSaldo, RegistroDia } from "@/generated/prisma/client";
import { prisma } from "./prisma";

export interface DadosExportacao {
    saldoAnterior: number;
    registros: RegistroDia[];
    ajustes: LancamentoSaldo[];
    totalTrabalhadoMin: number;
    totalSaldoDiaMin: number; // só dos registros
    totalAjustesMin: number;
    saldoFinal: number; // Saldo Anterior + totalSaldoDiaMin + totalAjustesMin
}

export async function obterDadosExportacao(
    ano: string | null,
    mes: string | null,
): Promise<DadosExportacao> {
    let whereRegistros = {};
    let inicioDoPeriodo: Date | null = null;
    let fimDoPeriodo: Date | null = null;
    let stringInicioData: string | null = null;

    if (ano && /^\d{4}$/.test(ano)) {
        if (mes && /^(0[1-9]|1[0-2])$/.test(mes)) {
            whereRegistros = { data: { startsWith: `${ano}-${mes}` } };
            stringInicioData = `${ano}-${mes}-01`;
            inicioDoPeriodo = new Date(Date.UTC(parseInt(ano), parseInt(mes) - 1, 1));
            fimDoPeriodo = new Date(Date.UTC(parseInt(ano), parseInt(mes), 1));
        } else {
            whereRegistros = { data: { startsWith: ano } };
            stringInicioData = `${ano}-01-01`;
            inicioDoPeriodo = new Date(Date.UTC(parseInt(ano), 0, 1));
            fimDoPeriodo = new Date(Date.UTC(parseInt(ano) + 1, 0, 1));
        }
    }

    // Buscar os registros do período
    const registros = await prisma.registroDia.findMany({
        where: whereRegistros,
        orderBy: { data: "asc" },
    });

    let saldoAnteriorRegistros = 0;
    let saldoAnteriorAjustes = 0;
    let ajustes: LancamentoSaldo[] = [];

    if (inicioDoPeriodo && stringInicioData) {
        // Calcular o saldo anterior ao período
        const aggRegistros = await prisma.registroDia.aggregate({
            where: { data: { lt: stringInicioData } },
            _sum: { saldoDiaMin: true },
        });
        saldoAnteriorRegistros = aggRegistros._sum.saldoDiaMin ?? 0;

        const aggAjustes = await prisma.lancamentoSaldo.aggregate({
            where: {
                tipo: { not: "REGISTRO_DIA" },
                criadoEm: { lt: inicioDoPeriodo },
            },
            _sum: { deltaMin: true },
        });
        saldoAnteriorAjustes = aggAjustes._sum.deltaMin ?? 0;

        // Buscar ajustes que caem DENTRO do período
        ajustes = await prisma.lancamentoSaldo.findMany({
            where: {
                tipo: { not: "REGISTRO_DIA" },
                criadoEm: { gte: inicioDoPeriodo, lt: fimDoPeriodo! },
            },
            orderBy: { criadoEm: "asc" },
        });
    } else {
        // Se pegou TODO o histórico (sem ano/mes específico), não há "saldo anterior" (é 0)
        // e TODOS os ajustes são os ajustes do período.
        ajustes = await prisma.lancamentoSaldo.findMany({
            where: {
                tipo: { not: "REGISTRO_DIA" },
            },
            orderBy: { criadoEm: "asc" },
        });
    }

    const saldoAnterior = saldoAnteriorRegistros + saldoAnteriorAjustes;

    const totalTrabalhadoMin = registros.reduce((acc, r) => acc + Math.max(0, r.trabalhadoMin), 0);
    const totalSaldoDiaMin = registros.reduce((acc, r) => acc + r.saldoDiaMin, 0);
    const totalAjustesMin = ajustes.reduce((acc, a) => acc + a.deltaMin, 0);

    const saldoFinal = saldoAnterior + totalSaldoDiaMin + totalAjustesMin;

    return {
        saldoAnterior,
        registros,
        ajustes,
        totalTrabalhadoMin,
        totalSaldoDiaMin,
        totalAjustesMin,
        saldoFinal,
    };
}
