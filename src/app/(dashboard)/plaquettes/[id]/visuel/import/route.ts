import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { importBrochureImage, removeBrochureImage, UnreadableImageError, type Slot } from "@/sections/plaquettes/server/images";

const slotOf = (v: FormDataEntryValue | string | null): Slot | null => (v === "cover" || v === "page2" ? v : null);

/** Import d'une image pour la couverture ou la page 2 (écran 6). */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await params;
  const form = await request.formData();
  const slot = slotOf(form.get("slot"));
  const file = form.get("file");
  if (!slot || !(file instanceof File)) return NextResponse.json({ error: "Aucune image reçue." }, { status: 400 });

  try {
    const result = await importBrochureImage(id, slot, Buffer.from(await file.arrayBuffer()));
    revalidatePath("/plaquettes");
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof UnreadableImageError) {
      return NextResponse.json(
        { error: "Ce fichier n’a pas pu être lu comme une image. Essayez une photo JPEG ou PNG." },
        { status: 422 },
      );
    }
    console.error("Import d’image :", error);
    return NextResponse.json({ error: "L’image n’a pas pu être enregistrée. Réessayez." }, { status: 500 });
  }
}

/** Retire l'image d'un emplacement. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await params;
  const slot = slotOf(request.nextUrl.searchParams.get("slot"));
  if (!slot) return NextResponse.json({ error: "Emplacement inconnu." }, { status: 400 });
  await removeBrochureImage(id, slot);
  return NextResponse.json({ ok: true });
}
