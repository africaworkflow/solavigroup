# TypologyGrid

Les types d'appartements de la résidence, page 3.

## Construction

Trois cartes `ivory` à angles droits, côte à côte, écart 12px, padding 18px 20px. Dans chacune : le nom (Geist Medium 15px), la fourchette de surface en `amount-typo` (Sora 28px), la composition (Geist Light 15px). Tout le texte est en `forest`.

Au-dessus, un sur-titre en `label` qui porte la réserve : « surfaces intérieures indicatives, hors balcons et terrasses ».

## Règles

- La fourchette s'écrit « 50 à 65 m² », avec `à` et un vrai `m²`, sur une seule ligne (`nowrap`). La plus longue (« 105 à 130 m² ») doit tenir dans la carte : c'est elle qui fixe la taille de 28px.
- Deux à quatre typologies. À deux, les cartes s'élargissent ; à quatre, passez la fourchette à 24px. Au-delà, ce n'est plus une grille mais un tableau.
- L'ordre va du plus petit au plus grand.

## Champs variables

Pour chaque typologie : nom, surface minimale, surface maximale, composition.
