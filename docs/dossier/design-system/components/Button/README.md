# Button

Trois niveaux, pas davantage.

| Niveau | Aspect | Emploi |
|---|---|---|
| Primaire | fond `forest`, texte `ivory` (11,6:1) | L'action qui fait avancer : « Continuer vers le visuel », « Télécharger le PDF ». **Un seul par écran.** |
| Secondaire | fond `paper`, bordure et texte `forest` | L'action utile mais pas attendue : « Enregistrer le brouillon », « Modifier les données ». |
| Lien | texte `forest` souligné, sans cadre | Retour, annulation, correction ponctuelle : « Retour », « Corriger le tracé », « Retirer l'accès ». |

## Mesures

Hauteur 48px (44px en version compacte, dans une carte ou une barre de filtres), `radius-md`, Geist Medium 15px, padding horizontal 22px. Une icône éventuelle fait 16px, à gauche, à `space-xs` du libellé. Le lien garde une zone cliquable de 44px de haut même s'il n'a pas de cadre.

## Libellés

Le bouton dit ce qui va se passer, avec un verbe : « Envoyer l'invitation », pas « Valider ». Quand il mène à l'étape suivante, il la nomme : « Continuer vers l'aperçu ». Le même mot désigne l'action partout : le bouton « Télécharger le PDF » produit un fichier que la liste appelle « PDF prêt ».

## États

- **Survol** : le primaire s'éclaircit légèrement, le secondaire prend `paper-warm`.
- **Focus clavier** : contour `forest` de 2px, décalé de 2px. Ne le retirez jamais.
- **Désactivé** : opacité 45 %. À réserver à ce qui n'a pas de sens (page « Suivantes » quand il n'y en a pas). Voir la règle ci-dessous.

## Le système signale, il n'empêche pas

Aucun contrôle automatique ne désactive un bouton. Si une vérification relève un problème (un montant qui se coupe, un visuel douteux), elle l'affiche à côté et le bouton reste actif. C'est une décision de Solavi Group : l'outil conseille, la personne décide.

## Ce qu'il n'y a pas

Pas de bouton terracotta ni sage (aucun de ces tons ne porte de texte lisible), pas de bouton rouge « danger », pas de bouton arrondi en pastille.
