import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { formatarDuracao, formatarSaldo } from "@/lib/format";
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

    const where: { data?: { startsWith: string } } = {};
    if (ano && /^\d{4}$/.test(ano)) {
        if (mes && /^(0[1-9]|1[0-2])$/.test(mes)) {
            where.data = { startsWith: `${ano}-${mes}` };
        } else {
            where.data = { startsWith: ano };
        }
    }

    const registros = await prisma.registroDia.findMany({
        where,
        orderBy: { data: "asc" },
    });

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

    const linhas = registros.map((r) => {
        const almocoMin =
            r.tipoAlmoco === "FIXO"
                ? (r.almocoDuracaoMin ?? 0)
                : r.tipoAlmoco === "DINAMICO" &&
                    r.almocoSaidaMin !== null &&
                    r.almocoEntradaMin !== null
                  ? r.almocoSaidaMin - r.almocoEntradaMin
                  : 0;
        return [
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
            .join(",");
    });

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
