// Génère src/design-system/tokens.css à partir de src/design-system/tokens.json.
// Lancer après toute modification des jetons : npm run tokens
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "design-system");
const tokens = JSON.parse(readFileSync(join(dir, "tokens.json"), "utf8"));

const resolve = (value) =>
  typeof value === "string" ? value.replace(/\{([\w-]+)\}/g, (_, name) => `var(--${name})`) : value;

const vars = [];
for (const t of tokens.color.tokens) vars.push(`  --${t.name}: ${resolve(t.value)};`);
for (const [name, stack] of Object.entries(tokens.type.families)) vars.push(`  --font-${name}: ${stack};`);
for (const t of tokens.spacing.tokens) vars.push(`  --${t.name}: ${t.value};`);
for (const t of tokens.radius.tokens) vars.push(`  --${t.name}: ${t.value};`);
for (const t of tokens.shadow.tokens) vars.push(`  --shadow-${t.name}: ${t.value};`);

const classes = [];
for (const group of tokens.type.groups) {
  for (const s of group.styles) {
    const numeric = group.name === "Chiffres";
    classes.push(
      `.${s.name} {\n` +
        `  font-family: var(--font-${group.family});\n` +
        `  font-size: ${s.fontSize};\n` +
        `  font-weight: ${s.fontWeight};\n` +
        `  line-height: ${s.lineHeight};\n` +
        `  letter-spacing: ${s.letterSpacing === "0" ? "0" : s.letterSpacing};\n` +
        (s.name === "label" ? "  text-transform: uppercase;\n" : "") +
        (numeric ? "  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n" : "") +
        `}`,
    );
  }
}

const css =
  `/* Fichier généré par scripts/build-tokens.mjs depuis tokens.json — ne pas modifier à la main. */\n\n` +
  `:root {\n${vars.join("\n")}\n}\n\n${classes.join("\n\n")}\n`;

writeFileSync(join(dir, "tokens.css"), css);
console.log(`tokens.css : ${vars.length} variables, ${classes.length} styles de texte`);
