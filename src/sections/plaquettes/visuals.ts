// Visuels d'une plaquette enregistrée : module partagé entre l'aperçu (navigateur) et le PDF (serveur).
import type { BrochureVisuals, OwnerBrochureData } from "./templates/owner/schema";

export type Page2Kind = "plan" | "illustration" | "import";

/**
 * Adresse d'un fichier stocké. Dans le navigateur elle redirige vers un lien signé de courte durée ;
 * pendant le rendu PDF, le même chemin est servi depuis le stockage, sans réseau.
 */
export function fileUrl(fileId: string) {
  return `/plaquettes/fichiers/${fileId}`;
}

export function brochureVisuals(b: {
  coverFileId: string | null;
  page2FileId: string | null;
  page2Kind: Page2Kind | null;
  data: Pick<OwnerBrochureData, "cover_caption" | "page2_caption">;
}): BrochureVisuals {
  return {
    cover: b.coverFileId
      ? { src: fileUrl(b.coverFileId), kind: "import", caption: b.data.cover_caption, alt: "Visuel de couverture" }
      : null,
    page2: b.page2FileId
      ? {
          src: fileUrl(b.page2FileId),
          kind: b.page2Kind === "illustration" ? "generated" : b.page2Kind === "plan" ? "plan" : "import",
          caption:
            b.data.page2_caption || (b.page2Kind === "plan" ? "Plan de situation de la parcelle, d’après le plan cadastral." : ""),
          alt: b.page2Kind === "plan" ? "Plan de situation de la parcelle" : "Visuel de la page 2",
        }
      : null,
  };
}
