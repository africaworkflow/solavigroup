# Stepper

Deux composants qui vont ensemble dans un parcours guidé : la ligne d'étapes et la carte de choix.

## La ligne d'étapes

Une liste ordonnée horizontale, sous le titre de la page, soulignée d'un filet `hairline`.

| Étape | Pastille 26px | Libellé |
|---|---|---|
| Faite | fond `sage`, chiffre `forest` | `ink-muted` |
| En cours | fond `forest`, chiffre `ivory` | `forest`, Geist Medium, `aria-current="step"` |
| À venir | bordure `field-border`, sans fond | `ink-muted` |

Pour une plaquette : Gabarit, Terrain et proposition, Visuel, Aperçu et PDF. Quatre étapes au plus ; au-delà, le parcours est trop long et doit être découpé.

Sur écran étroit, les étapes passent à la ligne ; elles ne se réduisent pas à des chiffres seuls.

## La carte de choix

Un bouton radio habillé : bordure `hairline-strong`, `radius-md` (ou `radius-lg` quand la carte porte une vignette), un titre en Geist Medium et une ligne d'explication. La carte choisie prend une bordure `forest` de 2px. Toute la carte est cliquable, et le radio reste visible : la bordure seule ne suffit pas à dire lequel est choisi.

Emplois : origine du visuel (générer, importer), contenu de la page 2 (plan, illustration, image importée), choix du gabarit, rôle d'une personne invitée.

Une option pas encore disponible n'est pas une carte désactivée : c'est un bloc en pointillés sur `paper-warm`, avec la pastille « En préparation » (gabarit Investisseur).

## Le bas de page d'une étape

Au-dessus d'un filet `hairline` : à gauche le lien « Retour », à droite « Enregistrer le brouillon » (secondaire) puis le bouton primaire, qui nomme l'étape suivante. Aucun des deux n'est jamais bloqué par une vérification.
