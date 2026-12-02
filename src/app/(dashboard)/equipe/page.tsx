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
  const [me, { data }] = await Promise.all([
    requireAdmin(),
    supabase.from("users").select("id, first_name, last_name, email, role, status").order("first_name"),
  ]);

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
              <h2 className="section-title">Génération d’images</h2>
              <p className={styles.count} style={{ textTransform: "capitalize" }}>
                {month}
              </p>
            </div>
            <div className={styles.figures}>
              {["Images générées", "Dépense du mois", "Depuis le début"].map((label) => (
                <div key={label} className={styles.figure}>
                  <p className={styles.figureLabel}>{label}</p>
                  <p className={styles.figureValue}>—</p>
                </div>
              ))}
            </div>
            <p className={styles.spendNote}>
              Les chiffres apparaîtront avec la génération d’illustrations. Pour information : aucun plafond ne bloque la
              génération.
            </p>
          </div>
        </section>

        <InviteForm />
      </div>
    </div>
  );
}
