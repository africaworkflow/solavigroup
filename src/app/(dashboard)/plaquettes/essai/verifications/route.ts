import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { renderOwnerPdf } from "@/sections/plaquettes/pdf/server";
import { FIXTURES, type FixtureId } from "@/sections/plaquettes/templates/owner/fixtures";

/** Vérifications automatiques d'une plaquette de test (SPEC §8), en JSON. */
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const id = (request.nextUrl.searchParams.get("jeu") ?? "bourguiba") as FixtureId;
  const fixture = FIXTURES[id];
  if (!fixture) return NextResponse.json({ error: "Jeu de données inconnu." }, { status: 404 });

  try {
    const { pdf, pdfChecks, layoutChecks } = await renderOwnerPdf(fixture.data, fixture.visuals);
    return NextResponse.json(
      { checks: [...pdfChecks, ...layoutChecks], sizeBytes: pdf.length },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Rendu PDF :", error);
    return NextResponse.json({ error: "Le PDF n’a pas pu être fabriqué." }, { status: 500 });
  }
}
