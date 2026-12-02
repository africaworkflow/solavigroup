// Fabrication du PDF (SPEC §6) : la page HTML de la plaquette imprimée par Chromium sans interface.
// Aucune ressource ne vient du réseau : polices, logos et images sont servis depuis le disque
// via une origine fictive interceptée par Playwright.

import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { chromium, type Browser } from "playwright";
import { checkPdf, type PdfCheck } from "./check-pdf";

/** Origine fictive sous laquelle le gabarit est chargé ; toute requête est servie localement. */
export const RENDER_ORIGIN = "http://plaquette.local";

const MIME: Record<string, string> = {
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export type LayoutCheck = {
  id: "amounts" | "cover-title" | "overflow" | "mention" | "visuals";
  ok: boolean;
  message: string;
};

export type PdfResult = {
  pdf: Buffer;
  pdfChecks: PdfCheck[];
  layoutChecks: LayoutCheck[];
  /** Vignette JPEG de la couverture, pour la liste. */
  thumbnail: Buffer;
};

let browserPromise: Promise<Browser> | null = null;

/** Un seul Chromium pour tout le processus, relancé s'il s'arrête. */
function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = chromium.launch().then((b) => {
      b.on("disconnected", () => (browserPromise = null));
      return b;
    });
  }
  return browserPromise;
}

export type RenderPdfInput = {
  html: string;
  /** Dossier des ressources fixes (le dossier public/ de l'application). */
  publicDir: string;
  /** Fichiers supplémentaires servis à un chemin donné (images importées ou générées). */
  extraFiles?: Record<string, { body: Buffer; contentType: string }>;
};

export async function renderPdf({ html, publicDir, extraFiles = {} }: RenderPdfInput): Promise<PdfResult> {
  const browser = await getBrowser();
  const context = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  try {
    const page = await context.newPage();

    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== RENDER_ORIGIN) return route.abort(); // pas de réseau
      if (url.pathname === "/") return route.fulfill({ body: html, contentType: "text/html; charset=utf-8" });

      const path = decodeURIComponent(url.pathname);
      const extra = extraFiles[path];
      if (extra) return route.fulfill({ body: extra.body, contentType: extra.contentType });

      const file = normalize(join(publicDir, path));
      if (!file.startsWith(normalize(publicDir) + sep)) return route.fulfill({ status: 404 });
      try {
        const body = await readFile(file);
        return route.fulfill({ body, contentType: MIME[extname(file).toLowerCase()] ?? "application/octet-stream" });
      } catch {
        return route.fulfill({ status: 404 });
      }
    });

    await page.goto(`${RENDER_ORIGIN}/`, { waitUntil: "load" });
    // Les polices doivent être prêtes avant l'impression (accents et « ² », SPEC §6).
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.complete ? null : new Promise((res) => img.addEventListener("load", res, { once: true })),
        ),
      );
    });

    const layoutChecks = await page.evaluate(measureLayout);
    const thumbnail = await page.locator('[data-page="1"]').screenshot({ type: "jpeg", quality: 80, scale: "css" });

    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });

    const visibleText = await page.evaluate(() => document.body.innerText);
    const pdfChecks = await checkPdf(pdf, visibleText);

    return { pdf, pdfChecks, layoutChecks, thumbnail };
  } finally {
    await context.close();
  }
}

/** Mesures dans la page rendue (SPEC §8). Exécutée dans le navigateur : autonome. */
function measureLayout(): LayoutCheck[] {
  const checks: LayoutCheck[] = [];

  // Aucun montant ne se coupe ni ne dépasse sa colonne.
  const overflowing = Array.from(document.querySelectorAll<HTMLElement>('[data-check="amount"]')).filter((el) => {
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || el.offsetHeight;
    return el.scrollWidth > el.clientWidth + 1 || el.offsetHeight > lineHeight * 1.5;
  });
  checks.push(
    overflowing.length
      ? { id: "amounts", ok: false, message: `Le montant dépasse sa colonne ${overflowing[0].dataset.where ?? ""}.`.replace(" .", ".") }
      : { id: "amounts", ok: true, message: "Aucun montant ne se coupe sur deux lignes." },
  );

  // Le titre de couverture tient sur deux lignes.
  const title = document.querySelector<HTMLElement>('[data-check="cover-title"]');
  if (title) {
    const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
    const lines = Math.round(title.offsetHeight / lineHeight);
    checks.push(
      lines > 2
        ? { id: "cover-title", ok: false, message: "Le titre de couverture dépasse deux lignes." }
        : { id: "cover-title", ok: true, message: "Le titre de couverture tient sur deux lignes." },
    );
  }

  // Aucune page ne déborde : le contenu de chaque page tient dans 1123 px.
  const PAGE_NAMES = ["", "de la couverture", "de la page 2", "de la page 3", "de la page 4"];
  const cut = Array.from(document.querySelectorAll<HTMLElement>(".pg")).find((pg) => {
    const bottom = pg.getBoundingClientRect().bottom;
    return Array.from(pg.children).some((child) => child.getBoundingClientRect().bottom > bottom + 1);
  });
  checks.push(
    cut
      ? { id: "overflow", ok: false, message: `Le bas ${PAGE_NAMES[Number(cut.dataset.page)]} est coupé.` }
      : { id: "overflow", ok: true, message: "Aucune page ne déborde." },
  );

  // Mention d'illustration sous chaque visuel généré, et les deux visuels présents.
  const missingMention = ["cover", "page2"].find((slot) => {
    const img = document.querySelector<HTMLElement>(`[data-visual="${slot}"]`);
    const caption = document.querySelector<HTMLElement>(`[data-caption="${slot}"]`);
    return img?.dataset.generated === "true" && !caption?.innerText.includes("ambiance");
  });
  checks.push(
    missingMention
      ? {
          id: "mention",
          ok: false,
          message: `La mention d’illustration manque ${missingMention === "cover" ? "en couverture" : "en page 2"}.`,
        }
      : { id: "mention", ok: true, message: "La mention d’illustration accompagne chaque visuel généré." },
  );

  const missingVisual = document.querySelector<HTMLElement>("[data-visual-missing]");
  checks.push(
    missingVisual
      ? {
          id: "visuals",
          ok: false,
          message: missingVisual.dataset.visualMissing === "cover" ? "La couverture n’a pas de visuel." : "La page 2 n’a pas de visuel.",
        }
      : { id: "visuals", ok: true, message: "Les deux emplacements d’image sont remplis." },
  );

  return checks;
}
