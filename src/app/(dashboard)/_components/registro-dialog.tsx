"use client";

import { Pencil, Plus } from "lucide-react";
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
import { type RegistroExistente, RegistroForm } from "./registro-form";

interface Props {
    jornadaPadraoMin: number;
    inicial?: RegistroExistente;
    label?: string;
    variant?: "default" | "outline" | "ghost";
}

export function RegistroDialog({ jornadaPadraoMin, inicial, label, variant = "default" }: Props) {
    const [aberto, setAberto] = useState(false);
    const apenasIcone = label === "";
    return (
        <Dialog open={aberto} onOpenChange={setAberto}>
            <DialogTrigger asChild>
                <Button
                    variant={variant}
                    size={apenasIcone ? "icon" : "default"}
                    aria-label={apenasIcone ? "Editar registro" : undefined}
                >
                    {apenasIcone ? (
                        <Pencil className="h-4 w-4" />
                    ) : (
                        <>
                            <Plus className="mr-1 h-4 w-4" />
                            {label ?? "Novo registro"}
                        </>
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{inicial ? "Editar registro" : "Novo registro"}</DialogTitle>
                    <DialogDescription>
                        Todos os horários em formato HH:MM. Valores ficam armazenados em minutos.
                    </DialogDescription>
                </DialogHeader>
                <RegistroForm
                    jornadaPadraoMin={jornadaPadraoMin}
                    inicial={inicial}
                    onSucesso={() => setAberto(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
