import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { ensurePdf } from "@/sections/plaquettes/server/pdf";

/** Étape 4 : fabrique le PDF si besoin et renvoie les vérifications automatiques (SPEC §8). */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await params;
  try {
    const pdf = await ensurePdf(id);
    if (!pdf) return NextResponse.json({ error: "Plaquette introuvable." }, { status: 404 });
    revalidatePath("/plaquettes");
    revalidatePath("/");
    return NextResponse.json({ checks: pdf.checks, sizeBytes: pdf.sizeBytes, fileName: pdf.fileName });
  } catch (error) {
    console.error("PDF :", error);
    return NextResponse.json({ error: "Le PDF n’a pas pu être fabriqué." }, { status: 500 });
  }
}
