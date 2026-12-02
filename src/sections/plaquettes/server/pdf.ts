import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { requireUser } from "@/lib/auth";
import { readFile, removeFile, storeFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { renderOwnerPdf } from "../pdf/server";
import { pdfFileName } from "../templates/owner/format";
import { DEFAULT_CONTACTS, OWNER_TEMPLATE_VERSION, type ContactLine, type OwnerBrochureData } from "../templates/owner/schema";
import { missingFields, readiness } from "../readiness";
import { brochureVisuals } from "../visuals";
import { getBrochure, type BrochureRow } from "./brochures";

export type PdfState = {
  fileName: string;
  sizeBytes: number;
  checks: { id: string; ok: boolean; message: string }[];
  pdfFileId: string;
};

/** Lignes de contact communes (settings.brochure_contacts), sinon celles de la maquette. */
async function contactLines(): Promise<ContactLine[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("value").eq("key", "brochure_contacts").maybeSingle();
  const value = data?.value;
  return Array.isArray(value) && value.length ? (value as ContactLine[]) : DEFAULT_CONTACTS;
}

/** Empreinte de tout ce qui fait le PDF : s'il ne change pas, le PDF enregistré est encore bon. */
function fingerprint(b: BrochureRow, contacts: ContactLine[]) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        v: OWNER_TEMPLATE_VERSION,
        data: b.data,
        cover: b.coverFileId,
        page2: b.page2FileId,
        page2Kind: b.page2Kind,
        contacts,
      }),
    )
    .digest("hex");
}

/** Vérification des données saisies (SPEC §8, complétée) : bloquante pour le téléchargement. */
function fieldsCheck(data: OwnerBrochureData) {
  const missing = missingFields(data);
  return missing.length
    ? { id: "fields", ok: false, message: `Champs vides : ${missing.join(", ")}.` }
    : { id: "fields", ok: true, message: "Tous les champs de la plaquette sont remplis." };
}

/** Rendus en cours, par plaquette : deux demandes simultanées partagent le même rendu. */
const inflight = new Map<string, Promise<PdfState | null>>();

/**
 * Le PDF à jour d'une plaquette : celui qui est enregistré s'il correspond encore aux données,
 * sinon un nouveau rendu qui remplace l'ancien (SPEC §2). Ne change pas l'état de la plaquette :
 * elle ne passe à « PDF prêt » qu'au téléchargement (markReady).
 */
export function ensurePdf(brochureId: string): Promise<PdfState | null> {
  const running = inflight.get(brochureId);
  if (running) return running;
  const job = ensurePdfOnce(brochureId).finally(() => inflight.delete(brochureId));
  inflight.set(brochureId, job);
  return job;
}

async function ensurePdfOnce(brochureId: string): Promise<PdfState | null> {
  const user = await requireUser();
  const brochure = await getBrochure(brochureId);
  if (!brochure) return null;

  const contacts = await contactLines();
  const hash = fingerprint(brochure, contacts);
  const fileName = pdfFileName(brochure.data.address);

  if (brochure.pdfFileId && brochure.pdfHash === hash && brochure.pdfChecks) {
    return {
      fileName,
      sizeBytes: brochure.pdfSizeBytes ?? 0,
      checks: [fieldsCheck(brochure.data), ...brochure.pdfChecks],
      pdfFileId: brochure.pdfFileId,
    };
  }

  // Les images stockées sont servies au moteur de rendu au même chemin que dans l'aperçu.
  const visuals = brochureVisuals(brochure);
  const extraFiles: Record<string, { body: Buffer; contentType: string }> = {};
  for (const v of [visuals.cover, visuals.page2]) {
    if (!v) continue;
    const id = v.src.split("/").pop()!;
    const file = await readFile(id);
    if (file) extraFiles[v.src] = file;
  }

  const result = await renderOwnerPdf(brochure.data, visuals, contacts, extraFiles);
  const checks = [...result.pdfChecks, ...result.layoutChecks].map(({ id, ok, message }) => ({ id, ok, message }));

  const pdf = await storeFile({
    folder: `brochures/${brochureId}`,
    extension: "pdf",
    body: result.pdf,
    mimeType: "application/pdf",
    authorId: user.id,
  });
  const thumbBody = await sharp(result.thumbnail).resize({ width: 168 }).jpeg({ quality: 80 }).toBuffer();
  const thumb = await storeFile({
    folder: `brochures/${brochureId}`,
    extension: "jpg",
    body: thumbBody,
    mimeType: "image/jpeg",
    width: 168,
    authorId: user.id,
  });

  const supabase = await createClient();
  const { error } = await supabase
    .from("brochures")
    .update({
      pdf_file_id: pdf.id,
      thumbnail_file_id: thumb.id,
      pdf_hash: hash,
      pdf_checks: checks,
      pdf_size_bytes: result.pdf.length,
    })
    .eq("id", brochureId);
  if (error) {
    await removeFile(pdf.id);
    await removeFile(thumb.id);
    throw new Error(error.message);
  }
  // Le nouveau PDF remplace l'ancien.
  await removeFile(brochure.pdfFileId);
  await removeFile(brochure.thumbnailFileId);

  return { fileName, sizeBytes: result.pdf.length, checks: [fieldsCheck(brochure.data), ...checks], pdfFileId: pdf.id };
}

/**
 * « Télécharger le PDF » produit un fichier que la liste appelle « PDF prêt » (composant Button) :
 * la plaquette change d'état au téléchargement, et seulement si elle est complète.
 */
export async function markReady(brochureId: string) {
  await requireUser();
  const supabase = await createClient();
  await supabase.from("brochures").update({ status: "ready" }).eq("id", brochureId).eq("status", "draft");
}

/**
 * Une plaquette « PDF prêt » qui redevient incomplète (champ vidé, visuel retiré) repasse en brouillon :
 * la liste ne doit pas annoncer prêt un document qu'on ne peut plus télécharger.
 */
export async function demoteIfIncomplete(brochureId: string) {
  const brochure = await getBrochure(brochureId);
  if (!brochure || brochure.status !== "ready" || readiness(brochure).ready) return;
  const supabase = await createClient();
  await supabase.from("brochures").update({ status: "draft" }).eq("id", brochureId);
}
