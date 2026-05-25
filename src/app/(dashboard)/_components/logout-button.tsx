"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
    const router = useRouter();

    async function sair() {
        await fetch("/api/auth/logout", { method: "POST" });
        if (typeof window !== "undefined" && "caches" in window) {
            const chaves = await caches.keys();
            await Promise.all(chaves.map((k) => caches.delete(k)));
        }
        router.push("/login");
        router.refresh();
    }

    return (
        <Button variant="ghost" size="icon" aria-label="Sair" onClick={sair}>
            <LogOut className="h-4 w-4" />
        </Button>
    );
}
