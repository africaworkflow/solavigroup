"use server";

import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export type FormState = { error?: string; done?: boolean } | undefined;

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Saisissez votre adresse e-mail et votre mot de passe." };
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) {
    return { error: "Le dashboard n’est pas encore relié à Supabase : renseignez le fichier .env.local." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { error: "Adresse e-mail ou mot de passe incorrect." };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("status")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || profile.status === "removed") {
    await supabase.auth.signOut();
    return { error: "Cet accès a été retiré. Adressez-vous à un administrateur de Solavi Group." };
  }

  // Première connexion d'une personne invitée : elle devient active.
  if (profile.status === "invited") {
    await activate(data.user.id);
  }

  redirect("/");
}

/** Passe un compte « Invitation envoyée » à « Actif » (les règles RLS réservent cette écriture au serveur). */
async function activate(userId: string) {
  await createServiceClient()
    .from("users")
    .update({ status: "active" })
    .eq("id", userId)
    .eq("status", "invited");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Saisissez votre adresse e-mail." };

  const supabase = await createClient();
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${site}/auth/confirm?next=/nouveau-mot-de-passe`,
  });
  // Même réponse que l'adresse existe ou non : on ne révèle pas qui a un compte.
  return { done: true };
}

const LINK_TYPES = ["invite", "recovery", "email", "magiclink", "signup"] as const;
type LinkType = (typeof LINK_TYPES)[number];

/**
 * Lien reçu par e-mail ou messagerie (invitation, mot de passe oublié). Le jeton n'est vérifié
 * qu'au clic sur le bouton de la page /auth/confirm : les aperçus de lien (WhatsApp, Gmail…)
 * ouvrent la page mais ne cliquent pas, et ne consomment donc plus le jeton à usage unique.
 */
export async function confirmEmailLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "") as LinkType;
  const nextParam = String(formData.get("next") ?? "/");
  // Chemin interne seulement : jamais de redirection vers un autre site.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  if (!tokenHash || !LINK_TYPES.includes(type)) {
    return { error: "Ce lien est incomplet." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return {
      error:
        "Ce lien n’est plus valable : il a déjà servi ou il a expiré. Demandez-en un nouveau à un administrateur de Solavi Group.",
    };
  }
  // Redirection relative : elle part de l'adresse publique du site, pas de l'adresse interne du serveur.
  redirect(next);
}

export async function setNewPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { error: "Choisissez un mot de passe d’au moins 8 caractères." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error || !data.user) {
    return { error: "Le mot de passe n’a pas pu être enregistré. Le lien a peut-être expiré : demandez-en un nouveau." };
  }
  await activate(data.user.id);
  redirect("/");
}
