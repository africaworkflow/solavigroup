import Link from "next/link";
import styles from "./plaquettes.module.css";

export const STEPS = [
  { slug: "gabarit", label: "Gabarit" },
  { slug: "terrain", label: "Terrain et proposition" },
  { slug: "visuel", label: "Visuel" },
  { slug: "apercu", label: "Aperçu et PDF" },
] as const;

export type StepSlug = (typeof STEPS)[number]["slug"];

/**
 * Ligne d'étapes (composant Stepper). Pour une plaquette existante, chaque étape est un lien :
 * on peut revenir en arrière ou avancer sans rien perdre.
 */
export function Stepper({ current, brochureId }: { current: StepSlug; brochureId?: string }) {
  const currentIndex = STEPS.findIndex((s) => s.slug === current);
  return (
    <ol className={styles.steps}>
      {STEPS.map((s, i) => {
        const state = i < currentIndex ? styles.stepDone : i === currentIndex ? styles.stepCurrent : "";
        const content = (
          <>
            <span className={styles.dot} aria-hidden="true">
              {i + 1}
            </span>
            {s.label}
          </>
        );
        return (
          <li key={s.slug} className={`${styles.step} ${state}`} aria-current={i === currentIndex ? "step" : undefined}>
            {brochureId && i !== currentIndex ? (
              <Link href={`/plaquettes/${brochureId}/${s.slug}`}>
                {content}
                <span className="visually-hidden">{i < currentIndex ? " (faite)" : " (à venir)"}</span>
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ol>
  );
}
