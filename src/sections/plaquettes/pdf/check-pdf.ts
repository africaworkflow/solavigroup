// Les trois contrôles automatiques après le rendu (SPEC §6) :
// 1. exactement 4 pages ; 2. seules Sora et Geist ; 3. « m² » et accents présents dans le texte extrait.

export type PdfCheck = {
  id: "pages" | "fonts" | "glyphs";
  ok: boolean;
  message: string;
  detail?: string;
};

const ALLOWED_FONTS = /^(Sora|Geist)(-|$)/;
/** Caractères à surveiller : ceux que l'ancienne plaquette perdait (SPEC §6). */
const WATCHED = /[éèêëàâäùûüôöîïçÉÈÊÀÂÙÛÔÎÇ²]/gu;

/** Noms des polices embarquées, sans le préfixe de sous-ensemble (« BAAAAA+Sora-Regular » → « Sora-Regular »). */
export function embeddedFonts(pdf: Buffer): string[] {
  const text = pdf.toString("latin1");
  const names = new Set<string>();
  for (const m of text.matchAll(/\/(?:BaseFont|FontName)\s*\/([A-Za-z0-9+_.-]+)/g)) {
    names.add(m[1].replace(/^[A-Z]{6}\+/, ""));
  }
  return [...names].sort();
}

async function extractText(pdf: Buffer): Promise<{ pages: number; text: string }> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({ data: new Uint8Array(pdf), useSystemFonts: false });
  const doc = await task.promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => ("str" in it ? it.str : "")).join(" ") + "\n";
  }
  const pages = doc.numPages;
  await task.destroy();
  return { pages, text: text.normalize("NFC") };
}

/**
 * @param pdf le PDF produit
 * @param sourceText le texte de la page HTML (innerText) : les caractères surveillés qu'il contient
 *   doivent se retrouver dans le texte extrait du PDF.
 */
export async function checkPdf(pdf: Buffer, sourceText: string): Promise<PdfCheck[]> {
  const { pages, text } = await extractText(pdf);
  const fonts = embeddedFonts(pdf);
  const foreign = fonts.filter((f) => !ALLOWED_FONTS.test(f));

  const expected = new Set(sourceText.normalize("NFC").match(WATCHED) ?? []);
  const lost = [...expected].filter((c) => !text.includes(c));
  const hasM2 = !sourceText.includes("m²") || text.includes("m²");

  return [
    pages === 4
      ? { id: "pages", ok: true, message: "Le PDF a bien 4 pages." }
      : { id: "pages", ok: false, message: `Le PDF a ${pages} pages au lieu de 4.` },
    foreign.length === 0
      ? { id: "fonts", ok: true, message: "Seules Sora et Geist sont employées.", detail: fonts.join(", ") }
      : {
          id: "fonts",
          ok: false,
          message: "Un caractère sort dans une police de remplacement.",
          detail: `Polices trouvées : ${fonts.join(", ")}`,
        },
    lost.length === 0 && hasM2
      ? { id: "glyphs", ok: true, message: "Les accents et le « m² » sont bien présents." }
      : {
          id: "glyphs",
          ok: false,
          message: "Un caractère sort dans une police de remplacement.",
          detail: `Absents du texte du PDF : ${[...lost, ...(hasM2 ? [] : ["m²"])].join(" ")}`,
        },
  ];
}
