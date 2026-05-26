"use client";

import { Copy, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { type PrefillRegistro, type RegistroExistente, RegistroForm } from "./registro-form";

interface Props {
    jornadaPadraoMin: number;
    inicial?: RegistroExistente;
    prefill?: PrefillRegistro;
    label?: string;
    variant?: "default" | "outline" | "ghost";
    /** "editar" = ícone lápis. "duplicar" = ícone cópia. */
    iconKind?: "editar" | "duplicar";
}

export function RegistroDialog({
    jornadaPadraoMin,
    inicial,
    prefill,
    label,
    variant = "default",
    iconKind = "editar",
}: Props) {
    const [aberto, setAberto] = useState(false);
    const apenasIcone = label === "";
    const Icone = iconKind === "duplicar" ? Copy : Pencil;
    const aria = iconKind === "duplicar" ? "Duplicar registro" : "Editar registro";
    return (
        <Dialog open={aberto} onOpenChange={setAberto}>
            <DialogTrigger asChild>
                <Button
                    variant={variant}
                    size={apenasIcone ? "icon" : "default"}
                    aria-label={apenasIcone ? aria : undefined}
                >
                    {apenasIcone ? (
                        <Icone className="h-4 w-4" />
                    ) : (
                        <>
                            <Plus className="mr-1 h-4 w-4" />
                            {label ?? "Novo registro"}
                        </>
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {inicial
                            ? "Editar registro"
                            : prefill
                              ? "Duplicar registro"
                              : "Novo registro"}
                    </DialogTitle>
                    <DialogDescription>
                        Todos os horários em formato HH:MM. Valores ficam armazenados em minutos.
                    </DialogDescription>
                </DialogHeader>
                <RegistroForm
                    jornadaPadraoMin={jornadaPadraoMin}
                    inicial={inicial}
                    prefill={prefill}
                    onSucesso={() => setAberto(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
