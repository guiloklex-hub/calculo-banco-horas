"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { alterarConfiguracoesAction } from "@/app/actions/configuracoes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
    jornadaPadraoMin: number;
    fusoHorario: string;
}

export function ConfiguracoesForm({ jornadaPadraoMin, fusoHorario }: Props) {
    const router = useRouter();
    const [jornada, setJornada] = useState<number | "">(jornadaPadraoMin);
    const [fuso, setFuso] = useState(fusoHorario);
    const [carregando, setCarregando] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        setCarregando(true);
        const r = await alterarConfiguracoesAction({
            jornadaPadraoMin: Number(jornada) || 0,
            fusoHorario: fuso,
        });
        setCarregando(false);
        if (!r.sucesso) {
            toast.error(r.mensagem ?? "Erro.");
            return;
        }
        toast.success("Configurações salvas.");
        router.refresh();
    }

    return (
        <form onSubmit={enviar} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="jornada">Jornada padrão diária (minutos)</Label>
                <Input
                    id="jornada"
                    type="number"
                    min={0}
                    max={1440}
                    step={5}
                    value={jornada}
                    onChange={(e) =>
                        setJornada(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                />
                <p className="text-xs text-[var(--color-muted-foreground)]">
                    {((Number(jornada) || 0) / 60).toFixed(1)} horas — afeta apenas registros novos.
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="fuso">Fuso horário</Label>
                <Input
                    id="fuso"
                    type="text"
                    value={fuso}
                    onChange={(e) => setFuso(e.target.value)}
                    required
                    maxLength={64}
                />
                <p className="text-xs text-[var(--color-muted-foreground)]">
                    Default: America/Sao_Paulo.
                </p>
            </div>

            <Button type="submit" disabled={carregando}>
                {carregando ? "Salvando…" : "Salvar"}
            </Button>
        </form>
    );
}
