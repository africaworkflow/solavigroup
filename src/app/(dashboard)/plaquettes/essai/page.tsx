import Link from "next/link";
import { DownloadIcon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { BrochurePreview } from "@/sections/plaquettes/components/brochure-preview";
import { ChecksPanel } from "@/sections/plaquettes/components/checks-panel";
import { FIXTURES, type FixtureId } from "@/sections/plaquettes/templates/owner/fixtures";
import { renderOwnerBrochure } from "@/sections/plaquettes/templates/owner/render";
import styles from "./essai.module.css";

export const metadata = { title: "Plaquettes de test" };

/**
 * Lot 2 : le gabarit alimenté par des jeux de données fixes, l'aperçu et le PDF.
 * Sert de banc d'essai jusqu'à ce que la saisie (lot 3) existe.
 */
export default async function EssaiPage({ searchParams }: { searchParams: Promise<{ jeu?: string }> }) {
  await requireUser();
  const { jeu } = await searchParams;
  const id: FixtureId = jeu && jeu in FIXTURES ? (jeu as FixtureId) : "bourguiba";
  const fixture = FIXTURES[id];
  const html = renderOwnerBrochure(fixture.data, { visuals: fixture.visuals, screen: true });

  return (
    <>
      <p className="eyebrow">Plaquettes</p>
      <h1 className="page-title" style={{ marginBottom: 8 }}>
        Plaquettes de test
      </h1>
      <p className="page-lead" style={{ marginBottom: 24 }}>
        Le gabarit Propriétaire avec des données fixes : l’aperçu est le même document que le PDF.
      </p>

      <div className={styles.tabs} role="tablist" aria-label="Jeu de données">
        {Object.entries(FIXTURES).map(([key, f]) => (
          <Link
            key={key}
            href={`/plaquettes/essai?jeu=${key}`}
            prefetch={false}
            role="tab"
            aria-selected={key === id}
            className={key === id ? `${styles.tab} ${styles.tabCurrent}` : styles.tab}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className={styles.layout}>
        <div className={styles.preview}>
          <BrochurePreview key={id} html={html} title={`Aperçu : ${fixture.label}`} />
        </div>

        <aside className={styles.side}>
          <a href={`/plaquettes/essai/pdf?jeu=${id}`} className="btn btn--primary" download>
            <DownloadIcon />
            Télécharger le PDF
          </a>
          <h2 className="section-title">Vérifications automatiques</h2>
          <ChecksPanel key={id} url={`/plaquettes/essai/verifications?jeu=${id}`} />
        </aside>
      </div>
    </>
  );
}
