"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteBrochure } from "../server/actions";
import styles from "./row-menu.module.css";

/**
 * Menu « … » d'une ligne de plaquette : modifier, aperçu, téléchargement, suppression.
 * La suppression demande une confirmation dans le menu même.
 */
export function RowMenu({
  id,
  title,
  canDownload,
  canDelete,
}: {
  id: string;
  title: string;
  /** Plaquette complète : le téléchargement est possible. */
  canDownload: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const menuId = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  /** Position du menu à l'écran : hors du tableau, qui défile et le couperait. */
  const [place, setPlace] = useState<{ top?: number; bottom?: number; right: number }>({ right: 0 });
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const close = () => {
    setOpen(false);
    setConfirming(false);
    setError("");
  };

  const openMenu = () => {
    const r = button.current!.getBoundingClientRect();
    const right = Math.max(8, window.innerWidth - r.right);
    // Ouvre vers le haut si la place manque en bas de l'écran.
    setPlace(window.innerHeight - r.bottom < 300 ? { bottom: window.innerHeight - r.top + 4, right } : { top: r.bottom + 4, right });
    setOpen(true);
  };

  // Fermeture au clic à l'extérieur, avec Échap, et si la page défile.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        button.current?.focus();
      }
    };
    const onScroll = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // Le premier élément du menu reçoit le focus à l'ouverture (navigation au clavier).
  useEffect(() => {
    if (open) box.current?.querySelector<HTMLElement>("[role=menu] a, [role=menu] button")?.focus();
  }, [open, confirming]);

  return (
    <div ref={box} className={styles.wrap}>
      <button
        ref={button}
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Actions pour ${title}`}
        onClick={() => (open ? close() : openMenu())}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>

      {open && (
        <div id={menuId} className={styles.menu} style={place} role="menu" aria-label={`Actions pour ${title}`}>
          {confirming ? (
            <div className={styles.confirm}>
              <p className={styles.confirmText}>
                Supprimer « {title} » ? Ses visuels et son PDF seront supprimés aussi. C’est définitif.
              </p>
              {error && (
                <p className="notice" role="alert">
                  {error}
                </p>
              )}
              <div className={styles.confirmActions}>
                <button
                  type="button"
                  role="menuitem"
                  className={`btn btn--secondary btn--compact ${styles.danger}`}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const result = await deleteBrochure(id);
                      if (result.ok) {
                        close();
                        router.refresh();
                      } else setError(result.error);
                    })
                  }
                >
                  {pending ? "Suppression…" : "Supprimer"}
                </button>
                <button type="button" role="menuitem" className="btn btn--link" onClick={() => setConfirming(false)}>
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <>
              <Link role="menuitem" className={styles.item} href={`/plaquettes/${id}/terrain`}>
                Modifier
              </Link>
              <Link role="menuitem" className={styles.item} href={`/plaquettes/${id}/visuel`}>
                Changer les visuels
              </Link>
              <Link role="menuitem" className={styles.item} href={`/plaquettes/${id}/apercu`}>
                Aperçu et vérifications
              </Link>
              {canDownload && (
                <a role="menuitem" className={styles.item} href={`/plaquettes/${id}/pdf`}>
                  Télécharger le PDF
                </a>
              )}
              {canDelete && (
                <>
                  <span className={styles.separator} role="separator" />
                  <button type="button" role="menuitem" className={styles.item} onClick={() => setConfirming(true)}>
                    Supprimer…
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
