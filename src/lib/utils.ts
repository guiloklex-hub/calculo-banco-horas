import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}

export interface ErrorInfo {
    code?: string;
    message: string;
}

/**
 * Narrowing seguro de `unknown` para informação de erro. Substitui o pattern
 * `err as { code?: string; message?: string }` espalhado em catch blocks.
 */
export function getErrorInfo(err: unknown): ErrorInfo {
    if (err instanceof Error) {
        const code = (err as Error & { code?: unknown }).code;
        return {
            code: typeof code === "string" ? code : undefined,
            message: err.message || "Erro inesperado.",
        };
    }
    if (typeof err === "string") {
        return { message: err };
    }
    return { message: "Erro inesperado." };
}
