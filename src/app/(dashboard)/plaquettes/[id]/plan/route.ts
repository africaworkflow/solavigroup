import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  latestPlan,
  readingStatus,
  savePlanCorrection,
  startPlanReading,
  UnreadablePlanError,
} from "@/sections/plaquettes/plan/jobs";
import { normalizePlan } from "@/sections/plaquettes/plan/types";
import { getBrochure } from "@/sections/plaquettes/server/brochures";

/** La lecture d'un plan dure environ deux minutes, en tâche de fond après la réponse. */
export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () => NextResponse.json({ error: "Connexion requise." }, { status: 401 });

/** État de la dernière lecture et plan rangé dans la plaquette. */
export async function GET(_request: NextRequest, { params }: Ctx) {
  if (!(await getCurrentUser())) return unauthorized();
  const { id } = await params;
  const [reading, brochure, latest] = await Promise.all([readingStatus(id), getBrochure(id), latestPlan(id)]);
  if (!brochure) return NextResponse.json({ error: "Plaquette introuvable." }, { status: 404 });
  return NextResponse.json(
    { reading, plan: latest?.plan ?? null, page2FileId: brochure.page2FileId, page2Kind: brochure.page2Kind },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

/** Import du plan cadastral et lancement de la lecture. */
export async function POST(request: NextRequest, { params }: Ctx) {
  if (!(await getCurrentUser())) return unauthorized();
  const { id } = await params;
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Aucun plan reçu." }, { status: 400 });
  if (file.type === "application/pdf") {
    return NextResponse.json(
      { error: "Les PDF ne sont pas encore pris en charge : importez une photo ou un scan en image (JPEG, PNG)." },
      { status: 415 },
    );
  }
  try {
    const readingId = await startPlanReading(id, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ readingId });
  } catch (error) {
    if (error instanceof UnreadablePlanError) {
      return NextResponse.json({ error: "Ce fichier n’a pas pu être lu comme une image." }, { status: 422 });
    }
    console.error("Plan :", error);
    return NextResponse.json({ error: "La lecture n’a pas pu être lancée. Réessayez." }, { status: 500 });
  }
}

/** « Corriger le tracé » : nouveaux sommets de la parcelle, puis nouveau dessin. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const latest = await latestPlan(id);
  if (!latest) return NextResponse.json({ error: "Aucun plan lu pour cette plaquette." }, { status: 404 });

  const body = await request.json().catch(() => null);
  const plan = normalizePlan({ ...latest.plan, parcel: body?.parcel, corrected: true });
  if (!plan) return NextResponse.json({ error: "Le tracé doit avoir au moins trois sommets." }, { status: 400 });

  try {
    const page2FileId = await savePlanCorrection(id, latest.readingId, plan, user.id);
    revalidatePath("/plaquettes");
    return NextResponse.json({ plan, page2FileId });
  } catch (error) {
    console.error("Correction du tracé :", error);
    return NextResponse.json({ error: "Le tracé n’a pas pu être enregistré. Réessayez." }, { status: 500 });
  }
}
