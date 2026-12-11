import { defineConfig } from "prisma/config";
import { caminhoDoBanco } from "./src/lib/database-url";

// O Prisma 7 não lê mais o .env sozinho.
try {
    process.loadEnvFile();
} catch {
    // Sem .env: usa as variáveis do ambiente (CI, systemd etc.).
}

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        seed: "tsx prisma/seed.ts",
    },
    datasource: {
        url: `file:${caminhoDoBanco()}`,
    },
});
