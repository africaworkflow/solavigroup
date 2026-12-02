import { NewPasswordForm } from "../auth-form";

export const metadata = { title: "Choisir un mot de passe" };

// Atteinte depuis le lien d'un e-mail (mot de passe oublié, puis invitation au lot 7),
// après /auth/confirm qui ouvre la session.
export default function NouveauMotDePassePage() {
  return <NewPasswordForm />;
}
