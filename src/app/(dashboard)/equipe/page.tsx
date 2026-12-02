import { fullName, requireAdmin, type Role, type Status } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { InviteForm } from "./invite-form";
import { MembersTable, type Member } from "./members-table";
import styles from "./equipe.module.css";

export const metadata = { title: "Équipe et accès" };

const ORDER: Record<Status, number> = { active: 0, invited: 1, removed: 2 };

/**
 * Écran 8 : réservé aux administrateurs. Le contrôle du rôle se fait ici, côté serveur,
 * et dans les actions ; la base le vérifie encore (règles RLS).
 */
export default async function EquipePage() {
  const supabase = await createClient();
  // Contrôle du rôle et liste de l'équipe en parallèle ; la page ne s'affiche qu'après le contrôle.
  const [me, { data }, { data: readings }] = await Promise.all([
    requireAdmin(),
    supabase.from("users").select("id, first_name, last_name, email, role, status").order("first_name"),
    // Dépense d'IA : lectures de plans pour l'instant ; la génération d'illustrations (lot 5) s'y ajoutera.
    supabase.from("plan_readings").select("cost_usd, created_at").not("cost_usd", "is", null),
  ]);
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const costs = (readings ?? []).map((r) => ({ cost: Number(r.cost_usd), at: new Date(r.created_at) }));
  const plansThisMonth = costs.filter((r) => r.at >= monthStart);
  const usd = (n: number) => `${n.toFixed(2).replace(".", ",")} $`;
  const spendMonth = plansThisMonth.reduce((s, r) => s + r.cost, 0);
  const spendTotal = costs.reduce((s, r) => s + r.cost, 0);

  const members: Member[] = (data ?? [])
    .map((u) => ({
      id: u.id as string,
      name: fullName({ firstName: u.first_name, lastName: u.last_name, email: u.email }),
      email: u.email as string,
      role: u.role as Role,
      status: u.status as Status,
    }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const accounts = members.filter((m) => m.status !== "removed").length;
  const month = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Dakar" }).format(new Date());

  return (
    <div style={{ maxWidth: 1120 }}>
      <p className="eyebrow">Administration</p>
      <h1 className="page-title" style={{ marginBottom: 8 }}>
        Équipe et accès
      </h1>
      <p className="page-lead" style={{ marginBottom: 36 }}>
        Chaque personne a son propre compte. Seuls les administrateurs voient cette page.
      </p>

      <div className={styles.layout}>
        <section className={styles.members} aria-labelledby="membres">
          <div className={styles.sectionHead}>
            <h2 id="membres" className="section-title">
              Membres
            </h2>
            <p className={styles.count}>
              {accounts} compte{accounts > 1 ? "s" : ""}
            </p>
          </div>
          <MembersTable members={members} currentUserId={me.id} />

          <div className={styles.spend}>
            <div className={styles.sectionHead}>
              <h2 className="section-title">Génération d’images et lecture de plans</h2>
              <p className={styles.count} style={{ textTransform: "capitalize" }}>
                {month}
              </p>
            </div>
            <div className={styles.figures}>
              {[
                { label: "Images générées", value: "—" },
                { label: "Plans lus ce mois", value: String(plansThisMonth.length) },
                { label: "Dépense du mois", value: usd(spendMonth) },
                { label: "Depuis le début", value: usd(spendTotal) },
              ].map((f) => (
                <div key={f.label} className={styles.figure}>
                  <p className={styles.figureLabel}>{f.label}</p>
                  <p className={styles.figureValue}>{f.value}</p>
                </div>
              ))}
            </div>
            <p className={styles.spendNote}>
              Montants en dollars, facturés par le fournisseur d’IA (Anthropic). Les images générées s’ajouteront avec la
              génération d’illustrations. Pour information : aucun plafond ne bloque.
            </p>
          </div>
        </section>

        <InviteForm />
      </div>
    </div>
  );
}
