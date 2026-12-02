import { fullName, getCurrentUser } from "@/lib/auth";
import { ConfirmLinkForm } from "../../auth-form";

export const metadata = { title: "Votre accès" };

/**
 * Cible des liens envoyés (invitation, mot de passe oublié). La page s'affiche sans rien vérifier ;
 * le jeton n'est utilisé qu'au clic sur le bouton (voir confirmEmailLink).
 * Si quelqu'un est déjà connecté dans ce navigateur (un administrateur qui teste le lien qu'il
 * vient de créer), la page le prévient avant de changer de compte.
 */
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
}) {
  const [{ token_hash: tokenHash = "", type = "", next = "/" }, current] = await Promise.all([
    searchParams,
    getCurrentUser(),
  ]);
  return (
    <ConfirmLinkForm
      tokenHash={tokenHash}
      type={type}
      next={next}
      signedInAs={current && current.status === "active" ? fullName(current) : null}
    />
  );
}
