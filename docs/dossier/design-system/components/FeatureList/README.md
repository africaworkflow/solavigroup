# FeatureList

Deux listes de la plaquette : les niveaux de la résidence (page 3) et les arguments de l'équipe (page 4).

## Les niveaux

Une ligne par niveau, de bas en haut : Sous-sol, Rez-de-chaussée, Étages 1 à 9, Toiture, puis Services et Climat.

- Grille à deux colonnes : 215px pour le nom, le reste pour la description, écart 24px. La colonne de 215px est calée sur « Rez-de-chaussée », qui doit tenir sur une ligne.
- Le nom en `display-sm` (Sora 20px), précédé d'un carré `terracotta` de 8px.
- La description en `body`, deux lignes au plus.
- Padding vertical 13px, filet `hairline` entre les lignes, pas sous la dernière.

Sous la liste, la mention de réserve en `caption`, `ink-muted` : « Le gabarit R+9, les surfaces, les équipements et le stationnement restent soumis aux études de faisabilité et aux autorisations applicables. »

L'intitulé « Étages 1 à 9 » se déduit du gabarit saisi (R+9).

## Les arguments

Grille de deux colonnes, écart 32px. Chaque argument : un filet `hairline-strong` au-dessus, padding vertical 20px, une pastille ronde `sage` de 40px portant une icône de la charte (20px, verte), un titre en Geist Medium 15px, une phrase en Geist Light 15px `ink-muted`.

Quatre arguments, deux par ligne. Les icônes viennent du groupe Icones : collaboration, international, croissance, decisions.

## Champs variables

Niveaux : nom et description, six lignes au plus pour tenir sur la page. Arguments : fixes pour le gabarit propriétaire.
