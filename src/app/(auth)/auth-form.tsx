"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmEmailLink, requestPasswordReset, setNewPassword, signIn, type FormState } from "../actions";

const formStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 20 };

function Heading({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <div>
      <p className="eyebrow" style={{ marginBottom: 12 }}>
        {eyebrow}
      </p>
      <h1 className="page-title" style={{ marginBottom: 10 }}>
        {title}
      </h1>
      <p className="page-lead">{lead}</p>
    </div>
  );
}

function ErrorMessage({ state }: { state: FormState }) {
  if (!state?.error) return null;
  return (
    <p className="notice" role="alert">
      {state.error}
    </p>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} style={formStyle}>
      <Heading
        eyebrow="Espace interne"
        title="Bienvenue chez Solavi Group"
        lead="Connectez-vous pour accéder aux outils de l’entreprise."
      />
      <div className="field">
        <label htmlFor="email">Adresse e-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom.nom@solavigroup.com"
          className="input"
        />
      </div>
      <div className="field">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <label htmlFor="password">Mot de passe</label>
          <Link href="/mot-de-passe-oublie" style={{ fontSize: 14 }}>
            Mot de passe oublié ?
          </Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" className="input" />
      </div>
      <ErrorMessage state={state} />
      <button type="submit" className="btn btn--primary" style={{ fontSize: 16 }}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
      <p
        className="muted"
        style={{ paddingTop: 16, borderTop: "1px solid var(--hairline)", fontSize: 14, lineHeight: 1.55 }}
      >
        Pas encore de compte ? Les accès sont créés par un administrateur de Solavi Group.
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  return (
    <form action={action} style={formStyle}>
      <Heading
        eyebrow="Espace interne"
        title="Mot de passe oublié"
        lead="Saisissez votre adresse e-mail : vous recevrez un lien pour choisir un nouveau mot de passe."
      />
      {state?.done ? (
        <p className="notice notice--ok" role="status">
          Si un compte existe pour cette adresse, un e-mail vient de partir. Pensez à regarder vos indésirables.
        </p>
      ) : (
        <>
          <div className="field">
            <label htmlFor="email">Adresse e-mail</label>
            <input id="email" name="email" type="email" autoComplete="email" className="input" />
          </div>
          <ErrorMessage state={state} />
          <button type="submit" className="btn btn--primary">
            {pending ? "Envoi…" : "Recevoir le lien"}
          </button>
        </>
      )}
      <Link href="/connexion" className="btn btn--link" style={{ alignSelf: "flex-start" }}>
        Retour à la connexion
      </Link>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(setNewPassword, undefined);
  return (
    <form action={action} style={formStyle}>
      <Heading
        eyebrow="Espace interne"
        title="Choisir un mot de passe"
        lead="Il vous servira à vous connecter au dashboard de Solavi Group."
      />
      <div className="field">
        <label htmlFor="password">Nouveau mot de passe</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          aria-describedby="password-help"
          className="input"
        />
        <p id="password-help" className="field__help">
          8 caractères au moins.
        </p>
      </div>
      <ErrorMessage state={state} />
      <button type="submit" className="btn btn--primary">
        {pending ? "Enregistrement…" : "Enregistrer et me connecter"}
      </button>
    </form>
  );
}

/** Page d'arrivée d'un lien d'invitation ou de réinitialisation : un bouton, et la vérification au clic. */
export function ConfirmLinkForm({
  tokenHash,
  type,
  next,
  signedInAs,
}: {
  tokenHash: string;
  type: string;
  next: string;
  /** Personne déjà connectée dans ce navigateur, le cas échéant. */
  signedInAs: string | null;
}) {
  const [state, action, pending] = useActionState(confirmEmailLink, undefined);
  const invite = type === "invite";
  const complete = Boolean(tokenHash && type);

  return (
    <form action={action} style={formStyle}>
      <Heading
        eyebrow="Espace interne"
        title={invite ? "Bienvenue chez Solavi Group" : "Nouveau mot de passe"}
        lead={
          invite
            ? "Votre accès au dashboard est prêt. Choisissez votre mot de passe pour vous connecter."
            : "Choisissez un nouveau mot de passe pour vous connecter au dashboard."
        }
      />
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="next" value={next} />
      {!complete && (
        <p className="notice" role="alert">
          Ce lien est incomplet. Demandez-en un nouveau à un administrateur de Solavi Group.
        </p>
      )}
      <ErrorMessage state={state} />
      {complete && signedInAs && !state?.error && (
        <p className="notice" role="alert">
          <span>
            <strong style={{ fontWeight: 500 }}>Vous êtes déjà connecté en tant que {signedInAs}.</strong> Ce lien
            ouvre le compte de la personne invitée : envoyez-le-lui plutôt que de l’ouvrir ici. Si vous continuez, ce
            navigateur passera sur son compte.
          </span>
        </p>
      )}
      {complete && !state?.error && (
        <button
          type="submit"
          className={signedInAs ? "btn btn--secondary" : "btn btn--primary"}
          style={{ fontSize: 16 }}
        >
          {pending
            ? "Vérification…"
            : signedInAs
              ? "Continuer quand même"
              : invite
                ? "Choisir mon mot de passe"
                : "Choisir un nouveau mot de passe"}
        </button>
      )}
      <Link href={signedInAs ? "/" : "/connexion"} className={signedInAs ? "btn btn--primary" : "btn btn--link"} style={{ alignSelf: signedInAs ? "stretch" : "flex-start" }}>
        {signedInAs ? "Revenir au dashboard" : "Aller à la connexion"}
      </Link>
    </form>
  );
}
