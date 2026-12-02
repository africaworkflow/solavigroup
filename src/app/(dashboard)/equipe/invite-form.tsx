"use client";

import { useActionState, useState } from "react";
import { invite, type InviteState } from "./actions";
import { LinkPanel } from "./link-panel";
import styles from "./equipe.module.css";

/** « Inviter une personne » (écran 8). */
export function InviteForm() {
  const [state, action, pending] = useActionState<InviteState, FormData>(invite, { status: "idle" });
  const [formKey, setFormKey] = useState(0);
  const [shown, setShown] = useState<InviteState | null>(null);
  // Affiche le lien de la dernière invitation réussie, et vide le formulaire pour la suivante.
  if (state.status === "done" && shown !== state) {
    setShown(state);
    setFormKey((k) => k + 1);
  }

  return (
    <div className={styles.inviteBox}>
      <form key={formKey} action={action} className={styles.inviteForm}>
        <h2 className="section-title">Inviter une personne</h2>
        <div className="field">
          <label htmlFor="inv-nom">Prénom et nom</label>
          <input id="inv-nom" name="name" type="text" autoComplete="off" className="input" />
        </div>
        <div className="field">
          <label htmlFor="inv-mail">Adresse e-mail</label>
          <input id="inv-mail" name="email" type="email" autoComplete="off" className="input" />
        </div>
        <fieldset className={styles.roles}>
          <legend className="field__label" style={{ marginBottom: 8 }}>
            Rôle
          </legend>
          <label className={styles.role}>
            <input type="radio" name="role" value="member" defaultChecked />
            <span>
              <span className={styles.roleTitle}>Membre</span>
              <span className={styles.roleText}>Utilise les outils du dashboard.</span>
            </span>
          </label>
          <label className={styles.role}>
            <input type="radio" name="role" value="admin" />
            <span>
              <span className={styles.roleTitle}>Administrateur</span>
              <span className={styles.roleText}>Gère aussi les comptes et les accès.</span>
            </span>
          </label>
        </fieldset>
        {state.status === "error" && (
          <p className="notice" role="alert">
            {state.message}
          </p>
        )}
        <button type="submit" className="btn btn--primary">
          {pending ? "Création…" : "Envoyer l’invitation"}
        </button>
        <p className="field__help" style={{ fontSize: 14 }}>
          La personne reçoit un lien pour choisir son mot de passe.
        </p>
      </form>
      {shown?.status === "done" && (
        <LinkPanel name={shown.name} email={shown.email} link={shown.link} onClose={() => setShown(null)} />
      )}
    </div>
  );
}
