import { Clock } from "lucide-react";
import Link from "next/link";
import { LogoutButton } from "@/app/(dashboard)/_components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-dvh flex-col">
            <header className="sticky top-0 z-40 border-b bg-[var(--color-card)] backdrop-blur supports-[backdrop-filter]:bg-[var(--color-card)]/85">
                <div className="container mx-auto flex h-14 items-center justify-between px-4">
                    <Link href="/" className="flex items-center gap-2 font-semibold">
                        <Clock className="h-5 w-5 text-[var(--color-primary)]" />
                        <span>Banco de Horas</span>
                    </Link>
                    <nav className="flex items-center gap-1">
                        <Link
                            href="/"
                            className="rounded-md px-3 py-2 text-sm font-medium hover:bg-[var(--color-accent)]"
                        >
                            Dashboard
                        </Link>
                        <Link
                            href="/historico"
                            className="rounded-md px-3 py-2 text-sm font-medium hover:bg-[var(--color-accent)]"
                        >
                            Histórico
                        </Link>
                        <Link
                            href="/configuracoes"
                            className="rounded-md px-3 py-2 text-sm font-medium hover:bg-[var(--color-accent)]"
                        >
                            Configurações
                        </Link>
                        <ThemeToggle />
                        <LogoutButton />
                    </nav>
                </div>
            </header>
            <main className="container mx-auto flex-1 px-4 py-6">{children}</main>
            <footer className="border-t py-4 text-center text-xs text-[var(--color-muted-foreground)]">
                Banco de Horas — projeto open-source.
            </footer>
        </div>
    );
}
