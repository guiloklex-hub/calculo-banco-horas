"use client";

import { Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { importarBackupAction } from "@/app/actions/backup";
import { Button } from "@/components/ui/button";

export function BackupSection() {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [previa, setPrevia] = useState<{ registros: number; lancamentos: number } | null>(null);
    const [conteudoCru, setConteudoCru] = useState<unknown>(null);
    const [importando, setImportando] = useState(false);

    async function escolherArquivo(e: React.ChangeEvent<HTMLInputElement>) {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
            const texto = await f.text();
            const parsed = JSON.parse(texto);
            setConteudoCru(parsed);
            const r = await importarBackupAction(parsed, false);
            if (!r.sucesso || !r.dado) {
                toast.error(r.mensagem ?? "Backup inválido.");
                setConteudoCru(null);
                return;
            }
            setPrevia({ registros: r.dado.registrosTotal, lancamentos: r.dado.lancamentosTotal });
        } catch {
            toast.error("Arquivo inválido (JSON malformado).");
            setConteudoCru(null);
        }
    }

    async function confirmarImport() {
        if (!conteudoCru) return;
        if (!confirm("Isso APAGA todos os registros atuais e substitui pelo backup. Continuar?")) {
            return;
        }
        setImportando(true);
        const r = await importarBackupAction(conteudoCru, true);
        setImportando(false);
        if (!r.sucesso) {
            toast.error(r.mensagem ?? "Erro.");
            return;
        }
        toast.success("Backup importado.");
        setPrevia(null);
        setConteudoCru(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.refresh();
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
                <Button asChild variant="outline">
                    <a href="/api/backup/export" download>
                        <Download className="mr-1 h-4 w-4" />
                        Exportar tudo (JSON)
                    </a>
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Upload className="mr-1 h-4 w-4" />
                    Importar backup
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={escolherArquivo}
                />
            </div>

            {previa && (
                <div className="rounded-md border bg-[var(--color-warning)]/15 p-4 text-sm">
                    <p className="font-medium">Pré-visualização:</p>
                    <ul className="ml-4 list-disc">
                        <li>{previa.registros} registros</li>
                        <li>{previa.lancamentos} lançamentos</li>
                    </ul>
                    <Button className="mt-3" disabled={importando} onClick={confirmarImport}>
                        {importando ? "Importando…" : "Confirmar e substituir tudo"}
                    </Button>
                </div>
            )}
        </div>
    );
}
