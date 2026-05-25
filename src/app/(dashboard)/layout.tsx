import { Clock } from "lucide-react";
import Link from "next/link";
import { DashboardNav } from "@/app/(dashboard)/_components/dashboard-nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-dvh flex-col">
            <header className="sticky top-0 z-40 border-b bg-[var(--color-card)] backdrop-blur supports-[backdrop-filter]:bg-[var(--color-card)]/85">
                <div className="container mx-auto flex h-14 items-center justify-between gap-2 px-4 sm:px-6">
                    <Link
                        href="/"
                        className="flex items-center gap-2 font-semibold whitespace-nowrap"
                        aria-label="Banco de Horas — início"
                    >
                        <Clock className="h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                        <span className="hidden text-sm sm:inline sm:text-base">
                            Banco de Horas
                        </span>
                    </Link>
                    <DashboardNav />
                </div>
            </header>
            <main className="container mx-auto flex-1 px-4 py-6 sm:px-6">{children}</main>
            <footer className="border-t py-4 text-center text-xs text-[var(--color-muted-foreground)]">
                Banco de Horas — projeto open-source.
            </footer>
        </div>
    );
}
