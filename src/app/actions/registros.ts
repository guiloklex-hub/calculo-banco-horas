"use server";

import { revalidatePath } from "next/cache";
import { registrarAudit } from "@/lib/audit";
import { exigirSessao } from "@/lib/auth";
import { logger } from "@/lib/logger";
import {
    criarRegistro as svcCriar,
    editarRegistro as svcEditar,
    excluirRegistro as svcExcluir,
} from "@/lib/registros-service";
import { parseHoraParaMin } from "@/lib/time";
import { zCriarRegistro, zEditarRegistro } from "@/lib/zod-schemas";
import type { ResultadoAcao } from "@/types";

const LIMITE_JORNADA_LONGA_MIN = 20 * 60;

function checarJornadaLonga(entradaHora: string, saidaHora: string, forcar: boolean): boolean {
    const eMin = parseHoraParaMin(entradaHora);
    const sMin = parseHoraParaMin(saidaHora);
    const bruto = sMin < eMin ? sMin + 1440 - eMin : sMin - eMin;
    return bruto > LIMITE_JORNADA_LONGA_MIN && !forcar;
}

export async function criarRegistroAction(input: unknown): Promise<ResultadoAcao<{ id: string }>> {
    await exigirSessao();

    const parsed = zCriarRegistro.safeParse(input);
    if (!parsed.success) {
        return { sucesso: false, mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }
    const dados = parsed.data;

    if (checarJornadaLonga(dados.entradaHora, dados.saidaHora, dados.forcar)) {
        return {
            sucesso: false,
            mensagem: "Jornada bruta acima de 20h. Confirme se está correto.",
            confirmacao: "JORNADA_LONGA",
        };
    }

    try {
        const r = await svcCriar(dados);
        await registrarAudit({
            acao: "REGISTRO_CRIADO",
            entidade: "RegistroDia",
            entidadeId: r.id,
            payload: { data: dados.data, saldoDiaMin: r.saldoDiaMin },
        });
        revalidatePath("/");
        revalidatePath("/historico");
        return { sucesso: true, dado: { id: r.id } };
    } catch (err: unknown) {
        const error = err as { code?: string; message?: string };
        if (error.code === "DATA_DUPLICADA") {
            return {
                sucesso: false,
                mensagem: "Já existe registro para essa data.",
                confirmacao: "DATA_DUPLICADA",
            };
        }
        logger.error({ err }, "Falha ao criar registro");
        return { sucesso: false, mensagem: error.message ?? "Erro inesperado." };
    }
}

export async function editarRegistroAction(
    id: string,
    input: unknown,
): Promise<ResultadoAcao<{ id: string }>> {
    await exigirSessao();

    const parsed = zEditarRegistro.safeParse(input);
    if (!parsed.success) {
        return { sucesso: false, mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }
    const dados = parsed.data;

    if (checarJornadaLonga(dados.entradaHora, dados.saidaHora, dados.forcar)) {
        return {
            sucesso: false,
            mensagem: "Jornada bruta acima de 20h. Confirme se está correto.",
            confirmacao: "JORNADA_LONGA",
        };
    }

    try {
        const r = await svcEditar(id, dados);
        await registrarAudit({
            acao: "REGISTRO_EDITADO",
            entidade: "RegistroDia",
            entidadeId: id,
            payload: { data: dados.data, saldoDiaMin: r.saldoDiaMin },
        });
        revalidatePath("/");
        revalidatePath("/historico");
        return { sucesso: true, dado: { id } };
    } catch (err: unknown) {
        const error = err as { code?: string; message?: string };
        if (error.code === "DATA_DUPLICADA") {
            return {
                sucesso: false,
                mensagem: "Já existe registro para essa data.",
                confirmacao: "DATA_DUPLICADA",
            };
        }
        logger.error({ err, id }, "Falha ao editar registro");
        return { sucesso: false, mensagem: error.message ?? "Erro inesperado." };
    }
}

export async function excluirRegistroAction(id: string): Promise<ResultadoAcao> {
    await exigirSessao();

    if (typeof id !== "string" || id.length < 1 || id.length > 64) {
        return { sucesso: false, mensagem: "Id inválido." };
    }

    try {
        await svcExcluir(id);
        await registrarAudit({
            acao: "REGISTRO_EXCLUIDO",
            entidade: "RegistroDia",
            entidadeId: id,
        });
        revalidatePath("/");
        revalidatePath("/historico");
        return { sucesso: true };
    } catch (err: unknown) {
        const error = err as { message?: string };
        logger.error({ err, id }, "Falha ao excluir registro");
        return { sucesso: false, mensagem: error.message ?? "Erro inesperado." };
    }
}
