// Jeux de données fixes (SPEC §10, lot 2) : la plaquette de référence et le jeu d'essai obligatoire.
import { DEFAULT_LEVELS, DEFAULT_TYPOLOGIES, type BrochureVisuals, type OwnerBrochureData } from "./schema";

/** Avenue Bourguiba : doit reproduire le PDF de référence de docs/dossier/reference/. */
export const BOURGUIBA: OwnerBrochureData = {
  address: "Avenue Bourguiba",
  district: "Fann – Amitié – Point E",
  city: "Dakar",
  surface_m2: 502,
  land_title: "TF 6794/GR",
  lot: "A",
  position: "En angle",
  position_detail: "sur l’avenue Bourguiba",
  height: "R+9",
  amount_fcfa: 50_000_000,
  share_percent: 30,
  parking_spaces: 5,
  cover_title: "Une nouvelle adresse\navenue Bourguiba",
  typologies: structuredClone(DEFAULT_TYPOLOGIES),
  levels: structuredClone(DEFAULT_LEVELS),
  program_lead: "",
  cover_caption: "",
  page2_caption: "",
};

export const BOURGUIBA_VISUALS: BrochureVisuals = {
  cover: {
    src: "/images/couverture-r9.jpg",
    kind: "generated",
    alt: "Vue d’ambiance de la résidence envisagée, à l’angle de l’avenue Bourguiba",
  },
  page2: {
    src: "/images/entree.jpg",
    kind: "generated",
    caption: "Vue d’ambiance de l’entrée. L’architecture sera définie lors des études de conception.",
    alt: "Vue d’ambiance de l’entrée de la résidence",
  },
};

/**
 * Jeu d'essai obligatoire (SPEC §6) : é è ê à â ù û ô î ç É À Ô, « m² »,
 * un montant non rond (47 250 000), une adresse longue et un titre de 45 caractères.
 */
export const JEU_ESSAI: OwnerBrochureData = {
  address: "Route de l’Aéroport Léopold Sédar Senghor prolongée",
  district: "Ouakam – Mamelles",
  city: "Thiès",
  surface_m2: 1250,
  land_title: "TF 12 845/DG",
  lot: "Ç-4",
  position: "En façade",
  position_detail: "À côté de l’hôtel Ô Plage, où la rue est sûre",
  height: "R+4",
  amount_fcfa: 47_250_000,
  share_percent: 27.5,
  parking_spaces: 1,
  // 45 caractères, sans coupure forcée : la coupure en deux lignes est laissée à text-wrap: balance.
  cover_title: "Une adresse élégante, côté île, où bâtir sûr.",
  typologies: structuredClone(DEFAULT_TYPOLOGIES),
  levels: structuredClone(DEFAULT_LEVELS).map((l) =>
    l.name === "Toiture" ? { ...l, description: "Terrasse végétalisée, piscine et espace bien-être réservés aux résidents." } : l,
  ),
  program_lead: "",
  cover_caption: "",
  page2_caption: "",
};

export const JEU_ESSAI_VISUALS: BrochureVisuals = {
  cover: { src: "/images/couverture-r9.jpg", kind: "generated" },
  page2: { src: "/images/plan-situation.svg", kind: "plan", caption: "Plan de situation de la parcelle, lot Ç-4." },
};

export const FIXTURES = {
  bourguiba: { label: "Avenue Bourguiba (référence)", data: BOURGUIBA, visuals: BOURGUIBA_VISUALS },
  essai: { label: "Jeu d’essai (accents, m², montant non rond)", data: JEU_ESSAI, visuals: JEU_ESSAI_VISUALS },
} as const;

export type FixtureId = keyof typeof FIXTURES;
