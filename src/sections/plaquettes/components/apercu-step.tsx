"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DownloadIcon } from "@/components/icons";
import { PageFrame } from "./live-preview";
import pstyles from "./plaquettes.module.css";
import styles from "./apercu-step.module.css";

type Check = { id: string; ok: boolean; message: string };
type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; checks: Check[]; sizeBytes: number; fileName: string };

const PAGES = ["Couverture", "La proposition", "La résidence", "L’équipe"];

/** Où corriger un point à revoir. */
const FIX: Record<string, { step: string; label: string }> = {
  fields: { step: "terrain?completer=1", label: "Compléter les données" },
  amounts: { step: "terrain", label: "Modifier les chiffres" },
  "cover-title": { step: "terrain", label: "Modifier le titre" },
  overflow: { step: "terrain", label: "Raccourcir le programme" },
  mention: { step: "visuel", label: "Revoir la légende" },
  visuals: { step: "visuel", label: "Ajouter le visuel" },
};

/** Les vérifications de l'écran 7 : champs saisis, puis les six de la SPEC §8, à partir du rendu. */
function displayed(checks: Check[]): Check[] {
  const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
  const fontOk = (byId.fonts?.ok ?? true) && (byId.glyphs?.ok ?? true);
  const list: (Check | undefined)[] = [
    byId.fields,
    byId.amounts,
    {
      id: "fonts",
      ok: fontOk,
      message: fontOk
        ? "Accents et m² s’affichent dans la bonne police."
        : "Un caractère sort dans une police de remplacement.",
    },
    byId["cover-title"],
    byId.mention,
    byId.overflow,
    byId.visuals,
  ];
  if (byId.pages && !byId.pages.ok) list.push(byId.pages);
  return list.filter((c): c is Check => Boolean(c));
}

/** Écran 7 : les quatre pages, les vérifications indicatives, le téléchargement. */
export function ApercuStep({
  brochureId,
  html,
  fileName,
  blockedReason,
}: {
  brochureId: string;
  html: string;
  fileName: string;
  /** Ce qui manque pour télécharger (champ vide, visuel absent) ; vide si la plaquette est complète. */
  blockedReason: string;
}) {
  const [state, setState] = useState<State>({ status: "loading" });

  const run = useCallback(async () => {
    try {
      const res = await fetch(`/plaquettes/${brochureId}/verifications`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Le PDF n’a pas pu être fabriqué.");
      setState({ status: "done", checks: body.checks, sizeBytes: body.sizeBytes, fileName: body.fileName });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Le PDF n’a pas pu être fabriqué." });
    }
  }, [brochureId]);

  useEffect(() => {
    // Le rendu prend quelques secondes : lancé en arrière-plan, l'écran reste utilisable (SPEC §9).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run();
  }, [run]);

  const size =
    state.status === "done" ? `${(state.sizeBytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo` : "";

  return (
    <>
      <div className={styles.pages}>
        {PAGES.map((name, i) => (
          <figure key={name} className={styles.page}>
            <PageFrame html={html} page={i + 1} title={`Page ${i + 1} : ${name}`} />
            <figcaption className={styles.pageCaption}>
              {i + 1} · {name}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className={styles.layout}>
        <section aria-labelledby="verifs" className={styles.checks}>
          <h2 id="verifs" className={styles.h2}>
            Vérifications automatiques
          </h2>
          {state.status === "loading" && (
            <p className="small muted" role="status">
              Fabrication du PDF et relecture… quelques secondes.
            </p>
          )}
          {state.status === "error" && (
            <div role="alert" className={styles.error}>
              <p className="notice">
                {state.message} Vous pouvez réessayer ; le téléchargement relance aussi la fabrication.
              </p>
              <button
                type="button"
                className="btn btn--secondary btn--compact"
                onClick={() => {
                  setState({ status: "loading" });
                  run();
                }}
              >
                Réessayer
              </button>
            </div>
          )}
          {state.status === "done" && (
            <ul className={styles.list}>
              {displayed(state.checks).map((c) => (
                <li key={c.id} className={styles.item}>
                  <span className={c.ok ? styles.dotOk : styles.dotReview} aria-hidden="true">
                    {c.ok ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7" />
                      </svg>
                    ) : (
                      "!"
                    )}
                  </span>
                  <span>
                    {!c.ok && <strong className={styles.review}>À revoir. </strong>}
                    {c.message}
                    {!c.ok && FIX[c.id] && (
                      <>
                        {" "}
                        <Link href={`/plaquettes/${brochureId}/${FIX[c.id].step}`}>{FIX[c.id].label}</Link>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.note}>
            Un champ vide ou un visuel manquant empêche le téléchargement. Les autres points sont des avertissements :
            le PDF reste téléchargeable.
          </p>
        </section>

        <aside className={styles.file}>
          <div>
            <p className={styles.fileLabel}>Fichier</p>
            <p className={styles.fileName}>{state.status === "done" ? state.fileName : fileName}</p>
            <p className={styles.fileMeta}>4 pages A4{size ? ` · ${size}` : ""}</p>
          </div>
          {blockedReason ? (
            <>
              <button type="button" className="btn btn--primary" disabled aria-describedby="blocked-reason">
                <DownloadIcon />
                Télécharger le PDF
              </button>
              <p id="blocked-reason" className="notice">
                <span>
                  {blockedReason}{" "}
                  <Link href={`/plaquettes/${brochureId}/terrain?completer=1`}>Compléter les données</Link>
                  {" · "}
                  <Link href={`/plaquettes/${brochureId}/visuel`}>Ajouter les visuels</Link>
                </span>
              </p>
            </>
          ) : (
            <>
              <a href={`/plaquettes/${brochureId}/pdf`} className="btn btn--primary">
                <DownloadIcon />
                Télécharger le PDF
              </a>
              <p className={styles.fileNote}>
                Au téléchargement, la plaquette passe à l’état « PDF prêt » dans la liste. Elle reste modifiable
                ensuite.
              </p>
            </>
          )}
        </aside>
      </div>

      <div className={pstyles.stepFooter} style={{ marginTop: 36 }}>
        <Link href={`/plaquettes/${brochureId}/visuel`} className={pstyles.backLink}>
          Retour au visuel
        </Link>
        <span className={pstyles.spacer} />
        <Link href={`/plaquettes/${brochureId}/terrain`} className="btn btn--secondary">
          Modifier les données
        </Link>
      </div>
    </>
  );
}
