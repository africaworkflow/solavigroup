"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import styles from "./shell.module.css";

/** Entrée du menu latéral ; marque la page courante (aria-current). L'icône est passée en enfant. */
export function SidebarLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const current =
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={current ? `${styles.navLink} ${styles.navLinkCurrent}` : styles.navLink}
    >
      {children}
      {label}
    </Link>
  );
}

/**
 * Cadre du menu. Sur grand écran, colonne fixe à gauche.
 * Sous 800px : barre en haut avec la marque et un bouton « Menu » qui déplie les entrées.
 */
export function SidebarFrame({ brand, children }: { brand: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const bodyId = useId();
  // Le menu est ouvert pour une page donnée : il se referme de lui-même après une navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <nav aria-label="Navigation principale" className={styles.sidebar} data-open={open || undefined}>
      <div className={styles.sidebarHead}>
        {brand}
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          {open ? "Fermer" : "Menu"}
        </button>
      </div>
      <div id={bodyId} className={styles.sidebarBody}>
        {children}
      </div>
    </nav>
  );
}
