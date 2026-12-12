import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { caminhoDoBanco } from "./database-url";

declare global {
    // eslint-disable-next-line no-var
    var __prisma: PrismaClient | undefined;
}

function criarPrismaClient(): PrismaClient {
    const adapter = new PrismaBetterSqlite3(
        // socket_timeout=10 do Prisma 6 vira o busy timeout do SQLite (em ms).
        { url: `file:${caminhoDoBanco()}`, timeout: 10_000 },
        // O Prisma 6 gravava DateTime como milissegundos desde a época; manter o
        // mesmo formato evita misturar números e texto nas colunas existentes.
        { timestampFormat: "unixepoch-ms" },
    );
    return new PrismaClient({
        adapter,
        log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
}

export const prisma: PrismaClient = globalThis.__prisma ?? criarPrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalThis.__prisma = prisma;
}
