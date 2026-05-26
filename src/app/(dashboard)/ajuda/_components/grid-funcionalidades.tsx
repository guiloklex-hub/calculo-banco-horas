"use client";

import { FUNCIONALIDADES } from "./conteudo";
import { FuncionalidadeCard } from "./funcionalidade-card";

interface Props {
    busca: string;
    onIrParaGlossario: (id: string) => void;
}

function combina(item: { tags: string[]; titulo: string; descricaoCurta: string }, busca: string) {
    if (!busca) return true;
    const q = busca.toLowerCase().trim();
    if (!q) return true;
    if (item.titulo.toLowerCase().includes(q)) return true;
    if (item.descricaoCurta.toLowerCase().includes(q)) return true;
    return item.tags.some((t) => t.toLowerCase().includes(q));
}

export function GridFuncionalidades({ busca, onIrParaGlossario }: Props) {
    const algumMatch = busca ? FUNCIONALIDADES.some((f) => combina(f, busca)) : true;

    return (
        <div className="space-y-4">
            {busca && !algumMatch && (
                <p className="rounded-md border border-dashed bg-[var(--color-muted)] p-4 text-center text-sm text-[var(--color-muted-foreground)]">
                    Nenhuma funcionalidade combina com “{busca}”. Tente outra palavra.
                </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {FUNCIONALIDADES.map((item) => (
                    <FuncionalidadeCard
                        key={item.id}
                        item={item}
                        esmaecido={busca ? !combina(item, busca) : false}
                        onIrParaGlossario={onIrParaGlossario}
                    />
                ))}
            </div>
        </div>
    );
}
