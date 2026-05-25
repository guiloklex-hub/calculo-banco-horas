import { z } from "zod";

const DATA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const zData = z.string().regex(DATA_REGEX, "Use o formato YYYY-MM-DD.");
export const zHora = z.string().regex(HORA_REGEX, "Use o formato HH:MM (00:00–23:59).");
export const zMinutoDoDia = z.number().int().min(0).max(1439);
export const zMinutosDuracao = z.number().int().min(0).max(1440);
export const zTagsOuNotas = z.string().trim().max(500).optional().nullable();

export const zTipoAlmoco = z.enum(["FIXO", "DINAMICO", "SEM_ALMOCO"]);

export const zMultiplicador = z.number().refine((v) => v === 1.0 || v === 1.5 || v === 2.0, {
    message: "Multiplicador deve ser 1.0, 1.5 ou 2.0.",
});

export const zCriarRegistro = z
    .object({
        data: zData,
        entradaHora: zHora,
        saidaHora: zHora,
        tipoAlmoco: zTipoAlmoco,
        almocoDuracaoMin: z.number().int().min(0).max(720).optional().nullable(),
        almocoEntradaHora: zHora.optional().nullable(),
        almocoSaidaHora: zHora.optional().nullable(),
        isFeriadoOuFds: z.boolean().default(false),
        multiplicador: zMultiplicador.default(1.0),
        jornadaPadraoDiaMin: z.number().int().min(0).max(1440),
        tags: zTagsOuNotas,
        notas: zTagsOuNotas,
        forcar: z.boolean().optional().default(false),
    })
    .superRefine((v, ctx) => {
        if (
            v.tipoAlmoco === "FIXO" &&
            (v.almocoDuracaoMin === null || v.almocoDuracaoMin === undefined)
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["almocoDuracaoMin"],
                message: "Almoço fixo requer duração.",
            });
        }
        if (v.tipoAlmoco === "DINAMICO") {
            if (!v.almocoEntradaHora || !v.almocoSaidaHora) {
                ctx.addIssue({
                    code: "custom",
                    path: ["almocoEntradaHora"],
                    message: "Almoço dinâmico exige hora de entrada e saída.",
                });
            }
        }
    });

export type EntradaCriarRegistro = z.infer<typeof zCriarRegistro>;

export const zEditarRegistro = zCriarRegistro;

export const zAjusteManual = z.object({
    deltaMin: z.number().int().min(-100_000).max(100_000),
    descricao: z.string().trim().min(1).max(500),
});

export const zLogin = z.object({
    senha: z.string().min(1).max(200),
});

export const zSetup = z
    .object({
        senha: z.string().min(8).max(200),
        confirmar: z.string().min(8).max(200),
    })
    .refine((v) => v.senha === v.confirmar, {
        message: "As senhas não conferem.",
        path: ["confirmar"],
    });

export const zAlterarSenha = z
    .object({
        senhaAtual: z.string().min(1).max(200),
        novaSenha: z.string().min(8).max(200),
        confirmar: z.string().min(8).max(200),
    })
    .refine((v) => v.novaSenha === v.confirmar, {
        message: "As novas senhas não conferem.",
        path: ["confirmar"],
    });

export const zConfiguracoes = z.object({
    jornadaPadraoMin: z.number().int().min(0).max(1440),
    fusoHorario: z.string().min(1).max(64),
});

export const zBackupExport = z.object({
    versao: z.literal(1),
    geradoEm: z.string(),
    configuracoes: z.object({
        jornadaPadraoMin: z.number().int(),
        saldoInicialMin: z.number().int(),
        fusoHorario: z.string(),
    }),
    registros: z.array(
        z.object({
            data: z.string(),
            entradaMin: z.number().int(),
            saidaMin: z.number().int(),
            tipoAlmoco: zTipoAlmoco,
            almocoDuracaoMin: z.number().int().nullable(),
            almocoEntradaMin: z.number().int().nullable(),
            almocoSaidaMin: z.number().int().nullable(),
            isFeriadoOuFds: z.boolean(),
            multiplicador: z.number(),
            jornadaPadraoDiaMin: z.number().int(),
            trabalhadoMin: z.number().int(),
            saldoDiaMin: z.number().int(),
            tags: z.string().nullable(),
            notas: z.string().nullable(),
            criadoEm: z.string(),
        }),
    ),
    lancamentos: z.array(
        z.object({
            tipo: z.enum(["AJUSTE_INICIAL", "REGISTRO_DIA", "AJUSTE_MANUAL"]),
            refData: z.string().nullable(),
            deltaMin: z.number().int(),
            saldoAposMin: z.number().int(),
            descricao: z.string().nullable(),
            criadoEm: z.string(),
        }),
    ),
});

export type BackupExport = z.infer<typeof zBackupExport>;
