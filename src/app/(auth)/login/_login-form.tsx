"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
    const router = useRouter();
    const [senha, setSenha] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        setCarregando(true);
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ senha }),
            });
            const body = await res.json();
            if (!res.ok) {
                toast.error(body.mensagem ?? "Erro.");
                return;
            }
            router.push("/");
            router.refresh();
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Card className="w-full max-w-md">
            <CardHeader>
                <CardTitle>Banco de Horas</CardTitle>
                <CardDescription>Entre com sua senha de acesso.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={enviar} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="senha">Senha</Label>
                        <Input
                            id="senha"
                            type="password"
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                            autoComplete="current-password"
                            required
                            autoFocus
                            maxLength={200}
                        />
                    </div>
                    <Button type="submit" disabled={carregando} className="w-full">
                        {carregando ? "Entrando…" : "Entrar"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
