"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
    useEffect(() => {
        if (
            typeof window === "undefined" ||
            !("serviceWorker" in navigator) ||
            process.env.NODE_ENV !== "production"
        ) {
            return;
        }
        navigator.serviceWorker.register("/sw.js").catch(() => {
            // Service worker é opcional — falha silenciosa em dev/desktop não-PWA.
        });
    }, []);
    return null;
}
