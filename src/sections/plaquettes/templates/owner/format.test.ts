import { test } from "node:test";
import assert from "node:assert/strict";
import {
  floorsLabel,
  formatAddition,
  formatAmount,
  formatHeight,
  formatPercent,
  formatPhone,
  formatSurface,
  formatSurfaceRange,
  pdfFileName,
  placeLine,
  plural,
} from "./format";

// Les espaces insécables sont rendus visibles pour lire les attentes : « · » = U+00A0.
const show = (s: string) => s.replace(/ /g, "·");

test("montant rond en mots, sinon en chiffres groupés (SPEC §5)", () => {
  assert.equal(show(formatAmount(50_000_000)), "50·millions");
  assert.equal(show(formatAmount(1_500_000_000)), "1,5·milliard");
  assert.equal(show(formatAmount(2_000_000_000)), "2·milliards");
  assert.equal(show(formatAmount(1_000_000)), "1·million");
  assert.equal(show(formatAmount(2_500_000)), "2,5·millions");
  assert.equal(show(formatAmount(47_250_000)), "47·250·000");
  assert.equal(show(formatAmount(750_000)), "750·000");
  assert.equal(formatAmount(null), "");
});

test("pourcentage et ajouts", () => {
  assert.equal(show(formatPercent(30)), "30·%");
  assert.equal(show(formatPercent(27.5)), "27,5·%");
  assert.equal(show(formatAddition(formatPercent(30))), "+·30·%");
  assert.equal(show(formatAddition("5")), "+·5");
});

test("surfaces avec le vrai ²", () => {
  assert.equal(show(formatSurface(502)), "502·m²");
  assert.equal(show(formatSurface(1250)), "1·250·m²");
  assert.equal(show(formatSurfaceRange(50, 65)), "50·à·65·m²");
  assert.equal(show(formatSurfaceRange(32, 32)), "32·m²");
});

test("singulier et pluriel", () => {
  assert.equal(plural(1, "place", "places"), "place");
  assert.equal(plural(5, "place", "places"), "places");
  assert.equal(plural(0, "place", "places"), "place");
});

test("étages déduits du gabarit", () => {
  assert.equal(floorsLabel("R+9"), "Étages 1 à 9");
  assert.equal(floorsLabel("r + 4"), "Étages 1 à 4");
  assert.equal(floorsLabel("R+1"), "Étage 1");
  assert.equal(floorsLabel("à définir"), "Étages");
  assert.equal(formatHeight("r+9"), "R+9");
});

test("en-tête, téléphone, nom de fichier", () => {
  assert.equal(show(placeLine("Dakar", "Avenue Bourguiba")), "Dakar··/··Avenue Bourguiba");
  assert.equal(show(formatPhone("+221772185138")), "+221·77·218·51·38");
  assert.equal(show(formatPhone("+33640390612")), "+33·6·40·39·06·12");
  assert.equal(pdfFileName("Avenue Bourguiba"), "Solavi - Proposition de partenariat - Avenue Bourguiba.pdf");
  assert.equal(pdfFileName("Lot 4/B"), "Solavi - Proposition de partenariat - Lot 4 B.pdf");
});
