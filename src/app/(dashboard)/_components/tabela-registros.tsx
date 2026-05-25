"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { excluirRegistroAction } from "@/app/actions/registros";
import { Button } from "@/components/ui/button";
import { diaDaSemana, formatarDataBR, formatarDuracao, formatarSaldo } from "@/lib/format";
import { minParaHora } from "@/lib/time";
import { RegistroDialog } from "./registro-dialog";
import type { RegistroExistente } from "./registro-form";

interface Linha {
    id: string;
    data: string;
    entradaMin: number;
    saidaMin: number;
    tipoAlmoco: "FIXO" | "DINAMICO" | "SEM_ALMOCO";
    almocoDuracaoMin: number | null;
    almocoEntradaMin: number | null;
    almocoSaidaMin: number | null;
    isFeriadoOuFds: boolean;
    multiplicador: number;
    jornadaPadraoDiaMin: number;
    trabalhadoMin: number;
    saldoDiaMin: number;
    tags: string | null;
    notas: string | null;
}

interface Props {
    linhas: Linha[];
    jornadaPadraoMin: number;
}

export function TabelaRegistros({ linhas, jornadaPadraoMin }: Props) {
    const router = useRouter();
    const [excluindo, setExcluindo] = useState<string | null>(null);

    async function excluir(id: string) {
        if (!confirm("Excluir este registro? O ledger será recalculado.")) return;
        setExcluindo(id);
        const r = await excluirRegistroAction(id);
        setExcluindo(null);
        if (!r.sucesso) {
            toast.error(r.mensagem ?? "Erro.");
            return;
        }
        toast.success("Registro excluído.");
        router.refresh();
    }

    if (linhas.length === 0) {
        return (
            <p className="text-sm text-[var(--color-muted-foreground)]">
                Nenhum registro ainda. Use o botão acima para criar o primeiro.
            </p>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b text-left text-[var(--color-muted-foreground)]">
                        <th className="px-2 py-2 font-medium">Data</th>
                        <th className="px-2 py-2 font-medium">Entrada</th>
                        <th className="px-2 py-2 font-medium">Saída</th>
                        <th className="px-2 py-2 font-medium">Almoço</th>
                        <th className="px-2 py-2 font-medium">Trabalhado</th>
                        <th className="px-2 py-2 font-medium">Saldo</th>
                        <th className="px-2 py-2 font-medium" />
                    </tr>
                </thead>
                <tbody>
                    {linhas.map((l) => {
                        const inicial: RegistroExistente = {
                            id: l.id,
                            data: l.data,
                            entradaMin: l.entradaMin,
                            saidaMin: l.saidaMin,
                            tipoAlmoco: l.tipoAlmoco,
                            almocoDuracaoMin: l.almocoDuracaoMin,
                            almocoEntradaMin: l.almocoEntradaMin,
                            almocoSaidaMin: l.almocoSaidaMin,
                            isFeriadoOuFds: l.isFeriadoOuFds,
                            multiplicador: l.multiplicador,
                            jornadaPadraoDiaMin: l.jornadaPadraoDiaMin,
                            tags: l.tags,
                            notas: l.notas,
                        };
                        const almocoMin =
                            l.tipoAlmoco === "FIXO"
                                ? (l.almocoDuracaoMin ?? 0)
                                : l.tipoAlmoco === "DINAMICO" &&
                                    l.almocoEntradaMin !== null &&
                                    l.almocoSaidaMin !== null
                                  ? l.almocoSaidaMin - l.almocoEntradaMin
                                  : 0;
                        const saldoClass =
                            l.saldoDiaMin >= 0
                                ? "text-[var(--color-success)]"
                                : "text-[var(--color-destructive)]";
                        return (
                            <tr
                                key={l.id}
                                className="border-b last:border-0 hover:bg-[var(--color-muted)]/50"
                            >
                                <td className="px-2 py-2">
                                    <div className="font-medium">{formatarDataBR(l.data)}</div>
                                    <div className="text-xs text-[var(--color-muted-foreground)]">
                                        {diaDaSemana(l.data)}
                                        {l.isFeriadoOuFds ? ` · ${l.multiplicador}×` : ""}
                                    </div>
                                </td>
                                <td className="px-2 py-2 tabular-nums">
                                    {minParaHora(l.entradaMin)}
                                </td>
                                <td className="px-2 py-2 tabular-nums">
                                    {minParaHora(l.saidaMin)}
                                </td>
                                <td className="px-2 py-2 tabular-nums">
                                    {l.tipoAlmoco === "SEM_ALMOCO"
                                        ? "—"
                                        : formatarDuracao(Math.max(0, almocoMin))}
                                </td>
                                <td className="px-2 py-2 tabular-nums">
                                    {formatarDuracao(Math.max(0, l.trabalhadoMin))}
                                </td>
                                <td className={`px-2 py-2 tabular-nums font-medium ${saldoClass}`}>
                                    {formatarSaldo(l.saldoDiaMin)}
                                </td>
                                <td className="px-2 py-2 flex items-center justify-end gap-1">
                                    <RegistroDialog
                                        jornadaPadraoMin={jornadaPadraoMin}
                                        inicial={inicial}
                                        label=""
                                        variant="ghost"
                                    />
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Excluir"
                                        disabled={excluindo === l.id}
                                        onClick={() => excluir(l.id)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
