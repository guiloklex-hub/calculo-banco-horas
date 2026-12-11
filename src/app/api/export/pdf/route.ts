const pdfmake = require("pdfmake");

import { NextResponse } from "next/server";
import path from "path";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { obterDadosExportacao } from "@/lib/export-service";
import { diaDaSemana, formatarDataBR, formatarDuracao, formatarSaldo } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { minParaHora } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    await exigirSessao();

    const ip = getClientIp(req.headers);
    const rl = rateLimit(`export-pdf:${ip}`, 5, 60_000);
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


    const fonts = {
        Roboto: {
            normal: path.join(
                process.cwd(),
                "node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf",
            ),
            bold: path.join(process.cwd(), "node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf"),
            italics: path.join(
                process.cwd(),
                "node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf",
            ),
            bolditalics: path.join(
                process.cwd(),
                "node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf",
            ),
        },
    };

    pdfmake.setFonts(fonts);

    const bodyTable: unknown[][] = [
        [
            { text: "Data", style: "tableHeader" },
            { text: "Entrada", style: "tableHeader" },
            { text: "Saída", style: "tableHeader" },
            { text: "Almoço", style: "tableHeader" },
            { text: "Padrão", style: "tableHeader" },
            { text: "Trab.", style: "tableHeader" },
            { text: "Saldo Dia", style: "tableHeader" },
            { text: "Fds?", style: "tableHeader" },
            { text: "Mult.", style: "tableHeader" },
            { text: "Notas", style: "tableHeader" },
        ],
    ];

    let i = 0;

    if (ano) {
        bodyTable.push([
            {
                text: "SALDO ANTERIOR",
                colSpan: 6,
                alignment: "right",
                bold: true,
                fontSize: 9,
                fillColor: "#e5e7eb",
            },
            {},
            {},
            {},
            {},
            {},
            {
                text: formatarSaldo(saldoAnterior),
                alignment: "center",
                bold: true,
                fontSize: 9,
                fillColor: "#e5e7eb",
            },
            { text: "", colSpan: 3, fillColor: "#e5e7eb" },
            {},
            {},
        ]);
    }

    for (const r of registros) {
        const almocoMin =
            r.tipoAlmoco === "FIXO"
                ? (r.almocoDuracaoMin ?? 0)
                : r.tipoAlmoco === "DINAMICO" &&
                    r.almocoSaidaMin !== null &&
                    r.almocoEntradaMin !== null
                  ? r.almocoSaidaMin - r.almocoEntradaMin
                  : 0;

        const fillColor = i % 2 === 0 ? "#ffffff" : "#f9fafb"; // Zebrado

        bodyTable.push([
            { text: `${formatarDataBR(r.data)} (${diaDaSemana(r.data)})`, fillColor, fontSize: 9 },
            { text: minParaHora(r.entradaMin), alignment: "center", fillColor, fontSize: 9 },
            { text: minParaHora(r.saidaMin), alignment: "center", fillColor, fontSize: 9 },
            {
                text: formatarDuracao(Math.max(0, almocoMin)),
                alignment: "center",
                fillColor,
                fontSize: 9,
            },
            {
                text: formatarDuracao(r.jornadaPadraoDiaMin),
                alignment: "center",
                fillColor,
                fontSize: 9,
            },
            {
                text: formatarDuracao(Math.max(0, r.trabalhadoMin)),
                alignment: "center",
                fillColor,
                fontSize: 9,
            },
            {
                text: formatarSaldo(r.saldoDiaMin),
                alignment: "center",
                fillColor,
                fontSize: 9,
                color: r.saldoDiaMin > 0 ? "#15803d" : r.saldoDiaMin < 0 ? "#dc2626" : "#000000",
                bold: r.saldoDiaMin !== 0,
            },
            { text: r.isFeriadoOuFds ? "Sim" : "Não", alignment: "center", fillColor, fontSize: 9 },
            { text: `${r.multiplicador}x`, alignment: "center", fillColor, fontSize: 9 },
            { text: r.notas ?? "", fillColor, fontSize: 8 },
        ]);
        i++;
    }

    for (const a of ajustes) {
        const fillColor = i % 2 === 0 ? "#ffffff" : "#f9fafb";
        bodyTable.push([
            {
                text: `${formatarDataBR(a.criadoEm.toISOString().slice(0, 10))} (${diaDaSemana(a.criadoEm.toISOString().slice(0, 10))})`,
                fillColor,
                fontSize: 9,
            },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            {
                text: formatarSaldo(a.deltaMin),
                alignment: "center",
                fillColor,
                fontSize: 9,
                color: a.deltaMin > 0 ? "#15803d" : a.deltaMin < 0 ? "#dc2626" : "#000000",
                bold: a.deltaMin !== 0,
            },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            { text: "-", alignment: "center", fillColor, fontSize: 9 },
            { text: "AJUSTE: " + (a.descricao ?? ""), fillColor, fontSize: 8 },
        ]);
        i++;
    }

    bodyTable.push([
        {
            text: "TOTAIS NO PERÍODO:",
            colSpan: 5,
            alignment: "right",
            bold: true,
            margin: [0, 5, 0, 5],
        },
        {},
        {},
        {},
        {},
        {
            text: formatarDuracao(totalTrabalhadoMin),
            alignment: "center",
            bold: true,
            margin: [0, 5, 0, 5],
        },
        {
            text: formatarSaldo(totalSaldoDiaMin),
            alignment: "center",
            bold: true,
            color: totalSaldoDiaMin > 0 ? "#15803d" : totalSaldoDiaMin < 0 ? "#dc2626" : "#000000",
            margin: [0, 5, 0, 5],
        },
        { text: "", colSpan: 3 },
        {},
        {},
    ]);

    bodyTable.push([
        {
            text: "SALDO FINAL ACUMULADO:",
            colSpan: 6,
            alignment: "right",
            bold: true,
            margin: [0, 5, 0, 5],
        },
        {},
        {},
        {},
        {},
        {},
        {
            text: formatarSaldo(saldoFinal),
            alignment: "center",
            bold: true,
            color: saldoFinal > 0 ? "#15803d" : saldoFinal < 0 ? "#dc2626" : "#000000",
            margin: [0, 5, 0, 5],
        },
        { text: "", colSpan: 3 },
        {},
        {},
    ]);

    const docDefinition = {
        pageOrientation: "landscape",
        defaultStyle: {
            font: "Roboto",
        },
        content: [
            { text: "Relatório de Banco de Horas", style: "header" },
            { text: `Período: ${mes ? mes + "/" : ""}${ano ?? "Todos"}`, style: "subheader" },
            {
                style: "tableExample",
                table: {
                    headerRows: 1,
                    widths: [
                        "auto",
                        "auto",
                        "auto",
                        "auto",
                        "auto",
                        "auto",
                        "auto",
                        "auto",
                        "auto",
                        "*",
                    ],
                    body: bodyTable,
                },
                layout: "lightHorizontalLines",
            },
        ],
        styles: {
            header: {
                fontSize: 18,
                bold: true,
                margin: [0, 0, 0, 5],
            },
            subheader: {
                fontSize: 12,
                margin: [0, 0, 0, 15],
                color: "#4b5563",
            },
            tableExample: {
                margin: [0, 5, 0, 15],
            },
            tableHeader: {
                bold: true,
                fontSize: 10,
                color: "white",
                fillColor: "#4f46e5", // Indigo
                alignment: "center",
                margin: [0, 4, 0, 4],
            },
        },
    };


    const pdfDoc = pdfmake.createPdf(docDefinition);

    // Converter para Buffer de forma assíncrona
    const buffer = await pdfDoc.getBuffer();

    await registrarAudit({
        acao: "EXPORTOU_PDF",
        entidade: "RegistroDia",
        payload: { total: registros.length, ano, mes },
    });

    return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="banco-horas-${ano ?? "tudo"}${mes ? `-${mes}` : ""}.pdf"`,
            "Cache-Control": "no-store",
        },
    });
}
