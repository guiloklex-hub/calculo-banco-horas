/**
 * Rate limiter in-memory, por chave (geralmente IP + recurso).
 *
 * LIMITAÇÃO CONSCIENTE: o estado é mantido em memória do processo Node.
 * Reinícios zeram os contadores. Single-user, sem cluster — aceitável.
 *
 * Para qualquer endpoint público ou de auth, chamar antes de validar credenciais.
 */

type Bucket = {
    count: number;
    resetAt: number;
};

const STORE = new Map<string, Bucket>();

export interface RateLimitResult {
    sucesso: boolean;
    restantes: number;
    resetEm: number;
}

export function rateLimit(key: string, max: number, windowMs: number): RateLimitResult {
    const agora = Date.now();
    const bucket = STORE.get(key);

    if (!bucket || agora >= bucket.resetAt) {
        const novo: Bucket = { count: 1, resetAt: agora + windowMs };
        STORE.set(key, novo);
        return { sucesso: true, restantes: max - 1, resetEm: novo.resetAt };
    }

    if (bucket.count >= max) {
        return { sucesso: false, restantes: 0, resetEm: bucket.resetAt };
    }

    bucket.count += 1;
    return { sucesso: true, restantes: max - bucket.count, resetEm: bucket.resetAt };
}

/**
 * Extrai o IP do cliente confiando em headers conhecidos.
 * Em produção atrás de reverse proxy, configure o proxy para enviar
 * `X-Forwarded-For` corretamente.
 *
 * Prioridade: CF-Connecting-IP → último hop de X-Forwarded-For → fallback.
 */
export function getClientIp(headers: Headers): string {
    const cf = headers.get("cf-connecting-ip");
    if (cf) return cf.trim();

    const xff = headers.get("x-forwarded-for");
    if (xff) {
        const partes = xff
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean);
        const ultimo = partes[partes.length - 1];
        if (ultimo) return ultimo;
    }

    const real = headers.get("x-real-ip");
    if (real) return real.trim();

    return "unknown";
}

/**
 * Para uso em testes — limpa o store inteiro.
 */
export function _resetRateLimitStore(): void {
    STORE.clear();
}

/**
 * Extrai contexto da requisição para auditoria — IP + User-Agent normalizado.
 * UA truncado a 256 chars para não inflar audit log.
 */
export function getRequestContext(headers: Headers): { ip: string; userAgent: string } {
    const ip = getClientIp(headers);
    const ua = headers.get("user-agent")?.slice(0, 256) ?? "unknown";
    return { ip, userAgent: ua };
}
