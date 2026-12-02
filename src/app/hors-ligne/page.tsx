export const metadata = { title: "Hors connexion" };
export const dynamic = "force-static";

/** Affichée par le service worker quand l'appareil n'a plus de réseau. */
export default function HorsLignePage() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 16,
        maxWidth: 480,
        margin: "0 auto",
        padding: "40px 24px",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marque/solavi-monogram-green.svg" alt="Solavi Group" width={36} height={36} />
      <h1 className="page-title">Pas de connexion</h1>
      <p className="page-lead">
        Le dashboard a besoin d’internet pour afficher les plaquettes de l’équipe. Vérifiez le réseau, puis
        réessayez.
      </p>
      {/* Lien simple : un rechargement complet repasse par le réseau. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn btn--primary" style={{ alignSelf: "flex-start" }}>
        Réessayer
      </a>
    </main>
  );
}
