import "server-only";
import { join } from "node:path";
import { renderOwnerBrochure } from "../templates/owner/render";
import type { BrochureVisuals, ContactLine, OwnerBrochureData } from "../templates/owner/schema";
import { RENDER_ORIGIN, renderPdf } from "./render-pdf";

/** Produit le PDF d'une plaquette propriétaire, avec ses contrôles, depuis l'application. */
export function renderOwnerPdf(
  data: OwnerBrochureData,
  visuals: BrochureVisuals,
  contacts?: ContactLine[],
  extraFiles?: Record<string, { body: Buffer; contentType: string }>,
) {
  const html = renderOwnerBrochure(data, { visuals, contacts, assetBase: RENDER_ORIGIN });
  return renderPdf({ html, publicDir: join(process.cwd(), "public"), extraFiles });
}
