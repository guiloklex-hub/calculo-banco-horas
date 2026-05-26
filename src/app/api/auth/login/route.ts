import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { definirCookieSessao, emitirToken } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getRequestContext, rateLimit } from "@/lib/rate-limit";
import { zLogin } from "@/lib/zod-schemas";

const MAX_TENTATIVAS = 5;
const JANELA_MS = 15 * 60 * 1000;

// Hash bcrypt de uma string nunca usada — apenas para equalizar o tempo de
// resposta quando a senha real não está configurada. Cost = 12 (mesmo do setup).
// Gerado uma vez na carga do módulo; estável entre requisições.
const DUMMY_HASH = bcrypt.hashSync("__nao_configurado__", 12);

const MENSAGEM_FALHA = "Credenciais inválidas.";

export async function POST(req: Request) {
    const { ip, userAgent } = getRequestContext(req.headers);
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
        return NextResponse.json({ mensagem: MENSAGEM_FALHA }, { status: 401 });
    }

    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    const hashAComparar = config?.senhaHash ?? DUMMY_HASH;
    const ok = await bcrypt.compare(parsed.data.senha, hashAComparar);

    // Mesmo se `ok` for true contra o DUMMY_HASH, falhamos — só autentica
    // quando há senha configurada de verdade.
    if (!ok || !config?.senhaHash) {
        await registrarAudit({
            acao: "LOGIN_FALHA",
            entidade: "Sessao",
            payload: { ip, userAgent, setupAusente: !config?.senhaHash },
        });
        logger.info({ ip }, "Login falhou");
        return NextResponse.json({ mensagem: MENSAGEM_FALHA }, { status: 401 });
    }

    const token = await emitirToken();
    await definirCookieSessao(token);

    await registrarAudit({
        acao: "LOGIN_SUCESSO",
        entidade: "Sessao",
        payload: { ip, userAgent },
    });

    return NextResponse.json({ sucesso: true });
}
