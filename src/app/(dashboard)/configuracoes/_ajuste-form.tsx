"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { criarAjusteManualAction } from "@/app/actions/ajustes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AjusteForm() {
    const router = useRouter();
    const [deltaMin, setDeltaMin] = useState<number>(0);
    const [descricao, setDescricao] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        if (!descricao.trim()) {
            toast.error("Descrição é obrigatória.");
            return;
        }
        setCarregando(true);
        const r = await criarAjusteManualAction({ deltaMin, descricao: descricao.trim() });
        setCarregando(false);
        if (!r.sucesso) {
            toast.error(r.mensagem ?? "Erro.");
            return;
        }
        toast.success("Ajuste registrado.");
        setDeltaMin(0);
        setDescricao("");
        router.refresh();
    }

    return (
        <form onSubmit={enviar} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="delta">Delta (minutos — positivo ou negativo)</Label>
                <Input
                    id="delta"
                    type="number"
                    value={deltaMin}
                    onChange={(e) => setDeltaMin(Number(e.target.value))}
                    required
                    min={-100000}
                    max={100000}
                />
                <p className="text-xs text-[var(--color-muted-foreground)]">
                    Equivale a {(deltaMin / 60).toFixed(2)} hora(s).
                </p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="desc">Descrição</Label>
                <Input
                    id="desc"
                    type="text"
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    required
                    maxLength={500}
                    placeholder="ex.: compensação acordada"
                />
            </div>
            <Button type="submit" disabled={carregando}>
                {carregando ? "Aplicando…" : "Aplicar ajuste"}
            </Button>
        </form>
    );
}
