// Crée le premier administrateur (SPEC §10, lot 1 : « un administrateur créé à la main »).
// Usage : npm run create-admin -- prenom.nom@solavigroup.com Prénom Nom
// Le mot de passe est demandé dans le terminal.
import { createInterface } from "node:readline/promises";
import { stdin, stdout, argv, exit } from "node:process";
import { createClient } from "@supabase/supabase-js";

const [email, firstName = "", lastName = ""] = argv.slice(2);
if (!email) {
  console.error("Usage : npm run create-admin -- adresse@e-mail Prénom Nom");
  exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY doivent être renseignés dans .env.local.");
  exit(1);
}

const rl = createInterface({ input: stdin, output: stdout });
const password = await rl.question("Mot de passe (8 caractères au moins) : ");
rl.close();
if (password.length < 8) {
  console.error("Mot de passe trop court.");
  exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { first_name: firstName, last_name: lastName, role: "admin" },
});
if (error) {
  console.error("Échec :", error.message);
  exit(1);
}

// Le profil est créé par le déclencheur SQL ; on s'assure du rôle et du statut.
const { error: profileError } = await supabase
  .from("users")
  .update({ role: "admin", status: "active", first_name: firstName, last_name: lastName })
  .eq("id", data.user.id);
if (profileError) {
  console.error("Compte créé, mais profil non mis à jour :", profileError.message);
  exit(1);
}

console.log(`Administrateur créé : ${email}`);
