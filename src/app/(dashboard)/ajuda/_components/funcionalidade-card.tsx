"use client";

import {
    ChevronDown,
    Clock,
    Coffee,
    Download,
    FileSpreadsheet,
    History,
    KeyRound,
    PenSquare,
    RefreshCw,
    ScrollText,
    ShieldCheck,
    Sigma,
    Sparkles,
    Target,
    TrendingUp,
    Upload,
    Zap,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ItemFuncionalidade } from "./conteudo";

const ICONES = {
    Clock,
    Coffee,
    Zap,
    Target,
    Sigma,
    ScrollText,
    RefreshCw,
    PenSquare,
    Download,
    Upload,
    FileSpreadsheet,
    History,
    ShieldCheck,
    KeyRound,
    Sparkles,
    TrendingUp,
} as const;

interface Props {
    item: ItemFuncionalidade;
    /** Quando a busca está ativa e este card não combina, ele é esmaecido. */
    esmaecido?: boolean;
    /** Função para "ir até" o glossário ao clicar num relacionado. */
    onIrParaGlossario?: (id: string) => void;
}

export function FuncionalidadeCard({ item, esmaecido, onIrParaGlossario }: Props) {
    const [aberto, setAberto] = useState(false);
    const Icone = ICONES[item.icone];

    return (
        <Card
            className={cn(
                "flex flex-col overflow-hidden transition-all duration-300",
                esmaecido && "scale-[0.98] opacity-30",
            )}
        >
            <button
                type="button"
                onClick={() => setAberto((v) => !v)}
                className="flex w-full items-start gap-3 p-5 text-left transition-colors hover:bg-[var(--color-accent)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                aria-expanded={aberto}
            >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] text-[var(--color-primary)]">
                    <Icone className="h-5 w-5" />
                </span>
                <span className="flex-1">
                    <span className="block font-semibold leading-tight">{item.titulo}</span>
                    <span className="mt-1 block text-sm text-[var(--color-muted-foreground)]">
                        {item.descricaoCurta}
                    </span>
                </span>
                <ChevronDown
                    className={cn(
                        "mt-1 h-5 w-5 shrink-0 text-[var(--color-muted-foreground)] transition-transform duration-300",
                        aberto && "rotate-180",
                    )}
                />
            </button>
            <div className="ajuda-collapse" data-open={aberto}>
                <div className="ajuda-collapse-inner">
                    <div className="space-y-3 border-t px-5 pb-5 pt-4 text-sm">
                        <p className="leading-relaxed">{item.descricaoLonga}</p>
                        {item.ondeFica && (
                            <p className="text-[var(--color-muted-foreground)]">
                                <span className="font-medium text-[var(--color-foreground)]">
                                    Onde fica:
                                </span>{" "}
                                <Link
                                    href={item.ondeFica.href}
                                    className="text-[var(--color-primary)] underline-offset-2 hover:underline"
                                >
                                    {item.ondeFica.rotulo}
                                </Link>
                            </p>
                        )}
                        {item.relacionados.length > 0 && onIrParaGlossario && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {item.relacionados.map((id) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => onIrParaGlossario(id)}
                                        className="rounded-full bg-[var(--color-accent)] px-2.5 py-0.5 text-xs text-[var(--color-accent-foreground)] transition-colors hover:opacity-80"
                                    >
                                        {id}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
}
