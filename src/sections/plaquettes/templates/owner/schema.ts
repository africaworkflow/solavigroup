// Données du gabarit Propriétaire (SPEC §5). C'est le contenu de `brochures.data`.

/** Version de mise en page. À incrémenter à chaque évolution visible du gabarit (SPEC §4). */
export const OWNER_TEMPLATE_VERSION = 1;

export type Position = "En angle" | "En façade" | "En retrait";
export const POSITIONS: Position[] = ["En angle", "En façade", "En retrait"];

export type Typology = {
  name: string;
  surface_min: number | null;
  surface_max: number | null;
  composition: string;
};

export type Level = {
  name: string;
  description: string;
  /** Ligne des étages courants : son intitulé se déduit du gabarit (« Étages 1 à 9 »). */
  floors?: boolean;
};

export type OwnerBrochureData = {
  address: string;
  district: string;
  city: string;
  surface_m2: number | null;
  land_title: string;
  lot: string;
  position: Position | "";
  position_detail: string;
  height: string;
  amount_fcfa: number | null;
  share_percent: number | null;
  parking_spaces: number | null;
  /** Deux lignes ; un retour à la ligne saisi force la coupure. */
  cover_title: string;
  typologies: Typology[];
  levels: Level[];
  /** Chapô de la page 3. Vide : phrase par défaut, construite avec le gabarit et la position. */
  program_lead: string;
  /** Légendes des visuels importés (libres). Sous un visuel généré, la mention d'ambiance est imposée. */
  cover_caption: string;
  page2_caption: string;
};

/** Une image de la plaquette : couverture (794 × 800) ou bandeau de la page 2 (794 × 290). */
export type BrochureVisual = {
  src: string;
  /** generated : illustration générée, la mention d'ambiance est ajoutée d'office. */
  kind: "generated" | "import" | "plan";
  /** Légende : libre pour une image importée ; remplace la mention par défaut sinon. */
  caption?: string;
  alt?: string;
};

export type BrochureVisuals = {
  cover?: BrochureVisual | null;
  page2?: BrochureVisual | null;
};

/** Lignes de contact (réglage commun `settings.brochure_contacts`). */
export type ContactLine = { country: string; phone: string };

export const DEFAULT_CONTACTS: ContactLine[] = [
  { country: "France", phone: "+33 6 40 39 06 12" },
  { country: "Sénégal", phone: "+221 77 218 51 38" },
];

export const ILLUSTRATION_MENTION =
  "Illustration d’ambiance. L’architecture sera définie lors des études de conception.";

export const DEFAULT_TYPOLOGIES: Typology[] = [
  { name: "F2", surface_min: 50, surface_max: 65, composition: "1 chambre et séjour" },
  { name: "F3", surface_min: 75, surface_max: 95, composition: "2 chambres et séjour" },
  { name: "F4", surface_min: 105, surface_max: 130, composition: "3 chambres et séjour" },
];

export const DEFAULT_LEVELS: Level[] = [
  { name: "Sous-sol", description: "Parking privatif, accès par ascenseur et locaux techniques." },
  {
    name: "Rez-de-chaussée",
    description: "Hall d’accueil, ascenseurs, fitness et salle polyvalente avec kitchenette.",
  },
  {
    name: "Étages",
    floors: true,
    description: "Appartements F2, F3 et F4, avec balcons ou terrasses selon les lots.",
  },
  { name: "Toiture", description: "Terrasse commune végétalisée et piscine réservée aux résidents." },
  {
    name: "Services",
    description:
      "Contrôle d’accès, vidéoprotection des parties communes, conciergerie et réception des colis.",
  },
  {
    name: "Climat",
    description:
      "Protections solaires, ventilation naturelle et gestion des eaux pluviales seront étudiées.",
  },
];

/** Plaquette vierge, avec le programme prérempli (SPEC §5, « Le programme »). */
export function emptyOwnerData(): OwnerBrochureData {
  return {
    address: "",
    district: "",
    city: "Dakar",
    surface_m2: null,
    land_title: "",
    lot: "",
    position: "",
    position_detail: "",
    height: "",
    amount_fcfa: null,
    share_percent: null,
    parking_spaces: null,
    cover_title: "",
    typologies: structuredClone(DEFAULT_TYPOLOGIES),
    levels: structuredClone(DEFAULT_LEVELS),
    program_lead: "",
    cover_caption: "",
    page2_caption: "",
  };
}

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/**
 * Remet des données reçues (formulaire, base) au schéma du gabarit : champs manquants complétés,
 * types forcés, longueurs bornées. Ne refuse rien : une valeur illisible devient vide.
 */
export function normalizeOwnerData(input: unknown): OwnerBrochureData {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const base = emptyOwnerData();
  const position = POSITIONS.includes(src.position as Position) ? (src.position as Position) : "";

  const typologies = Array.isArray(src.typologies)
    ? src.typologies.slice(0, 8).map((t) => {
        const o = (t ?? {}) as Record<string, unknown>;
        return {
          name: str(o.name, 40),
          surface_min: num(o.surface_min),
          surface_max: num(o.surface_max),
          composition: str(o.composition, 120),
        };
      })
    : base.typologies;

  const levels = Array.isArray(src.levels)
    ? src.levels.slice(0, 10).map((l) => {
        const o = (l ?? {}) as Record<string, unknown>;
        return { name: str(o.name, 60), description: str(o.description, 300), ...(o.floors ? { floors: true } : {}) };
      })
    : base.levels;

  return {
    address: str(src.address, 200),
    district: str(src.district, 200),
    city: typeof src.city === "string" ? str(src.city, 100) : base.city,
    surface_m2: num(src.surface_m2),
    land_title: str(src.land_title, 100),
    lot: str(src.lot, 40),
    position,
    position_detail: str(src.position_detail, 200),
    height: str(src.height, 20),
    amount_fcfa: num(src.amount_fcfa),
    share_percent: num(src.share_percent),
    parking_spaces: num(src.parking_spaces),
    cover_title: str(src.cover_title, 200),
    typologies,
    levels,
    program_lead: str(src.program_lead, 400),
    cover_caption: str(src.cover_caption, 200),
    page2_caption: str(src.page2_caption, 200),
  };
}
