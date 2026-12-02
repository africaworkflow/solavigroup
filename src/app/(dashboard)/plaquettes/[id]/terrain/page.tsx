import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Stepper } from "@/sections/plaquettes/components/stepper";
import { TerrainForm } from "@/sections/plaquettes/components/terrain-form";
import styles from "@/sections/plaquettes/components/plaquettes.module.css";
import { getBrochure } from "@/sections/plaquettes/server/brochures";

export const metadata = { title: "Terrain et proposition · Plaquette" };

export default async function TerrainPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ completer?: string }>;
}) {
  const { id } = await params;
  // Session et données en parallèle : une seule attente du serveur de données.
  const [, brochure] = await Promise.all([requireUser(), getBrochure(id)]);
  if (!brochure) notFound();

  return (
    <div style={{ maxWidth: 1120 }}>
      <p className={styles.crumb}>
        <Link href="/plaquettes">Plaquettes</Link>&nbsp;&nbsp;/&nbsp;&nbsp;
        {brochure.data.address || "Nouvelle plaquette"}
      </p>
      <h1 className={styles.title}>
        {brochure.data.address ? `Plaquette propriétaire, ${brochure.data.address}` : "Nouvelle plaquette propriétaire"}
      </h1>
      <Stepper current="terrain" brochureId={id} />
      <TerrainForm brochureId={id} initialData={brochure.data} completing={(await searchParams).completer === "1"} />
    </div>
  );
}
