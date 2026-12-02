# Sidebar

Le menu latéral, présent sur tous les écrans après la connexion. C'est lui qui fait du dashboard un socle : chaque nouvelle fonctionnalité de Solavi Group y ajoute une entrée, sans rien changer d'autre.

## Construction

Largeur 232px, fond `paper-warm`, filet `hairline` à droite, padding 28px 20px. De haut en bas :

1. **La marque** : monogramme 30px et « Solavi Group » en Sora 17px.
2. **Les sections** : « Accueil », puis une entrée par outil. Aujourd'hui : « Plaquettes ».
3. **Administration** : sous un intertitre en capitales, « Équipe et accès ». Ce groupe n'apparaît que pour le rôle Administrateur.
4. **Le compte**, calé en bas : nom, rôle, « Se déconnecter ».

## Une entrée

Hauteur 44px, `radius-md`, icône au trait 18px (épaisseur 1,6) et libellé 15px. L'entrée de la page courante prend un fond `paper`, une bordure `hairline`, du Geist Medium et `aria-current="page"`. Pas de barre colorée, pas de fond vert.

## Ajouter une section

Une section = une entrée, un mot. Son icône est au trait, dans le même dessin. Tant que les sections tiennent en une liste courte, pas de sous-menus : les étapes internes d'un outil (les quatre étapes d'une plaquette) vivent dans la page, pas dans le menu.

## Écran étroit

Sous 800px environ, le menu passe au-dessus du contenu sur toute la largeur. Les entrées restent des cibles de 44px.

## Rôles

| Rôle | Voit |
|---|---|
| Membre | Accueil et les sections. |
| Administrateur | La même chose, plus Administration. |
