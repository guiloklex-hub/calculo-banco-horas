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
    const [deltaAbs, setDeltaAbs] = useState<number | "">(0);
    const [tipoAjuste, setTipoAjuste] = useState<"positivo" | "negativo">("positivo");
    const [descricao, setDescricao] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        if (!descricao.trim()) {
            toast.error("Descrição é obrigatória.");
            return;
        }

        const deltaValue = Number(deltaAbs) || 0;
        const finalDeltaMin = tipoAjuste === "positivo" ? deltaValue : -deltaValue;

        setCarregando(true);
        const r = await criarAjusteManualAction({
            deltaMin: finalDeltaMin,
            descricao: descricao.trim(),
        });
        setCarregando(false);
        if (!r.sucesso) {
            toast.error(r.mensagem ?? "Erro.");
            return;
        }
        toast.success("Ajuste registrado.");
        setDeltaAbs(0);
        setDescricao("");
        router.refresh();
    }

    return (
        <form onSubmit={enviar} className="space-y-4">
            <div className="space-y-2">
                <Label>Tipo de Ajuste</Label>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant={tipoAjuste === "positivo" ? "default" : "outline"}
                        onClick={() => setTipoAjuste("positivo")}
                        className="flex-1"
                    >
                        Positivo (+)
                    </Button>
                    <Button
                        type="button"
                        variant={tipoAjuste === "negativo" ? "default" : "outline"}
                        onClick={() => setTipoAjuste("negativo")}
                        className="flex-1"
                    >
                        Negativo (-)
                    </Button>
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="delta">Delta (em minutos)</Label>
                <Input
                    id="delta"
                    type="number"
                    value={deltaAbs}
                    onChange={(e) =>
                        setDeltaAbs(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    min={0}
                    max={100000}
                />
                <p className="text-xs text-[var(--color-muted-foreground)]">
                    Equivale a {((Number(deltaAbs) || 0) / 60).toFixed(2)} hora(s).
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
