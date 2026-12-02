import { ConfirmLinkForm } from "../../auth-form";

export const metadata = { title: "Votre accès" };

/**
 * Cible des liens envoyés (invitation, mot de passe oublié). La page s'affiche sans rien vérifier ;
 * le jeton n'est utilisé qu'au clic sur le bouton (voir confirmEmailLink).
 */
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
}) {
  const { token_hash: tokenHash = "", type = "", next = "/" } = await searchParams;
  return <ConfirmLinkForm tokenHash={tokenHash} type={type} next={next} />;
}
