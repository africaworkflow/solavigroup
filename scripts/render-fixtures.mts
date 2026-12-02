// Rend les plaquettes de test en PDF et affiche les contrôles (SPEC §10, lot 2).
// Usage : npm run pdf:essai  → fichiers dans out/plaquettes/
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FIXTURES } from "../src/sections/plaquettes/templates/owner/fixtures";
import { pdfFileName } from "../src/sections/plaquettes/templates/owner/format";
import { renderOwnerBrochure } from "../src/sections/plaquettes/templates/owner/render";
import { RENDER_ORIGIN, renderPdf } from "../src/sections/plaquettes/pdf/render-pdf";

const root = join(import.meta.dirname, "..");
const out = join(root, "out", "plaquettes");
mkdirSync(out, { recursive: true });

let failures = 0;
for (const [id, fixture] of Object.entries(FIXTURES)) {
  const html = renderOwnerBrochure(fixture.data, { visuals: fixture.visuals, assetBase: RENDER_ORIGIN });
  const started = Date.now();
  const result = await renderPdf({ html, publicDir: join(root, "public") });
  const name = pdfFileName(fixture.data.address);
  writeFileSync(join(out, name), result.pdf);
  writeFileSync(join(out, `${id}-couverture.jpg`), result.thumbnail);
  writeFileSync(join(out, `${id}.html`), renderOwnerBrochure(fixture.data, { visuals: fixture.visuals, assetBase: "../../public", screen: true }));

  console.log(`\n${fixture.label} → ${name} (${(result.pdf.length / 1024 / 1024).toFixed(2)} Mo, ${Date.now() - started} ms)`);
  for (const c of [...result.pdfChecks, ...result.layoutChecks]) {
    if (!c.ok) failures++;
    console.log(`  ${c.ok ? "✓" : "✗ À revoir."} ${c.message}${"detail" in c && c.detail ? `  [${c.detail}]` : ""}`);
  }
}
process.exit(failures ? 1 : 0);
