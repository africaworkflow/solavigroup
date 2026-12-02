# Field

Champ de saisie, liste déroulante, champ à unité. Tous partagent la même boîte.

## Mesures

Hauteur 48px, bordure 1px `field-border`, `radius-md`, padding horizontal 14px, fond `paper`. Le texte saisi est en Geist Regular **16px** : en dessous, les téléphones zooment sur le champ au moment de la saisie.

## Le libellé

Toujours au-dessus du champ, en `ui-label`, relié par `for` / `id`. Jamais de libellé en texte fantôme à l'intérieur : il disparaît dès qu'on écrit. Le texte fantôme sert seulement d'exemple de format (« Adresse, ville, référence foncière » dans la recherche).

## L'unité

Quand la valeur a une unité (FCFA, m², %), l'unité est à l'intérieur de la boîte, à droite, en `ink-muted`. La personne saisit le nombre seul. Les chiffres sont en `tabular-nums`.

## L'aide

Une ligne en `ui-small`, `ink-muted`, sous le champ, reliée par `aria-describedby`. Elle dit ce que le système fera de la valeur : « S'écrira "50 millions" sur la plaquette ». Le compteur de caractères, lui, se place à droite du libellé.

## Règles d'écriture portées par les champs

- Montant : la plaquette l'écrit en mots dès que c'est possible (« 50 millions ») et ne le coupe jamais sur deux lignes.
- Surface : toujours suivie d'un vrai `m²`.
- Titre de couverture : 45 caractères au plus, pour tenir sur deux lignes.

Ces règles s'appliquent à l'affichage ; elles ne refusent aucune saisie.

## États

- **Focus** : contour `forest` 2px.
- **À revoir** : un message en `ui-small` sous le champ, texte `forest`, précédé d'une pastille `terracotta`. La bordure ne change pas de couleur, et la saisie reste acceptée.

## Groupes

Les champs liés vont dans un `fieldset` avec une `legend` en `display-sm` (« Le terrain », « La proposition »). Deux groupes successifs sont séparés par un filet `terracotta`.
