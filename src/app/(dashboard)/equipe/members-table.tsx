"use client";

import { useState, useTransition } from "react";
import type { Role, Status } from "@/lib/auth";
import { changeRole, removeAccess, resendLink, restoreAccess } from "./actions";
import { LinkPanel } from "./link-panel";
import styles from "./equipe.module.css";

export type Member = { id: string; name: string; email: string; role: Role; status: Status };

const STATUS_LABEL: Record<Status, string> = {
  active: "Actif",
  invited: "Invitation envoyée",
  removed: "Accès retiré",
};

/** Tableau des membres (composant Table) : rôle modifiable, statut, une action par ligne. */
export function MembersTable({ members, currentUserId }: { members: Member[]; currentUserId: string }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">Membres de l’équipe</caption>
        <thead>
          <tr>
            <th scope="col">Personne</th>
            <th scope="col">Rôle</th>
            <th scope="col">Statut</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <MemberRow key={m.id} member={m} isSelf={m.id === currentUserId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MemberRow({ member, isSelf }: { member: Member; isSelf: boolean }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [link, setLink] = useState<{ link: string; email: string } | null>(null);
  const removed = member.status === "removed";

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    start(async () => {
      setMessage("");
      const result = await fn();
      if (!result.ok) setMessage(result.message ?? "L’action n’a pas abouti.");
    });

  return (
    <>
      <tr className={removed ? styles.removed : undefined}>
        <td>
          <p className={styles.name}>
            {member.name}
            {isSelf && <span className={styles.self}> (vous)</span>}
          </p>
          <p className={styles.email}>{member.email}</p>
        </td>
        <td>
          <select
            aria-label={`Rôle de ${member.name}`}
            className={`input ${styles.roleSelect}`}
            defaultValue={member.role}
            disabled={removed || pending}
            onChange={(e) => {
              const select = e.currentTarget;
              const previous = member.role;
              const role = select.value as Role;
              run(async () => {
                const r = await changeRole(member.id, role);
                if (!r.ok) select.value = previous;
                return r;
              });
            }}
          >
            <option value="admin">Administrateur</option>
            <option value="member">Membre</option>
          </select>
        </td>
        <td className={styles.status}>{STATUS_LABEL[member.status]}</td>
        <td className={styles.actions}>
          {removed ? (
            <button type="button" className="btn btn--link" disabled={pending} onClick={() => run(() => restoreAccess(member.id))}>
              Rétablir l’accès
            </button>
          ) : confirming ? (
            <span className={styles.confirm}>
              <button
                type="button"
                className="btn btn--secondary btn--compact"
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    const r = await removeAccess(member.id);
                    setConfirming(false);
                    return r;
                  })
                }
              >
                {pending ? "…" : "Confirmer le retrait"}
              </button>
              <button type="button" className="btn btn--link" onClick={() => setConfirming(false)}>
                Annuler
              </button>
            </span>
          ) : (
            <span className={styles.confirm}>
              {member.status === "invited" && (
                <button
                  type="button"
                  className="btn btn--link"
                  disabled={pending}
                  onClick={() =>
                    run(async () => {
                      const r = await resendLink(member.id);
                      if (r.ok) setLink({ link: r.link, email: r.email });
                      return r;
                    })
                  }
                >
                  Renvoyer le lien
                </button>
              )}
              <button type="button" className="btn btn--link" onClick={() => setConfirming(true)}>
                Retirer l’accès<span className="visually-hidden"> de {member.name}</span>
              </button>
            </span>
          )}
        </td>
      </tr>
      {(message || confirming || link) && (
        <tr className={styles.detailRow}>
          <td colSpan={4}>
            {message && (
              <p className="notice" role="alert">
                {message}
              </p>
            )}
            {confirming && !message && (
              <p className="field__help">
                {member.name} ne pourra plus se connecter. Ses plaquettes restent dans la liste, avec son nom.
              </p>
            )}
            {link && <LinkPanel name={member.name} email={link.email} link={link.link} onClose={() => setLink(null)} />}
          </td>
        </tr>
      )}
    </>
  );
}
