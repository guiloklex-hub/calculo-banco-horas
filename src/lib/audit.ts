import { logger } from "./logger";
import { prisma } from "./prisma";

export type AcaoAudit =
    | "LOGIN_SUCESSO"
    | "LOGIN_FALHA"
    | "LOGOUT"
    | "SETUP_INICIAL"
    | "SENHA_ALTERADA"
    | "CONFIG_ALTERADA"
    | "REGISTRO_CRIADO"
    | "REGISTRO_EDITADO"
    | "REGISTRO_EXCLUIDO"
    | "AJUSTE_MANUAL"
    | "LEDGER_RECONCILIADO"
    | "BACKUP_EXPORTADO"
    | "BACKUP_IMPORTADO"
    | "EXPORTOU_CSV"
    | "EXPORTOU_XLSX"
    | "EXPORTOU_PDF";

export interface RegistroAudit {
    acao: AcaoAudit;
    entidade: string;
    entidadeId?: string | null;
    payload?: unknown;
}

/**
 * Grava uma entrada de auditoria. Best-effort: nunca trava a operação principal.
 */
export async function registrarAudit(entrada: RegistroAudit): Promise<void> {
    try {
        await prisma.auditLog.create({
            data: {
                acao: entrada.acao,
                entidade: entrada.entidade,
                entidadeId: entrada.entidadeId ?? null,
                payload: entrada.payload === undefined ? null : JSON.stringify(entrada.payload),
            },
        });
    } catch (err) {
        logger.warn({ err, entrada }, "Falha ao gravar AuditLog");
    }
}
