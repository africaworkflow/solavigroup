import Link from "next/link";
import { BrochureTable } from "./components/brochure-table";
import { listBrochures } from "./server/brochures";

/** « Dernières plaquettes » sur l'accueil : les cinq dernières modifiées, de toute l'équipe. */
export async function LatestBrochures() {
  const { rows, total } = await listBrochures({ page: 1 });
  const latest = rows.slice(0, 5);

  return (
    <section aria-labelledby="dernieres-plaquettes">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
        <h2 id="dernieres-plaquettes" className="section-title">
          Dernières plaquettes
        </h2>
        {total > latest.length && (
          <Link href="/plaquettes" className="small">
            Voir les {total} plaquettes
          </Link>
        )}
      </div>
      {latest.length ? (
        <BrochureTable rows={latest} caption="Dernières plaquettes" />
      ) : (
        <div className="empty">
          <p className="section-title">Pas encore de plaquette</p>
          <p className="muted" style={{ fontWeight: 300, marginBottom: 8 }}>
            Les plaquettes créées par l’équipe apparaîtront ici.
          </p>
          <Link href="/plaquettes/nouvelle" className="btn btn--secondary btn--compact">
            Nouvelle plaquette
          </Link>
        </div>
      )}
    </section>
  );
}
