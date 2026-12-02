import type { NextConfig } from "next";

// Outil interne : chaque écran dépend de la session de la personne connectée,
// on garde donc le rendu dynamique classique (pas de cacheComponents).
const nextConfig: NextConfig = {
  // Racine explicite : un pnpm-lock.yaml dans le dossier utilisateur faisait surveiller tout ce dossier
  // (recompilations et rechargements en boucle).
  turbopack: { root: process.cwd() },
  // Rendu PDF : Chromium (Playwright) et la lecture du PDF (pdf.js) tournent côté serveur, hors bundle.
  serverExternalPackages: ["playwright", "playwright-core", "pdfjs-dist", "sharp"],
  // Ne pas annoncer la technologie employée.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Le dashboard ne s'affiche pas dans le cadre d'un autre site (l'aperçu de plaquette, lui, est un srcdoc).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
