"use client";

import { useState } from "react";
import { toast } from "sonner";
import { alterarSenhaAction } from "@/app/actions/configuracoes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SenhaForm() {
    const [senhaAtual, setSenhaAtual] = useState("");
    const [novaSenha, setNovaSenha] = useState("");
    const [confirmar, setConfirmar] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        setCarregando(true);
        const r = await alterarSenhaAction({ senhaAtual, novaSenha, confirmar });
        setCarregando(false);
        if (!r.sucesso) {
            toast.error(r.mensagem ?? "Erro.");
            return;
        }
        toast.success("Senha alterada.");
        setSenhaAtual("");
        setNovaSenha("");
        setConfirmar("");
    }

    return (
        <form onSubmit={enviar} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="atual">Senha atual</Label>
                <Input
                    id="atual"
                    type="password"
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    autoComplete="current-password"
                    required
                    maxLength={200}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="nova">Nova senha</Label>
                <Input
                    id="nova"
                    type="password"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    maxLength={200}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="confirmar">Confirmar nova senha</Label>
                <Input
                    id="confirmar"
                    type="password"
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    maxLength={200}
                />
            </div>
            <Button type="submit" disabled={carregando}>
                {carregando ? "Atualizando…" : "Alterar senha"}
            </Button>
        </form>
    );
}
