import Link from "next/link";
import { Stepper } from "./stepper";
import styles from "./plaquettes.module.css";
import step from "./template-step.module.css";

/**
 * Écran 4 : choix du gabarit. Un seul gabarit disponible (Propriétaire) ; Investisseur est
 * « En préparation » : un bloc en pointillés, pas une carte désactivée (composant Stepper).
 */
export function TemplateStep({
  brochureId,
  action,
  saved,
}: {
  brochureId?: string;
  action: string | ((formData: FormData) => void | Promise<void>);
  saved?: boolean;
}) {
  return (
    <>
      <p className={styles.crumb}>
        <Link href="/plaquettes">Plaquettes</Link>&nbsp;&nbsp;/&nbsp;&nbsp;Nouvelle plaquette
      </p>
      <h1 className={styles.title}>Nouvelle plaquette</h1>
      <Stepper current="gabarit" brochureId={brochureId} />

      <form action={action}>
        <fieldset className={step.fieldset}>
          <legend className={step.legend}>À qui s’adresse la plaquette ?</legend>
          <p className={step.help}>Le gabarit fixe la structure, le ton et les champs à remplir.</p>
          <div className={step.choices}>
            <label className={step.choice}>
              <div className={step.choiceHead}>
                <div>
                  <span className={step.choiceTitle}>Propriétaire</span>
                  <span className={step.choiceText}>
                    Proposition de partenariat adressée au propriétaire d’un terrain : montant, quote-part, places de
                    parking.
                  </span>
                </div>
                <input type="radio" name="template" value="owner" defaultChecked className={step.radio} />
              </div>
              <div className={step.pages}>
                {[1, 2, 3, 4].map((i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={`/images/plaquette-page-${i}.jpg`} alt={`Page ${i}`} width={663} height={936} />
                ))}
              </div>
              <span className={step.meta}>4 pages A4 · une illustration</span>
            </label>

            <div className={step.soon}>
              <div className={step.choiceHead} style={{ alignItems: "center" }}>
                <span className={step.choiceTitle} style={{ color: "var(--ink-muted)" }}>
                  Investisseur
                </span>
                <span className="pill pill--soon">En préparation</span>
              </div>
              <span className={step.choiceText}>Disponible dès que son contenu sera arrêté.</span>
            </div>
          </div>
        </fieldset>

        <div className={styles.stepFooter} style={{ marginTop: 36 }}>
          <Link href="/plaquettes" className={styles.backLink}>
            Annuler
          </Link>
          <span className={styles.spacer} />
          {saved && (
            <span className={styles.savedNote} role="status">
              Brouillon enregistré.
            </span>
          )}
          <button type="submit" name="intent" value="save" className="btn btn--secondary">
            Enregistrer le brouillon
          </button>
          <button type="submit" name="intent" value="continue" className="btn btn--primary">
            Continuer vers le terrain
          </button>
        </div>
      </form>
    </>
  );
}
