import tokens from "./tokens.json";

/**
 * Variables CSS des jetons (`--forest`, `--space-margin`…), pour les documents autonomes
 * comme la plaquette, qui n'embarquent pas la feuille de style de l'application.
 */
export function tokenVariablesCss(): string {
  const resolve = (v: string) => v.replace(/\{([\w-]+)\}/g, (_, name) => `var(--${name})`);
  const lines: string[] = [];
  for (const t of tokens.color.tokens) lines.push(`--${t.name}:${resolve(t.value)}`);
  for (const [name, stack] of Object.entries(tokens.type.families)) lines.push(`--font-${name}:${stack}`);
  for (const t of tokens.spacing.tokens) lines.push(`--${t.name}:${t.value}`);
  return `:root{${lines.join(";")}}`;
}
