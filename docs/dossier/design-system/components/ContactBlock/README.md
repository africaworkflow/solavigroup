# ContactBlock

Le dernier bloc de la plaquette : ce qu'on propose au destinataire de faire, et à qui parler.

## Construction

Un bloc `ivory` à angles droits, dans les marges de 56px, padding 30px 32px, calé en bas de la page 4 juste au-dessus du pied de page. Deux colonnes (1,2 / 1), alignées par le bas :

- à gauche, l'appel en Sora 30px sur deux lignes, puis une phrase en Geist Light 15px ;
- à droite, une ligne par pays : le pays en `label`, le numéro en Sora 17px, `tabular-nums`, `nowrap`. Un filet `forest` d'1px sépare les lignes.

Tout le texte est en `forest` (11,6:1 sur `ivory`).

## Règles

- L'appel propose une action concrète (« Rencontrons-nous sur place »), pas une formule (« Contactez-nous »).
- Les numéros s'écrivent au format international, groupés : « +221 77 218 51 38 ».
- Deux ou trois lignes de contact. Une adresse e-mail éventuelle prend une ligne de plus, en Geist 15px.

## Champs variables

Les lignes de contact (pays, numéro). L'appel et la phrase sont fixes pour le gabarit propriétaire. Les contacts sont un réglage du dashboard commun à toutes les plaquettes, pas une saisie par plaquette.
