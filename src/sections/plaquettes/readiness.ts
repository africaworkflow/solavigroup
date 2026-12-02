// Ce qui empêche de télécharger une plaquette (décision du porteur du projet, 2 déc. 2026) :
// un champ essentiel vide ou un visuel manquant. Les points de mise en page (montant trop long,
// titre sur trois lignes, page qui déborde) restent des avertissements qui ne bloquent pas.
// Module partagé : utilisé côté serveur (téléchargement, état) et dans l'écran 7.
import type { OwnerBrochureData } from "./templates/owner/schema";

/** Champs dont l'absence laisse un trou visible sur la plaquette. */
const REQUIRED: [keyof OwnerBrochureData, string][] = [
  ["address", "l’adresse"],
  ["city", "la ville"],
  ["surface_m2", "la surface"],
  ["land_title", "la référence foncière"],
  ["position", "la position"],
  ["height", "le gabarit"],
  ["amount_fcfa", "le montant"],
  ["share_percent", "la quote-part"],
  ["parking_spaces", "les places de parking"],
  ["cover_title", "le titre de couverture"],
];

const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === "string" && !v.trim());

/** Clés des champs essentiels encore vides, dans l'ordre du formulaire. */
export function missingFieldKeys(data: OwnerBrochureData): (keyof OwnerBrochureData)[] {
  return REQUIRED.filter(([key]) => isEmpty(data[key])).map(([key]) => key);
}

export function missingFields(data: OwnerBrochureData): string[] {
  return REQUIRED.filter(([key]) => isEmpty(data[key])).map(([, label]) => label);
}

export function missingVisuals(b: { coverFileId: string | null; page2FileId: string | null }): string[] {
  return [b.coverFileId ? "" : "la couverture", b.page2FileId ? "" : "la page 2"].filter(Boolean);
}

export type Readiness = { ready: boolean; fields: string[]; visuals: string[] };

/** La plaquette peut-elle être téléchargée ? */
export function readiness(b: {
  data: OwnerBrochureData;
  coverFileId: string | null;
  page2FileId: string | null;
}): Readiness {
  const fields = missingFields(b.data);
  const visuals = missingVisuals(b);
  return { ready: fields.length === 0 && visuals.length === 0, fields, visuals };
}

/** Phrase qui dit ce qui manque, pour l'écran et les messages. */
export function readinessMessage(r: Readiness): string {
  const parts: string[] = [];
  if (r.fields.length) parts.push(`champs à remplir : ${r.fields.join(", ")}`);
  if (r.visuals.length) parts.push(`visuel à ajouter : ${r.visuals.join(" et ")}`);
  return parts.length ? `Pour télécharger le PDF, il reste ${parts.join(" ; ")}.` : "";
}
