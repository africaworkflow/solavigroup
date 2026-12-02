import type { NextConfig } from "next";

// Outil interne : chaque écran dépend de la session de la personne connectée,
// on garde donc le rendu dynamique classique (pas de cacheComponents).
const nextConfig: NextConfig = {
  // Racine explicite : un pnpm-lock.yaml dans le dossier utilisateur faisait surveiller tout ce dossier
  // (recompilations et rechargements en boucle).
  turbopack: { root: process.cwd() },
  // Rendu PDF : Chromium (Playwright) et la lecture du PDF (pdf.js) tournent côté serveur, hors bundle.
  serverExternalPackages: ["playwright", "playwright-core", "pdfjs-dist", "sharp"],
};

export default nextConfig;
