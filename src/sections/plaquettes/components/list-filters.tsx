"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import styles from "./list-filters.module.css";

type Option = { value: string; label: string };

/**
 * Recherche et filtres de la liste (écran 3). Formulaire GET : fonctionne sans JavaScript ;
 * avec, un filtre changé s'applique tout de suite et la recherche après une courte pause.
 */
export function ListFilters({
  q,
  template,
  status,
  author,
  authors,
}: {
  q: string;
  template: string;
  status: string;
  author: string;
  authors: Option[];
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // La liste reste affichée pendant la mise à jour ; un indicateur dit que la demande est partie.
  const [pending, startTransition] = useTransition();
  // La recherche garde sa saisie en cours ; elle se vide quand les filtres sont effacés ailleurs.
  const [text, setText] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    if (!q) setText("");
  }

  const apply = () => {
    if (!form.current) return;
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form.current)) if (typeof v === "string" && v.trim()) params.set(k, v.trim());
    startTransition(() => router.replace(`/plaquettes${params.size ? `?${params}` : ""}`, { scroll: false }));
  };

  return (
    <form
      ref={form}
      role="search"
      action="/plaquettes"
      className={styles.form}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <div className={`field ${styles.search}`}>
        <label htmlFor="q">Rechercher</label>
        <div className={`input ${styles.searchBox}`}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ink-muted)" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            id="q"
            name="q"
            type="search"
            value={text}
            placeholder="Adresse, ville, référence foncière"
            onChange={(e) => {
              setText(e.target.value);
              if (timer.current) clearTimeout(timer.current);
              timer.current = setTimeout(apply, 350);
            }}
          />
        </div>
      </div>
      <div className={`field ${styles.filter}`}>
        <label htmlFor="f-gabarit">Gabarit</label>
        <select id="f-gabarit" name="gabarit" className="input" value={template} onChange={apply}>
          <option value="">Tous</option>
          <option value="owner">Propriétaire</option>
        </select>
      </div>
      <div className={`field ${styles.filter}`}>
        <label htmlFor="f-etat">État</label>
        <select id="f-etat" name="etat" className="input" value={status} onChange={apply}>
          <option value="">Tous</option>
          <option value="ready">PDF prêt</option>
          <option value="draft">Brouillon</option>
        </select>
      </div>
      <div className={`field ${styles.filter}`}>
        <label htmlFor="f-auteur">Créée par</label>
        <select id="f-auteur" name="auteur" className="input" value={author} onChange={apply}>
          <option value="">Tout le monde</option>
          {authors.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </div>
      <p className={styles.pending} role="status" aria-live="polite">
        {pending ? "Mise à jour de la liste…" : ""}
      </p>
      <noscript>
        <button type="submit" className="btn btn--secondary btn--compact">
          Filtrer
        </button>
      </noscript>
    </form>
  );
}
