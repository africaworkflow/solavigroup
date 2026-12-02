import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";
import sharp from "sharp";
import { requireUser } from "@/lib/auth";
import { removeFile, storeFile } from "@/lib/storage";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { ClaudePlanReader } from "./reader";
import { renderPlanSvg } from "./render-plan";
import { normalizePlan, type PlanData } from "./types";

export class UnreadablePlanError extends Error {}

/** Côté le plus long gardé pour le plan importé : assez pour lire les cotes, raisonnable à stocker. */
const MAX_SIDE = 3000;

export type ReadingStatus = {
  id: string;
  status: "pending" | "done" | "error";
  error: string | null;
  startedAt: string;
};

/**
 * Lance la lecture d'un plan cadastral pour une plaquette. Le plan est redressé, enregistré, puis lu
 * en tâche de fond (environ deux minutes) ; la page suit l'avancement avec readingStatus().
 */
export async function startPlanReading(brochureId: string, upload: Buffer): Promise<string> {
  const user = await requireUser();

  let image: Buffer;
  try {
    image = await sharp(upload, { failOn: "none" })
      .rotate() // orientation EXIF des photos de téléphone : les coordonnées lues suivent l'image redressée
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 90 })
      .toBuffer();
  } catch {
    throw new UnreadablePlanError();
  }
  const { width, height } = await sharp(image).metadata();

  const supabase = await createClient();
  const source = await storeFile({
    folder: `brochures/${brochureId}`,
    extension: "jpg",
    body: image,
    mimeType: "image/jpeg",
    width,
    height,
    authorId: user.id,
  });

  const reader = new ClaudePlanReader();
  const { data: reading, error } = await supabase
    .from("plan_readings")
    .insert({ brochure_id: brochureId, source_file_id: source.id, author_id: user.id, model: process.env.CLAUDE_VISION_MODEL ?? "claude-opus-5-5" })
    .select("id")
    .single();
  if (error || !reading) {
    await removeFile(source.id);
    throw new Error(error?.message ?? "La lecture n’a pas pu être lancée.");
  }

  // La réponse part tout de suite ; la lecture continue sur le serveur (conteneur permanent, SPEC §9).
  after(async () => {
    const admin = createServiceClient();
    try {
      const { plan, costUsd, model } = await reader.read(image, source.id);
      await admin
        .from("plan_readings")
        .update({ status: "done", result: plan, cost_usd: costUsd, model, finished_at: new Date().toISOString() })
        .eq("id", reading.id);
      await applyPlan(brochureId, plan, user.id, admin);
    } catch (e) {
      console.error("Lecture du plan :", e);
      await admin
        .from("plan_readings")
        .update({
          status: "error",
          error: e instanceof Error ? e.message : "La lecture n’a pas abouti.",
          finished_at: new Date().toISOString(),
        })
        .eq("id", reading.id);
    }
  });

  return reading.id;
}

/**
 * Plan lu (et éventuellement corrigé) de la dernière lecture réussie. C'est la référence : la lecture
 * vit dans plan_readings et non dans data, pour que l'enregistrement de la saisie ne l'écrase jamais.
 */
export async function latestPlan(brochureId: string): Promise<{ readingId: string; plan: PlanData } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("plan_readings")
    .select("id, result")
    .eq("brochure_id", brochureId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const plan = data ? normalizePlan(data.result) : null;
  return data && plan ? { readingId: data.id, plan } : null;
}

/** Enregistre un tracé corrigé dans la lecture, puis redessine le bandeau. */
export async function savePlanCorrection(brochureId: string, readingId: string, plan: PlanData, authorId: string) {
  const { error } = await createServiceClient().from("plan_readings").update({ result: plan }).eq("id", readingId);
  if (error) throw new Error(error.message);
  return applyPlan(brochureId, plan, authorId);
}

/** Dernière lecture de plan d'une plaquette. */
export async function readingStatus(brochureId: string): Promise<ReadingStatus | null> {
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("plan_readings")
    .select("id, status, error, created_at")
    .eq("brochure_id", brochureId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  // Une lecture restée « en cours » plus de 10 minutes a été interrompue (redémarrage du serveur).
  const stale = data.status === "pending" && Date.now() - new Date(data.created_at).getTime() > 10 * 60_000;
  return {
    id: data.id,
    status: stale ? "error" : data.status,
    error: stale ? "La lecture a été interrompue. Relancez-la." : data.error,
    startedAt: data.created_at,
  };
}

/**
 * Dessine le plan de situation et le met dans le bandeau de la page 2, à la place du visuel précédent.
 */
export async function applyPlan(brochureId: string, plan: PlanData, authorId: string, client?: SupabaseClient) {
  const supabase = client ?? (await createClient());
  const { data: row } = await supabase
    .from("brochures")
    .select("page2_file_id")
    .eq("id", brochureId)
    .maybeSingle();
  if (!row) throw new Error("Plaquette introuvable.");

  const svg = Buffer.from(renderPlanSvg(plan));
  const file = await storeFile({
    folder: `brochures/${brochureId}`,
    extension: "svg",
    body: svg,
    mimeType: "image/svg+xml",
    width: 794,
    height: 290,
    authorId,
    client: supabase,
  });
  const { error } = await supabase
    .from("brochures")
    .update({ page2_file_id: file.id, page2_kind: "plan" })
    .eq("id", brochureId);
  if (error) {
    await removeFile(file.id, supabase);
    throw new Error(error.message);
  }
  // L'ancien visuel de la page 2 est retiré, sauf s'il s'agit du plan importé lui-même.
  if (row.page2_file_id && row.page2_file_id !== plan.sourceFileId) await removeFile(row.page2_file_id, supabase);
  return file.id;
}
