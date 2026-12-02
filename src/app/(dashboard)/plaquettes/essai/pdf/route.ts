import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { renderOwnerPdf } from "@/sections/plaquettes/pdf/server";
import { FIXTURES, type FixtureId } from "@/sections/plaquettes/templates/owner/fixtures";
import { pdfFileName } from "@/sections/plaquettes/templates/owner/format";

/** PDF d'une plaquette de test (lot 2). `?jeu=bourguiba` ou `?jeu=essai`. */
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) return new NextResponse("Connexion requise.", { status: 401 });

  const id = (request.nextUrl.searchParams.get("jeu") ?? "bourguiba") as FixtureId;
  const fixture = FIXTURES[id];
  if (!fixture) return new NextResponse("Jeu de données inconnu.", { status: 404 });

  const { pdf } = await renderOwnerPdf(fixture.data, fixture.visuals);
  const name = pdfFileName(fixture.data.address);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="plaquette.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
