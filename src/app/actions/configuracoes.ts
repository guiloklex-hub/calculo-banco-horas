"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getErrorInfo } from "@/lib/utils";
import { zAlterarSenha, zConfiguracoes } from "@/lib/zod-schemas";
import type { ResultadoAcao } from "@/types";

const BCRYPT_COST = 12;

export async function alterarConfiguracoesAction(input: unknown): Promise<ResultadoAcao> {
    await exigirSessao();

    const parsed = zConfiguracoes.safeParse(input);
    if (!parsed.success) {
        return { sucesso: false, mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    try {
        await prisma.configuracoes.update({
            where: { id: "singleton" },
            data: parsed.data,
        });
        await registrarAudit({
            acao: "CONFIG_ALTERADA",
            entidade: "Configuracoes",
            entidadeId: "singleton",
            payload: parsed.data,
        });
        revalidatePath("/configuracoes");
        return { sucesso: true };
    } catch (err: unknown) {
        const info = getErrorInfo(err);
        logger.error({ err }, "Falha ao alterar configuração");
        return { sucesso: false, mensagem: info.message };
    }
}

export async function alterarSenhaAction(input: unknown): Promise<ResultadoAcao> {
    await exigirSessao();

    const parsed = zAlterarSenha.safeParse(input);
    if (!parsed.success) {
        return { sucesso: false, mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    if (!config?.senhaHash) {
        return { sucesso: false, mensagem: "Senha ainda não configurada." };
    }

    const ok = await bcrypt.compare(parsed.data.senhaAtual, config.senhaHash);
    if (!ok) {
        return { sucesso: false, mensagem: "Senha atual incorreta." };
    }

    const novoHash = await bcrypt.hash(parsed.data.novaSenha, BCRYPT_COST);
    await prisma.configuracoes.update({
        where: { id: "singleton" },
        data: { senhaHash: novoHash },
    });

    await registrarAudit({
        acao: "SENHA_ALTERADA",
        entidade: "Configuracoes",
        entidadeId: "singleton",
    });

    revalidatePath("/configuracoes");
    return { sucesso: true };
}
