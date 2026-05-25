import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
    title: "Banco de Horas",
    description: "Sistema pessoal de banco de horas self-hosted",
    applicationName: "Banco de Horas",
    manifest: "/manifest.webmanifest",
    icons: {
        icon: "/icons/icon-512.png",
        apple: "/icons/icon-192.png",
    },
};

export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#ffffff" },
        { media: "(prefers-color-scheme: dark)", color: "#0c0e14" },
    ],
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="pt-BR" suppressHydrationWarning>
            <body className="antialiased">
                <ThemeProvider>
                    {children}
                    <Toaster richColors position="top-right" />
                    <ServiceWorkerRegister />
                </ThemeProvider>
            </body>
        </html>
    );
}
