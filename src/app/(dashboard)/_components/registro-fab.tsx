"use client";

import { Zap } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { type PrefillRegistro, RegistroForm } from "./registro-form";

interface Props {
    jornadaPadraoMin: number;
}

/**
 * Botão flutuante (mobile) para registrar a jornada atual rapidamente.
 * Prefill: data=hoje, saída=agora (HH:MM), entrada=08:30 (padrão).
 * Em desktop renderiza no canto inferior direito também — não atrapalha.
 */
export function RegistroFab({ jornadaPadraoMin }: Props) {
    const [aberto, setAberto] = useState(false);

    function montarPrefill(): PrefillRegistro {
        const agora = new Date();
        const saidaMin = agora.getHours() * 60 + agora.getMinutes();
        const dataStr = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}-${String(agora.getDate()).padStart(2, "0")}`;
        return {
            data: dataStr,
            entradaMin: 8 * 60 + 30,
            // Garante saída != entrada (regra do calcularDuracaoBrutaMin).
            saidaMin: saidaMin === 8 * 60 + 30 ? saidaMin + 1 : saidaMin,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            almocoEntradaMin: null,
            almocoSaidaMin: null,
            isFeriadoOuFds: false,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: jornadaPadraoMin,
            tags: null,
            notas: null,
        };
    }

    return (
        <>
            <Button
                type="button"
                onClick={() => setAberto(true)}
                aria-label="Registrar jornada agora"
                title="Registrar jornada agora"
                size="icon"
                className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-40 h-14 w-14 rounded-full shadow-lg sm:h-12 sm:w-12"
            >
                <Zap className="h-6 w-6" />
            </Button>
            <Dialog open={aberto} onOpenChange={setAberto}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Registrar jornada de hoje</DialogTitle>
                        <DialogDescription>
                            Saída preenchida com o horário atual. Ajuste o que precisar.
                        </DialogDescription>
                    </DialogHeader>
                    {aberto && (
                        <RegistroForm
                            jornadaPadraoMin={jornadaPadraoMin}
                            prefill={montarPrefill()}
                            onSucesso={() => setAberto(false)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
