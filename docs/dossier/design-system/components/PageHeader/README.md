# PageHeader

Le haut de chaque page intérieure : une ligne de marque, un sur-titre, un titre.

## La ligne de marque

À 40px du haut, dans les marges de 56px : le monogramme (30px de haut) à gauche, le lieu à droite en style `label` (« Dakar / Avenue Bourguiba » : ville, puis adresse). Elle est sur toutes les pages, y compris posée sur la photo de couverture (monogramme 34px).

## Trois fonds, un par page

| Page | Fond de l'en-tête | Monogramme | Sur-titre et lieu |
|---|---|---|---|
| 2 · La proposition | `ivory`, il englobe le montant | vert | `forest` |
| 3 · Le programme | `forest`, il englobe titre et chapô | ivoire | `sage` |
| 4 · L'équipe | `paper` | vert | `ink-muted` |

L'aplat va bord à bord et part du haut de la page : la ligne de marque est à l'intérieur. L'alternance ivoire, vert, blanc est voulue : deux pages de suite ne commencent pas par le même fond.

## Le titre

Style `display-xl` (Sora 48px), toujours sur deux lignes, coupé à la main à l'endroit du sens. Le sur-titre en `label` le précède de 10px. Sur la page programme, un chapô en `lead` (deux lignes au plus, 50 caractères par ligne) le suit.

## Le pied de page

Il répond à l'en-tête : filet `hairline-strong`, signature Solavi (26px de haut) à gauche, à droite la nature du document et la pagination en `label` : « Proposition de principe · 2 / 4 ». Toujours sur `paper`. La couverture porte à la place la mention d'illustration et « 1 / 4 », en `sage` sur le bloc vert.

## Champs variables

Ville, adresse courte, et rien d'autre : sur-titres et titres sont fixes pour le gabarit propriétaire.
