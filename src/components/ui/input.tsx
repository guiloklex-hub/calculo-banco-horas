import type * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            type={type}
            className={cn(
                "flex h-11 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-input)] px-3 py-2 text-base placeholder:text-[var(--color-muted-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
                "sm:h-10 sm:text-sm",
                className,
            )}
            {...props}
        />
    );
}
