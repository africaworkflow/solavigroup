import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { BrochureTable } from "@/sections/plaquettes/components/brochure-table";
import { ListFilters } from "@/sections/plaquettes/components/list-filters";
import {
  listAuthors,
  listBrochures,
  PAGE_SIZE,
  type BrochureStatus,
  type BrochureTemplate,
} from "@/sections/plaquettes/server/brochures";

export const metadata = { title: "Plaquettes" };

type Search = { q?: string; gabarit?: string; etat?: string; auteur?: string; page?: string };

/** Écran 3 : toutes les plaquettes de l'équipe, avec recherche et filtres. */
export default async function PlaquettesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const template = sp.gabarit === "owner" ? (sp.gabarit as BrochureTemplate) : "";
  const status = sp.etat === "draft" || sp.etat === "ready" ? (sp.etat as BrochureStatus) : "";
  const author = sp.auteur ?? "";
  const q = sp.q ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  // Session, liste et auteurs en parallèle.
  const [user, { rows, total }, people] = await Promise.all([
    requireUser(),
    listBrochures({ q, template, status, author, page }),
    listAuthors(),
  ]);
  const filtered = Boolean(q || template || status || author);
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(total, page * PAGE_SIZE);

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (template) params.set("gabarit", template);
    if (status) params.set("etat", status);
    if (author) params.set("auteur", author);
    if (p > 1) params.set("page", String(p));
    return `/plaquettes${params.size ? `?${params}` : ""}`;
  };

  const authors = [
    { value: user.id, label: "Moi" },
    ...people.filter((p) => p.id !== user.id).map((p) => ({ value: p.id, label: p.name })),
  ];

  return (
    <div style={{ maxWidth: 1120 }}>
      <div className="page-head">
        <div>
          <p className="eyebrow">Section</p>
          <h1 className="page-title">Plaquettes</h1>
        </div>
        <Link href="/plaquettes/nouvelle" className="btn btn--primary">
          <PlusIcon />
          Nouvelle plaquette
        </Link>
      </div>

      {total === 0 && !filtered ? (
        <div className="empty">
          <p className="section-title">Pas encore de plaquette</p>
          <p className="muted" style={{ fontWeight: 300, marginBottom: 8 }}>
            Commencez par choisir un gabarit, puis saisissez les données du terrain.
          </p>
        </div>
      ) : (
        <>
          <ListFilters q={q} template={template} status={status} author={author} authors={authors} />

          {total === 0 ? (
            <div className="empty">
              <h2 className="section-title">Aucune plaquette ne correspond</h2>
              <p className="muted" style={{ fontWeight: 300, marginBottom: 12 }}>
                Vérifiez l’orthographe de l’adresse ou retirez un filtre.
              </p>
              <Link href="/plaquettes" className="btn btn--secondary">
                Effacer les filtres
              </Link>
            </div>
          ) : (
            <>
              <p className="small muted nums" style={{ marginBottom: 8, fontSize: 14 }} role="status">
                {total} plaquette{total > 1 ? "s" : ""}
              </p>
              <BrochureTable rows={rows} caption="Plaquettes de l’équipe" />
              <nav
                aria-label="Pagination"
                style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 20, fontSize: 14 }}
                className="muted"
              >
                <span className="nums">
                  {from} à {to} sur {total}
                </span>
                <span style={{ display: "flex", gap: 8 }}>
                  {page > 1 ? (
                    <Link href={pageHref(page - 1)} className="btn btn--secondary btn--compact">
                      Précédentes
                    </Link>
                  ) : (
                    <button type="button" className="btn btn--secondary btn--compact" disabled>
                      Précédentes
                    </button>
                  )}
                  {to < total ? (
                    <Link href={pageHref(page + 1)} className="btn btn--secondary btn--compact">
                      Suivantes
                    </Link>
                  ) : (
                    <button type="button" className="btn btn--secondary btn--compact" disabled>
                      Suivantes
                    </button>
                  )}
                </span>
              </nav>
            </>
          )}
        </>
      )}

      <p className="small muted" style={{ marginTop: 32 }}>
        Pour tester le gabarit et le PDF : <Link href="/plaquettes/essai">plaquettes de test</Link>.
      </p>
    </div>
  );
}
