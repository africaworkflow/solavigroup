import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { signedUrl } from "@/lib/storage";
import { ensurePdf } from "@/sections/plaquettes/server/pdf";

/**
 * Télécharger le PDF. S'il manque ou ne correspond plus aux données, il est refait d'abord :
 * le téléchargement aboutit toujours, quelles que soient les vérifications.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return new NextResponse("Connexion requise.", { status: 401 });
  const { id } = await params;
  try {
    const pdf = await ensurePdf(id);
    if (!pdf) return new NextResponse("Plaquette introuvable.", { status: 404 });
    const url = await signedUrl(pdf.pdfFileId, pdf.fileName);
    if (!url) throw new Error("Lien de téléchargement indisponible.");
    return NextResponse.redirect(url);
  } catch (error) {
    console.error("PDF :", error);
    return new NextResponse("Le PDF n’a pas pu être fabriqué. Revenez en arrière et réessayez.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
