import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    const config = await prisma.configuracoes.upsert({
        where: { id: "singleton" },
        update: {},
        create: {
            id: "singleton",
            jornadaPadraoMin: 480,
            saldoInicialMin: 6000,
            fusoHorario: "America/Sao_Paulo",
        },
    });
    console.log("[seed] Configuracoes singleton garantida:", {
        jornadaPadraoMin: config.jornadaPadraoMin,
        saldoInicialMin: config.saldoInicialMin,
        fusoHorario: config.fusoHorario,
    });

    const existeLancamento = await prisma.lancamentoSaldo.findFirst({
        orderBy: { criadoEm: "asc" },
    });

    if (!existeLancamento) {
        const ajuste = await prisma.lancamentoSaldo.create({
            data: {
                ordem: 1,
                tipo: "AJUSTE_INICIAL",
                deltaMin: config.saldoInicialMin,
                saldoAposMin: config.saldoInicialMin,
                descricao: `Saldo inicial: +${config.saldoInicialMin} min (${Math.round(config.saldoInicialMin / 60)}h)`,
            },
        });
        console.log("[seed] AJUSTE_INICIAL criado:", ajuste.id, `+${ajuste.deltaMin} min`);
    } else {
        console.log("[seed] Ledger já possui lançamentos — pulando AJUSTE_INICIAL.");
    }
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error("[seed] Falhou:", e);
        await prisma.$disconnect();
        process.exit(1);
    });
