import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { AjusteForm } from "./_ajuste-form";
import { BackupSection } from "./_backup-section";
import { ConfiguracoesForm } from "./_configuracoes-form";
import { SenhaForm } from "./_senha-form";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesPage() {
    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Configurações</h1>
                <p className="text-sm text-[var(--color-muted-foreground)]">
                    Ajustes globais — afetam novos registros (snapshot mantém os antigos).
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Geral</CardTitle>
                    <CardDescription>
                        A jornada padrão é congelada em cada registro no momento da criação — mudar
                        aqui só vale para registros futuros.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ConfiguracoesForm
                        jornadaPadraoMin={config?.jornadaPadraoMin ?? 480}
                        fusoHorario={config?.fusoHorario ?? "America/Sao_Paulo"}
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Alterar senha</CardTitle>
                </CardHeader>
                <CardContent>
                    <SenhaForm />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Ajuste manual de saldo</CardTitle>
                    <CardDescription>
                        Use para corrigir o saldo sem criar um registro de jornada. Cria um
                        lançamento auditado no ledger.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AjusteForm />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Backup</CardTitle>
                    <CardDescription>
                        Exporte tudo (configurações + registros + ledger) ou restaure de um arquivo
                        previamente exportado.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <BackupSection />
                </CardContent>
            </Card>
        </div>
    );
}
