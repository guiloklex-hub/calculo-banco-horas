"use server";

import { revalidatePath } from "next/cache";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { criarAjusteManual } from "@/lib/registros-service";
import { getErrorInfo } from "@/lib/utils";
import { zAjusteManual } from "@/lib/zod-schemas";
import type { ResultadoAcao } from "@/types";

export async function criarAjusteManualAction(input: unknown): Promise<ResultadoAcao> {
    await exigirSessao();

    const parsed = zAjusteManual.safeParse(input);
    if (!parsed.success) {
        return { sucesso: false, mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    try {
        await criarAjusteManual(parsed.data.deltaMin, parsed.data.descricao);
        await registrarAudit({
            acao: "AJUSTE_MANUAL",
            entidade: "LancamentoSaldo",
            payload: parsed.data,
        });
        revalidatePath("/");
        revalidatePath("/historico");
        revalidatePath("/configuracoes");
        return { sucesso: true };
    } catch (err: unknown) {
        const info = getErrorInfo(err);
        logger.error({ err }, "Falha ao criar ajuste manual");
        return { sucesso: false, mensagem: info.message };
    }
}
