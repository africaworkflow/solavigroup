import Link from "next/link";
import { DownloadIcon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { formatSurface } from "../templates/owner/format";
import { formatDate, STATUS_LABEL, TEMPLATE_LABEL, type BrochureRow } from "../server/brochures";
import { readiness } from "../readiness";
import { fileUrl } from "../visuals";
import { RowMenu } from "./row-menu";
import styles from "./plaquettes.module.css";

/** Tableau des plaquettes (composant Table) : liste complète et « Dernières plaquettes » de l'accueil. */
export async function BrochureTable({ rows, caption }: { rows: BrochureRow[]; caption: string }) {
  const viewer = await getCurrentUser();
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
            const complete = readiness(b).ready;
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
                      <Link className={styles.rowTitle} href={`/plaquettes/${b.id}/terrain`}>
                        {b.data.address || "Sans adresse"}
                      </Link>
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
                  <div className={styles.rowActions}>
                  {b.status === "ready" && complete ? (
                    <a className={styles.rowAction} href={`/plaquettes/${b.id}/pdf`}>
                      <DownloadIcon />
                      Télécharger
                    </a>
                  ) : (
                    <Link className={styles.rowAction} href={`/plaquettes/${b.id}/terrain`}>
                      Reprendre
                    </Link>
                  )}
                  <RowMenu
                    id={b.id}
                    title={b.data.address || "Sans adresse"}
                    canDownload={complete}
                    canDelete={viewer?.role === "admin" || viewer?.id === b.authorId}
                  />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
