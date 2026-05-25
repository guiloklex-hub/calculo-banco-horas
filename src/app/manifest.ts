import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Banco de Horas",
        short_name: "Banco Horas",
        description: "Sistema pessoal de banco de horas self-hosted",
        start_url: "/",
        display: "standalone",
        background_color: "#0c0e14",
        theme_color: "#3b82f6",
        orientation: "portrait-primary",
        scope: "/",
        lang: "pt-BR",
        icons: [
            {
                src: "/icons/icon-192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "maskable",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
            },
        ],
    };
}
