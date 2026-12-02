// Règles d'écriture de la plaquette propriétaire (SPEC §5, « Règles d'écriture »).
// Elles formatent l'affichage ; elles ne refusent aucune saisie.

/** Espace insécable : entre un nombre et son unité, après « + », dans les groupes de chiffres. */
export const NBSP = " ";

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** Décimale française : virgule, sans zéro inutile. 27.5 → « 27,5 ». */
export function decimal(n: number, maxDigits = 1): string {
  const fixed = n.toFixed(maxDigits).replace(/\.?0+$/, "");
  return fixed.replace(".", ",");
}

/** Entier groupé par trois avec espace insécable. 47250000 → « 47 250 000 ». */
export function groupDigits(n: number): string {
  const sign = n < 0 ? "-" : "";
  const digits = String(Math.round(Math.abs(n)));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/**
 * Montant en francs CFA.
 * En mots quand il tombe rond au million ou au milliard avec une décimale au plus,
 * sinon en chiffres groupés. L'unité va dans la légende, pas ici.
 *   50000000 → « 50 millions » · 1500000000 → « 1,5 milliard » · 47250000 → « 47 250 000 »
 */
export function formatAmount(n: number | null | undefined): string {
  if (!isNum(n)) return "";
  const words = (value: number, unit: string) => {
    // En français, « million » et « milliard » prennent un s à partir de 2.
    const plural = value >= 2 ? "s" : "";
    return `${decimal(value)}${NBSP}${unit}${plural}`;
  };
  const isRound = (value: number) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9;

  if (Math.abs(n) >= 1e9 && isRound(n / 1e9)) return words(n / 1e9, "milliard");
  if (Math.abs(n) >= 1e6 && isRound(n / 1e6)) return words(n / 1e6, "million");
  return groupDigits(n);
}

/** Pourcentage : virgule décimale, espace insécable avant %. 27.5 → « 27,5 % ». */
export function formatPercent(n: number | null | undefined): string {
  if (!isNum(n)) return "";
  return `${decimal(n, 2)}${NBSP}%`;
}

/** Ajout : signe plus, espace insécable, valeur. « + 30 % », « + 5 ». */
export function formatAddition(value: string): string {
  return value ? `+${NBSP}${value}` : "";
}

/** Surface : entier, espace insécable, vrai « ² ». 502 → « 502 m² ». */
export function formatSurface(n: number | null | undefined): string {
  if (!isNum(n)) return "";
  return `${groupDigits(n)}${NBSP}m²`;
}

/** Fourchette de surface. 50, 65 → « 50 à 65 m² » ; bornes égales → « 50 m² ». */
export function formatSurfaceRange(min: number | null | undefined, max: number | null | undefined): string {
  if (isNum(min) && isNum(max) && min !== max) return `${groupDigits(min)}${NBSP}à${NBSP}${formatSurface(max)}`;
  return formatSurface(isNum(min) ? min : max);
}

/** Accord singulier / pluriel : 1 place, 5 places, 0 place. */
export function plural(n: number | null | undefined, singular: string, pluralForm: string): string {
  return isNum(n) && Math.abs(n) >= 2 ? pluralForm : singular;
}

/** Nombre d'étages tiré du gabarit « R+n ». « R+9 » → 9 ; illisible → null. */
export function floorCount(height: string | null | undefined): number | null {
  const match = /^\s*R\s*\+\s*(\d+)\s*$/i.exec(height ?? "");
  return match ? Number(match[1]) : null;
}

/** Gabarit normalisé pour l'affichage : « r + 9 » → « R+9 ». Laisse tel quel ce qui n'est pas du R+n. */
export function formatHeight(height: string | null | undefined): string {
  const n = floorCount(height);
  return n === null ? (height ?? "").trim() : `R+${n}`;
}

/** Intitulé des étages courants : R+9 → « Étages 1 à 9 » ; R+1 → « Étage 1 ». */
export function floorsLabel(height: string | null | undefined): string {
  const n = floorCount(height);
  if (n === null || n < 1) return "Étages";
  if (n === 1) return "Étage 1";
  return `Étages 1 à ${n}`;
}

/** Ligne de lieu des en-têtes : « Dakar / Avenue Bourguiba » (mis en capitales par le style). */
export function placeLine(city: string, address: string): string {
  return [city, address].map((s) => s.trim()).filter(Boolean).join(`${NBSP}${NBSP}/${NBSP}${NBSP}`);
}

/**
 * Téléphone au format international groupé.
 * « +221772185138 » → « +221 77 218 51 38 » ; « +33640390612 » → « +33 6 40 39 06 12 ».
 * Un numéro déjà espacé est seulement normalisé (espaces insécables).
 */
export function formatPhone(phone: string): string {
  const raw = phone.trim();
  if (/\s/.test(raw)) return raw.replace(/\s+/g, NBSP);
  const digits = raw.replace(/[^\d+]/g, "");
  const groups: Record<string, number[]> = {
    "+221": [2, 3, 2, 2],
    "+33": [1, 2, 2, 2, 2],
  };
  for (const [prefix, sizes] of Object.entries(groups)) {
    if (digits.startsWith(prefix)) {
      let rest = digits.slice(prefix.length);
      const parts = [prefix];
      for (const size of sizes) {
        if (!rest) break;
        parts.push(rest.slice(0, size));
        rest = rest.slice(size);
      }
      if (rest) parts.push(rest);
      return parts.join(NBSP);
    }
  }
  return raw;
}

/** Nom du fichier PDF : « Solavi - Proposition de partenariat - {address}.pdf ». */
export function pdfFileName(address: string): string {
  const safe = address.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "Sans adresse";
  return `Solavi - Proposition de partenariat - ${safe}.pdf`;
}
