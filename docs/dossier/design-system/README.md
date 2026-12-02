# Solavi Group

Le système de design de Solavi Group : les plaquettes destinées aux propriétaires fonciers et aux investisseurs, et le dashboard interne qui les produit. Une page blanche, des aplats de couleur francs, et une typographie qui respire.

Il est tiré du *Brand Style Guide Solavi Group v1.0* : les quatre couleurs, les deux familles typographiques, le monogramme et le jeu d'icônes viennent de la charte, en valeurs exactes, et la marque est embarquée en vectoriel. Ce qui ne vient pas de la charte est signalé comme tel.

---

## Le principe, en une page

**La page reste blanche, la couleur vient par blocs.**

La charte donne deux couleurs principales, un vert forêt profond et un ivoire chaud, et deux couleurs de soutien, sauge et terracotta. Une première plaquette presque entièrement blanche a été jugée trop pâle par Solavi Group ; la version retenue (dite C) garde la page blanche et pose sur chacune un ou deux aplats francs, bord à bord.

Quatre règles en découlent :

1. **Un ou deux aplats par page, jamais une page entière.** Couverture : la photo, puis un bloc `forest`. Page 2 : un en-tête `ivory`, une carte `forest`, une carte `sage`. Page 3 : un en-tête `forest`, des cartes `ivory`. Page 4 : un bandeau `forest`, un bloc `ivory`.
2. **Le vert est l'encre et le bloc fort.** `forest` est la couleur du texte courant (il n'y a pas de noir) et celle des aplats qui portent un titre ou un chiffre en `ivory`.
3. **L'ivoire et la sauge sont des aplats clairs** qui portent du texte `forest`. Le terracotta reste un filet, un repère ou un grand numéro.
4. **Dans la plaquette, tout est à angle droit.** Les arrondis sont réservés à l'interface du dashboard.

Le dashboard, lui, reste blanc : voir « Interface du dashboard ».

---

## Les destinataires

Le système sert plusieurs plaquettes qui partagent **la même langue visuelle et pas le même propos**. Les composants ne changent pas ; ce qui change, c'est ce qu'on demande et dans quel ordre on l'argumente.

**Au propriétaire foncier**, on propose un partenariat. Il possède déjà le terrain : ce qu'il évalue, c'est ce qu'il reçoit en échange et à qui il confie sa parcelle. La plaquette met en avant la contrepartie — montant, quote-part, places de parking — puis le projet envisagé, puis l'équipe et les étapes. Le ton rassure sur la compétence et sur la clarté de l'accord.

**À l'investisseur**, on propose un placement. Il n'a pas de terrain : ce qu'il évalue, c'est le rendement, le risque et la sortie. La plaquette met en avant l'opération et ses chiffres — prix, surfaces commercialisables, calendrier, structure — puis le marché, puis l'équipe. Le ton démontre plutôt qu'il ne rassure.

Deux conséquences concrètes pour le générateur :

- **Le premier bloc de chiffres n'est pas le même.** Chez le propriétaire, c'est la contrepartie qui lui revient ; chez l'investisseur, c'est l'économie de l'opération. Le composant `KeyFigure` sert les deux, le contenu change.
- **Les réserves ne sont pas les mêmes.** Une proposition de partenariat se garde des mentions « envisagé », « sous réserve des études de faisabilité et des autorisations ». Un document d'investissement porte des réserves financières d'une autre nature. Ces mentions sont du contenu, pas de la décoration : prévoyez-les comme un champ du gabarit, en `caption`.

Le reste — bandeau, grille de typologies, liste d'équipements, étapes, contacts — se réutilise tel quel d'une plaquette à l'autre.

---

## Fondations visuelles

### Couleur

| Jeton | Valeur | Source |
|---|---|---|
| `forest` | `#222D27` | Charte — Deep Forest Green |
| `ivory` | `#F7E5D9` | Charte — Soft Ivory |
| `sage` | `#A4B1A2` | Charte — Muted Sage |
| `terracotta` | `#B67E69` | Charte — Dusty Terracotta |
| `paper`, `paper-warm`, `ink-muted`, `hairline`, `hairline-strong` | — | **Ajoutés**, dérivés des quatre ci-dessus |

Les cinq derniers ne sont pas dans la charte. Un document a besoin d'un papier, d'un gris de légende et d'un filet : plutôt que de les inventer en neutres froids, ils sont dérivés du vert et de l'ivoire, pour qu'aucun gris ne jure avec la chaleur de la palette.

**Ce que chaque couleur peut porter**, mesuré et non supposé :

- `forest` sur `paper` : 14,2:1. Sur `ivory` : 11,6:1. Sur `sage` : 6,4:1. Partout lisible.
- `ivory` sur `forest` : 11,6:1. C'est le texte des bandeaux.
- `sage` : lisible **uniquement** sur `forest` (6,4:1). Sur `paper` ou `ivory` il tombe à 1,8:1 — à ne jamais employer comme texte sur une surface claire. Comme fond, en revanche, il porte très bien du `forest`.
- `terracotta` : **ne porte aucun texte courant.** 2,8:1 sur `paper`, 4,2:1 sous du `forest`. Un titre de 24px ou plus en `forest` sur un aplat terracotta passe le seuil des grandes tailles (3:1) ; rien en dessous. C'est un aplat, un filet, un chiffre d'étape.
- `ink-muted` sur `paper` : 5,9:1. Pour les légendes et les mentions.

### Typographie

**Sora Regular** pour tout ce qui titre et tout ce qui chiffre. **Geist Light** pour le corps, **Geist Medium** pour l'emphase. Les deux familles sont libres et disponibles sur Google Fonts ; la charte ne monte pas au-delà de la graisse 500, et ce système non plus.

Trois registres :

- **Titres** (Sora) : `display-xl` 56px pour une couverture, `display-lg` 40px pour une page, `display-md` 28px pour une section, `display-sm` 20px pour une carte. Tracking négatif qui se détend en descendant.
- **Texte** (Geist) : `lead` 19px pour le chapô, `body` 15px pour le corps, `caption` 12px pour les légendes, `label` 10px en capitales pour les sur-titres — seul style à tracking positif.
- **Chiffres** (Sora) : `amount-lg` 44px, `amount-md` 26px, `amount-sm` 15px.

**Les chiffres se composent en `font-variant-numeric: tabular-nums`.** Ce n'est pas une préférence esthétique. Une plaquette foncière est un document de montants — un prix, une quote-part, une surface, des fourchettes. En chiffres proportionnels, les colonnes se décalent d'une ligne à l'autre ; en tabulaire, elles tombent à la verticale et le document se lit comme un document financier. Appliquez-le sur chaque cellule de chiffre, jamais sur le texte courant.

```css
.amount, .figure, td.chiffre { font-variant-numeric: tabular-nums; }
```

### Le piège des accents et du m²

L'ancienne plaquette Solavi est sortie avec Helvetica en lieu et place du serif sur **tous les caractères accentués** — « expérimentée », « côtés », « Études » — et sans aucun `m²` : « 645 m », « 50 à 65 m ». Le sous-ensemble de police exporté ne contenait ni les glyphes accentués ni l'exposant.

Pour un générateur automatique en français, c'est éliminatoire : le défaut frappe chaque mot accentué, donc chaque plaquette, et il variera selon le quartier et le nom du bien. **Toute chaîne d'export doit être vérifiée sur un jeu de test contenant `é è ê à â ù û ô î ç É À Ô` et `m²`** avant la première génération en série. Sora et Geist couvrent tous ces glyphes : si l'un manque à l'arrivée, c'est le sous-ensemblage qu'il faut corriger, pas la police.

### Espacement

Base 8px. La structure de page se cale sur 16, 24, 32, 48, 64 et 96.

`space-page` (96px) est la marge haute et basse d'une page. C'est le vide qui fait le haut de gamme : ne le réduisez pas pour faire entrer une ligne de plus. Si le contenu déborde, coupez le contenu.

### Formes

Angles droits par défaut (`radius-none`) : bandeaux, images pleine largeur, pieds de page. Les rayons sont réservés aux cartes (`radius-sm` 4px, `radius-md` 8px) et à la pastille d'étape (`radius-full`).

### Élévation

**Aucune ombre dans la plaquette.** L'impression n'en a pas, et une carte ombrée sur un document foncier fait interface web, pas document. Le seul jeton d'ombre, `page-edge`, sert à simuler le bord d'une feuille dans un aperçu à l'écran — et doit disparaître à l'export.

---

## Iconographie

Le jeu de 10 icônes de la charte est embarqué, en vectoriel, nettoyé de sa grille de construction : **vision, portefeuille, excellence, décisions, institution, partenariat, cap, collaboration, international, croissance**. Voir `assets/Icones`.

Elles sont monochromes et se peignent en `forest` sur une surface claire, en `on-forest` sur un bandeau. Taille d'usage : 20px dans une liste, 28px en tête de bloc. Ne les redessinez pas et ne les remplacez pas par un jeu générique — c'est l'un des rares éléments qui appartiennent vraiment à la marque.

## Marque

Trois déclinaisons, chacune en vert et en ivoire : la **signature** complète (monogramme + SOLAVI GROUP), la **marque secondaire**, et le **monogramme** seul. Voir `assets/Marque`.

La charte fixe l'espace de respiration à la largeur du « V » de SOLAVI, et interdit toute rotation, déformation, flou ou effet. Les deux versions existent pour que vous n'ayez jamais à recolorer un SVG à la main : vert sur fond clair, ivoire sur bandeau.

---

## Interface du dashboard

Le système sert maintenant deux supports : les plaquettes (imprimées, A4) et le dashboard Solavi Group (écran), l'outil interne où chaque fonctionnalité de l'entreprise devient une section. La première section est la génération de plaquettes.

Les composants du groupe **Interface** décrivent le dashboard : `Button`, `Field`, `Table`, `Sidebar`, `Stepper`, `Feedback`. Ils reprennent les couleurs et les polices de la charte, avec trois ajouts propres à l'écran :

- `field-border`, le seul filet qui doit se voir (3,2:1), pour dire où l'on peut écrire ;
- les styles `ui-text`, `ui-label`, `ui-small` : Geist Regular et Medium, parce que le Light de la plaquette est trop fin sur un petit corps à l'écran ;
- `radius-lg` (12px) pour les cartes et panneaux.

Quatre règles tiennent l'interface :

1. **Fond blanc, vert en signature.** `forest` est le texte et le bouton primaire ; il n'est jamais un fond de page ni de menu.
2. **Un seul bouton primaire par écran.**
3. **Le système signale, il n'empêche pas.** Aucune vérification ne bloque une action ni ne désactive un bouton.
4. **Cibles de 44px au moins**, texte de 13px au moins, champs en 16px.

Les exemples entre crochets (`[Prénom Nom]`, `[Adresse du terrain]`) sont des emplacements, pas des données.

### Composants de plaquette

Le groupe **Plaquette** décrit la version C de la plaquette propriétaire, page par page : `PageHeader` (en-têtes et pied de page), `KeyFigure` (montant, cartes de couleur, parcelle), `TypologyGrid`, `FeatureList` (niveaux et arguments), `Steps`, `ContactBlock`. La page fait 794 × 1123px (A4), marges latérales de 56px, aplats et images bord à bord.

La maquette de référence est le canevas « Plaquette propriétaire », rangée « Proposition C ». Les rangées A et B sont des versions écartées.

## Ce que le système ne contient pas

- **Les visuels de biens.** Rendus, photographies, plans de parcelle : fournis par Solavi, pour chaque opération.
- **Les fichiers de police.** Sora et Geist se chargent depuis Google Fonts ; aucun binaire n'est embarqué ici.
- **Les sections futures du dashboard.** Seule la section Plaquettes est décrite. Chaque nouvelle section réutilise les composants Interface et apporte ses propres états.
- **Le contrat de données du générateur.** Les champs variables d'une plaquette — quartier, montant, quote-part, surface, lot, typologies, étapes, contacts — restent à figer avec le workflow.

---

## Pour les agents

Lisez `tokens.json` pour les valeurs, puis `components/<Nom>/README.md` pour les règles d'assemblage. Référencez toujours un jeton (`var(--forest)`), jamais un hexadécimal en dur. Et avant de composer un chiffre, relisez la règle du tabulaire : c'est celle qu'on oublie.
