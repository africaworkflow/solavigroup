import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ApercuStep } from "@/sections/plaquettes/components/apercu-step";
import { Stepper } from "@/sections/plaquettes/components/stepper";
import styles from "@/sections/plaquettes/components/plaquettes.module.css";
import { getBrochure } from "@/sections/plaquettes/server/brochures";
import { pdfFileName } from "@/sections/plaquettes/templates/owner/format";
import { renderOwnerBrochure } from "@/sections/plaquettes/templates/owner/render";
import { readiness, readinessMessage } from "@/sections/plaquettes/readiness";
import { brochureVisuals } from "@/sections/plaquettes/visuals";

export const metadata = { title: "Aperçu et PDF · Plaquette" };

/** Écran 7 : les quatre pages, les vérifications automatiques, le téléchargement. */
export default async function ApercuPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Session et données en parallèle : une seule attente du serveur de données.
  const [, brochure] = await Promise.all([requireUser(), getBrochure(id)]);
  if (!brochure) notFound();
  const html = renderOwnerBrochure(brochure.data, { visuals: brochureVisuals(brochure) });

  return (
    <div style={{ maxWidth: 1120 }}>
      <p className={styles.crumb}>
        <Link href="/plaquettes">Plaquettes</Link>&nbsp;&nbsp;/&nbsp;&nbsp;{brochure.data.address || "Nouvelle plaquette"}
      </p>
      <h1 className={styles.title}>Aperçu et PDF</h1>
      <Stepper current="apercu" brochureId={id} />
      <ApercuStep
        brochureId={id}
        html={html}
        fileName={pdfFileName(brochure.data.address)}
        blockedReason={readinessMessage(readiness(brochure))}
      />
    </div>
  );
}
