"use client";

import { useEffect } from "react";

export function SWRegistration() {
    useEffect(() => {
        if (!("serviceWorker" in navigator)) return;

        if (process.env.NODE_ENV !== "production") {
            navigator.serviceWorker.getRegistrations().then((registrations) => {
                for (const registration of registrations) {
                    registration.unregister();
                }
            });
            if ("caches" in window) {
                caches.keys().then((keys) => {
                    for (const key of keys) {
                        caches.delete(key);
                    }
                });
            }
            return;
        }

        navigator.serviceWorker
            .register("/sw.js")
            .catch((error) => {
                console.error("SW registration failed:", error);
            });
    }, []);

    return null;
}
