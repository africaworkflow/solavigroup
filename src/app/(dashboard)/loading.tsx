import styles from "./loading.module.css";

/**
 * Affiché dès le clic sur une entrée du menu ou un lien, pendant que le serveur prépare la page :
 * le menu reste en place, la zone de contenu montre la forme de l'écran à venir.
 */
export default function Loading() {
  return (
    <div className={styles.skeleton} role="status" aria-live="polite">
      <span className="visually-hidden">Chargement…</span>
      <div className={styles.eyebrow} />
      <div className={styles.title} />
      <div className={styles.lead} />
      <div className={styles.row}>
        <div className={styles.block} />
        <div className={styles.block} />
      </div>
      <div className={styles.line} />
      <div className={styles.line} />
      <div className={styles.line} />
    </div>
  );
}
