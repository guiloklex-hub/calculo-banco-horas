import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { limparCookieSessao, obterSessao } from "@/lib/auth";
import { getRequestContext, rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
    const { ip, userAgent } = getRequestContext(req.headers);
    const rl = rateLimit(`logout:${ip}`, 10, 60_000);
    if (!rl.sucesso) {
        return NextResponse.json({ mensagem: "Muitas requisições." }, { status: 429 });
    }

    const sessao = await obterSessao();
    if (!sessao) {
        // Idempotente para o usuário, mas não polui o audit log nem dá pistas
        // sobre estado de sessão.
        return NextResponse.json({ sucesso: true });
    }

    await limparCookieSessao();
    await registrarAudit({
        acao: "LOGOUT",
        entidade: "Sessao",
        payload: { ip, userAgent },
    });
    return NextResponse.json({ sucesso: true });
}
