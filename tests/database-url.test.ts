import { describe, expect, it } from "vitest";
import { caminhoDoBanco, DATABASE_URL_PADRAO } from "@/lib/database-url";

const RAIZ = "/srv/banco-horas";

describe("caminhoDoBanco", () => {
    it("resolve caminho relativo a partir da pasta prisma/, como no Prisma 6", () => {
        expect(caminhoDoBanco("file:./prisma/dev.db", RAIZ)).toBe(
            "/srv/banco-horas/prisma/prisma/dev.db",
        );
        expect(caminhoDoBanco("file:./dev.db", RAIZ)).toBe("/srv/banco-horas/prisma/dev.db");
    });

    it("descarta os parâmetros de query do Prisma 6", () => {
        expect(
            caminhoDoBanco("file:./prisma/dev.db?connection_limit=1&socket_timeout=10", RAIZ),
        ).toBe("/srv/banco-horas/prisma/prisma/dev.db");
    });

    it("mantém caminho absoluto e banco em memória", () => {
        expect(caminhoDoBanco("file:/var/lib/banco/horas.db", RAIZ)).toBe(
            "/var/lib/banco/horas.db",
        );
        expect(caminhoDoBanco(":memory:", RAIZ)).toBe(":memory:");
    });

    it("usa o valor padrão do .env.example", () => {
        expect(caminhoDoBanco(DATABASE_URL_PADRAO, RAIZ)).toBe(
            "/srv/banco-horas/prisma/prisma/dev.db",
        );
    });
});
