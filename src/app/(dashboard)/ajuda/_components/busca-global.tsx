"use client";

import { Search, X } from "lucide-react";
import { type RefObject, useEffect } from "react";

interface Props {
    valor: string;
    onChange: (v: string) => void;
    inputRef: RefObject<HTMLInputElement | null>;
}

export function BuscaGlobal({ valor, onChange, inputRef }: Props) {
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                inputRef.current?.focus();
                inputRef.current?.select();
            }
        }
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [inputRef]);

    return (
        <div className="sticky top-14 z-20 -mx-4 border-b bg-[var(--color-background)]/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-[var(--color-background)]/80 sm:-mx-6 sm:px-6">
            <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
                <input
                    ref={inputRef}
                    type="search"
                    value={valor}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Buscar tópico, função ou termo…"
                    aria-label="Buscar na ajuda"
                    className="flex h-11 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-input)] py-2 pl-9 pr-20 text-base placeholder:text-[var(--color-muted-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-1 sm:h-10 sm:text-sm"
                />
                <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">
                    {valor ? (
                        <button
                            type="button"
                            onClick={() => onChange("")}
                            className="pointer-events-auto rounded-md p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                            aria-label="Limpar busca"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    ) : (
                        <kbd className="hidden rounded border bg-[var(--color-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-muted-foreground)] sm:inline">
                            Ctrl K
                        </kbd>
                    )}
                </div>
            </div>
        </div>
    );
}
