/**
 * Tipos compartilhados de domínio.
 * Os tipos do Prisma vêm de @/generated/prisma/client.
 */

export type TipoAlmoco = "FIXO" | "DINAMICO" | "SEM_ALMOCO";
export type TipoLancamento = "AJUSTE_INICIAL" | "REGISTRO_DIA" | "AJUSTE_MANUAL";

export interface ResultadoAcao<T = void> {
    sucesso: boolean;
    mensagem?: string;
    dado?: T;
    /** Marcador de conflito que a UI pode confirmar e re-enviar com forcar=true. */
    confirmacao?: "JORNADA_LONGA" | "DATA_DUPLICADA";
}
