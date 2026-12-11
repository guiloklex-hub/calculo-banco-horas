// TEMPORÁRIO: confere que o Prisma 7 lê e grava num banco criado pelo Prisma 6.
import { prisma } from "../src/lib/prisma";

async function main() {
    const lancamentos = await prisma.lancamentoSaldo.findMany();
    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    console.log("config v6:", config?.jornadaPadraoMin, config?.atualizadoEm.toISOString());
    console.log(
        "lançamentos v6:",
        lancamentos.map((l) => `${l.tipo} ${l.criadoEm.toISOString()}`),
    );
    if (!config || lancamentos.length === 0) throw new Error("dados do Prisma 6 não encontrados");
    if (lancamentos.some((l) => Number.isNaN(l.criadoEm.getTime()))) {
        throw new Error("data inválida lida do Prisma 6");
    }

    await prisma.auditLog.create({ data: { acao: "compat", entidade: "teste" } });
    await prisma.configuracoes.update({
        where: { id: "singleton" },
        data: { jornadaPadraoMin: config.jornadaPadraoMin },
    });

    const desde = new Date(Date.now() - 60 * 60 * 1000);
    const recentes = await prisma.lancamentoSaldo.count({ where: { criadoEm: { gte: desde } } });
    console.log("lançamentos v6 achados por filtro de data:", recentes);
    if (recentes !== lancamentos.length) throw new Error("filtro de data não achou os dados do v6");

    for (const tabela of ["LancamentoSaldo", "AuditLog", "Configuracoes"]) {
        const coluna = tabela === "Configuracoes" ? "atualizadoEm" : "criadoEm";
        const tipos = await prisma.$queryRawUnsafe<{ t: string; n: bigint }[]>(
            `select typeof(${coluna}) as t, count(*) as n from ${tabela} group by t`,
        );
        console.log(tabela, tipos.map((r) => `${r.t}=${r.n}`).join(" "));
        if (tipos.some((r) => r.t !== "integer")) throw new Error(`${tabela} com formato misto`);
    }
    console.log("OK: Prisma 7 compatível com o banco do Prisma 6");
}

main()
    .catch((e) => {
        console.error(e);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
