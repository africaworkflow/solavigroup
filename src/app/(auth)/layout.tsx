import styles from "./auth.module.css";

/** Écran 1 : colonne de formulaire à gauche, image d'ambiance à droite. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.screen}>
      <div className={styles.column}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marque/solavi-monogram-green.svg" alt="Solavi Group" width={36} height={36} />
        <div className={styles.form}>{children}</div>
        <p className={styles.footer}>Solavi Group · Usage interne</p>
      </div>
      <div className={styles.visual}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/connexion-hall.jpg" alt="Vue d’ambiance d’une résidence Solavi" />
      </div>
    </div>
  );
}
