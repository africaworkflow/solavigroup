import Link from "next/link";
import { DownloadIcon } from "@/components/icons";
import { formatSurface } from "../templates/owner/format";
import { formatDate, STATUS_LABEL, TEMPLATE_LABEL, type BrochureRow } from "../server/brochures";
import { fileUrl } from "../visuals";
import styles from "./plaquettes.module.css";

/** Tableau des plaquettes (composant Table) : liste complète et « Dernières plaquettes » de l'accueil. */
export function BrochureTable({ rows, caption }: { rows: BrochureRow[]; caption: string }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Plaquette</th>
            <th scope="col">Gabarit</th>
            <th scope="col">Créée par</th>
            <th scope="col">Date</th>
            <th scope="col">État</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => {
            const sub = [b.data.city, formatSurface(b.data.surface_m2)].filter(Boolean).join(" · ");
            return (
              <tr key={b.id}>
                <td>
                  <div className={styles.identity}>
                    {b.thumbnailFileId ? (
                      // Vignette de couverture : servie par un lien signé.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className={styles.thumb} src={fileUrl(b.thumbnailFileId)} alt="" />
                    ) : (
                      <div className={styles.thumbEmpty} aria-hidden="true" />
                    )}
                    <div>
                      <p className={styles.rowTitle}>{b.data.address || "Sans adresse"}</p>
                      {sub && <p className={styles.rowSub}>{sub}</p>}
                    </div>
                  </div>
                </td>
                <td>{TEMPLATE_LABEL[b.template]}</td>
                <td>{b.authorName}</td>
                <td className="nums">{formatDate(b.updatedAt)}</td>
                <td>
                  <span className={`pill ${b.status === "ready" ? "pill--ready" : "pill--draft"}`}>
                    {STATUS_LABEL[b.status]}
                  </span>
                </td>
                <td>
                  {b.status === "ready" && b.pdfFileId ? (
                    <a className={styles.rowAction} href={`/plaquettes/${b.id}/pdf`}>
                      <DownloadIcon />
                      Télécharger
                    </a>
                  ) : (
                    <Link className={styles.rowAction} href={`/plaquettes/${b.id}/terrain`}>
                      Reprendre
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
