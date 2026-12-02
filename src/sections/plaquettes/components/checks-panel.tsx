"use client";

import { useCallback, useEffect, useState } from "react";

type Check = { id: string; ok: boolean; message: string };
type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; checks: Check[]; sizeBytes: number };

/**
 * « Vérifications automatiques » (SPEC §8, composant Feedback). Le rendu prend quelques secondes :
 * il est lancé en arrière-plan, la page reste utilisable. Aucune vérification ne bloque.
 */
export function ChecksPanel({ url }: { url: string }) {
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Erreur inconnue.");
      setState({ status: "done", checks: body.checks, sizeBytes: body.sizeBytes });
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : "Erreur inconnue." });
    }
  }, [url]);

  useEffect(() => {
    // Lancement au montage : l'état d'attente est déjà affiché, le résultat arrive de façon asynchrone.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (state.status === "loading") {
    return (
      <p className="small muted" role="status">
        Fabrication du PDF et relecture…
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div role="alert" style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
        <p className="notice">La relecture n’a pas abouti : {state.message} Le téléchargement reste possible.</p>
        <button
          type="button"
          className="btn btn--secondary btn--compact"
          onClick={() => {
            setState({ status: "loading" });
            load();
          }}
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        {state.checks.map((c) => (
          <li key={c.id} className={c.ok ? "notice notice--ok" : "notice"}>
            <span>
              {!c.ok && <strong style={{ fontWeight: 500 }}>À revoir. </strong>}
              {c.message}
            </span>
          </li>
        ))}
      </ul>
      <p className="small muted">
        PDF de 4 pages A4,{" "}
        <span className="nums">{(state.sizeBytes / 1024 / 1024).toFixed(1).replace(".", ",")}&nbsp;Mo</span>. Aucune
        vérification ne bloque le téléchargement.
      </p>
    </>
  );
}
