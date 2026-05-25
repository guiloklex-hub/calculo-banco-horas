import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
    return (
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="text-3xl font-bold">404</h1>
            <p className="text-[var(--color-muted-foreground)]">Página não encontrada.</p>
            <Button asChild>
                <Link href="/">Voltar para o início</Link>
            </Button>
        </div>
    );
}
