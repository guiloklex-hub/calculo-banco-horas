import { Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatarDuracao, formatarSaldo } from "@/lib/format";

interface Props {
    trabalhadoSemanaMin: number;
    metaSemanaMin: number;
    diasUteisRegistrados: number;
}

/**
 * Card de progresso semanal. Mostra trabalhado vs meta (5x jornada padrão) e
 * alerta visual quando saldo cai abaixo do esperado para o dia da semana.
 */
export function MetaSemanalCard({
    trabalhadoSemanaMin,
    metaSemanaMin,
    diasUteisRegistrados,
}: Props) {
    const saldoSemana = trabalhadoSemanaMin - metaSemanaMin;
    const pct = metaSemanaMin > 0 ? Math.min(100, (trabalhadoSemanaMin / metaSemanaMin) * 100) : 0;
    const corBarra =
        pct >= 100
            ? "bg-[var(--color-success)]"
            : pct >= 60
              ? "bg-[var(--color-primary)]"
              : "bg-[var(--color-destructive)]";

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="truncate text-sm font-medium">Meta da semana</CardTitle>
                <Target className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" />
            </CardHeader>
            <CardContent className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-bold tabular-nums sm:text-2xl">
                        {formatarDuracao(Math.max(0, trabalhadoSemanaMin))}
                    </span>
                    <span className="text-xs text-[var(--color-muted-foreground)]">
                        de {formatarDuracao(metaSemanaMin)}
                    </span>
                </div>
                <div
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-muted)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(pct)}
                    aria-label="Progresso da meta semanal"
                >
                    <div className={`h-full ${corBarra}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-[var(--color-muted-foreground)]">
                    {diasUteisRegistrados} dias úteis · saldo da semana{" "}
                    <span
                        className={
                            saldoSemana >= 0
                                ? "text-[var(--color-success)]"
                                : "text-[var(--color-destructive)]"
                        }
                    >
                        {formatarSaldo(saldoSemana)}
                    </span>
                </p>
            </CardContent>
        </Card>
    );
}
