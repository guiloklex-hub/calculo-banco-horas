import path from "node:path";

/** Valor usado quando DATABASE_URL não está definido (o mesmo do .env.example). */
export const DATABASE_URL_PADRAO = "file:./prisma/dev.db";

/**
 * Caminho absoluto do arquivo SQLite a partir do DATABASE_URL.
 *
 * O Prisma 6 resolvia um caminho relativo a partir da pasta do schema (prisma/),
 * então `file:./prisma/dev.db` apontava para `prisma/prisma/dev.db`. O adapter do
 * Prisma 7 resolve a partir do diretório atual. Para o app continuar abrindo o
 * mesmo arquivo depois da atualização, aplicamos aqui a regra antiga.
 *
 * Os parâmetros de query do Prisma 6 (connection_limit, socket_timeout) não
 * fazem sentido para o better-sqlite3 e são descartados.
 */
export function caminhoDoBanco(
    url: string = process.env.DATABASE_URL || DATABASE_URL_PADRAO,
    raiz: string = process.cwd(),
): string {
    const [semPrefixo = ""] = url.replace(/^file:/, "").split("?");
    if (semPrefixo === ":memory:" || path.isAbsolute(semPrefixo)) {
        return semPrefixo;
    }
    return path.resolve(raiz, "prisma", semPrefixo);
}
