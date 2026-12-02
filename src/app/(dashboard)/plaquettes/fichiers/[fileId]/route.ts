import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { signedUrl } from "@/lib/storage";

/** Fichier privé : redirige vers un lien signé de courte durée (SPEC §9). */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  if (!(await getCurrentUser())) return new NextResponse("Connexion requise.", { status: 401 });
  const { fileId } = await params;
  const url = await signedUrl(fileId);
  if (!url) return new NextResponse("Fichier introuvable.", { status: 404 });
  return NextResponse.redirect(url, { headers: { "Cache-Control": "private, max-age=60" } });
}
