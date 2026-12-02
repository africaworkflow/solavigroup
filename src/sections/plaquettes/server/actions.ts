"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { emptyOwnerData, normalizeOwnerData, OWNER_TEMPLATE_VERSION } from "../templates/owner/schema";
import { demoteIfIncomplete } from "./pdf";

/**
 * Étape 1 : la personne choisit le gabarit, le brouillon est créé à ce moment (SPEC §2).
 * `intent` : « continue » mène à l'étape 2, « save » reste sur l'étape 1 du brouillon créé.
 */
export async function createBrochure(formData: FormData) {
  const user = await requireUser();
  const intent = formData.get("intent") === "save" ? "save" : "continue";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brochures")
    .insert({
      template: "owner",
      template_version: OWNER_TEMPLATE_VERSION,
      data: emptyOwnerData(),
      author_id: user.id,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Le brouillon n’a pas pu être créé.");

  revalidatePath("/plaquettes");
  redirect(intent === "save" ? `/plaquettes/${data.id}/gabarit?enregistre=1` : `/plaquettes/${data.id}/terrain`);
}

export type SaveResult = { ok: true; savedAt: string } | { ok: false; error: string };

/** Enregistre les champs saisis. Une plaquette « PDF prêt » reste prête (SPEC §4). */
export async function saveBrochureData(id: string, data: unknown): Promise<SaveResult> {
  await requireUser();
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("brochures")
    .update({ data: normalizeOwnerData(data) })
    .eq("id", id)
    .select("updated_at")
    .maybeSingle();
  if (error || !row) {
    return { ok: false, error: "L’enregistrement n’a pas abouti. Vérifiez la connexion, puis réessayez." };
  }
  await demoteIfIncomplete(id);
  revalidatePath("/plaquettes");
  revalidatePath("/");
  return { ok: true, savedAt: row.updated_at as string };
}

/** Étape 1 d'une plaquette existante : le gabarit est déjà choisi (Propriétaire, seul disponible). */
export async function templateStepAction(id: string, formData: FormData) {
  await requireUser();
  if (formData.get("intent") === "save") redirect(`/plaquettes/${id}/gabarit?enregistre=1`);
  redirect(`/plaquettes/${id}/terrain`);
}

/**
 * Supprimer une plaquette et ses fichiers (visuels, PDF, vignette). Réservé à son auteur
 * ou à un administrateur (règle RLS de la migration 0004). Définitif.
 */
export async function deleteBrochure(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireUser();
  const supabase = await createClient();
  const { data: deleted, error } = await supabase.from("brochures").delete().eq("id", id).select("id");
  if (error || !deleted?.length) {
    return {
      ok: false,
      error: "Cette plaquette n’a pas pu être supprimée : seuls son auteur et les administrateurs peuvent le faire.",
    };
  }
  // Fichiers de la plaquette : tout ce qui est rangé sous brochures/{id}/.
  const prefix = `brochures/${id}/`;
  const { data: files } = await supabase.from("files").select("id, storage_key").like("storage_key", `${prefix}%`);
  if (files?.length) {
    await supabase.storage.from("files").remove(files.map((f) => f.storage_key));
    await supabase.from("files").delete().in("id", files.map((f) => f.id));
  }
  revalidatePath("/plaquettes");
  revalidatePath("/");
  return { ok: true };
}
