# Table

Le tableau du dashboard : plaquettes, membres, et les listes des sections à venir.

## Construction

- Un filet `terracotta` d'1px au-dessus du tableau : c'est la seule couleur, et elle marque le début de la liste.
- En-têtes en capitales 11px, Geist Medium, interlettrage 1,2px, `ink-muted`, sous-lignées en `hairline-strong`.
- Lignes séparées par un filet `hairline`, padding vertical 14px. Pas de zébrure, pas de fond au survol.
- La première colonne porte l'identité de la ligne : une ligne principale en Geist Medium, une seconde en `ui-small` (ville et surface, adresse e-mail). Pour une plaquette, une vignette 42 × 59px de la couverture la précède.
- La dernière colonne est alignée à droite et porte **une** action, en lien : « Télécharger » si le PDF existe, « Reprendre » si c'est un brouillon.
- Dates et nombres en `tabular-nums`, sans retour à la ligne.

## La pastille d'état

`radius-full`, 13px Geist Medium, texte `forest`.

| État | Fond | Sens |
|---|---|---|
| PDF prêt | `sage` (6,4:1) | Le fichier existe et se télécharge. |
| Brouillon | `ivory` (11,6:1) | La saisie n'est pas terminée. |
| En préparation | transparent, bordure `hairline-strong`, texte `ink-muted` | Pas encore disponible (gabarit Investisseur). |

Ce sont les seuls états de la section Plaquettes. Aucun état de suivi commercial (envoyé, en discussion, signé) : la section produit des plaquettes, elle ne suit pas les affaires. Une nouvelle section apportera ses propres états, avec le même dessin de pastille.

L'état est toujours écrit en toutes lettres ; la couleur ne fait que l'accompagner.

## Au-dessus et en dessous

Au-dessus : la recherche et les filtres (composant Field), puis le nombre de résultats en `ui-small`. En dessous : « 1 à 6 sur 6 » à gauche, « Précédentes » et « Suivantes » en boutons secondaires compacts à droite.

## Écran étroit

Le tableau garde une largeur minimale (720 à 760px) et défile horizontalement dans son conteneur. Il ne se transforme pas en cartes.
