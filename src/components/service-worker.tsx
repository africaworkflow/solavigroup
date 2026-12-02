"use client";

import { useEffect } from "react";

/** Enregistre le service worker (application installable). Inactif en développement. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Sans service worker, le dashboard fonctionne normalement, sans mode hors connexion.
    });
  }, []);
  return null;
}
