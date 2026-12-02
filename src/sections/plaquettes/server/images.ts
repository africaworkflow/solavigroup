import "server-only";
import sharp, { type OutputInfo } from "sharp";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { removeFile, storeFile } from "@/lib/storage";
import { demoteIfIncomplete } from "./pdf";

/** 1600 px de large suffisent pour une page de 794 px (SPEC §6). */
const MAX_WIDTH = 1600;

export type Slot = "cover" | "page2";

export class UnreadableImageError extends Error {}

/**
 * Importe une image pour un emplacement : réduite à 1600 px de large, en JPEG, puis rattachée
 * à la plaquette. L'image précédente de l'emplacement est retirée.
 */
export async function importBrochureImage(brochureId: string, slot: Slot, input: Buffer) {
  const user = await requireUser();

  let body: Buffer;
  let info: OutputInfo;
  try {
    ({ data: body, info } = await sharp(input, { failOn: "none" })
      .rotate() // orientation EXIF des photos de téléphone
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer({ resolveWithObject: true }));
  } catch {
    throw new UnreadableImageError();
  }

  const supabase = await createClient();
  const { data: brochure } = await supabase
    .from("brochures")
    .select("cover_file_id, page2_file_id")
    .eq("id", brochureId)
    .maybeSingle();
  if (!brochure) throw new Error("Plaquette introuvable.");

  const file = await storeFile({
    folder: `brochures/${brochureId}`,
    extension: "jpg",
    body,
    mimeType: "image/jpeg",
    width: info.width,
    height: info.height,
    authorId: user.id,
  });

  const update =
    slot === "cover" ? { cover_file_id: file.id } : { page2_file_id: file.id, page2_kind: "import" as const };
  const { error } = await supabase.from("brochures").update(update).eq("id", brochureId);
  if (error) {
    await removeFile(file.id);
    throw new Error(error.message);
  }
  await removeFile(slot === "cover" ? brochure.cover_file_id : brochure.page2_file_id);
  return { fileId: file.id, width: info.width, height: info.height };
}

/** Retire l'image d'un emplacement. */
export async function removeBrochureImage(brochureId: string, slot: Slot) {
  await requireUser();
  const supabase = await createClient();
  const { data: brochure } = await supabase
    .from("brochures")
    .select("cover_file_id, page2_file_id")
    .eq("id", brochureId)
    .maybeSingle();
  if (!brochure) return;
  const update = slot === "cover" ? { cover_file_id: null } : { page2_file_id: null, page2_kind: null };
  await supabase.from("brochures").update(update).eq("id", brochureId);
  await removeFile(slot === "cover" ? brochure.cover_file_id : brochure.page2_file_id);
  await demoteIfIncomplete(brochureId);
}
