# Feedback

Ce que le dashboard dit quand il n'y a rien à montrer, et quand il a quelque chose à signaler.

## État vide

Un bloc en pointillés `hairline-strong` sur `paper-warm`, `radius-lg`, centré : un titre en `display-sm` qui dit ce qui se passe, une phrase qui dit quoi faire, un bouton secondaire.

| Situation | Titre | Action |
|---|---|---|
| La recherche ne trouve rien | « Aucune plaquette ne correspond » | « Effacer les filtres » |
| Aucune plaquette encore créée | « Pas encore de plaquette » | « Nouvelle plaquette » (primaire, c'est la seule action de l'écran) |
| Section à venir sur l'accueil | « Prochain outil » | aucune |

Un écran vide est une invitation, pas une excuse : pas de « Désolé », pas d'illustration.

## Vérifications automatiques

À l'étape « Aperçu et PDF », le système relit la plaquette : montants sur une ligne, accents et `m²` dans la bonne police, titre sur deux lignes, mention « Illustration d'ambiance » sous un visuel généré.

- **Point conforme** : pastille `sage` avec une coche, phrase affirmative.
- **Point à revoir** : pastille `terracotta` avec un point d'exclamation, « À revoir. » en Geist Medium, puis ce qui ne va pas et où le corriger.

**Aucune vérification ne bloque.** Le PDF se télécharge dans tous les cas, le bouton primaire reste actif, rien ne passe au rouge. Le système signale, la personne décide. La pastille est toujours accompagnée de mots : la couleur seule ne porte pas l'information.

## Messages d'erreur réels

Pour ce qui échoue vraiment (connexion perdue, génération d'image qui n'aboutit pas, fichier illisible) : une phrase qui dit ce qui s'est passé et ce qu'on peut faire, à l'endroit du problème, avec un bouton pour réessayer. Pas de code d'erreur seul, pas de fenêtre qui recouvre l'écran.

## Lecture automatique d'un plan

Quand le système lit un plan cadastral, il annonce le résultat (« Parcelle repérée automatiquement », pastille `sage`) et donne toujours la main : lien « Corriger le tracé », valeurs lues modifiables.
