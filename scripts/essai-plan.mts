// Essai de lecture automatique d'un plan cadastral (SPEC §7, lot 6), hors interface.
// Usage : npm run essai:plan -- "docs/plans-cadastraux/mon-plan.jpeg"
// Sorties dans out/plans/ : la lecture (JSON), le tracé superposé au plan, le plan redessiné (SVG).
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import sharp from "sharp";
import { z } from "zod";

const MODEL = process.env.CLAUDE_VISION_MODEL ?? "claude-opus-5-5";
const file = process.argv[2];
if (!file) {
  console.error('Usage : npm run essai:plan -- "chemin/du/plan.jpg"');
  process.exit(1);
}

const Point = z.object({ x: z.number(), y: z.number() });
const Lecture = z.object({
  texte: z.object({
    titre_foncier: z.string().nullable(),
    lot: z.string().nullable(),
    superficie_telle_qu_ecrite: z.string().nullable(),
    surface_m2: z.number().nullable(),
    nicad: z.string().nullable(),
    commune: z.string().nullable(),
    echelle: z.string().nullable(),
  }),
  nord: z.object({
    present: z.boolean(),
    angle_degres: z.number().describe("Direction du nord : 0 = vers le haut de l'image, sens horaire"),
  }),
  parcelle: z.object({
    contour: z.array(Point).describe("Sommets de la parcelle concernée, dans l'ordre, en pixels de l'image"),
    cotes_m: z.array(z.number()).describe("Longueurs des côtés écrites sur le plan, dans le même ordre"),
    confiance: z.enum(["haute", "moyenne", "faible"]),
  }),
  voisines: z.array(z.object({ numero: z.string().nullable(), contour: z.array(Point) })),
  voies: z.array(z.object({ nom: z.string().nullable(), trace: z.array(Point) })),
  remarques: z.string(),
});
type Lecture = z.infer<typeof Lecture>;

const out = join(process.cwd(), "out", "plans");
mkdirSync(out, { recursive: true });
const stem = basename(file, extname(file)).replace(/[^\w-]+/g, "_").slice(0, 40);

// L'image est envoyée telle quelle ; ses dimensions servent de repère aux coordonnées.
const input = readFileSync(file);
const meta = await sharp(input).metadata();
const W = meta.width!;
const H = meta.height!;
const png = await sharp(input).png().toBuffer();

const client = new Anthropic();
const started = Date.now();
const response = await client.messages.parse({
  model: MODEL,
  max_tokens: 16000,
  output_config: { effort: "high", format: zodOutputFormat(Lecture) },
  messages: [
    {
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } },
        {
          type: "text",
          text: `Voici un plan cadastral sénégalais (${W} × ${H} pixels ; origine en haut à gauche, x vers la droite, y vers le bas).

Lis-le pour en tirer :
- le texte du cartouche : titre foncier, lot, superficie telle qu'écrite et convertie en m² (« 05a 02ca » = 502 m²), NICAD, commune, échelle ;
- la parcelle concernée, celle tracée en trait épais : ses sommets dans l'ordre, en pixels de l'image, et les cotes écrites le long de ses côtés, dans le même ordre ;
- les parcelles voisines qui la touchent ou l'entourent de près (jusqu'à une dizaine), avec leur numéro et leur contour ;
- les voies nommées proches (avenue, rues) comme lignes médianes ;
- l'orientation du nord d'après la flèche.

Donne des coordonnées aussi précises que possible : elles serviront à redessiner le plan. Si une valeur est illisible, mets null plutôt que deviner, et dis-le dans les remarques.`,
        },
      ],
    },
  ],
});

if (response.stop_reason === "refusal") {
  console.error("Lecture refusée par le modèle :", response.stop_details?.explanation);
  process.exit(1);
}
const lecture = response.parsed_output;
if (!lecture) {
  console.error("Réponse illisible (stop_reason :", response.stop_reason, ")");
  process.exit(1);
}
writeFileSync(join(out, `${stem}-lecture.json`), JSON.stringify(lecture, null, 2));

// ─── 1. Contrôle : le tracé lu, superposé au plan original ──────────────────
const pts = (p: { x: number; y: number }[]) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  ${lecture.voisines.map((v) => `<polygon points="${pts(v.contour)}" fill="rgba(164,177,162,.35)" stroke="#5c6760" stroke-width="2"/>`).join("")}
  ${lecture.voies.map((v) => `<polyline points="${pts(v.trace)}" fill="none" stroke="#B67E69" stroke-width="3" stroke-dasharray="8 6"/>`).join("")}
  <polygon points="${pts(lecture.parcelle.contour)}" fill="rgba(34,45,39,.35)" stroke="#d1325a" stroke-width="3"/>
</svg>`;
await sharp(input)
  .composite([{ input: Buffer.from(overlay) }])
  .png()
  .toFile(join(out, `${stem}-superposition.png`));

// ─── 2. Seconde passe : gros plan autour de la parcelle, pour l'environnement ──
// Le recadrage, agrandi, donne au modèle plus de pixels par limite de parcelle.
const c0 = lecture.parcelle.contour;
const bx = { min: Math.min(...c0.map((p) => p.x)), max: Math.max(...c0.map((p) => p.x)) };
const by = { min: Math.min(...c0.map((p) => p.y)), max: Math.max(...c0.map((p) => p.y)) };
const span0 = Math.max(bx.max - bx.min, by.max - by.min);
const half = span0 * 2.2;
const crop = {
  left: Math.max(0, Math.round((bx.min + bx.max) / 2 - half * 1.4)),
  top: Math.max(0, Math.round((by.min + by.max) / 2 - half)),
};
const cropW = Math.min(W - crop.left, Math.round(half * 2.8));
const cropH = Math.min(H - crop.top, Math.round(half * 2));
const zoom = Math.min(4, 1400 / Math.max(cropW, cropH));
const zoomed = await sharp(input)
  .extract({ left: crop.left, top: crop.top, width: cropW, height: cropH })
  .resize({ width: Math.round(cropW * zoom), kernel: "lanczos3" })
  .png()
  .toBuffer();
const ZW = Math.round(cropW * zoom);
const ZH = Math.round(cropH * zoom);
writeFileSync(join(out, `${stem}-gros-plan.png`), zoomed);
const toCrop = (p: { x: number; y: number }) => ({ x: (p.x - crop.left) * zoom, y: (p.y - crop.top) * zoom });
const fromCrop = (p: { x: number; y: number }) => ({ x: crop.left + p.x / zoom, y: crop.top + p.y / zoom });

const Contexte = z.object({
  parcelle: z.array(Point).describe("Contour corrigé de la parcelle concernée, en pixels de ce gros plan"),
  parcelles: z
    .array(z.object({ numero: z.string().nullable(), contour: z.array(Point) }))
    .describe("Toutes les autres parcelles visibles, y compris celles coupées par le bord de l'image"),
  remarquables: z
    .array(z.object({ nature: z.string(), contour: z.array(Point) }))
    .describe("Rond-point, place, îlot central ou espace vert"),
  remarques: z.string(),
});
const started2 = Date.now();
const response2 = await client.messages.parse({
  model: MODEL,
  max_tokens: 16000,
  output_config: { effort: "high", format: zodOutputFormat(Contexte) },
  messages: [
    {
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: "image/png", data: zoomed.toString("base64") } },
        {
          type: "text",
          text: `Gros plan d'un plan cadastral (${ZW} × ${ZH} pixels, origine en haut à gauche). La parcelle concernée, en trait épais, a pour sommets approximatifs : ${c0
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
const contexte = response2.stop_reason === "refusal" ? null : response2.parsed_output;
if (contexte) writeFileSync(join(out, `${stem}-contexte.json`), JSON.stringify(contexte, null, 2));

// Contrôle de la seconde passe : son tracé sur le gros plan.
if (contexte) {
  const ov = `<svg xmlns="http://www.w3.org/2000/svg" width="${ZW}" height="${ZH}">
    ${contexte.parcelles.map((v) => `<polygon points="${pts(v.contour)}" fill="rgba(164,177,162,.3)" stroke="#2b6cb0" stroke-width="3"/>`).join("")}
    ${contexte.remarquables.map((v) => `<polygon points="${pts(v.contour)}" fill="rgba(164,177,162,.6)" stroke="#2f855a" stroke-width="3"/>`).join("")}
    <polygon points="${pts(contexte.parcelle)}" fill="rgba(34,45,39,.35)" stroke="#d1325a" stroke-width="4"/>
  </svg>`;
  await sharp(zoomed).composite([{ input: Buffer.from(ov) }]).png().toFile(join(out, `${stem}-gros-plan-superposition.png`));
}

// ─── 3. Le plan redessiné aux couleurs de la charte (794 × 290, parcelle centrée) ──
// Cadrage serré comme le plan de référence : la parcelle occupe environ un tiers de la hauteur.
const c = contexte ? contexte.parcelle.map(fromCrop) : c0;
const voisines = contexte ? contexte.parcelles.map((v) => v.contour.map(fromCrop)) : lecture.voisines.map((v) => v.contour);
const remarquables = contexte ? contexte.remarquables.map((v) => v.contour.map(fromCrop)) : [];
const cx = c.reduce((s, p) => s + p.x, 0) / c.length;
const cy = c.reduce((s, p) => s + p.y, 0) / c.length;
const spanC = Math.max(
  Math.max(...c.map((p) => p.x)) - Math.min(...c.map((p) => p.x)),
  Math.max(...c.map((p) => p.y)) - Math.min(...c.map((p) => p.y)),
);
const k = 290 / (spanC * 2.6);
const map = (p: { x: number; y: number }) => ({ x: 397 + (p.x - cx) * k, y: 145 + (p.y - cy) * k });
const mpts = (p: { x: number; y: number }[]) => pts(p.map(map));

// Échelle : mètres par pixel tirés des cotes lues (côté par côté), quand elles sont là.
// (côtés de la lecture de la passe 1, dont l'ordre suit celui des cotes)
const sides = c0.map((p, i) => Math.hypot(c0[(i + 1) % c0.length].x - p.x, c0[(i + 1) % c0.length].y - p.y));
const ratios = lecture.parcelle.cotes_m
  .map((m, i) => (sides[i] ? m / sides[i] : NaN))
  .filter((r) => Number.isFinite(r) && r > 0);
const mPerPx = ratios.length ? ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 2)] : null;
const barMeters = 10;
const barPx = mPerPx ? (barMeters / mPerPx) * k : 0;
const area = (p: { x: number; y: number }[]) =>
  Math.abs(p.reduce((s, q, i) => s + q.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * q.y, 0)) / 2;
const surfaceTracee = mPerPx ? area(c) * mPerPx * mPerPx : null;

const plan = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 794 290" width="794" height="290">
  <rect width="794" height="290" fill="#ffffff"/>
  ${remarquables.map((v) => `<polygon points="${mpts(v)}" fill="#A4B1A2"/>`).join("")}
  ${voisines.map((v) => `<polygon points="${mpts(v)}" fill="#fbf7f4" stroke="#cfc6bd" stroke-width="1"/>`).join("")}
  <polygon points="${mpts(c)}" fill="#222D27" stroke="#222D27" stroke-width="1" stroke-linejoin="round"/>
  <g transform="translate(762 40) rotate(${lecture.nord.angle_degres})"><path d="M0 -20 L8 18 L0 10 L-8 18 Z" fill="#222D27"/></g>
  ${barPx ? `<g transform="translate(${(762 - barPx).toFixed(1)} 262)" stroke="#222D27" stroke-width="1.5"><line x1="0" y1="0" x2="${barPx.toFixed(1)}" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/><line x1="${barPx.toFixed(1)}" y1="-6" x2="${barPx.toFixed(1)}" y2="6"/></g>` : ""}
</svg>`;
writeFileSync(join(out, `${stem}-plan.svg`), plan);

// ─── Bilan ─────────────────────────────────────────────────────────────────
const u = response.usage;
const u2 = response2.usage;
const cost = ((u.input_tokens + u2.input_tokens) * 4 + (u.output_tokens + u2.output_tokens) * 20) / 1e6;
console.log(JSON.stringify(lecture.texte, null, 1));
console.log(`nord : ${lecture.nord.present ? `${lecture.nord.angle_degres}°` : "non trouvé"}`);
console.log(
  `parcelle : ${c.length} sommets, cotes ${lecture.parcelle.cotes_m.join(" · ")}, confiance ${lecture.parcelle.confiance}`,
);
console.log(`voisines (passe 1) : ${lecture.voisines.length} (${lecture.voisines.map((v) => v.numero ?? "?").join(", ")})`);
if (contexte) {
  console.log(`parcelles (passe 2) : ${contexte.parcelles.length} (${contexte.parcelles.map((v) => v.numero ?? "?").join(", ")})`);
  console.log(`remarquables : ${contexte.remarquables.map((v) => v.nature).join(", ") || "aucun"}`);
  console.log(`remarques passe 2 : ${contexte.remarques}`);
} else console.log("passe 2 : pas de réponse exploitable");
console.log(`voies : ${lecture.voies.map((v) => v.nom ?? "?").join(", ")}`);
if (surfaceTracee) console.log(`surface du tracé (d'après les cotes) : ${surfaceTracee.toFixed(0)} m²`);
console.log(`remarques : ${lecture.remarques}`);
console.log(
  `\n${MODEL} · ${((Date.now() - started) / 1000).toFixed(1)} s · ${u.input_tokens} jetons lus, ${u.output_tokens} écrits · ≈ ${cost.toFixed(3)} $`,
);
console.log(`passe 2 : ${((Date.now() - started2) / 1000).toFixed(1)} s`);
console.log(`fichiers : out/plans/${stem}-lecture.json, -superposition.png, -gros-plan-superposition.png, -plan.svg`);
