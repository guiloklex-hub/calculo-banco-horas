"use client";

import { Compass, LifeBuoy, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
    onIniciarTour: () => void;
    onFocarBusca: () => void;
}

export function HeroAjuda({ onIniciarTour, onFocarBusca }: Props) {
    return (
        <div className="ajuda-hero-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-lg sm:p-8">
            <div className="relative z-10 max-w-2xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/85">
                    <LifeBuoy className="h-4 w-4" />
                    Centro de Ajuda
                </div>
                <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
                    Aprenda fazendo. Domine seu banco de horas em minutos.
                </h1>
                <p className="text-sm text-white/90 sm:text-base">
                    Tour guiado, laboratório ao vivo da fórmula, glossário e respostas para tudo que
                    você precisa.
                </p>
                <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                    <Button
                        onClick={onIniciarTour}
                        className="w-full bg-white text-[var(--color-primary)] hover:bg-white/90 sm:w-auto"
                    >
                        <Compass className="h-4 w-4" />
                        Iniciar tour guiado
                    </Button>
                    <Button
                        onClick={onFocarBusca}
                        variant="outline"
                        className="w-full border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white sm:w-auto"
                    >
                        <Search className="h-4 w-4" />
                        Buscar (Ctrl + K)
                    </Button>
                </div>
            </div>
            {/* Ornamento decorativo — círculos esfumaçados. */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -right-4 h-32 w-32 rounded-full bg-white/15 blur-xl"
            />
        </div>
    );
}
