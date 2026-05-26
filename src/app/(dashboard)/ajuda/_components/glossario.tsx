"use client";

import { BookMarked, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { GLOSSARIO } from "./conteudo";

interface Props {
    busca: string;
    /** Permite que um termo seja aberto programaticamente (ex.: vindo de outra tab). */
    idAberto: string | null;
    onConsumirAbertura: () => void;
}

function combina(item: { tags: string[]; termo: string }, busca: string) {
    if (!busca) return true;
    const q = busca.toLowerCase().trim();
    if (!q) return true;
    if (item.termo.toLowerCase().includes(q)) return true;
    return item.tags.some((t) => t.toLowerCase().includes(q));
}

export function Glossario({ busca, idAberto, onConsumirAbertura }: Props) {
    const [selecionado, setSelecionado] = useState<string | null>(null);

    useEffect(() => {
        if (idAberto) {
            setSelecionado(idAberto);
            const el = document.getElementById(`glossario-detalhe`);
            if (el) {
                el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            onConsumirAbertura();
        }
    }, [idAberto, onConsumirAbertura]);

    const termoSelecionado = selecionado ? GLOSSARIO.find((g) => g.id === selecionado) : null;

    const algumMatch = busca ? GLOSSARIO.some((g) => combina(g, busca)) : true;

    return (
        <div className="space-y-4">
            <div className="flex items-start gap-2 text-sm text-[var(--color-muted-foreground)]">
                <BookMarked className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                    Clique em qualquer termo para ver a definição completa. Termos com{" "}
                    <span className="border-b border-dotted">linha pontilhada</span> pelo app também
                    abrem aqui.
                </p>
            </div>

            <div className="flex flex-wrap gap-2">
                {GLOSSARIO.map((item, i) => {
                    const ativo = selecionado === item.id;
                    const oculto = busca && !combina(item, busca);
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelecionado(item.id)}
                            className={cn(
                                "ajuda-anim-in rounded-full border px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
                                ativo
                                    ? "border-transparent bg-[var(--color-primary)] text-[var(--color-primary-foreground)]"
                                    : "border-[var(--color-border)] bg-[var(--color-accent)]/40 text-[var(--color-foreground)] hover:bg-[var(--color-accent)]",
                                oculto && "scale-95 opacity-30",
                            )}
                            style={{ animationDelay: `${i * 25}ms` }}
                        >
                            {item.termo}
                        </button>
                    );
                })}
            </div>

            {busca && !algumMatch && (
                <p className="rounded-md border border-dashed bg-[var(--color-muted)] p-4 text-center text-sm text-[var(--color-muted-foreground)]">
                    Nenhum termo combina com “{busca}”.
                </p>
            )}

            {termoSelecionado && (
                <Card id="glossario-detalhe" className="ajuda-anim-in">
                    <CardContent className="space-y-3 p-5">
                        <div className="flex items-start justify-between gap-3">
                            <h3 className="text-lg font-semibold leading-tight">
                                {termoSelecionado.termo}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setSelecionado(null)}
                                className="rounded-md p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                                aria-label="Fechar definição"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <p className="text-sm leading-relaxed">{termoSelecionado.definicao}</p>
                        {termoSelecionado.exemplo && (
                            <div className="rounded-md bg-[var(--color-muted)] p-3 text-sm">
                                <span className="font-medium">Exemplo: </span>
                                <span className="font-mono">{termoSelecionado.exemplo}</span>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
