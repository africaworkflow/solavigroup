import Link from "next/link";
import { HomeIcon, TeamIcon } from "@/components/icons";
import { fullName, requireUser, ROLE_LABEL } from "@/lib/auth";
import { SECTIONS } from "@/sections";
import { signOut } from "../actions";
import { SidebarFrame, SidebarLink } from "./sidebar";
import styles from "./shell.module.css";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const brand = (
    <Link href="/" className={styles.brand}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marque/solavi-monogram-green.svg" alt="" width={30} height={30} />
      Solavi Group
    </Link>
  );

  return (
    <div className={styles.shell}>
      <SidebarFrame brand={brand}>
        <div className={styles.navGroup}>
          <SidebarLink href="/" label="Accueil">
            <HomeIcon />
          </SidebarLink>
          {SECTIONS.map((s) => (
            <SidebarLink key={s.id} href={s.href} label={s.label}>
              <s.icon />
            </SidebarLink>
          ))}
        </div>

        {user.role === "admin" && (
          <div className={styles.navGroup}>
            <p className={styles.navGroupTitle}>Administration</p>
            <SidebarLink href="/equipe" label="Équipe et accès">
              <TeamIcon />
            </SidebarLink>
          </div>
        )}

        <div className={styles.account}>
          <p className={styles.accountName}>{fullName(user)}</p>
          <div className={styles.accountMeta}>
            {ROLE_LABEL[user.role]} ·
            <form action={signOut}>
              <button type="submit" className={styles.logout}>
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      </SidebarFrame>

      <main className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
