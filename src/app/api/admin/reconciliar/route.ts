import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { reconciliarLedgerCompleto } from "@/lib/registros-service";

export const dynamic = "force-dynamic";

/**
 * Recalcula o ledger inteiro. Idempotente.
 * Útil após import manual ou correção de bug no cálculo.
 */
export async function POST() {
    await exigirSessao();

    try {
        await prisma.$transaction(async (tx) => {
            await reconciliarLedgerCompleto(tx);
        });

        await registrarAudit({
            acao: "LEDGER_RECONCILIADO",
            entidade: "LancamentoSaldo",
        });

        const ultimo = await prisma.lancamentoSaldo.findFirst({
            orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
        });

        return NextResponse.json({
            sucesso: true,
            saldoAtual: ultimo?.saldoAposMin ?? 0,
        });
    } catch (err) {
        logger.error({ err }, "Falha ao reconciliar ledger");
        return NextResponse.json({ sucesso: false, mensagem: "Erro." }, { status: 500 });
    }
}
