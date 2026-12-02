import "server-only";
import { createClient } from "@/lib/supabase/server";
import { normalizeOwnerData, type OwnerBrochureData } from "../templates/owner/schema";
import type { Page2Kind } from "../visuals";

export type BrochureStatus = "draft" | "ready";
export type BrochureTemplate = "owner";

export const TEMPLATE_LABEL: Record<BrochureTemplate, string> = { owner: "Propriétaire" };
export const STATUS_LABEL: Record<BrochureStatus, string> = { draft: "Brouillon", ready: "PDF prêt" };

export type BrochureRow = {
  id: string;
  template: BrochureTemplate;
  templateVersion: number;
  status: BrochureStatus;
  data: OwnerBrochureData;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  thumbnailFileId: string | null;
  pdfFileId: string | null;
  coverFileId: string | null;
  page2FileId: string | null;
  page2Kind: Page2Kind | null;
  pdfHash: string | null;
  pdfChecks: { id: string; ok: boolean; message: string }[] | null;
  pdfSizeBytes: number | null;
};

type DbRow = {
  id: string;
  template: BrochureTemplate;
  template_version: number;
  status: BrochureStatus;
  data: unknown;
  author_id: string;
  created_at: string;
  updated_at: string;
  thumbnail_file_id: string | null;
  pdf_file_id: string | null;
  cover_file_id: string | null;
  page2_file_id: string | null;
  page2_kind: Page2Kind | null;
  pdf_hash: string | null;
  pdf_checks: BrochureRow["pdfChecks"];
  pdf_size_bytes: number | null;
  author: { first_name: string; last_name: string; email: string } | null;
};

const COLUMNS =
  "id, template, template_version, status, data, author_id, created_at, updated_at, thumbnail_file_id, pdf_file_id, cover_file_id, page2_file_id, page2_kind, pdf_hash, pdf_checks, pdf_size_bytes, author:users!brochures_author_id_fkey(first_name, last_name, email)";

function toRow(r: DbRow): BrochureRow {
  const name = r.author ? `${r.author.first_name} ${r.author.last_name}`.trim() || r.author.email : "—";
  return {
    id: r.id,
    template: r.template,
    templateVersion: r.template_version,
    status: r.status,
    data: normalizeOwnerData(r.data),
    authorId: r.author_id,
    authorName: name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    thumbnailFileId: r.thumbnail_file_id,
    pdfFileId: r.pdf_file_id,
    coverFileId: r.cover_file_id,
    page2FileId: r.page2_file_id,
    page2Kind: r.page2_kind,
    pdfHash: r.pdf_hash,
    pdfChecks: r.pdf_checks,
    pdfSizeBytes: r.pdf_size_bytes,
  };
}

export type BrochureFilters = {
  q?: string;
  template?: BrochureTemplate | "";
  status?: BrochureStatus | "";
  /** Identifiant d'une personne, ou vide pour tout le monde. */
  author?: string;
  page?: number;
};

export const PAGE_SIZE = 20;

/** Liste filtrée et paginée. Tout membre voit toutes les plaquettes. */
export async function listBrochures(filters: BrochureFilters = {}) {
  const supabase = await createClient();
  const page = Math.max(1, filters.page ?? 1);
  let query = supabase
    .from("brochures")
    .select(COLUMNS, { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (filters.template) query = query.eq("template", filters.template);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.author) query = query.eq("author_id", filters.author);

  const q = filters.q?.trim();
  if (q) {
    // Recherche par adresse, ville, commune ou référence foncière. Les caractères qui ont un sens
    // dans la syntaxe de filtre sont retirés de la saisie.
    const term = q.replace(/[,()*%\\]/g, " ").replace(/\s+/g, " ").trim();
    if (term) {
      const like = `*${term}*`;
      query = query.or(
        ["address", "city", "district", "land_title"].map((k) => `data->>${k}.ilike.${like}`).join(","),
      );
    }
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  return { rows: ((data ?? []) as unknown as DbRow[]).map(toRow), total: count ?? 0, page };
}

export async function getBrochure(id: string): Promise<BrochureRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("brochures").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toRow(data as unknown as DbRow) : null;
}

/** Les personnes qui ont créé au moins une plaquette, pour le filtre « Créée par ». */
export async function listAuthors() {
  const supabase = await createClient();
  const { data } = await supabase.from("users").select("id, first_name, last_name, email").order("first_name");
  return (data ?? []).map((u) => ({ id: u.id as string, name: `${u.first_name} ${u.last_name}`.trim() || (u.email as string) }));
}

/** « 2 déc. 2026 », à l'heure de Dakar. */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Dakar",
  }).format(new Date(iso));
}
