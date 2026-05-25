import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { definirCookieSessao, emitirToken } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { zLogin } from "@/lib/zod-schemas";

const MAX_TENTATIVAS = 5;
const JANELA_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
    const ip = getClientIp(req.headers);
    const rl = rateLimit(`login:${ip}`, MAX_TENTATIVAS, JANELA_MS);
    if (!rl.sucesso) {
        return NextResponse.json(
            { mensagem: "Muitas tentativas. Tente novamente mais tarde." },
            { status: 429 },
        );
    }

    let body: unknown;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ mensagem: "JSON inválido." }, { status: 400 });
    }

    const parsed = zLogin.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ mensagem: "Dados inválidos." }, { status: 400 });
    }

    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    if (!config?.senhaHash) {
        return NextResponse.json(
            { mensagem: "Senha não configurada — acesse /setup." },
            { status: 403 },
        );
    }

    const ok = await bcrypt.compare(parsed.data.senha, config.senhaHash);
    if (!ok) {
        await registrarAudit({
            acao: "LOGIN_FALHA",
            entidade: "Sessao",
            payload: { ip },
        });
        logger.info({ ip }, "Login falhou");
        return NextResponse.json({ mensagem: "Senha incorreta." }, { status: 401 });
    }

    const token = await emitirToken();
    await definirCookieSessao(token);

    await registrarAudit({
        acao: "LOGIN_SUCESSO",
        entidade: "Sessao",
        payload: { ip },
    });

    return NextResponse.json({ sucesso: true });
}
