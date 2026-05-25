import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { logger } from "./logger";

const COOKIE_NAME = "bdh_session";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias
const ALG = "HS256";

interface SessionPayload {
    /** Subject sempre "user" — single-user. */
    sub: "user";
    /** Issued-at em segundos epoch. */
    iat: number;
}

function getSecret(): Uint8Array {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error(
            "JWT_SECRET ausente ou muito curto (mínimo 32 chars). Gere com `openssl rand -hex 32`.",
        );
    }
    return new TextEncoder().encode(secret);
}

export async function emitirToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    return await new SignJWT({ sub: "user", iat: now })
        .setProtectedHeader({ alg: ALG })
        .setIssuedAt(now)
        .setExpirationTime(now + COOKIE_MAX_AGE_SECONDS)
        .sign(getSecret());
}

export async function verificarToken(token: string): Promise<SessionPayload | null> {
    try {
        const { payload } = await jwtVerify(token, getSecret(), { algorithms: [ALG] });
        if (payload.sub !== "user" || typeof payload.iat !== "number") return null;
        return { sub: "user", iat: payload.iat };
    } catch (err) {
        logger.debug({ err }, "JWT inválido");
        return null;
    }
}

/**
 * Verifica autenticação a partir do cookie da requisição atual.
 * Retorna o payload se válido, null caso contrário.
 *
 * Server Action e Route Handler usam isto antes de qualquer mutação.
 */
export async function obterSessao(): Promise<SessionPayload | null> {
    const store = await cookies();
    const tok = store.get(COOKIE_NAME)?.value;
    if (!tok) return null;
    return await verificarToken(tok);
}

export async function exigirSessao(): Promise<SessionPayload> {
    const s = await obterSessao();
    if (!s) {
        throw new Error("Não autorizado.");
    }
    return s;
}

export async function definirCookieSessao(token: string): Promise<void> {
    const store = await cookies();
    store.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: COOKIE_MAX_AGE_SECONDS,
    });
}

export async function limparCookieSessao(): Promise<void> {
    const store = await cookies();
    store.delete(COOKIE_NAME);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
