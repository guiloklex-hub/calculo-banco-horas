"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { criarRegistroAction, editarRegistroAction } from "@/app/actions/registros";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { minParaHora } from "@/lib/time";

export interface RegistroExistente {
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
    tags: string | null;
    notas: string | null;
}

export type PrefillRegistro = Omit<RegistroExistente, "id">;

interface Props {
    jornadaPadraoMin: number;
    inicial?: RegistroExistente;
    prefill?: PrefillRegistro;
    onSucesso?: () => void;
}

export function RegistroForm({ jornadaPadraoMin, inicial, prefill, onSucesso }: Props) {
    const router = useRouter();
    const base = inicial ?? prefill ?? null;
    const [data, setData] = useState(base?.data ?? new Date().toISOString().slice(0, 10));
    const [entradaHora, setEntradaHora] = useState(base ? minParaHora(base.entradaMin) : "08:30");
    const [saidaHora, setSaidaHora] = useState(base ? minParaHora(base.saidaMin) : "17:30");
    const [tipoAlmoco, setTipoAlmoco] = useState<"FIXO" | "DINAMICO" | "SEM_ALMOCO">(
        base?.tipoAlmoco ?? "FIXO",
    );
    const [almocoDuracaoMin, setAlmocoDuracaoMin] = useState<number | "">(
        base?.almocoDuracaoMin ?? 60,
    );
    const [almocoEntradaHora, setAlmocoEntradaHora] = useState(
        base?.almocoEntradaMin !== null && base?.almocoEntradaMin !== undefined
            ? minParaHora(base.almocoEntradaMin)
            : "12:00",
    );
    const [almocoSaidaHora, setAlmocoSaidaHora] = useState(
        base?.almocoSaidaMin !== null && base?.almocoSaidaMin !== undefined
            ? minParaHora(base.almocoSaidaMin)
            : "13:00",
    );
    const [isFeriadoOuFds, setIsFeriadoOuFds] = useState(base?.isFeriadoOuFds ?? false);
    const [multiplicador, setMultiplicador] = useState<number>(base?.multiplicador ?? 1.0);
    const [jornadaPadrao, setJornadaPadrao] = useState<number | "">(
        base?.jornadaPadraoDiaMin ?? jornadaPadraoMin,
    );
    const [tags, setTags] = useState(base?.tags ?? "");
    const [notas, setNotas] = useState(base?.notas ?? "");
    const [carregando, setCarregando] = useState(false);
    const [forcar, setForcar] = useState(false);

    async function enviar(e: React.FormEvent) {
        e.preventDefault();
        setCarregando(true);
        try {
            const payload = {
                data,
                entradaHora,
                saidaHora,
                tipoAlmoco,
                almocoDuracaoMin: tipoAlmoco === "FIXO" ? Number(almocoDuracaoMin) || 0 : null,
                almocoEntradaHora: tipoAlmoco === "DINAMICO" ? almocoEntradaHora : null,
                almocoSaidaHora: tipoAlmoco === "DINAMICO" ? almocoSaidaHora : null,
                isFeriadoOuFds,
                multiplicador,
                jornadaPadraoDiaMin: Number(jornadaPadrao) || 0,
                tags: tags.trim() || null,
                notas: notas.trim() || null,
                forcar,
            };
            const r = inicial
                ? await editarRegistroAction(inicial.id, payload)
                : await criarRegistroAction(payload);
            if (!r.sucesso) {
                if (r.confirmacao === "JORNADA_LONGA") {
                    setForcar(true);
                    toast.warning(
                        "Jornada acima de 20h. Marque novamente para confirmar e enviar.",
                    );
                    return;
                }
                toast.error(r.mensagem ?? "Erro ao salvar.");
                return;
            }
            toast.success(inicial ? "Registro atualizado." : "Registro criado.");
            onSucesso?.();
            router.refresh();
        } finally {
            setCarregando(false);
        }
    }

    return (
        <form onSubmit={enviar} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="data">Data</Label>
                    <Input
                        id="data"
                        type="date"
                        value={data}
                        onChange={(e) => setData(e.target.value)}
                        required
                        disabled={!!inicial}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="jornada">Jornada padrão (min)</Label>
                    <Input
                        id="jornada"
                        type="number"
                        min={0}
                        max={1440}
                        step={5}
                        value={jornadaPadrao}
                        onChange={(e) =>
                            setJornadaPadrao(e.target.value === "" ? "" : Number(e.target.value))
                        }
                        required
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                    <Label htmlFor="entrada">Entrada</Label>
                    <Input
                        id="entrada"
                        type="time"
                        value={entradaHora}
                        onChange={(e) => setEntradaHora(e.target.value)}
                        required
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="saida">Saída</Label>
                    <Input
                        id="saida"
                        type="time"
                        value={saidaHora}
                        onChange={(e) => setSaidaHora(e.target.value)}
                        required
                    />
                </div>
            </div>

            <div className="space-y-2">
                <Label>Almoço</Label>
                <Select
                    value={tipoAlmoco}
                    onValueChange={(v) => setTipoAlmoco(v as "FIXO" | "DINAMICO" | "SEM_ALMOCO")}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="FIXO">Fixo (duração)</SelectItem>
                        <SelectItem value="DINAMICO">Dinâmico (entrada/saída)</SelectItem>
                        <SelectItem value="SEM_ALMOCO">Sem almoço</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {tipoAlmoco === "FIXO" && (
                <div className="space-y-2">
                    <Label htmlFor="almocoDur">Duração do almoço (min)</Label>
                    <Input
                        id="almocoDur"
                        type="number"
                        min={0}
                        max={720}
                        value={almocoDuracaoMin}
                        onChange={(e) =>
                            setAlmocoDuracaoMin(e.target.value === "" ? "" : Number(e.target.value))
                        }
                        required
                    />
                </div>
            )}

            {tipoAlmoco === "DINAMICO" && (
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <Label htmlFor="almocoEntrada">Início do almoço</Label>
                        <Input
                            id="almocoEntrada"
                            type="time"
                            value={almocoEntradaHora}
                            onChange={(e) => setAlmocoEntradaHora(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="almocoSaida">Fim do almoço</Label>
                        <Input
                            id="almocoSaida"
                            type="time"
                            value={almocoSaidaHora}
                            onChange={(e) => setAlmocoSaidaHora(e.target.value)}
                            required
                        />
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="feriado">Feriado / fim de semana</Label>
                    <p className="text-xs text-[var(--color-muted-foreground)]">
                        Aplica multiplicador sobre o trabalhado.
                    </p>
                </div>
                <Switch
                    id="feriado"
                    checked={isFeriadoOuFds}
                    onCheckedChange={(v) => {
                        setIsFeriadoOuFds(v);
                        if (v) {
                            setMultiplicador(1.5);
                            setJornadaPadrao(0);
                        } else {
                            setMultiplicador(1.0);
                            setJornadaPadrao(jornadaPadraoMin);
                        }
                    }}
                />
            </div>

            {isFeriadoOuFds && (
                <div className="space-y-2">
                    <Label>Multiplicador</Label>
                    <Select
                        value={String(multiplicador)}
                        onValueChange={(v) => setMultiplicador(Number(v))}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="1">1.0×</SelectItem>
                            <SelectItem value="1.5">1.5×</SelectItem>
                            <SelectItem value="2">2.0×</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            )}

            <div className="space-y-2">
                <Label htmlFor="tags">Tags (separadas por vírgula)</Label>
                <Input
                    id="tags"
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="ex.: home-office, projeto-x"
                    maxLength={500}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="notas">Observações</Label>
                <Input
                    id="notas"
                    type="text"
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="opcional"
                    maxLength={500}
                />
            </div>

            <Button type="submit" disabled={carregando} className="w-full">
                {carregando ? "Salvando…" : inicial ? "Atualizar registro" : "Criar registro"}
            </Button>
        </form>
    );
}
