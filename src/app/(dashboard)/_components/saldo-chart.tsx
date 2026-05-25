"use client";

import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { formatarDataBR, formatarSaldo } from "@/lib/format";

interface Ponto {
    data: string;
    saldoMin: number;
}

interface Props {
    pontos: Ponto[];
}

export function SaldoChart({ pontos }: Props) {
    if (pontos.length === 0) {
        return (
            <p className="text-sm text-[var(--color-muted-foreground)]">
                Sem dados suficientes ainda. Registre algumas jornadas para ver a tendência.
            </p>
        );
    }
    return (
        <ResponsiveContainer width="100%" height={260}>
            <LineChart data={pontos} margin={{ top: 16, right: 16, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="data" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11 }} />
                <YAxis
                    tickFormatter={(v) => `${Math.round(v / 60)}h`}
                    tick={{ fontSize: 11 }}
                    width={48}
                />
                <Tooltip
                    formatter={(value) => [
                        formatarSaldo(typeof value === "number" ? value : Number(value)),
                        "Saldo",
                    ]}
                    labelFormatter={(d) => formatarDataBR(String(d ?? ""))}
                />
                <Line
                    type="monotone"
                    dataKey="saldoMin"
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                    dot={false}
                />
            </LineChart>
        </ResponsiveContainer>
    );
}
