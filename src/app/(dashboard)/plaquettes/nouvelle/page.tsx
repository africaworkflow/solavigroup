import { requireUser } from "@/lib/auth";
import { TemplateStep } from "@/sections/plaquettes/components/template-step";
import { createBrochure } from "@/sections/plaquettes/server/actions";

export const metadata = { title: "Nouvelle plaquette" };

/** Écran 4, avant création : le brouillon naît quand la personne valide son choix de gabarit. */
export default async function NouvellePlaquettePage() {
  await requireUser();
  return <TemplateStep action={createBrochure} />;
}
