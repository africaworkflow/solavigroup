// Gabarit HTML de la plaquette propriétaire, version C (maquettes/plaquette/plaquette-proprietaire-C.html).
// Un seul HTML pour l'aperçu à l'écran et pour le PDF (SPEC §6) : ce qu'on voit est ce qu'on télécharge.
// Module pur (pas de dépendance serveur) : utilisable aussi dans le navigateur pour l'aperçu en direct.

import { tokenVariablesCss } from "@/design-system/tokens-css";
import {
  floorsLabel,
  formatAddition,
  formatAmount,
  formatHeight,
  formatPercent,
  formatPhone,
  formatSurface,
  formatSurfaceRange,
  placeLine,
  plural,
} from "./format";
import {
  DEFAULT_CONTACTS,
  ILLUSTRATION_MENTION,
  OWNER_TEMPLATE_VERSION,
  type BrochureVisual,
  type BrochureVisuals,
  type ContactLine,
  type OwnerBrochureData,
} from "./schema";

export type RenderOptions = {
  visuals?: BrochureVisuals;
  contacts?: ContactLine[];
  /** Préfixe des ressources fixes (polices, logos, icônes). "" = racine du site. */
  assetBase?: string;
  /** Aperçu à l'écran : ombre de bord de page et espace entre les feuilles (retirés à l'impression). */
  screen?: boolean;
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Texte saisi → HTML, avec les retours à la ligne voulus. */
const multiline = (s: string) => esc(s.trim()).replace(/\r?\n/g, "<br>");

/** Chapô de la page 3, construit avec le gabarit et la position quand il n'est pas saisi. */
export function defaultProgramLead(data: Pick<OwnerBrochureData, "height" | "position">): string {
  const height = formatHeight(data.height);
  const parcel = data.position === "En angle" ? "votre parcelle d’angle" : "votre parcelle";
  return `Une résidence${height ? ` ${height}` : ""} envisagée sur ${parcel}, associant logements familiaux et services résidentiels.`;
}

function css(asset: (p: string) => string, screen: boolean) {
  return `
@font-face{font-family:Sora;font-weight:400;src:url(${asset("fonts/sora-latin-ext-400-normal.woff2")}) format('woff2');unicode-range:U+0100-02AF,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20CF}
@font-face{font-family:Sora;font-weight:400;src:url(${asset("fonts/sora-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:Geist;font-weight:300;src:url(${asset("fonts/geist-sans-latin-300-normal.woff2")}) format('woff2')}
@font-face{font-family:Geist;font-weight:400;src:url(${asset("fonts/geist-sans-latin-400-normal.woff2")}) format('woff2')}
@font-face{font-family:Geist;font-weight:500;src:url(${asset("fonts/geist-sans-latin-500-normal.woff2")}) format('woff2')}
${tokenVariablesCss()}
@page{size:794px 1123px;margin:0}
html,body{margin:0;padding:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
p,h1,h2,ol{margin:0}
body{font-family:var(--font-geist);color:var(--ink);background:${screen ? "var(--paper-warm)" : "var(--paper)"}}
.pg{width:794px;height:1123px;overflow:hidden;break-after:page;background:var(--paper);display:flex;flex-direction:column;position:relative}
.pg:last-child{break-after:auto}
${screen ? ".pg{margin:0 auto 24px;box-shadow:0 1px 2px rgba(34,45,39,.06),0 8px 32px rgba(34,45,39,.08)}@media print{.pg{margin:0;box-shadow:none}body{background:var(--paper)}}" : ""}
.label{font-size:10px;font-weight:500;letter-spacing:1.2px;text-transform:uppercase;line-height:1.2}
.n{font-family:var(--font-sora);font-weight:400;font-variant-numeric:tabular-nums;white-space:nowrap}
.sora{font-family:var(--font-sora);font-weight:400}
.brandline{display:flex;align-items:center;justify-content:space-between;padding:40px var(--space-margin) 0}
.brandline img{height:30px;display:block}
.footer{margin:0 var(--space-margin);padding:14px 0 34px;border-top:1px solid var(--hairline-strong);display:flex;align-items:center;justify-content:space-between}
.footer img{height:26px;display:block}
.footer .label{color:var(--ink-muted)}
.missing{display:flex;align-items:center;justify-content:center;background:var(--paper-warm);color:var(--ink-muted);font-size:15px;border:1px dashed var(--hairline-strong)}
.caption{font-size:12px;line-height:1.45}
/* Couverture */
.cover-img{position:relative;height:800px;flex:none}
.cover-img>img{display:block;width:794px;height:800px;object-fit:cover;object-position:center top}
.cover-img .brandline{position:absolute;left:0;right:0;top:0}
.cover-img .brandline img{height:34px}
.cover-block{flex:1;background:var(--forest);color:var(--ivory);padding:24px var(--space-margin) 0;display:flex;flex-direction:column}
.cover-title{font-family:var(--font-sora);font-size:44px;font-weight:400;line-height:1.06;letter-spacing:-1.3px;text-wrap:balance}
.cover-figs{margin-top:18px;padding-top:16px;border-top:1px solid var(--terracotta);display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:24px}
.cover-figs>div+div{border-left:1px solid var(--terracotta);padding-left:24px}
.cover-figs .n{font-size:34px;line-height:1.1;letter-spacing:-.9px;color:var(--ivory)}
.cover-figs .legend{margin-top:4px;font-size:15px;font-weight:300;line-height:1.5;color:var(--sage)}
.cover-foot{margin-top:auto;padding:10px 0 24px;border-top:1px solid #4A564F;display:flex;justify-content:space-between;align-items:baseline;gap:24px}
.cover-foot .caption,.cover-foot .label{color:var(--sage)}
/* Page 2 */
.p2-head{background:var(--ivory);padding-bottom:96px}
.p2-head .brandline .label{color:var(--forest)}
.p2-amount{padding:34px var(--space-margin) 0}
.p2-amount .n{font-size:96px;line-height:1;letter-spacing:-4px}
.p2-amount .lead{margin-top:10px;font-size:19px;font-weight:300;line-height:1.5}
.p2-cards{margin:-64px var(--space-margin) 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.p2-cards>div{padding:24px 28px}
.p2-cards .n{margin-bottom:8px;font-size:48px;line-height:1;letter-spacing:-1.4px}
.p2-cards p:last-child{font-size:15px;line-height:1.6}
.card-forest{background:var(--forest);color:var(--ivory)}
.card-forest p:last-child{font-weight:300;color:var(--sage)}
.card-sage{background:var(--sage)}
.card-sage p:last-child{font-weight:400}
.p2-note{margin:22px var(--space-margin) 0;font-size:15px;font-weight:300;line-height:1.65;max-width:62ch}
.p2-img{display:block;width:794px;height:290px;object-fit:cover;margin-top:24px;flex:none}
.p2-caption{padding:8px var(--space-margin) 0;color:var(--ink-muted)}
.p2-parcel{flex:1;padding:18px var(--space-margin) 0}
.p2-parcel>.label{margin-bottom:14px;color:var(--ink-muted)}
.p2-parcel .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;border-top:2px solid var(--terracotta);padding-top:14px}
.p2-parcel .grid>div+div{border-left:1px solid var(--hairline-strong);padding-left:24px}
.p2-parcel .n{margin-bottom:4px;font-size:26px;line-height:1.1;letter-spacing:-.6px}
.p2-parcel .grid p:last-child{font-size:15px;font-weight:300;color:var(--ink-muted)}
/* Page 3 */
.p3-head{background:var(--forest);color:var(--ivory);padding-bottom:32px}
.p3-head .brandline .label,.p3-head .over{color:var(--sage)}
.p3-title{padding:32px var(--space-margin) 0}
.p3-title .over{margin-bottom:10px}
.display-xl{font-family:var(--font-sora);font-size:48px;font-weight:400;line-height:1.04;letter-spacing:-1.5px}
.p3-title h1{margin-bottom:12px}
.p3-title .lead{font-size:19px;font-weight:300;line-height:1.5;letter-spacing:-.1px;max-width:50ch}
.p3-typos{margin:24px var(--space-margin) 0}
.p3-typos>.label{margin-bottom:14px;color:var(--ink-muted)}
.p3-typos .grid{display:grid;gap:12px}
.p3-typos .grid>div{background:var(--ivory);padding:18px 20px}
.p3-typos .name{margin-bottom:6px;font-size:15px;font-weight:500;line-height:1.4}
.p3-typos .n{margin-bottom:4px;font-size:28px;line-height:1.1;letter-spacing:-.8px}
.p3-typos .grid.four .n{font-size:24px}
.p3-typos .compo{font-size:15px;font-weight:300;line-height:1.6}
.p3-levels{flex:1;margin:28px var(--space-margin) 0}
.p3-levels>.label{margin-bottom:4px;color:var(--ink-muted)}
.level{display:grid;grid-template-columns:215px minmax(0,1fr);gap:24px;padding:13px 0;border-bottom:1px solid var(--hairline)}
.level:last-of-type{border-bottom:0}
.level .name{display:flex;align-items:baseline;gap:10px;font-family:var(--font-sora);font-size:20px;font-weight:400;line-height:1.3;letter-spacing:-.2px}
.level .name span{flex:none;width:8px;height:8px;background:var(--terracotta);display:inline-block;transform:translateY(-2px)}
.level .desc{font-size:15px;font-weight:300;line-height:1.65}
.p3-reserve{margin-top:18px;color:var(--ink-muted);max-width:76ch}
/* Page 4 */
.p4-head .label{color:var(--ink-muted)}
.p4-title{padding:36px var(--space-margin) 0}
.p4-title .label{margin-bottom:10px}
.args{margin:28px var(--space-margin) 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 32px}
.arg{display:flex;gap:14px;padding:20px 0;border-top:1px solid var(--hairline-strong)}
.arg .dot{flex:none;width:40px;height:40px;border-radius:9999px;background:var(--sage);display:inline-flex;align-items:center;justify-content:center}
.arg .dot img{width:20px;height:20px;display:block}
.arg .t{margin-bottom:2px;font-size:15px;font-weight:500;line-height:1.5}
.arg .d{font-size:15px;font-weight:300;line-height:1.6;color:var(--ink-muted)}
.steps{margin-top:24px;background:var(--forest);padding:36px var(--space-margin) 40px}
.steps>.label{margin-bottom:16px;color:var(--sage)}
.steps ol{list-style:none;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.steps li{border-top:1px solid var(--terracotta);padding-top:14px}
.steps .num{margin-bottom:10px;font-family:var(--font-sora);font-size:44px;font-weight:400;line-height:1;letter-spacing:-1.2px;color:var(--terracotta);font-variant-numeric:tabular-nums}
.steps .t{margin-bottom:4px;font-size:15px;font-weight:500;line-height:1.4;color:var(--ivory)}
.steps .d{font-size:13px;font-weight:400;line-height:1.55;color:var(--sage)}
.contact{margin:20px var(--space-margin);background:var(--ivory);padding:30px 32px;display:grid;grid-template-columns:1.2fr 1fr;gap:32px;align-items:end}
.contact h2{margin-bottom:8px;font-family:var(--font-sora);font-size:30px;font-weight:400;line-height:1.1;letter-spacing:-.8px}
.contact .d{font-size:15px;font-weight:300;line-height:1.6}
.contact .line{display:flex;justify-content:space-between;align-items:baseline;padding:10px 0;border-bottom:1px solid var(--forest)}
.contact .line:last-child{border-bottom:0}
.contact .line .label{color:var(--forest)}
.contact .phone{font-family:var(--font-sora);font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap}
`;
}

const ARGUMENTS = [
  {
    icon: "collaboration",
    title: "Une expertise immobilière",
    text: "Promotion, conception, construction et vente réunies dans une même équipe.",
  },
  {
    icon: "international",
    title: "Une force commerciale",
    text: "Un réseau à Dakar, auprès de la diaspora sénégalaise et à l’international.",
  },
  {
    icon: "croissance",
    title: "Un suivi transparent",
    text: "Un reporting régulier sur le chantier, le calendrier et les ventes.",
  },
  {
    icon: "decisions",
    title: "Des décisions prises ensemble",
    text: "Vous êtes associé aux choix qui comptent, des études à la livraison.",
  },
];

const STEPS = [
  { title: "Accord de partenariat", text: "Nous définissons ensemble vos attentes et les conditions." },
  { title: "Études et conception", text: "Présentation des plans, puis demandes d’autorisation." },
  { title: "Chantier et ventes", text: "Solavi pilote la construction et la commercialisation, et vous informe." },
  { title: "Livraison", text: "Bilan commun du projet et des engagements convenus." },
];

/** Légende d'un visuel : la mention d'ambiance pour une illustration générée, libre sinon. */
function visualCaption(v: BrochureVisual | null | undefined): string {
  if (!v) return "";
  if (v.caption?.trim()) return v.caption.trim();
  return v.kind === "generated" ? ILLUSTRATION_MENTION : "";
}

/** Le document HTML complet des quatre pages. */
export function renderOwnerBrochure(data: OwnerBrochureData, options: RenderOptions = {}): string {
  const base = (options.assetBase ?? "").replace(/\/$/, "");
  const asset = (p: string) => `${base}/${p}`;
  /** Image d'un visuel : un chemin du site (« /images/… ») prend le même préfixe que les ressources fixes. */
  const visualSrc = (src: string) => (src.startsWith("/") && !src.startsWith("//") ? asset(src.slice(1)) : src);
  const visuals = options.visuals ?? {};
  const contacts = options.contacts?.length ? options.contacts : DEFAULT_CONTACTS;

  const place = esc(placeLine(data.city, data.address));
  const amount = esc(formatAmount(data.amount_fcfa));
  const share = esc(formatAddition(formatPercent(data.share_percent)));
  const parking = esc(formatAddition(data.parking_spaces == null ? "" : String(data.parking_spaces)));
  const parkingWord = plural(data.parking_spaces, "place", "places");
  const height = formatHeight(data.height);
  const lead = data.program_lead.trim() || defaultProgramLead(data);

  const brandline = (logo: "green" | "ivory") =>
    `<div class="brandline"><img src="${asset(`marque/solavi-monogram-${logo}.svg`)}" alt="Solavi Group"><span class="label">${place}</span></div>`;
  const footer = (text: string, page: number) =>
    `<footer class="footer"><img src="${asset("marque/solavi-signature-green.svg")}" alt="Solavi Group"><span class="label">${text}&nbsp;&nbsp;·&nbsp;&nbsp;${page} / 4</span></footer>`;

  const cover = visuals.cover;
  const coverCaption = visualCaption(cover);
  const page2 = visuals.page2;
  const page2Caption = visualCaption(page2);

  // ─── Page 1 : couverture ──────────────────────────────────────────────────
  const p1 = `
<section class="pg" data-page="1">
  <div class="cover-img">
    ${
      cover
        ? `<img src="${esc(visualSrc(cover.src))}" alt="${esc(cover.alt ?? "Vue d’ambiance de la résidence envisagée")}" data-visual="cover" data-generated="${cover.kind === "generated"}">`
        : `<div class="missing" style="height:800px" data-visual-missing="cover">Visuel de couverture à fournir</div>`
    }
    ${brandline("green")}
  </div>
  <div class="cover-block">
    <p class="label" style="margin-bottom:10px;color:var(--sage)">Proposition de partenariat foncier</p>
    <h1 class="cover-title" data-check="cover-title">${multiline(data.cover_title)}</h1>
    <div class="cover-figs">
      <div><p class="n" data-check="amount" data-where="en couverture">${amount}</p><p class="legend">de francs CFA proposés</p></div>
      <div><p class="n" data-check="amount" data-where="en couverture">${share}</p><p class="legend">de quote-part</p></div>
      <div><p class="n" data-check="amount" data-where="en couverture">${parking}</p><p class="legend">${parkingWord} de parking</p></div>
    </div>
    <div class="cover-foot">
      <span class="caption" data-caption="cover">${esc(coverCaption)}</span>
      <span class="label">1 / 4</span>
    </div>
  </div>
</section>`;

  // ─── Page 2 : la proposition ──────────────────────────────────────────────
  const positionLegend = data.position_detail.trim();
  const p2 = `
<section class="pg" data-page="2">
  <div class="p2-head">
    ${brandline("green")}
    <div class="p2-amount">
      <p class="label" style="margin-bottom:10px">Notre proposition pour votre terrain</p>
      <p class="n" data-check="amount" data-where="en page 2">${amount}</p>
      <p class="lead">de francs CFA, versés au propriétaire</p>
    </div>
  </div>
  <div class="p2-cards">
    <div class="card-forest"><p class="n" data-check="amount" data-where="en page 2">${share}</p><p>de quote-part proposée dans le programme</p></div>
    <div class="card-sage"><p class="n" data-check="amount" data-where="en page 2">${parking}</p><p>${parkingWord} de parking ${data.parking_spaces != null && Math.abs(data.parking_spaces) >= 2 ? "attribuées" : "attribuée"}</p></div>
  </div>
  <p class="p2-note">Les trois éléments se cumulent. Les modalités de paiement, la base de calcul des ${esc(formatPercent(data.share_percent))} et l’attribution ${data.parking_spaces === 1 ? "de la place" : `des ${esc(data.parking_spaces == null ? "" : String(data.parking_spaces))} places`} de parking seront précisées dans l’accord de partenariat.</p>
  ${
    page2
      ? `<img class="p2-img" src="${esc(visualSrc(page2.src))}" alt="${esc(page2.alt ?? "Vue d’ambiance de la résidence")}" data-visual="page2" data-generated="${page2.kind === "generated"}">`
      : `<div class="missing p2-img" data-visual-missing="page2">Visuel de la page 2 à fournir</div>`
  }
  <p class="p2-caption caption" data-caption="page2">${esc(page2Caption)}</p>
  <div class="p2-parcel">
    <p class="label">Votre parcelle</p>
    <div class="grid">
      <div><p class="n" data-check="amount" data-where="en page 2">${esc(formatSurface(data.surface_m2))}</p><p>de surface</p></div>
      <div><p class="n" data-check="amount" data-where="en page 2">${esc(data.land_title.trim())}</p><p>titre foncier${data.lot.trim() ? `, lot ${esc(data.lot.trim())}` : ""}</p></div>
      <div><p class="n" data-check="amount" data-where="en page 2">${esc(data.position)}</p><p>${esc(positionLegend)}</p></div>
    </div>
  </div>
  ${footer("Proposition de principe", 2)}
</section>`;

  // ─── Page 3 : le programme ────────────────────────────────────────────────
  const typos = data.typologies.slice(0, 4);
  const levels = data.levels.slice(0, 6);
  const p3 = `
<section class="pg" data-page="3">
  <div class="p3-head">
    ${brandline("ivory")}
    <div class="p3-title">
      <p class="label over">Le programme envisagé</p>
      <h1 class="display-xl">La résidence,<br>niveau par niveau</h1>
      <p class="lead">${esc(lead)}</p>
    </div>
  </div>
  <div class="p3-typos">
    <p class="label">Les appartements&nbsp;&nbsp;·&nbsp;&nbsp;surfaces intérieures indicatives, hors balcons et terrasses</p>
    <div class="grid${typos.length >= 4 ? " four" : ""}" style="grid-template-columns:repeat(${Math.max(typos.length, 1)},minmax(0,1fr))">
      ${typos
        .map(
          (t) =>
            `<div><p class="name">${esc(t.name)}</p><p class="n" data-check="amount" data-where="en page 3">${esc(formatSurfaceRange(t.surface_min, t.surface_max))}</p><p class="compo">${esc(t.composition)}</p></div>`,
        )
        .join("")}
    </div>
  </div>
  <div class="p3-levels">
    <p class="label">De bas en haut</p>
    ${levels
      .map(
        (l) =>
          `<div class="level"><p class="name"><span aria-hidden="true"></span>${esc(l.floors ? floorsLabel(data.height) : l.name)}</p><p class="desc">${esc(l.description)}</p></div>`,
      )
      .join("")}
    <p class="p3-reserve caption">Le gabarit${height ? ` ${esc(height)}` : ""}, les surfaces, les équipements et le stationnement restent soumis aux études de faisabilité et aux autorisations applicables.</p>
  </div>
  ${footer("Programme envisagé", 3)}
</section>`;

  // ─── Page 4 : l'équipe ────────────────────────────────────────────────────
  const p4 = `
<section class="pg" data-page="4">
  <div class="p4-head">${brandline("green")}</div>
  <div class="p4-title">
    <p class="label" style="color:var(--ink-muted)">Qui construit avec vous</p>
    <h1 class="display-xl">Une équipe<br>à vos côtés</h1>
  </div>
  <div class="args">
    ${ARGUMENTS.map(
      (a) =>
        `<div class="arg"><span class="dot"><img src="${asset(`icones/${a.icon}.svg`)}" alt=""></span><div><p class="t">${a.title}</p><p class="d">${a.text}</p></div></div>`,
    ).join("")}
  </div>
  <div class="steps">
    <p class="label">Les étapes du projet</p>
    <ol>
      ${STEPS.map(
        (s, i) =>
          `<li><p class="num" aria-hidden="true">0${i + 1}</p><p class="t">${s.title}</p><p class="d">${s.text}</p></li>`,
      ).join("")}
    </ol>
  </div>
  <div style="flex:1"></div>
  <div class="contact">
    <div>
      <h2>Rencontrons-nous<br>sur place</h2>
      <p class="d">Visitons la parcelle et échangeons sur les conditions du partenariat.</p>
    </div>
    <div>
      ${contacts
        .map(
          (c) =>
            `<div class="line"><span class="label">${esc(c.country)}</span><span class="phone">${esc(formatPhone(c.phone))}</span></div>`,
        )
        .join("")}
    </div>
  </div>
  ${footer("Proposition de principe", 4)}
</section>`;

  const title = `Solavi — Proposition de partenariat foncier${data.address.trim() ? `, ${data.address.trim()}` : ""}`;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="solavi-template" content="owner@${OWNER_TEMPLATE_VERSION}">
<title>${esc(title)}</title>
<style>${css(asset, options.screen ?? false)}</style>
</head>
<body>${p1}${p2}${p3}${p4}</body>
</html>`;
}
