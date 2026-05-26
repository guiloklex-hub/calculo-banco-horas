"use client";

import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { FAQ } from "./conteudo";

interface Props {
    busca: string;
}

function combina(item: { tags: string[]; pergunta: string; resposta: string }, busca: string) {
    if (!busca) return true;
    const q = busca.toLowerCase().trim();
    if (!q) return true;
    if (item.pergunta.toLowerCase().includes(q)) return true;
    if (item.resposta.toLowerCase().includes(q)) return true;
    return item.tags.some((t) => t.toLowerCase().includes(q));
}

export function Faq({ busca }: Props) {
    const [aberto, setAberto] = useState<string | null>(null);

    const algumMatch = busca ? FAQ.some((f) => combina(f, busca)) : true;

    return (
        <div className="space-y-3">
            {busca && !algumMatch && (
                <p className="rounded-md border border-dashed bg-[var(--color-muted)] p-4 text-center text-sm text-[var(--color-muted-foreground)]">
                    Nenhuma pergunta combina com “{busca}”.
                </p>
            )}
            {FAQ.map((item) => {
                const esmaecido = busca ? !combina(item, busca) : false;
                const ehAberto = aberto === item.id;
                return (
                    <Card
                        key={item.id}
                        className={cn(
                            "overflow-hidden transition-all duration-300",
                            esmaecido && "scale-[0.98] opacity-30",
                        )}
                    >
                        <button
                            type="button"
                            onClick={() => setAberto((v) => (v === item.id ? null : item.id))}
                            className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-[var(--color-accent)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] sm:p-5"
                            aria-expanded={ehAberto}
                        >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--color-accent)] text-[var(--color-primary)]">
                                <MessageCircleQuestion className="h-4 w-4" />
                            </span>
                            <span className="flex-1 font-medium leading-snug">{item.pergunta}</span>
                            <ChevronDown
                                className={cn(
                                    "mt-0.5 h-5 w-5 shrink-0 text-[var(--color-muted-foreground)] transition-transform duration-300",
                                    ehAberto && "rotate-180",
                                )}
                            />
                        </button>
                        <div className="ajuda-collapse" data-open={ehAberto}>
                            <div className="ajuda-collapse-inner">
                                <p className="border-t px-4 pb-4 pt-3 text-sm leading-relaxed text-[var(--color-foreground)] sm:px-5 sm:pb-5">
                                    {item.resposta}
                                </p>
                            </div>
                        </div>
                    </Card>
                );
            })}
        </div>
    );
}
