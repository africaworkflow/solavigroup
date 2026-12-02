import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "member" | "admin";
export type Status = "invited" | "active" | "removed";

export type CurrentUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  status: Status;
};

export const ROLE_LABEL: Record<Role, string> = {
  member: "Membre",
  admin: "Administrateur",
};

/**
 * La personne connectée et son profil, ou null.
 * Un compte retiré (status « removed ») est traité comme déconnecté.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("id, email, first_name, last_name, role, status")
    .eq("id", userId)
    .maybeSingle();

  if (!profile || profile.status === "removed") return null;

  return {
    id: profile.id,
    email: profile.email,
    firstName: profile.first_name,
    lastName: profile.last_name,
    role: profile.role,
    status: profile.status,
  };
});

/** Exige une personne connectée (rôle Membre au moins). */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  // Une personne invitée qui a ouvert son lien doit d'abord choisir son mot de passe :
  // tant qu'elle ne l'a pas fait, son compte n'est pas actif et le dashboard ne lui est pas ouvert.
  if (user.status === "invited") redirect("/nouveau-mot-de-passe");
  return user;
}

/** Exige le rôle Administrateur. Contrôle côté serveur, pas seulement dans le menu. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}

export function fullName(u: Pick<CurrentUser, "firstName" | "lastName" | "email">) {
  const name = `${u.firstName} ${u.lastName}`.trim();
  return name || u.email;
}
