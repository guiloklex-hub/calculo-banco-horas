import { Calendar, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatarSaldo } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { obterSaldoAtual } from "@/lib/registros-service";
import { RegistroDialog } from "./_components/registro-dialog";
import { SaldoChart } from "./_components/saldo-chart";
import { TabelaRegistros } from "./_components/tabela-registros";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    const jornadaPadraoMin = config?.jornadaPadraoMin ?? 480;

    const saldoAtual = await obterSaldoAtual();

    const hoje = new Date();
    const ano = hoje.getUTCFullYear();
    const mes = String(hoje.getUTCMonth() + 1).padStart(2, "0");
    const mesAtualPrefix = `${ano}-${mes}`;

    const [registrosMes, ultimos, lancamentos90d] = await Promise.all([
        prisma.registroDia.findMany({
            where: { data: { startsWith: mesAtualPrefix } },
            orderBy: { data: "asc" },
        }),
        prisma.registroDia.findMany({
            orderBy: { data: "desc" },
            take: 10,
        }),
        prisma.lancamentoSaldo.findMany({
            where: {
                criadoEm: { gte: new Date(Date.now() - 90 * 24 * 3600 * 1000) },
            },
            orderBy: [{ criadoEm: "asc" }, { id: "asc" }],
            include: { registro: { select: { data: true } } },
        }),
    ]);

    const saldoMes = registrosMes.reduce((acc, r) => acc + r.saldoDiaMin, 0);

    // Média semanal — soma últimos 7 dias úteis (segunda a sexta) dividido por 7
    const ultimos7 = await prisma.registroDia.findMany({
        orderBy: { data: "desc" },
        take: 14, // mais que 7 para garantir mesmo se houver fim de semana
    });
    const dias5uteis = ultimos7
        .filter((r) => {
            const partes = r.data.split("-").map(Number);
            const y = partes[0] ?? 0;
            const m = partes[1] ?? 1;
            const d = partes[2] ?? 1;
            const dt = new Date(Date.UTC(y, m - 1, d));
            const dow = dt.getUTCDay();
            return dow >= 1 && dow <= 5;
        })
        .slice(0, 5);
    const mediaSemanal =
        dias5uteis.length > 0
            ? Math.round(dias5uteis.reduce((acc, r) => acc + r.saldoDiaMin, 0) / dias5uteis.length)
            : 0;

    let maiorCredito = registrosMes[0];
    let maiorDebito = registrosMes[0];
    for (const r of registrosMes) {
        if (!maiorCredito || r.saldoDiaMin > maiorCredito.saldoDiaMin) maiorCredito = r;
        if (!maiorDebito || r.saldoDiaMin < maiorDebito.saldoDiaMin) maiorDebito = r;
    }

    const pontos = lancamentos90d.map((l) => ({
        data: l.registro?.data ?? l.criadoEm.toISOString().slice(0, 10),
        saldoMin: l.saldoAposMin,
    }));

    const tendenciaTexto =
        mediaSemanal >= 0
            ? "Boa! Você está acumulando saldo nos últimos dias úteis."
            : `Você está em ritmo negativo. Precisa de cerca de ${formatarSaldo(-mediaSemanal * 5).replace("+", "")} adicionais nesta semana para zerar o ritmo.`;

    const saldoClass =
        saldoAtual >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-destructive)]";

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                    <h1 className="text-2xl font-bold">Saldo atual</h1>
                    <p className="text-sm text-[var(--color-muted-foreground)]">
                        Atualizado em tempo real conforme você registra jornadas.
                    </p>
                </div>
                <RegistroDialog jornadaPadraoMin={jornadaPadraoMin} />
            </div>

            <Card>
                <CardContent className="p-6 sm:p-8">
                    <div className={`text-4xl font-bold tabular-nums sm:text-5xl ${saldoClass}`}>
                        {formatarSaldo(saldoAtual)}
                    </div>
                    <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                        {tendenciaTexto}
                    </p>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="truncate text-sm font-medium">Saldo do mês</CardTitle>
                        <Calendar className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold tabular-nums sm:text-2xl">
                            {formatarSaldo(saldoMes)}
                        </div>
                        <p className="text-xs text-[var(--color-muted-foreground)]">
                            {registrosMes.length} registros em {ano}/{mes}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="truncate text-sm font-medium">
                            Maior crédito do mês
                        </CardTitle>
                        <TrendingUp className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
                    </CardHeader>
                    <CardContent>
                        {maiorCredito ? (
                            <>
                                <div className="text-xl font-bold tabular-nums sm:text-2xl">
                                    {formatarSaldo(maiorCredito.saldoDiaMin)}
                                </div>
                                <p className="text-xs text-[var(--color-muted-foreground)]">
                                    {maiorCredito.data}
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-[var(--color-muted-foreground)]">
                                Sem dados este mês.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="truncate text-sm font-medium">
                            Maior débito do mês
                        </CardTitle>
                        <TrendingDown className="h-4 w-4 shrink-0 text-[var(--color-destructive)]" />
                    </CardHeader>
                    <CardContent>
                        {maiorDebito ? (
                            <>
                                <div className="text-xl font-bold tabular-nums sm:text-2xl">
                                    {formatarSaldo(maiorDebito.saldoDiaMin)}
                                </div>
                                <p className="text-xs text-[var(--color-muted-foreground)]">
                                    {maiorDebito.data}
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-[var(--color-muted-foreground)]">
                                Sem dados este mês.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Saldo acumulado — últimos 90 dias</CardTitle>
                </CardHeader>
                <CardContent>
                    <SaldoChart pontos={pontos} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Últimos 10 registros</CardTitle>
                </CardHeader>
                <CardContent>
                    <TabelaRegistros linhas={ultimos} jornadaPadraoMin={jornadaPadraoMin} />
                </CardContent>
            </Card>
        </div>
    );
}
