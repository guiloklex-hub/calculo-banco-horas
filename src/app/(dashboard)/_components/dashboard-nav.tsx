"use client";

import { Clock, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "@/app/(dashboard)/_components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LINKS = [
    { href: "/", label: "Dashboard" },
    { href: "/historico", label: "Histórico" },
    { href: "/configuracoes", label: "Configurações" },
    { href: "/ajuda", label: "Ajuda" },
] as const;

export function DashboardNav() {
    const pathname = usePathname();
    const [aberto, setAberto] = useState(false);

    return (
        <>
            {/* Mobile: hamburguer + Sheet drawer */}
            <div className="flex items-center gap-1 sm:hidden">
                <ThemeToggle />
                <LogoutButton />
                <Sheet open={aberto} onOpenChange={setAberto}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Abrir menu">
                            <Menu className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left">
                        <SheetHeader>
                            <SheetTitle className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-[var(--color-primary)]" />
                                Banco de Horas
                            </SheetTitle>
                        </SheetHeader>
                        <nav className="mt-4 flex flex-col gap-1">
                            {LINKS.map((link) => (
                                <SheetClose asChild key={link.href}>
                                    <Link
                                        href={link.href}
                                        className={cn(
                                            "rounded-md px-3 py-3 text-base font-medium",
                                            pathname === link.href
                                                ? "bg-[var(--color-accent)] text-[var(--color-accent-foreground)]"
                                                : "hover:bg-[var(--color-accent)]",
                                        )}
                                    >
                                        {link.label}
                                    </Link>
                                </SheetClose>
                            ))}
                        </nav>
                    </SheetContent>
                </Sheet>
            </div>

            {/* Desktop: nav inline */}
            <nav className="hidden items-center gap-1 sm:flex">
                {LINKS.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        className={cn(
                            "rounded-md px-3 py-2 text-sm font-medium",
                            pathname === link.href
                                ? "bg-[var(--color-accent)] text-[var(--color-accent-foreground)]"
                                : "hover:bg-[var(--color-accent)]",
                        )}
                    >
                        {link.label}
                    </Link>
                ))}
                <ThemeToggle />
                <LogoutButton />
            </nav>
        </>
    );
}
