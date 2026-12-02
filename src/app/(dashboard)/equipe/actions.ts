"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, type Role } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export type InviteState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "done"; name: string; email: string; link: string };

export type MemberResult = { ok: true } | { ok: false; message: string };

const LAST_ADMIN = "Il doit rester au moins un administrateur actif : désignez-en un autre avant.";
const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Lien personnel qui ouvre la session puis mène au choix du mot de passe. */
function passwordLink(hashedToken: string, type: "invite" | "recovery") {
  return `${site()}/auth/confirm?token_hash=${encodeURIComponent(hashedToken)}&type=${type}&next=/nouveau-mot-de-passe`;
}

/**
 * Inviter une personne (SPEC §3) : le compte est créé avec le statut « Invitation envoyée »
 * et un lien personnel est produit pour qu'elle choisisse son mot de passe.
 */
export async function invite(_prev: InviteState, formData: FormData): Promise<InviteState> {
  await requireAdmin();
  const fullName = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role: Role = formData.get("role") === "admin" ? "admin" : "member";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: "error", message: "Saisissez une adresse e-mail complète, par exemple prenom.nom@solavigroup.com." };
  }
  const [firstName, ...rest] = fullName.split(" ");
  const lastName = rest.join(" ");

  const admin = createServiceClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: { data: { first_name: firstName ?? "", last_name: lastName, role } },
  });
  if (error || !data.properties?.hashed_token) {
    const exists = /already|registered|exists/i.test(error?.message ?? "");
    return {
      status: "error",
      message: exists
        ? "Un compte existe déjà pour cette adresse. Pour lui renvoyer un lien, utilisez « Renvoyer le lien » dans la liste."
        : "L’invitation n’a pas pu être créée. Réessayez dans un instant.",
    };
  }

  // Le déclencheur SQL a créé le profil ; on s'assure du nom et du rôle saisis.
  await admin
    .from("users")
    .update({ first_name: firstName ?? "", last_name: lastName, role, status: "invited" })
    .eq("id", data.user.id);

  revalidatePath("/equipe");
  return {
    status: "done",
    name: fullName || email,
    email,
    link: passwordLink(data.properties.hashed_token, "invite"),
  };
}

/** Nouveau lien pour une personne qui n'a pas encore choisi son mot de passe (ou l'a oublié). */
export async function resendLink(userId: string): Promise<{ ok: true; link: string; email: string } | { ok: false; message: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: user } = await supabase.from("users").select("email").eq("id", userId).maybeSingle();
  if (!user) return { ok: false, message: "Compte introuvable." };
  const { data, error } = await createServiceClient().auth.admin.generateLink({ type: "recovery", email: user.email });
  if (error || !data.properties?.hashed_token) return { ok: false, message: "Le lien n’a pas pu être créé. Réessayez." };
  return { ok: true, email: user.email, link: passwordLink(data.properties.hashed_token, "recovery") };
}

/** Changer le rôle d'une personne. Le dernier administrateur actif ne peut pas être rétrogradé. */
export async function changeRole(userId: string, role: Role): Promise<MemberResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("users").update({ role }).eq("id", userId);
  if (error) return { ok: false, message: error.code === "P0001" ? LAST_ADMIN : "Le rôle n’a pas pu être changé." };
  revalidatePath("/equipe");
  return { ok: true };
}

/**
 * Retirer l'accès : le compte ne peut plus se connecter ; ses plaquettes restent dans la liste
 * avec son nom comme auteur (SPEC §3). C'est la seule action que le système peut refuser :
 * il doit rester un administrateur actif.
 */
export async function removeAccess(userId: string): Promise<MemberResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("users").update({ status: "removed" }).eq("id", userId);
  if (error) return { ok: false, message: error.code === "P0001" ? LAST_ADMIN : "L’accès n’a pas pu être retiré." };
  // Bloque aussi la connexion côté authentification : les sessions ouvertes ne se renouvellent plus,
  // et le dashboard traite déjà un compte retiré comme déconnecté.
  await createServiceClient().auth.admin.updateUserById(userId, { ban_duration: "876000h" });
  revalidatePath("/equipe");
  return { ok: true };
}

/** Rétablir un accès retiré. */
export async function restoreAccess(userId: string): Promise<MemberResult> {
  await requireAdmin();
  const admin = createServiceClient();
  const { data } = await admin.auth.admin.getUserById(userId);
  const hasPassword = Boolean(data.user?.last_sign_in_at);
  await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
  const supabase = await createClient();
  const { error } = await supabase
    .from("users")
    .update({ status: hasPassword ? "active" : "invited" })
    .eq("id", userId);
  if (error) return { ok: false, message: "L’accès n’a pas pu être rétabli." };
  revalidatePath("/equipe");
  return { ok: true };
}
