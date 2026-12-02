import { DocumentIcon, PlusIcon } from "@/components/icons";
import type { Section } from "@/sections/types";
import { LatestBrochures } from "./latest-brochures";

export const plaquettesSection: Section = {
  id: "plaquettes",
  label: "Plaquettes",
  href: "/plaquettes",
  icon: DocumentIcon,
  description: "Générer une plaquette prête à envoyer à partir des données d’un terrain.",
  actions: [
    { label: "Nouvelle plaquette", href: "/plaquettes/nouvelle", icon: PlusIcon },
    { label: "Voir toutes les plaquettes", href: "/plaquettes" },
  ],
  HomeWidget: LatestBrochures,
};
