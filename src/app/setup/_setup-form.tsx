"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SetupForm() {
    const router = useRouter();
    const [senha, setSenha] = useState("");
    const [confirmar, setConfirmar] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        if (senha.length < 8) {
            toast.error("A senha precisa ter pelo menos 8 caracteres.");
            return;
        }
        if (senha !== confirmar) {
            toast.error("As senhas não conferem.");
            return;
        }

        setCarregando(true);
        try {
            const res = await fetch("/api/auth/setup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ senha, confirmar }),
            });
            const body = await res.json();
            if (!res.ok) {
                toast.error(body.mensagem ?? "Erro.");
                return;
            }
            toast.success("Pronto! Bem-vindo.");
            router.push("/");
            router.refresh();
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Card className="w-full max-w-md">
            <CardHeader>
                <CardTitle>Bem-vindo</CardTitle>
                <CardDescription>
                    Defina a senha de acesso. Ela é gravada como hash bcrypt local e nunca sai deste
                    computador.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={enviar} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="senha">Senha (mínimo 8 caracteres)</Label>
                        <Input
                            id="senha"
                            type="password"
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                            autoComplete="new-password"
                            required
                            minLength={8}
                            maxLength={200}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="confirmar">Confirmar senha</Label>
                        <Input
                            id="confirmar"
                            type="password"
                            value={confirmar}
                            onChange={(e) => setConfirmar(e.target.value)}
                            autoComplete="new-password"
                            required
                            minLength={8}
                            maxLength={200}
                        />
                    </div>
                    <Button type="submit" disabled={carregando} className="w-full">
                        {carregando ? "Configurando…" : "Definir senha e entrar"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
