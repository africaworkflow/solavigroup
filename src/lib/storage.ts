import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** Stockage privé du socle (SPEC §4, table files) : bucket « files », accès par lien signé. */
const BUCKET = "files";
/** Durée de vie d'un lien signé : courte, le temps d'afficher ou de télécharger. */
const SIGNED_URL_SECONDS = 120;

export type StoredFile = { id: string; storageKey: string; mimeType: string; sizeBytes: number };

/** Dépose un fichier et l'inscrit dans la table files. */
export async function storeFile(input: {
  folder: string;
  extension: string;
  body: Buffer;
  mimeType: string;
  width?: number;
  height?: number;
  authorId: string;
  /** Client à employer ; par défaut celui de la session. Les tâches de fond passent le client à clé secrète. */
  client?: SupabaseClient;
}): Promise<StoredFile> {
  const supabase = input.client ?? (await createClient());
  const storageKey = `${input.folder}/${randomUUID()}.${input.extension}`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storageKey, input.body, { contentType: input.mimeType, upsert: false });
  if (uploadError) throw new Error(`Stockage : ${uploadError.message}`);

  const { data, error } = await supabase
    .from("files")
    .insert({
      storage_key: storageKey,
      mime_type: input.mimeType,
      size_bytes: input.body.length,
      width: input.width ?? null,
      height: input.height ?? null,
      author_id: input.authorId,
    })
    .select("id")
    .single();
  if (error || !data) {
    await supabase.storage.from(BUCKET).remove([storageKey]);
    throw new Error(`Fichiers : ${error?.message ?? "inscription impossible"}`);
  }
  return { id: data.id, storageKey, mimeType: input.mimeType, sizeBytes: input.body.length };
}

async function fileRow(fileId: string, client?: SupabaseClient) {
  if (!/^[0-9a-f-]{36}$/i.test(fileId)) return null;
  const supabase = client ?? (await createClient());
  const { data } = await supabase.from("files").select("id, storage_key, mime_type").eq("id", fileId).maybeSingle();
  return data as { id: string; storage_key: string; mime_type: string } | null;
}

/** Lien signé de courte durée ; `downloadName` force le téléchargement sous ce nom. */
export async function signedUrl(fileId: string, downloadName?: string): Promise<string | null> {
  const row = await fileRow(fileId);
  if (!row) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(row.storage_key, SIGNED_URL_SECONDS, downloadName ? { download: downloadName } : undefined);
  return data?.signedUrl ?? null;
}

/** Contenu d'un fichier, pour le rendu PDF (aucun accès réseau depuis Chromium). */
export async function readFile(
  fileId: string,
  client?: SupabaseClient,
): Promise<{ body: Buffer; contentType: string } | null> {
  const row = await fileRow(fileId, client);
  if (!row) return null;
  const supabase = client ?? (await createClient());
  const { data } = await supabase.storage.from(BUCKET).download(row.storage_key);
  if (!data) return null;
  return { body: Buffer.from(await data.arrayBuffer()), contentType: row.mime_type };
}

/** Retire un fichier remplacé (stockage et table). Sans effet si l'identifiant est vide. */
export async function removeFile(fileId: string | null | undefined, client?: SupabaseClient) {
  if (!fileId) return;
  const row = await fileRow(fileId, client);
  if (!row) return;
  const supabase = client ?? (await createClient());
  await supabase.storage.from(BUCKET).remove([row.storage_key]);
  await supabase.from("files").delete().eq("id", fileId);
}
