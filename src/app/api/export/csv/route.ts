import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { obterDadosExportacao } from "@/lib/export-service";
import { formatarDataBR, formatarDuracao, formatarSaldo } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { minParaHora } from "@/lib/time";

export const dynamic = "force-dynamic";

function escapeCsv(v: string | number | boolean | null | undefined): string {
    if (v === null || v === undefined) return "";
    const s = String(v);
    if (/[",\n\r]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
    return s;
}

export async function GET(req: Request) {
    await exigirSessao();

    const ip = getClientIp(req.headers);
    const rl = rateLimit(`export-csv:${ip}`, 5, 60_000);
    if (!rl.sucesso) {
        return NextResponse.json(
            { mensagem: "Muitas exportações. Aguarde um minuto." },
            { status: 429 },
        );
    }

    const { searchParams } = new URL(req.url);
    const ano = searchParams.get("ano");
    const mes = searchParams.get("mes");

    const {
        saldoAnterior,
        registros,
        ajustes,
        totalTrabalhadoMin,
        totalSaldoDiaMin,
        totalAjustesMin,
        saldoFinal,
    } = await obterDadosExportacao(ano, mes);

    const header = [
        "data",
        "entrada",
        "saida",
        "tipo_almoco",
        "almoco_min",
        "feriado_fds",
        "multiplicador",
        "jornada_padrao_min",
        "trabalhado",
        "saldo_dia",
        "tags",
        "notas",
    ].join(",");

    const linhas: string[] = [];

    if (ano) {
        linhas.push(`"SALDO ANTERIOR",,,,,,,,,${escapeCsv(formatarSaldo(saldoAnterior))},,`);
    }

    registros.forEach((r) => {
        const almocoMin =
            r.tipoAlmoco === "FIXO"
                ? (r.almocoDuracaoMin ?? 0)
                : r.tipoAlmoco === "DINAMICO" &&
                    r.almocoSaidaMin !== null &&
                    r.almocoEntradaMin !== null
                  ? r.almocoSaidaMin - r.almocoEntradaMin
                  : 0;
        linhas.push(
            [
                r.data,
                minParaHora(r.entradaMin),
                minParaHora(r.saidaMin),
                r.tipoAlmoco,
                formatarDuracao(Math.max(0, almocoMin)),
                r.isFeriadoOuFds ? "sim" : "nao",
                r.multiplicador,
                r.jornadaPadraoDiaMin,
                formatarDuracao(Math.max(0, r.trabalhadoMin)),
                formatarSaldo(r.saldoDiaMin),
                r.tags ?? "",
                r.notas ?? "",
            ]
                .map(escapeCsv)
                .join(","),
        );
    });

    ajustes.forEach((a) => {
        linhas.push(
            [
                a.criadoEm.toISOString().slice(0, 10),
                "-",
                "-",
                "-",
                "-",
                "-",
                "-",
                "-",
                "-",
                formatarSaldo(a.deltaMin),
                "",
                "AJUSTE: " + (a.descricao ?? ""),
            ]
                .map(escapeCsv)
                .join(","),
        );
    });

    linhas.push(`"TOTAIS DO PERÍODO",,,,,,,,,${escapeCsv(formatarSaldo(totalSaldoDiaMin))},,`);
    linhas.push(`"SALDO FINAL",,,,,,,,,${escapeCsv(formatarSaldo(saldoFinal))},,`);

    const csv = `﻿${header}\n${linhas.join("\n")}\n`;

    await registrarAudit({
        acao: "EXPORTOU_CSV",
        entidade: "RegistroDia",
        payload: { total: registros.length, ano, mes },
    });

    return new NextResponse(csv, {
        status: 200,
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="banco-horas-${ano ?? "tudo"}${mes ? `-${mes}` : ""}.csv"`,
            "Cache-Control": "no-store",
        },
    });
}
