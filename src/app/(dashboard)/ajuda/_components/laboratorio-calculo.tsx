"use client";

import { FlaskConical, Lightbulb, RotateCcw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { calcularJornada, type TipoAlmoco } from "@/lib/calculo";
import { formatarDuracao, formatarSaldo } from "@/lib/format";
import { ehHoraValida, parseHoraParaMin } from "@/lib/time";
import { cn } from "@/lib/utils";

interface EstadoFormulario {
    entrada: string;
    saida: string;
    tipoAlmoco: TipoAlmoco;
    almocoDuracao: string;
    almocoEntrada: string;
    almocoSaida: string;
    multiplicador: "1.0" | "1.5" | "2.0";
    jornadaPadrao: string;
}

const ESTADO_INICIAL: EstadoFormulario = {
    entrada: "09:00",
    saida: "18:00",
    tipoAlmoco: "FIXO",
    almocoDuracao: "60",
    almocoEntrada: "12:00",
    almocoSaida: "13:00",
    multiplicador: "1.0",
    jornadaPadrao: "480",
};

type Cenario = "padrao" | "extra" | "virada" | "metade";

const CENARIOS: Record<Cenario, { label: string; estado: EstadoFormulario }> = {
    padrao: {
        label: "Dia normal (9h–18h, almoço 1h)",
        estado: ESTADO_INICIAL,
    },
    extra: {
        label: "Hora extra (9h–20h, almoço 1h)",
        estado: { ...ESTADO_INICIAL, saida: "20:00" },
    },
    virada: {
        label: "Plantão noturno dobrado (23h–03h, mult. ×2)",
        estado: {
            ...ESTADO_INICIAL,
            entrada: "23:00",
            saida: "03:00",
            tipoAlmoco: "SEM_ALMOCO",
            multiplicador: "2.0",
        },
    },
    metade: {
        label: "Meio expediente (8h–12h, sem almoço)",
        estado: {
            ...ESTADO_INICIAL,
            entrada: "08:00",
            saida: "12:00",
            tipoAlmoco: "SEM_ALMOCO",
        },
    },
};

interface PassoCascata {
    id: string;
    rotulo: string;
    valor: string;
    detalhe?: string;
    tom?: "neutro" | "subtracao" | "multiplicacao" | "destaque";
}

interface ResultadoCalculo {
    tipo: "ok";
    passos: PassoCascata[];
    saldoDiaMin: number;
    trabalhadoMin: number;
}

interface ErroCalculo {
    tipo: "erro";
    mensagem: string;
}

function calcular(estado: EstadoFormulario): ResultadoCalculo | ErroCalculo {
    try {
        if (!ehHoraValida(estado.entrada)) {
            return { tipo: "erro", mensagem: "Horário de entrada inválido (use HH:MM)." };
        }
        if (!ehHoraValida(estado.saida)) {
            return { tipo: "erro", mensagem: "Horário de saída inválido (use HH:MM)." };
        }
        const entradaMin = parseHoraParaMin(estado.entrada);
        const saidaMin = parseHoraParaMin(estado.saida);

        const jornadaPadraoDiaMin = Number(estado.jornadaPadrao);
        if (!Number.isInteger(jornadaPadraoDiaMin) || jornadaPadraoDiaMin < 0) {
            return { tipo: "erro", mensagem: "Jornada padrão deve ser inteiro ≥ 0." };
        }

        const multiplicador = Number(estado.multiplicador);

        let almocoDuracaoMin: number | null = null;
        let almocoEntradaMin: number | null = null;
        let almocoSaidaMin: number | null = null;

        if (estado.tipoAlmoco === "FIXO") {
            const v = Number(estado.almocoDuracao);
            if (!Number.isInteger(v) || v < 0) {
                return { tipo: "erro", mensagem: "Duração do almoço deve ser inteiro ≥ 0." };
            }
            almocoDuracaoMin = v;
        }
        if (estado.tipoAlmoco === "DINAMICO") {
            if (!ehHoraValida(estado.almocoEntrada) || !ehHoraValida(estado.almocoSaida)) {
                return {
                    tipo: "erro",
                    mensagem: "Horários do almoço dinâmico inválidos (use HH:MM).",
                };
            }
            almocoEntradaMin = parseHoraParaMin(estado.almocoEntrada);
            almocoSaidaMin = parseHoraParaMin(estado.almocoSaida);
        }

        const r = calcularJornada({
            entradaMin,
            saidaMin,
            tipoAlmoco: estado.tipoAlmoco,
            almocoDuracaoMin,
            almocoEntradaMin,
            almocoSaidaMin,
            multiplicador,
            jornadaPadraoDiaMin,
        });

        const trabalhadoComMult = Math.round(r.trabalhadoMin * multiplicador);
        const passos: PassoCascata[] = [];

        const viraMeiaNoite = saidaMin < entradaMin;
        passos.push({
            id: "bruto",
            rotulo: "Total bruto",
            detalhe: viraMeiaNoite
                ? `${estado.saida} (+24h) − ${estado.entrada}`
                : `${estado.saida} − ${estado.entrada}`,
            valor: formatarDuracao(r.totalBrutoMin),
            tom: "neutro",
        });

        if (r.almocoMin > 0) {
            passos.push({
                id: "almoco",
                rotulo:
                    estado.tipoAlmoco === "FIXO"
                        ? "Almoço (FIXO)"
                        : `Almoço (${estado.almocoEntrada}→${estado.almocoSaida})`,
                valor: `− ${formatarDuracao(r.almocoMin)}`,
                tom: "subtracao",
            });
        } else {
            passos.push({
                id: "almoco",
                rotulo: "Almoço",
                valor: "0min (sem almoço)",
                tom: "subtracao",
            });
        }

        passos.push({
            id: "trabalhado",
            rotulo: "Trabalhado",
            valor: formatarDuracao(r.trabalhadoMin),
            tom: "destaque",
        });

        if (multiplicador !== 1.0) {
            passos.push({
                id: "multiplicador",
                rotulo: `Multiplicador × ${multiplicador.toFixed(1)}`,
                detalhe: `${formatarDuracao(r.trabalhadoMin)} × ${multiplicador.toFixed(1)}`,
                valor: formatarDuracao(trabalhadoComMult),
                tom: "multiplicacao",
            });
        }

        passos.push({
            id: "jornada-padrao",
            rotulo: "Jornada padrão",
            valor: `− ${formatarDuracao(jornadaPadraoDiaMin)}`,
            tom: "subtracao",
        });

        return {
            tipo: "ok",
            passos,
            saldoDiaMin: r.saldoDiaMin,
            trabalhadoMin: r.trabalhadoMin,
        };
    } catch (err) {
        return {
            tipo: "erro",
            mensagem: err instanceof Error ? err.message : "Erro inesperado no cálculo.",
        };
    }
}

export function LaboratorioCalculo() {
    const [estado, setEstado] = useState<EstadoFormulario>(ESTADO_INICIAL);

    const resultado = useMemo(() => calcular(estado), [estado]);

    function aplicarCenario(cenario: Cenario) {
        setEstado(CENARIOS[cenario].estado);
    }

    function atualizar<K extends keyof EstadoFormulario>(chave: K, valor: EstadoFormulario[K]) {
        setEstado((s) => ({ ...s, [chave]: valor }));
    }

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-accent)] text-[var(--color-primary)]">
                                <FlaskConical className="h-5 w-5" />
                            </span>
                            <div>
                                <CardTitle className="text-lg">Laboratório de cálculo</CardTitle>
                                <p className="text-xs text-[var(--color-muted-foreground)]">
                                    Veja a fórmula real do sistema funcionando ao vivo.
                                </p>
                            </div>
                        </div>
                        <span className="flex items-center gap-2 text-xs">
                            <span className="ajuda-ping h-2 w-2 rounded-full bg-[var(--color-success)]" />
                            <span className="font-medium text-[var(--color-success)]">ao vivo</span>
                        </span>
                    </div>
                </CardHeader>
                <CardContent className="space-y-5">
                    <div className="flex flex-wrap gap-2">
                        {(Object.keys(CENARIOS) as Cenario[]).map((k) => (
                            <Button
                                key={k}
                                variant="outline"
                                size="sm"
                                onClick={() => aplicarCenario(k)}
                                className="text-xs"
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                {CENARIOS[k].label}
                            </Button>
                        ))}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEstado(ESTADO_INICIAL)}
                            className="ml-auto text-xs"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Resetar
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {/* Formulário */}
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="lab-entrada">Entrada</Label>
                                    <Input
                                        id="lab-entrada"
                                        type="time"
                                        value={estado.entrada}
                                        onChange={(e) => atualizar("entrada", e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="lab-saida">Saída</Label>
                                    <Input
                                        id="lab-saida"
                                        type="time"
                                        value={estado.saida}
                                        onChange={(e) => atualizar("saida", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="lab-tipo-almoco">Tipo de almoço</Label>
                                <Select
                                    value={estado.tipoAlmoco}
                                    onValueChange={(v) => atualizar("tipoAlmoco", v as TipoAlmoco)}
                                >
                                    <SelectTrigger id="lab-tipo-almoco">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="FIXO">Fixo (em minutos)</SelectItem>
                                        <SelectItem value="DINAMICO">
                                            Dinâmico (entrada/saída)
                                        </SelectItem>
                                        <SelectItem value="SEM_ALMOCO">Sem almoço</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {estado.tipoAlmoco === "FIXO" && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="lab-almoco-duracao">
                                        Duração do almoço (min)
                                    </Label>
                                    <Input
                                        id="lab-almoco-duracao"
                                        type="number"
                                        min={0}
                                        max={480}
                                        value={estado.almocoDuracao}
                                        onChange={(e) => atualizar("almocoDuracao", e.target.value)}
                                    />
                                </div>
                            )}

                            {estado.tipoAlmoco === "DINAMICO" && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="lab-almoco-entrada">Saída p/ almoço</Label>
                                        <Input
                                            id="lab-almoco-entrada"
                                            type="time"
                                            value={estado.almocoEntrada}
                                            onChange={(e) =>
                                                atualizar("almocoEntrada", e.target.value)
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="lab-almoco-saida">Volta do almoço</Label>
                                        <Input
                                            id="lab-almoco-saida"
                                            type="time"
                                            value={estado.almocoSaida}
                                            onChange={(e) =>
                                                atualizar("almocoSaida", e.target.value)
                                            }
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="lab-mult">Multiplicador</Label>
                                    <Select
                                        value={estado.multiplicador}
                                        onValueChange={(v) =>
                                            atualizar(
                                                "multiplicador",
                                                v as EstadoFormulario["multiplicador"],
                                            )
                                        }
                                    >
                                        <SelectTrigger id="lab-mult">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="1.0">×1.0 (normal)</SelectItem>
                                            <SelectItem value="1.5">×1.5 (50%)</SelectItem>
                                            <SelectItem value="2.0">×2.0 (dobro)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="lab-jornada">Jornada padrão (min)</Label>
                                    <Input
                                        id="lab-jornada"
                                        type="number"
                                        min={0}
                                        max={1440}
                                        value={estado.jornadaPadrao}
                                        onChange={(e) => atualizar("jornadaPadrao", e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Cascata */}
                        <div className="rounded-lg border bg-[var(--color-muted)] p-4 font-mono text-sm">
                            {resultado.tipo === "erro" ? (
                                <p className="flex items-start gap-2 text-[var(--color-destructive)]">
                                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span>{resultado.mensagem}</span>
                                </p>
                            ) : (
                                <div className="space-y-1.5">
                                    {resultado.passos.map((p, i) => (
                                        <div
                                            key={p.id}
                                            className="ajuda-anim-in flex items-baseline justify-between gap-2"
                                            style={{ animationDelay: `${i * 80}ms` }}
                                        >
                                            <span
                                                className={cn(
                                                    "text-xs sm:text-sm",
                                                    p.tom === "destaque" && "font-semibold",
                                                    p.tom === "multiplicacao" &&
                                                        "text-[var(--color-primary)]",
                                                )}
                                            >
                                                {p.rotulo}
                                                {p.detalhe && (
                                                    <span className="ml-2 text-[var(--color-muted-foreground)]">
                                                        {p.detalhe}
                                                    </span>
                                                )}
                                            </span>
                                            <span
                                                className={cn(
                                                    "tabular-nums",
                                                    p.tom === "destaque" && "font-semibold",
                                                    p.tom === "subtracao" &&
                                                        "text-[var(--color-muted-foreground)]",
                                                    p.tom === "multiplicacao" &&
                                                        "font-medium text-[var(--color-primary)]",
                                                )}
                                            >
                                                {p.valor}
                                            </span>
                                        </div>
                                    ))}
                                    <div
                                        className="ajuda-anim-in mt-2 border-t border-dashed pt-3"
                                        style={{
                                            animationDelay: `${resultado.passos.length * 80}ms`,
                                        }}
                                    >
                                        <div className="flex items-baseline justify-between gap-2">
                                            <span className="text-xs font-medium uppercase tracking-wide sm:text-sm">
                                                Saldo do dia
                                            </span>
                                            <span
                                                className={cn(
                                                    "text-xl font-bold tabular-nums sm:text-2xl",
                                                    resultado.saldoDiaMin > 0 &&
                                                        "text-[var(--color-success)]",
                                                    resultado.saldoDiaMin < 0 &&
                                                        "text-[var(--color-destructive)]",
                                                )}
                                            >
                                                {formatarSaldo(resultado.saldoDiaMin)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <p className="text-xs text-[var(--color-muted-foreground)]">
                        Os valores aqui são apenas para aprendizado — nada é salvo no seu banco de
                        horas. A fórmula usada é a mesma de{" "}
                        <code className="rounded bg-[var(--color-muted)] px-1 py-0.5">
                            src/lib/calculo.ts
                        </code>
                        .
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
