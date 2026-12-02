import type { ComponentType } from "react";

/**
 * Une section du dashboard (SPEC §2). Ajouter une section = ajouter un dossier
 * dans src/sections/, ses routes dans src/app/(dashboard)/, et une ligne dans
 * src/sections/index.ts. Le socle n'a pas à changer.
 */
export type Section = {
  id: string;
  /** Libellé du menu et titre de la carte d'accueil : un mot. */
  label: string;
  href: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  /** Phrase de la carte d'accueil. */
  description: string;
  /** Boutons de la carte d'accueil : le premier est primaire. */
  actions: { label: string; href: string; icon?: ComponentType }[];
  /** Bloc facultatif affiché sous les cartes de l'accueil. */
  HomeWidget?: ComponentType;
};
