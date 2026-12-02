import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Stepper } from "@/sections/plaquettes/components/stepper";
import { VisualForm } from "@/sections/plaquettes/components/visual-form";
import styles from "@/sections/plaquettes/components/plaquettes.module.css";
import { latestPlan } from "@/sections/plaquettes/plan/jobs";
import { getBrochure } from "@/sections/plaquettes/server/brochures";

export const metadata = { title: "Visuel · Plaquette" };

/** Écran 6 : la couverture puis le bandeau de la page 2. */
export default async function VisuelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Session et données en parallèle : une seule attente du serveur de données.
  const [, brochure, latest] = await Promise.all([requireUser(), getBrochure(id), latestPlan(id)]);
  if (!brochure) notFound();

  return (
    <div style={{ maxWidth: 1120 }}>
      <p className={styles.crumb}>
        <Link href="/plaquettes">Plaquettes</Link>&nbsp;&nbsp;/&nbsp;&nbsp;{brochure.data.address || "Nouvelle plaquette"}
      </p>
      <h1 className={styles.title}>Visuel</h1>
      <Stepper current="visuel" brochureId={id} />
      <VisualForm
        brochureId={id}
        initialData={brochure.data}
        initialCover={brochure.coverFileId}
        initialPage2={brochure.page2FileId}
        initialPage2Kind={brochure.page2Kind}
        initialPlan={latest?.plan ?? null}
      />
    </div>
  );
}
