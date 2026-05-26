"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
    termo: string;
    definicao: string;
}

export function TermoTecnico({ termo, definicao }: Props) {
    const [aberto, setAberto] = useState(false);
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        if (!aberto) return;
        function onDocClick(e: MouseEvent) {
            if (!ref.current) return;
            if (!ref.current.contains(e.target as Node)) {
                setAberto(false);
            }
        }
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") setAberto(false);
        }
        document.addEventListener("mousedown", onDocClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDocClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [aberto]);

    return (
        <span ref={ref} className="relative inline-block">
            <button
                type="button"
                onClick={() => setAberto((v) => !v)}
                className="cursor-help border-b border-dotted border-[var(--color-muted-foreground)] text-[var(--color-primary)] underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                aria-expanded={aberto}
                aria-label={`Explicação de ${termo}`}
            >
                {termo}
            </button>
            {aberto && (
                <span
                    role="tooltip"
                    className="ajuda-anim-in absolute left-0 top-full z-30 mt-1 w-64 rounded-md border bg-[var(--color-card)] p-3 text-xs text-[var(--color-card-foreground)] shadow-md"
                >
                    {definicao}
                </span>
            )}
        </span>
    );
}
