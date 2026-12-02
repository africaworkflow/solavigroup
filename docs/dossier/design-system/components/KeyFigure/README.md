# KeyFigure

Les chiffres de la proposition. C'est ce que le destinataire regarde en premier et dont il se souvient.

## Quatre formes

**Le montant principal** (page 2) : `amount-hero`, 96px, sur l'aplat `ivory` qui ouvre la page, suivi d'une ligne en `lead`. Une seule fois dans la plaquette.

**Les deux cartes** : à cheval sur le bas de l'aplat ivoire (remontées de 64px), côte à côte, écart 16px, padding 24px 28px, angles droits.
- Quote-part : fond `forest`, chiffre `ivory` en `amount-lg`, légende `sage`.
- Places de parking : fond `sage`, chiffre et légende `forest`.

**La rangée de couverture** : les trois chiffres en `amount-cover` (34px), `ivory` sur le bloc `forest`, sous un filet `terracotta`, séparés par des filets verticaux `terracotta`. Colonnes 1,5 / 1 / 1 : le montant a la plus large.

**La parcelle** : trois colonnes en `amount-md` (26px) sous un filet `terracotta` de 2px, séparées par des filets `hairline-strong`.

## Écriture des montants

- Un montant rond s'écrit en mots : 50 000 000 devient « 50 millions », 1 500 000 000 devient « 1,5 milliard ». Un montant qui ne tombe pas rond garde ses chiffres, groupés par trois avec une espace insécable.
- `white-space: nowrap` sur chaque chiffre : un montant ne se coupe jamais.
- L'unité (« de francs CFA ») va dans la légende, pas dans le chiffre.
- Les ajouts portent un « + » suivi d'une espace : « + 30 % », « + 5 ».
- `font-variant-numeric: tabular-nums` partout.

## Le m² et les accents

« 502 m² » s'écrit avec le vrai caractère `²`. À chaque export, vérifiez que `m²` et les lettres accentuées sortent dans Sora et Geist et non dans une police de remplacement.

## Champs variables

Montant, quote-part (%), nombre de places, surface, référence foncière et lot, position. Les légendes sont fixes.

## Accessibilité

`forest` sur `ivory` 11,6:1 ; `ivory` sur `forest` 11,6:1 ; `sage` sur `forest` 6,4:1 ; `forest` sur `sage` 6,4:1. Le terracotta n'est ici qu'en filet.
