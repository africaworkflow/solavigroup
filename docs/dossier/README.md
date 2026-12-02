# Dashboard Solavi Group — dossier de développement

Outil interne de Solavi Group (immobilier, Dakar). Chaque tâche automatisée de l'entreprise y devient une section. À construire maintenant : le socle (connexion, comptes et rôles, menu, accueil, stockage) et la première section, la génération de plaquettes, avec un seul gabarit : Propriétaire.

## Par où commencer

1. `SPEC.md` — le comportement attendu : périmètre, architecture, rôles, modèle de données, champs du gabarit, PDF, visuels, vérifications, technologies, ordre de développement, points ouverts.
2. `maquettes/dashboard/` — les 8 écrans, en HTML autonome, numérotés dans l'ordre du parcours. Ils fixent l'apparence, les libellés et la disposition.
3. `maquettes/plaquette/plaquette-proprietaire-C.html` — les 4 pages A4 de la plaquette, prêtes à imprimer en PDF. C'est le point de départ du gabarit.
4. `reference/` — le PDF attendu pour l'avenue Bourguiba.
5. `design-system/` — `tokens.json` (couleurs, polices, espacements, rayons), `README.md` (principes), `components/` (une fiche et un aperçu par composant, groupes Interface et Plaquette).
6. `assets/` — logos (`marque/`), icônes (`icones/`), images de référence (`images/`), polices Sora et Geist en woff2 avec leurs licences (`fonts/`).

## Règles qui priment

- **Le système signale, il n'empêche jamais.** Aucune vérification ne bloque une action, ne désactive un bouton ni ne refuse une saisie. Seule exception validée : on ne peut pas retirer le dernier administrateur.
- En cas d'écart, la maquette l'emporte pour l'apparence, `SPEC.md` pour le comportement.
- Pas de suivi commercial, pas de gabarit Investisseur, pas de section future : hors périmètre.
- Un montant ne se coupe jamais sur deux lignes ; un montant rond s'écrit en mots (« 50 millions »).
- Tout le monde voit toutes les plaquettes.

## À savoir sur les maquettes

- Ce sont des pages statiques à styles en ligne : elles montrent le résultat, pas une structure de code à reprendre telle quelle. Les valeurs sont dans `design-system/tokens.json`.
- Les textes entre crochets (`[Prénom Nom]`, `[montant]`) sont des emplacements, pas des données.
- Dans les aperçus de `design-system/components/`, les variables CSS (`--forest`, `--space-lg`…) et les classes de style de texte (`.amount-lg`, `.label`…) ne sont pas définies : elles correspondent une à une aux jetons de `tokens.json` et sont à générer depuis ce fichier.
- L'aperçu de droite de l'écran 6 montre la page 2 avec l'illustration, alors que le choix affiché est le plan : c'est un exemple de mise en page.
- L'image de couverture `assets/images/couverture-r9.jpg` a été retouchée à la main pour atteindre R+9 ; le générateur d'images ne respecte pas le nombre d'étages demandé.

## Vérifier le gabarit de plaquette

```
chromium --headless --no-pdf-header-footer --print-to-pdf=sortie.pdf maquettes/plaquette/plaquette-proprietaire-C.html
```

Le résultat doit avoir 4 pages A4, n'utiliser que Sora et Geist, et contenir « m² ».
