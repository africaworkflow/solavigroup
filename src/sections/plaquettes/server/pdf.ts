import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { requireUser } from "@/lib/auth";
import { readFile, removeFile, storeFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { renderOwnerPdf } from "../pdf/server";
import { pdfFileName } from "../templates/owner/format";
import { DEFAULT_CONTACTS, OWNER_TEMPLATE_VERSION, type ContactLine } from "../templates/owner/schema";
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

/** Rendus en cours, par plaquette : deux demandes simultanées partagent le même rendu. */
const inflight = new Map<string, Promise<PdfState | null>>();

/**
 * Le PDF à jour d'une plaquette : celui qui est enregistré s'il correspond encore aux données,
 * sinon un nouveau rendu qui remplace l'ancien (SPEC §2). La plaquette passe à « PDF prêt ».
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
    return { fileName, sizeBytes: brochure.pdfSizeBytes ?? 0, checks: brochure.pdfChecks, pdfFileId: brochure.pdfFileId };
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
      status: "ready",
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

  return { fileName, sizeBytes: result.pdf.length, checks, pdfFileId: pdf.id };
}
