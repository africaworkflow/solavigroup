// Plan de situation redessiné aux couleurs de la charte (SPEC §7, « Dessin ») : la parcelle en forest,
// les voisines en paper-warm avec un filet hairline-strong, les éléments remarquables en sage,
// la flèche du nord et la barre d'échelle. Cadrage 794 × 290, parcelle centrée.
// Module pur : utilisé par le serveur (fichier du bandeau) et le navigateur (aperçu).
import type { PlanData, Pt } from "./types";

const W = 794;
const H = 290;
const COLORS = { forest: "#222D27", sage: "#A4B1A2", paperWarm: "#fbf7f4", hairlineStrong: "#cfc6bd", paper: "#ffffff" };

export function renderPlanSvg(plan: PlanData): string {
  const c = plan.parcel;
  const cx = c.reduce((s, p) => s + p.x, 0) / c.length;
  const cy = c.reduce((s, p) => s + p.y, 0) / c.length;
  const xs = c.map((p) => p.x);
  const ys = c.map((p) => p.y);
  const spanC = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;

  // Zone réellement relevée autour de la parcelle : le cadre ne doit pas en sortir (pas de bande blanche).
  const all = [c, ...plan.neighbors.map((n) => n.contour), ...plan.landmarks.map((l) => l.contour)].flat();
  const minX = Math.min(...all.map((p) => p.x));
  const maxX = Math.max(...all.map((p) => p.x));
  const minY = Math.min(...all.map((p) => p.y));
  const maxY = Math.max(...all.map((p) => p.y));

  // Cadrage serré comme le plan de référence (parcelle ≈ un tiers de la hauteur), resserré si la zone relevée est courte.
  const kBase = H / (spanC * 2.6);
  const kCover = Math.max(
    W / 2 / Math.max(1, cx - minX),
    W / 2 / Math.max(1, maxX - cx),
    H / 2 / Math.max(1, cy - minY),
    H / 2 / Math.max(1, maxY - cy),
  );
  const k = Math.min(Math.max(kBase, kCover), H / (spanC * 1.2));

  const map = (p: Pt) => `${(W / 2 + (p.x - cx) * k).toFixed(1)},${(H / 2 + (p.y - cy) * k).toFixed(1)}`;
  const poly = (p: Pt[]) => p.map(map).join(" ");

  const scaleMeters = 10;
  const barPx = plan.metersPerPixel ? (scaleMeters / plan.metersPerPixel) * k : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="${COLORS.paper}"/>
${plan.landmarks.filter((l) => l.contour.length >= 3).map((l) => `<polygon points="${poly(l.contour)}" fill="${COLORS.sage}"/>`).join("\n")}
${plan.neighbors.filter((n) => n.contour.length >= 3).map((n) => `<polygon points="${poly(n.contour)}" fill="${COLORS.paperWarm}" stroke="${COLORS.hairlineStrong}" stroke-width="1"/>`).join("\n")}
<polygon points="${poly(c)}" fill="${COLORS.forest}" stroke="${COLORS.forest}" stroke-width="1" stroke-linejoin="round"/>
${plan.north !== null ? `<g transform="translate(762 40) rotate(${plan.north})"><path d="M0 -20 L8 18 L0 10 L-8 18 Z" fill="${COLORS.forest}"/></g>` : ""}
${barPx > 4 && barPx < 300 ? `<g transform="translate(${(762 - barPx).toFixed(1)} 262)" stroke="${COLORS.forest}" stroke-width="1.5"><line x1="0" y1="0" x2="${barPx.toFixed(1)}" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/><line x1="${barPx.toFixed(1)}" y1="-6" x2="${barPx.toFixed(1)}" y2="6"/></g>` : ""}
</svg>`;
}
