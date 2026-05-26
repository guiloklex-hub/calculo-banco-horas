"use client";

import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    KeyRound,
    Target,
    TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PASSOS } from "./conteudo";

const ICONES_PASSO = [KeyRound, Target, Clock, TrendingUp, Download] as const;

export function TourGuiado() {
    const [indice, setIndice] = useState(0);
    const passo = PASSOS[indice];
    if (!passo) return null;
    const Icone = ICONES_PASSO[indice] ?? Clock;
    const total = PASSOS.length;
    const ehUltimo = indice === total - 1;
    const ehPrimeiro = indice === 0;

    return (
        <div className="space-y-5">
            {/* Progress dots — cada botão já é navegável e anuncia seu próprio passo. */}
            <div className="flex items-center justify-center gap-2">
                {PASSOS.map((p, i) => (
                    <button
                        key={p.titulo}
                        type="button"
                        onClick={() => setIndice(i)}
                        className={cn(
                            "h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
                            i === indice
                                ? "w-8 bg-[var(--color-primary)]"
                                : "w-2.5 bg-[var(--color-border)] hover:bg-[var(--color-muted-foreground)]/40",
                        )}
                        aria-label={`Ir para passo ${i + 1}: ${p.titulo}`}
                        aria-current={i === indice ? "step" : undefined}
                    />
                ))}
            </div>

            <Card key={indice} className="ajuda-anim-in overflow-hidden">
                <div className="ajuda-hero-gradient h-1 w-full" />
                <CardContent className="space-y-4 p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent)] text-[var(--color-primary)]">
                            <Icone className="h-6 w-6" />
                        </span>
                        <div className="flex-1">
                            <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted-foreground)]">
                                Passo {indice + 1} de {total}
                            </p>
                            <h3 className="mt-0.5 text-xl font-semibold leading-tight sm:text-2xl">
                                {passo.titulo}
                            </h3>
                        </div>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--color-foreground)] sm:text-base">
                        {passo.descricao}
                    </p>
                    {passo.dica && (
                        <div className="rounded-md border-l-4 border-[var(--color-primary)] bg-[var(--color-accent)]/50 p-3 text-sm">
                            <span className="font-medium">Dica:</span> {passo.dica}
                        </div>
                    )}
                    {passo.ondeFica && (
                        <p className="text-sm text-[var(--color-muted-foreground)]">
                            Onde fica:{" "}
                            <Link
                                href={passo.ondeFica.href}
                                className="text-[var(--color-primary)] underline-offset-2 hover:underline"
                            >
                                {passo.ondeFica.rotulo}
                            </Link>
                        </p>
                    )}
                </CardContent>
            </Card>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <Button
                    variant="outline"
                    onClick={() => setIndice((v) => Math.max(0, v - 1))}
                    disabled={ehPrimeiro}
                    className="w-full sm:w-auto"
                >
                    <ChevronLeft className="h-4 w-4" /> Anterior
                </Button>
                {ehUltimo ? (
                    <Button onClick={() => setIndice(0)} className="w-full sm:w-auto">
                        Recomeçar tour
                    </Button>
                ) : (
                    <Button
                        onClick={() => setIndice((v) => Math.min(total - 1, v + 1))}
                        className="w-full sm:w-auto"
                    >
                        Próximo <ChevronRight className="h-4 w-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}
