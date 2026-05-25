"use client";

export default function GlobalError({
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html lang="pt-BR">
            <body>
                <div
                    style={{
                        display: "flex",
                        minHeight: "100dvh",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "2rem",
                        fontFamily: "system-ui, sans-serif",
                        gap: "1rem",
                        textAlign: "center",
                    }}
                >
                    <h1 style={{ fontSize: "1.5rem", fontWeight: 600 }}>Erro crítico</h1>
                    <p>Ocorreu um erro fora da árvore da aplicação. Tente recarregar.</p>
                    <button
                        type="button"
                        onClick={() => reset()}
                        style={{
                            padding: "0.5rem 1rem",
                            borderRadius: "0.5rem",
                            border: "1px solid #ccc",
                            cursor: "pointer",
                        }}
                    >
                        Tentar de novo
                    </button>
                </div>
            </body>
        </html>
    );
}
