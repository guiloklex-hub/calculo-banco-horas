"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        if (typeof window !== "undefined") {
            console.error(error);
        }
    }, [error]);

    return (
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="text-2xl font-semibold">Algo deu errado</h1>
            <p className="text-[var(--color-muted-foreground)] max-w-md">
                Um erro inesperado aconteceu. Você pode tentar novamente — os dados estão salvos.
            </p>
            <Button onClick={() => reset()}>Tentar de novo</Button>
        </div>
    );
}
