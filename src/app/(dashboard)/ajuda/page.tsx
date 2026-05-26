import type { Metadata } from "next";
import { AjudaCliente } from "./_components/ajuda-cliente";

export const metadata: Metadata = {
    title: "Ajuda — Banco de Horas",
    description:
        "Centro de Ajuda interativo: tour guiado, laboratório de cálculo ao vivo, glossário e perguntas frequentes.",
};

export default function AjudaPage() {
    return <AjudaCliente />;
}
