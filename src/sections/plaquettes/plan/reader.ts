import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import sharp from "sharp";
import { z } from "zod";
import type { PlanData, Pt } from "./types";

/**
 * Lecture automatique d'un plan cadastral (SPEC §7). Isolée derrière cette interface pour pouvoir
 * changer de fournisseur ; l'essai du 2 déc. 2026 (scripts/essai-plan.mts) a retenu Claude.
 */
export interface PlanReader {
  read(image: Buffer, sourceFileId: string): Promise<{ plan: PlanData; model: string; costUsd: number }>;
}

/** Prix par million de jetons (entrée, sortie) des modèles employés. */
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
};

const P = z.object({ x: z.number(), y: z.number() });

const Pass1 = z.object({
  texte: z.object({
    titre_foncier: z.string().nullable(),
    lot: z.string().nullable(),
    superficie_telle_qu_ecrite: z.string().nullable(),
    surface_m2: z.number().nullable(),
    nicad: z.string().nullable(),
    commune: z.string().nullable(),
    echelle: z.string().nullable(),
  }),
  nord: z.object({ present: z.boolean(), angle_degres: z.number() }),
  parcelle: z.object({
    contour: z.array(P),
    cotes_m: z.array(z.number()),
    confiance: z.enum(["haute", "moyenne", "faible"]),
  }),
  remarques: z.string(),
});

const Pass2 = z.object({
  parcelle: z.array(P),
  parcelles: z.array(z.object({ numero: z.string().nullable(), contour: z.array(P) })),
  remarquables: z.array(z.object({ nature: z.string(), contour: z.array(P) })),
  remarques: z.string(),
});

export class ClaudePlanReader implements PlanReader {
  private client = new Anthropic();
  constructor(private model = process.env.CLAUDE_VISION_MODEL ?? "claude-opus-5-5") {}

  async read(image: Buffer, sourceFileId: string) {
    // L'image reçue est déjà redressée (voir jobs.ts) : ses pixels sont le repère des coordonnées.
    const oriented = await sharp(image).png().toBuffer();
    const meta = await sharp(oriented).metadata();
    const W = meta.width!;
    const H = meta.height!;
    let cost = 0;
    const price = PRICES[this.model] ?? PRICES["claude-opus-5-5"];
    const account = (u: { input_tokens: number; output_tokens: number }) => {
      cost += (u.input_tokens * price[0] + u.output_tokens * price[1]) / 1e6;
    };

    // ─── Passe 1 : cartouche, nord, parcelle concernée ────────────────────
    const r1 = await this.client.messages.parse({
      model: this.model,
      max_tokens: 16000,
      output_config: { effort: "high", format: zodOutputFormat(Pass1) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/png", data: oriented.toString("base64") } },
            {
              type: "text",
              text: `Voici un plan cadastral sénégalais (${W} × ${H} pixels ; origine en haut à gauche, x vers la droite, y vers le bas).

Lis-le pour en tirer :
- le texte du cartouche : titre foncier (sans le préfixe « Titre Foncier »), lot, superficie telle qu'écrite et convertie en m² (« 05a 02ca » = 502 m²), NICAD, commune, échelle ;
- la parcelle concernée, celle tracée en trait épais : ses sommets dans l'ordre, en pixels de l'image, et les cotes écrites le long de ses côtés, dans le même ordre ;
- l'orientation du nord d'après la flèche (0 = vers le haut, sens horaire).

Si une valeur est illisible, mets null plutôt que deviner, et dis-le dans les remarques.`,
            },
          ],
        },
      ],
    });
    account(r1.usage);
    if (r1.stop_reason === "refusal" || !r1.parsed_output) {
      throw new Error("Le plan n’a pas pu être lu.");
    }
    const l1 = r1.parsed_output;
    const c0 = l1.parcelle.contour;
    if (c0.length < 3) throw new Error("La parcelle concernée n’a pas été repérée sur ce plan.");

    // ─── Passe 2 : gros plan autour de la parcelle, pour l'environnement ──
    const xs = c0.map((p) => p.x);
    const ys = c0.map((p) => p.y);
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const half = span * 2.2;
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    const left = Math.max(0, Math.round(midX - half * 1.6));
    const top = Math.max(0, Math.round(midY - half * 1.1));
    const cw = Math.min(W - left, Math.round(half * 3.2));
    const ch = Math.min(H - top, Math.round(half * 2.2));
    const zoom = Math.min(4, 1400 / Math.max(cw, ch));
    const zoomed = await sharp(oriented)
      .extract({ left, top, width: cw, height: ch })
      .resize({ width: Math.round(cw * zoom), kernel: "lanczos3" })
      .png()
      .toBuffer();
    const toCrop = (p: Pt) => ({ x: (p.x - left) * zoom, y: (p.y - top) * zoom });
    const fromCrop = (p: Pt) => ({ x: left + p.x / zoom, y: top + p.y / zoom });

    const r2 = await this.client.messages.parse({
      model: this.model,
      max_tokens: 16000,
      output_config: { effort: "high", format: zodOutputFormat(Pass2) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/png", data: zoomed.toString("base64") } },
            {
              type: "text",
              text: `Gros plan d'un plan cadastral (${Math.round(cw * zoom)} × ${Math.round(ch * zoom)} pixels, origine en haut à gauche). La parcelle concernée, en trait épais, a pour sommets approximatifs : ${c0
                .map(toCrop)
                .map((p) => `(${p.x.toFixed(0)}, ${p.y.toFixed(0)})`)
                .join(", ")}.

Relève, en pixels de ce gros plan :
1. le contour exact de la parcelle concernée (corrige les sommets ci-dessus si besoin) ;
2. toutes les autres parcelles visibles, de tous les côtés, avec leur numéro quand il est lisible. Une parcelle coupée par le bord de l'image s'arrête au bord. Les parcelles se touchent : leurs côtés communs doivent avoir les mêmes sommets ;
3. les espaces remarquables (rond-point, îlot central, place).
Les voies sont les espaces vides entre les parcelles : ne les trace pas. Suis les traits du plan, pas une grille idéale.`,
            },
          ],
        },
      ],
    });
    account(r2.usage);
    const l2 = r2.stop_reason === "refusal" ? null : r2.parsed_output;

    // Échelle : mètres par pixel d'après les cotes, côté par côté (médiane), sur le contour de la passe 1.
    const sides = c0.map((p, i) => Math.hypot(c0[(i + 1) % c0.length].x - p.x, c0[(i + 1) % c0.length].y - p.y));
    const ratios = l1.parcelle.cotes_m
      .map((m, i) => (sides[i] ? m / sides[i] : NaN))
      .filter((r) => Number.isFinite(r) && r > 0)
      .sort((a, b) => a - b);

    const parcel = l2 && l2.parcelle.length >= 3 ? l2.parcelle.map(fromCrop) : c0;
    const plan: PlanData = {
      sourceFileId,
      width: W,
      height: H,
      text: {
        landTitle: l1.texte.titre_foncier,
        lot: l1.texte.lot,
        surfaceWritten: l1.texte.superficie_telle_qu_ecrite,
        surfaceM2: l1.texte.surface_m2,
        nicad: l1.texte.nicad,
        commune: l1.texte.commune,
        scale: l1.texte.echelle,
      },
      north: l1.nord.present ? l1.nord.angle_degres : null,
      parcel,
      sideLengths: l1.parcelle.cotes_m,
      neighbors: (l2?.parcelles ?? []).map((n) => ({ label: n.numero, contour: n.contour.map(fromCrop) })),
      landmarks: (l2?.remarquables ?? []).map((n) => ({ kind: n.nature, contour: n.contour.map(fromCrop) })),
      metersPerPixel: ratios.length ? ratios[Math.floor(ratios.length / 2)] : null,
      confidence: l1.parcelle.confiance,
      remarks: [l1.remarques, l2?.remarques].filter(Boolean).join(" "),
      corrected: false,
    };
    return { plan, model: this.model, costUsd: Math.round(cost * 10000) / 10000 };
  }
}
