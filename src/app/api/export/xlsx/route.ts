import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { formatarDuracao, formatarSaldo, formatarDataBR, diaDaSemana } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { obterDadosExportacao } from "@/lib/export-service";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { minParaHora } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    await exigirSessao();

    const ip = getClientIp(req.headers);
    const rl = rateLimit(`export-xlsx:${ip}`, 5, 60_000);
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

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Cálculo Banco Horas";
    workbook.created = new Date();

    const worksheetName = ano && mes ? `${mes}-${ano}` : "Registros";
    const sheet = workbook.addWorksheet(worksheetName, {
        views: [{ state: "frozen", ySplit: 1 }]
    });

    sheet.columns = [
        { header: "Data", key: "data", width: 12 },
        { header: "Dia", key: "dia", width: 10 },
        { header: "Entrada", key: "entrada", width: 10 },
        { header: "Saída", key: "saida", width: 10 },
        { header: "Almoço", key: "almoco", width: 12 },
        { header: "Jornada Padrão", key: "jornada_padrao", width: 16 },
        { header: "Trabalhado", key: "trabalhado", width: 12 },
        { header: "Saldo Dia", key: "saldo_dia", width: 12 },
        { header: "Feriado/FDS?", key: "feriado", width: 12 },
        { header: "Mult.", key: "mult", width: 8 },
        { header: "Tags", key: "tags", width: 20 },
        { header: "Observações", key: "notas", width: 30 },
    ];

    // Estilizar o cabeçalho
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4F46E5" }, // Indigo
    };
    headerRow.alignment = { horizontal: "center", vertical: "middle" };

    if (ano) {
        const rowAnt = sheet.addRow({
            data: "SALDO ANTERIOR",
            saldo_dia: formatarSaldo(saldoAnterior)
        });
        rowAnt.font = { bold: true };
        sheet.mergeCells(`A${rowAnt.number}:G${rowAnt.number}`);
        rowAnt.getCell("data").alignment = { horizontal: "right" };
        rowAnt.getCell("saldo_dia").alignment = { horizontal: "center" };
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

        sheet.addRow({
            data: formatarDataBR(r.data),
            dia: diaDaSemana(r.data).toUpperCase(),
            entrada: minParaHora(r.entradaMin),
            saida: minParaHora(r.saidaMin),
            almoco: formatarDuracao(Math.max(0, almocoMin)),
            jornada_padrao: formatarDuracao(r.jornadaPadraoDiaMin),
            trabalhado: formatarDuracao(Math.max(0, r.trabalhadoMin)),
            saldo_dia: formatarSaldo(r.saldoDiaMin),
            feriado: r.isFeriadoOuFds ? "Sim" : "Não",
            mult: `${r.multiplicador}x`,
            tags: r.tags ?? "",
            notas: r.notas ?? "",
        });
    }

    for (const a of ajustes) {
        sheet.addRow({
            data: formatarDataBR(a.criadoEm.toISOString().slice(0, 10)),
            dia: diaDaSemana(a.criadoEm.toISOString().slice(0, 10)).toUpperCase(),
            entrada: "-",
            saida: "-",
            almoco: "-",
            jornada_padrao: "-",
            trabalhado: "-",
            saldo_dia: formatarSaldo(a.deltaMin),
            feriado: "-",
            mult: "-",
            tags: "",
            notas: "AJUSTE: " + (a.descricao ?? ""),
        });
    }

    // Estilizar linhas de dados
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
            row.alignment = { vertical: "middle" };
            // Centralizar algumas colunas
            [2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(col => {
                const cell = row.getCell(col);
                cell.alignment = { horizontal: "center", vertical: "middle" };
            });
            
            // Pintar saldo
            const cellSaldo = row.getCell(8);
            if (cellSaldo.value?.toString().startsWith("+")) {
                cellSaldo.font = { color: { argb: "FF15803D" }, bold: true }; // Verde
            } else if (cellSaldo.value?.toString().startsWith("-")) {
                cellSaldo.font = { color: { argb: "FFDC2626" }, bold: true }; // Vermelho
            }
        }
    });

    // Adicionar um rodapé com totais
    sheet.addRow([]); // linha em branco
    const totalRow = sheet.addRow({
        data: "TOTAIS NO PERÍODO:",
        trabalhado: formatarDuracao(totalTrabalhadoMin),
        saldo_dia: formatarSaldo(totalSaldoDiaMin)
    });
    
    totalRow.font = { bold: true };
    totalRow.getCell("data").alignment = { horizontal: "right" };
    sheet.mergeCells(`A${totalRow.number}:F${totalRow.number}`);
    totalRow.getCell("trabalhado").alignment = { horizontal: "center" };
    totalRow.getCell("saldo_dia").alignment = { horizontal: "center" };
    
    const cellTotalSaldo = totalRow.getCell("saldo_dia");
    if (totalSaldoDiaMin > 0) {
        cellTotalSaldo.font = { color: { argb: "FF15803D" }, bold: true };
    } else if (totalSaldoDiaMin < 0) {
        cellTotalSaldo.font = { color: { argb: "FFDC2626" }, bold: true };
    }

    const finalRow = sheet.addRow({
        data: "SALDO FINAL ACUMULADO:",
        saldo_dia: formatarSaldo(saldoFinal)
    });
    finalRow.font = { bold: true };
    finalRow.getCell("data").alignment = { horizontal: "right" };
    sheet.mergeCells(`A${finalRow.number}:G${finalRow.number}`);
    finalRow.getCell("saldo_dia").alignment = { horizontal: "center" };

    const cellFinalSaldo = finalRow.getCell("saldo_dia");
    if (saldoFinal > 0) {
        cellFinalSaldo.font = { color: { argb: "FF15803D" }, bold: true };
    } else if (saldoFinal < 0) {
        cellFinalSaldo.font = { color: { argb: "FFDC2626" }, bold: true };
    }

    const buffer = await workbook.xlsx.writeBuffer();

    await registrarAudit({
        acao: "EXPORTOU_XLSX",
        entidade: "RegistroDia",
        payload: { total: registros.length, ano, mes },
    });

    return new NextResponse(buffer, {
        status: 200,
        headers: {
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="banco-horas-${ano ?? "tudo"}${mes ? `-${mes}` : ""}.xlsx"`,
            "Cache-Control": "no-store",
        },
    });
}
