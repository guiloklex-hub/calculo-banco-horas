import { Download } from "lucide-react";
import { TabelaRegistros } from "@/app/(dashboard)/_components/tabela-registros";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

interface SearchParams {
    ano?: string;
    mes?: string;
    tag?: string;
    page?: string;
}

const PAGE_SIZE = 25;

export const dynamic = "force-dynamic";

export default async function HistoricoPage({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) {
    const sp = await searchParams;
    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    const jornadaPadraoMin = config?.jornadaPadraoMin ?? 480;

    const ano = sp.ano && /^\d{4}$/.test(sp.ano) ? sp.ano : undefined;
    const mes = sp.mes && /^(0[1-9]|1[0-2])$/.test(sp.mes) ? sp.mes : undefined;
    const tag = sp.tag?.trim() || undefined;
    const page = Math.max(1, Number(sp.page ?? 1) || 1);

    const prefix = ano ? (mes ? `${ano}-${mes}` : ano) : undefined;

    const where: {
        data?: { startsWith: string };
        tags?: { contains: string };
    } = {};
    if (prefix) where.data = { startsWith: prefix };
    if (tag) where.tags = { contains: tag };

    const [total, registros] = await Promise.all([
        prisma.registroDia.count({ where }),
        prisma.registroDia.findMany({
            where,
            orderBy: { data: "desc" },
            take: PAGE_SIZE,
            skip: (page - 1) * PAGE_SIZE,
        }),
    ]);

    const queryStr = prefix ? `?${ano ? `ano=${ano}` : ""}${mes ? `&mes=${mes}` : ""}` : "";
    const csvUrl = `/api/export/csv${queryStr}`;
    const xlsxUrl = `/api/export/xlsx${queryStr}`;
    const pdfUrl = `/api/export/pdf${queryStr}`;

    const anoAtual = new Date().getUTCFullYear();
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Histórico</h1>
                    <p className="text-sm text-[var(--color-muted-foreground)]">
                        {total} registro(s) — página {page} de {totalPages}.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <Button asChild variant="outline" className="w-full sm:w-auto">
                        <a href={csvUrl} download>
                            <Download className="mr-1 h-4 w-4" />
                            CSV
                        </a>
                    </Button>
                    <Button asChild variant="outline" className="w-full sm:w-auto">
                        <a href={xlsxUrl} download>
                            <Download className="mr-1 h-4 w-4" />
                            Excel
                        </a>
                    </Button>
                    <Button asChild variant="outline" className="w-full sm:w-auto">
                        <a href={pdfUrl} download>
                            <Download className="mr-1 h-4 w-4" />
                            PDF
                        </a>
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Filtros</CardTitle>
                </CardHeader>
                <CardContent>
                    <form className="grid grid-cols-1 gap-3 sm:grid-cols-4" action="">
                        <div>
                            <label htmlFor="ano" className="mb-1 block text-xs font-medium">
                                Ano
                            </label>
                            <select
                                id="ano"
                                name="ano"
                                defaultValue={ano}
                                className="h-10 w-full rounded-md border bg-[var(--color-input)] px-3 text-sm"
                            >
                                <option value="">todos</option>
                                {Array.from({ length: 5 }, (_, i) => anoAtual - i).map((y) => (
                                    <option key={y} value={String(y)}>
                                        {y}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="mes" className="mb-1 block text-xs font-medium">
                                Mês
                            </label>
                            <select
                                id="mes"
                                name="mes"
                                defaultValue={mes}
                                className="h-10 w-full rounded-md border bg-[var(--color-input)] px-3 text-sm"
                            >
                                <option value="">todos</option>
                                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
                                    const v = String(m).padStart(2, "0");
                                    return (
                                        <option key={v} value={v}>
                                            {v}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tag" className="mb-1 block text-xs font-medium">
                                Tag (contém)
                            </label>
                            <input
                                id="tag"
                                name="tag"
                                defaultValue={tag}
                                className="h-10 w-full rounded-md border bg-[var(--color-input)] px-3 text-sm"
                                placeholder="ex.: home-office"
                                maxLength={120}
                            />
                        </div>
                        <div className="flex items-end">
                            <Button type="submit" className="w-full">
                                Filtrar
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-6">
                    <TabelaRegistros linhas={registros} jornadaPadraoMin={jornadaPadraoMin} />
                </CardContent>
            </Card>

            {totalPages > 1 && (
                <div className="flex flex-wrap justify-center gap-2">
                    {page > 1 && (
                        <Button asChild variant="outline">
                            <a
                                href={`?${new URLSearchParams({
                                    ...(ano ? { ano } : {}),
                                    ...(mes ? { mes } : {}),
                                    ...(tag ? { tag } : {}),
                                    page: String(page - 1),
                                }).toString()}`}
                            >
                                Anterior
                            </a>
                        </Button>
                    )}
                    {page < totalPages && (
                        <Button asChild variant="outline">
                            <a
                                href={`?${new URLSearchParams({
                                    ...(ano ? { ano } : {}),
                                    ...(mes ? { mes } : {}),
                                    ...(tag ? { tag } : {}),
                                    page: String(page + 1),
                                }).toString()}`}
                            >
                                Próxima
                            </a>
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
