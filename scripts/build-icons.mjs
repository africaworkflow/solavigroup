// Génère les icônes de l'application installable (PWA) à partir du monogramme ivoire,
// posé sur un aplat forest. Lancer : npm run icons
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "icons");
mkdirSync(out, { recursive: true });

const FOREST = "#222D27";
const monogram = readFileSync(join(root, "public", "marque", "solavi-monogram-ivory.svg"));

/** size : côté de l'icône ; ratio : largeur du monogramme rapportée au côté. */
async function icon(name, size, ratio) {
  const logoWidth = Math.round(size * ratio);
  const logo = await sharp(monogram, { density: 600 }).resize({ width: logoWidth }).png().toBuffer();
  const { height: logoHeight } = await sharp(logo).metadata();
  await sharp({ create: { width: size, height: size, channels: 4, background: FOREST } })
    .composite([{ input: logo, left: Math.round((size - logoWidth) / 2), top: Math.round((size - logoHeight) / 2) }])
    .png()
    .toFile(join(out, name));
  console.log(name);
}

await icon("icon-192.png", 192, 0.6);
await icon("icon-512.png", 512, 0.6);
// Icône « maskable » : le système peut la rogner en cercle ; le logo reste dans les 80 % centraux.
await icon("icon-maskable-512.png", 512, 0.5);
await icon("apple-touch-icon.png", 180, 0.6);
