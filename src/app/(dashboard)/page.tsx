import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { SECTIONS } from "@/sections";
import styles from "./home.module.css";

export const metadata = { title: "Accueil" };

export default async function HomePage() {
  const user = await requireUser();

  return (
    <>
      <p className="eyebrow">Accueil</p>
      <h1 className="page-title" style={{ marginBottom: 8 }}>
        Bonjour, {user.firstName || user.email}
      </h1>
      <p className="page-lead" style={{ marginBottom: 40 }}>
        Les outils de Solavi Group, au même endroit.
      </p>

      <h2 className="section-title" style={{ marginBottom: 16 }}>
        Vos outils
      </h2>
      <div className={styles.cards}>
        {SECTIONS.map((s) => (
          <div key={s.id} className={styles.card}>
            <s.icon size={28} strokeWidth={1.4} />
            <div>
              <h3 className={styles.cardTitle}>{s.label}</h3>
              <p className={styles.cardText}>{s.description}</p>
            </div>
            <div className={`${styles.cardActions} actions-stack`}>
              {s.actions.map((a, i) => (
                <Link
                  key={a.href}
                  href={a.href}
                  className={`btn btn--compact ${i === 0 ? "btn--primary" : "btn--secondary"}`}
                >
                  {a.icon ? <a.icon /> : null}
                  {a.label}
                </Link>
              ))}
            </div>
          </div>
        ))}

        <div className={styles.next}>
          <h3 className="section-title">Prochain outil</h3>
          <p className={styles.cardText}>
            Les nouvelles fonctionnalités apparaîtront ici au fur et à mesure.
          </p>
        </div>
      </div>

      {/* Les blocs des sections arrivent après le reste de l'accueil, sans le retarder. */}
      {SECTIONS.map((s) =>
        s.HomeWidget ? (
          <Suspense key={s.id} fallback={<p className="small muted">Chargement…</p>}>
            <s.HomeWidget />
          </Suspense>
        ) : null,
      )}
    </>
  );
}
