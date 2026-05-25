import { timingSafeEqual } from "node:crypto";

/**
 * Comparação de strings em tempo constante para evitar timing attacks.
 * Use em comparações de tokens, secrets, HMAC, etc.
 *
 * Retorna false se os comprimentos diferirem (sem revelar o tamanho real).
 */
export function timingSafeEquals(a: string, b: string): boolean {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    if (bufA.length !== bufB.length) {
        // Comparação dummy do mesmo tamanho para manter o custo similar
        const dummy = Buffer.alloc(bufA.length);
        timingSafeEqual(bufA, dummy);
        return false;
    }
    return timingSafeEqual(bufA, bufB);
}
