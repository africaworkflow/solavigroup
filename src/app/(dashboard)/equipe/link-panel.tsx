"use client";

import { useState } from "react";
import styles from "./equipe.module.css";

/**
 * Lien personnel pour choisir son mot de passe : à copier ou à envoyer depuis sa propre messagerie.
 * (L'envoi automatique attend l'adresse d'expédition de Solavi Group, point ouvert de la SPEC.)
 */
export function LinkPanel({ name, email, link, onClose }: { name: string; email: string; link: string; onClose?: () => void }) {
  const [copied, setCopied] = useState(false);
  const firstName = name.split(" ")[0] || "";
  const subject = "Votre accès au dashboard Solavi Group";
  const body = [
    `Bonjour${firstName ? ` ${firstName}` : ""},`,
    "",
    "Voici votre accès au dashboard de Solavi Group. Ce lien personnel vous permet de choisir votre mot de passe :",
    "",
    link,
    "",
    "Il ne sert qu’une fois. S’il a expiré, demandez-en un nouveau.",
  ].join("\n");
  const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className={styles.linkPanel} role="status">
      <p className={`notice notice--ok`}>
        <span>
          <strong style={{ fontWeight: 500 }}>{name}</strong> peut maintenant choisir son mot de passe avec ce lien
          personnel.
        </span>
      </p>
      <label className="field__label" htmlFor="invite-link">
        Lien d’invitation
      </label>
      <input id="invite-link" className={`input ${styles.linkInput}`} readOnly value={link} onFocus={(e) => e.target.select()} />
      <div className={styles.linkActions}>
        <button
          type="button"
          className="btn btn--primary btn--compact"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
          }}
        >
          {copied ? "Lien copié" : "Copier le lien"}
        </button>
        <a className="btn btn--secondary btn--compact" href={mailto}>
          Envoyer par e-mail
        </a>
        {onClose && (
          <button type="button" className="btn btn--link" onClick={onClose}>
            Fermer
          </button>
        )}
      </div>
      <p className="field__help">
        <strong style={{ fontWeight: 500, color: "var(--ink)" }}>N’ouvrez pas ce lien vous-même :</strong> il
        connecterait votre navigateur au compte de cette personne. Il ne sert qu’une fois et expire (1 heure par défaut,
        réglable dans Supabase) ; « Renvoyer le lien » en produit un nouveau.
      </p>
    </div>
  );
}
