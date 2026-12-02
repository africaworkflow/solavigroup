// Lecture d'un plan cadastral (SPEC §4 « Lecture d'un plan », §7) : ce qui est rangé dans `data.plan`.
// Coordonnées en pixels de l'image source (origine en haut à gauche).

export type Pt = { x: number; y: number };

export type PlanData = {
  /** Plan cadastral importé (photo, scan). */
  sourceFileId: string;
  width: number;
  height: number;
  /** Texte lu dans le cartouche. */
  text: {
    landTitle: string | null;
    lot: string | null;
    surfaceWritten: string | null;
    surfaceM2: number | null;
    nicad: string | null;
    commune: string | null;
    scale: string | null;
  };
  /** Direction du nord en degrés (0 = haut de l'image, sens horaire) ; null si pas de flèche. */
  north: number | null;
  parcel: Pt[];
  /** Cotes lues le long des côtés de la parcelle, en mètres. */
  sideLengths: number[];
  neighbors: { label: string | null; contour: Pt[] }[];
  /** Rond-point, place, îlot : dessinés en sauge. */
  landmarks: { kind: string; contour: Pt[] }[];
  /** Mètres par pixel de l'image, déduits des cotes ; null si inconnu. */
  metersPerPixel: number | null;
  confidence: "haute" | "moyenne" | "faible";
  remarks: string;
  /** La personne a repris le tracé à la main. */
  corrected: boolean;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : null);
const points = (v: unknown): Pt[] =>
  Array.isArray(v)
    ? v
        .slice(0, 200)
        .map((p) => ({ x: num((p as Pt)?.x), y: num((p as Pt)?.y) }))
        .filter((p): p is Pt => p.x !== null && p.y !== null)
    : [];

/** Remet une lecture reçue au bon format ; null si elle est inexploitable. */
export function normalizePlan(input: unknown): PlanData | null {
  if (!input || typeof input !== "object") return null;
  const s = input as Record<string, unknown>;
  const t = (s.text ?? {}) as Record<string, unknown>;
  const parcel = points(s.parcel);
  const sourceFileId = str(s.sourceFileId, 40);
  if (!sourceFileId || parcel.length < 3) return null;
  return {
    sourceFileId,
    width: num(s.width) ?? 0,
    height: num(s.height) ?? 0,
    text: {
      landTitle: str(t.landTitle),
      lot: str(t.lot),
      surfaceWritten: str(t.surfaceWritten),
      surfaceM2: num(t.surfaceM2),
      nicad: str(t.nicad),
      commune: str(t.commune),
      scale: str(t.scale),
    },
    north: num(s.north),
    parcel,
    sideLengths: Array.isArray(s.sideLengths) ? s.sideLengths.map(num).filter((n): n is number => n !== null) : [],
    neighbors: Array.isArray(s.neighbors)
      ? s.neighbors.slice(0, 80).map((n) => ({ label: str((n as { label?: unknown })?.label, 20), contour: points((n as { contour?: unknown })?.contour) }))
      : [],
    landmarks: Array.isArray(s.landmarks)
      ? s.landmarks.slice(0, 10).map((n) => ({ kind: str((n as { kind?: unknown })?.kind, 60) ?? "", contour: points((n as { contour?: unknown })?.contour) }))
      : [],
    metersPerPixel: num(s.metersPerPixel),
    confidence: s.confidence === "haute" || s.confidence === "faible" ? s.confidence : "moyenne",
    remarks: str(s.remarks, 2000) ?? "",
    corrected: s.corrected === true,
  };
}

/** Aire d'un polygone (formule du lacet). */
export function polygonArea(p: Pt[]): number {
  return Math.abs(p.reduce((s, q, i) => s + q.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * q.y, 0)) / 2;
}

/** Surface du tracé de la parcelle en m², si l'échelle est connue. */
export function tracedSurface(plan: PlanData): number | null {
  return plan.metersPerPixel ? polygonArea(plan.parcel) * plan.metersPerPixel ** 2 : null;
}
