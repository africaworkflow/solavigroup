# Dashboard Solavi Group — dossier pour Claude Code

2 décembre 2026

## 1. Objet

Le dashboard Solavi Group est l'outil interne d'une société immobilière de Dakar : chaque tâche de l'entreprise qu'on automatise y devient une section. Ce dossier demande de construire le socle et la première section, la génération de plaquettes.

**À construire maintenant**

- Le socle : connexion, comptes et rôles, menu, accueil, stockage de fichiers.
- La section Plaquettes : choisir un gabarit, saisir les données d'un terrain, fournir ou générer les visuels, prévisualiser, télécharger le PDF, retrouver les plaquettes passées.
- Un seul gabarit : Propriétaire.

**Hors périmètre**

- Le gabarit Investisseur : affiché « En préparation », son contenu n'est pas arrêté.
- Tout suivi commercial : pas d'état envoyé, en discussion ou signé. La section produit des plaquettes, elle ne suit pas les affaires.
- Les sections futures : ne rien prévoir pour elles au-delà d'une entrée de menu facile à ajouter.

**Les pièces du dossier**

| Pièce | Ce qu'elle fixe | Emplacement |
| --- | --- | --- |
| Maquettes du dashboard | Les 8 écrans, leur contenu et leurs libellés | `maquettes/dashboard/` |
| Maquette de la plaquette | Les 4 pages A4, version C | `maquettes/plaquette/plaquette-proprietaire-C.html` |
| Design system | Couleurs, polices, composants d'interface et de plaquette | `design-system/` |
| PDF de référence | Le rendu attendu des quatre pages | `reference/Solavi - Proposition de partenariat - Avenue Bourguiba - version C.pdf` |
| Ressources | Logos, icônes, images, polices | `assets/` |

En cas d'écart entre ce document et une maquette, la maquette l'emporte pour l'apparence, ce document pour le comportement.

**La règle qui prime sur tout le reste : le système signale, il n'empêche jamais.** Aucune vérification ne bloque une action, ne désactive un bouton ni ne refuse une saisie.

## 2. Architecture

Un socle commun porte des sections indépendantes. Une section ajoute une entrée de menu, ses écrans et ses tables ; elle ne modifie pas le socle.

**Le socle** fournit : la connexion, la session et le rôle de la personne, la coque d'écran (menu latéral, zone de contenu), l'accueil avec une carte par section, le stockage de fichiers, les composants d'interface du design system. Ne construire dans le socle que ce dont la section Plaquettes a besoin aujourd'hui.

**Les écrans**, dans l'ordre des maquettes :

| N° | Écran | Appartient à | Rôle requis |
| --- | --- | --- | --- |
| 1 | Connexion | Socle | aucun |
| 2 | Accueil | Socle | Membre |
| 3 | Plaquettes, liste | Section Plaquettes | Membre |
| 4 | Nouvelle plaquette, étape 1 : gabarit | Section Plaquettes | Membre |
| 5 | Étape 2 : terrain et proposition | Section Plaquettes | Membre |
| 6 | Étape 3 : visuel | Section Plaquettes | Membre |
| 7 | Étape 4 : aperçu et PDF | Section Plaquettes | Membre |
| 8 | Équipe et accès | Socle | Administrateur |

**Le parcours d'une plaquette**

1. Gabarit : la personne choisit Propriétaire. Un brouillon est créé à ce moment.
2. Terrain et proposition : elle saisit les champs de la section 5. L'aperçu de droite se met à jour à chaque champ modifié.
3. Visuel : deux emplacements, la couverture puis la page 2 (section 7).
4. Aperçu et PDF : les quatre pages, les vérifications indicatives (section 8), le téléchargement.

À chaque étape, « Enregistrer le brouillon » sauvegarde et laisse sur place ; le bouton principal sauvegarde et avance. On peut revenir à une étape précédente sans rien perdre. Une plaquette dont le PDF est prêt reste modifiable : la modifier puis re-télécharger produit un nouveau PDF qui remplace l'ancien.

**La liste** se filtre par gabarit, état (Brouillon, PDF prêt) et auteur, et se cherche par adresse, ville ou référence foncière. Tout membre voit toutes les plaquettes, pas seulement les siennes.

## 3. Comptes et rôles

Chaque personne de Solavi Group a son propre compte. Il n'y a pas d'inscription libre : les accès sont créés par un administrateur.

| Rôle | Peut |
| --- | --- |
| Membre | Utiliser l'accueil et toutes les sections ; créer, modifier et télécharger toute plaquette. |
| Administrateur | La même chose, plus l'écran « Équipe et accès » : inviter, changer un rôle, retirer un accès. |

**Invitation.** L'administrateur saisit prénom et nom, adresse e-mail et rôle. La personne reçoit un lien pour choisir son mot de passe. Tant qu'elle ne l'a pas fait, son statut est « Invitation envoyée » ; ensuite « Actif ».

**Retrait d'accès.** Le compte ne peut plus se connecter. Ses plaquettes restent dans la liste, avec son nom comme auteur.

**Garde-fou minimal.** Il doit toujours rester au moins un administrateur actif : le dernier ne peut ni se rétrograder ni se retirer. C'est la seule action que le système refuse, parce qu'elle rendrait l'outil inadministrable ; ce blocage a été validé.

**Connexion.** Adresse e-mail et mot de passe, lien « Mot de passe oublié ». L'écran de connexion dit : « Pas encore de compte ? Les accès sont créés par un administrateur de Solavi Group. »

Le contrôle du rôle se fait côté serveur, pas seulement en masquant le menu.

## 4. Modèle de données

Cinq tables suffisent. Les trois premières appartiennent au socle, les deux dernières à la section Plaquettes.

| Table | Champs principaux | Remarques |
| --- | --- | --- |
| `users` | id, prénom, nom, e-mail (unique), rôle (`member` ou `admin`), statut (`invited`, `active`, `removed`), dates | Le mot de passe est géré par la brique d'authentification, jamais stocké en clair. |
| `files` | id, clé de stockage, type MIME, taille, largeur, hauteur, auteur, date | Tout fichier importé ou produit : photo de site, plan cadastral, visuel, PDF, vignette. Stockage privé, accès par lien signé. |
| `settings` | clé, valeur | Réglages communs : lignes de contact de la plaquette (pays, numéro). |
| `brochures` | id, gabarit (`owner`), version du gabarit, état (`draft` ou `ready`), `data` (JSON, section 5), visuel de couverture, visuel de page 2, type de page 2 (`plan`, `illustration`, `import`), PDF, vignette de couverture, auteur, créée le, modifiée le | Une ligne par plaquette. `data` suit le schéma du gabarit. |
| `image_generations` | id, plaquette, emplacement (`cover` ou `page2`), type de vue, lumière, photo de site (fichier), image de référence (fichier), prompt envoyé, modèle, résultat (fichier), statut, coût, auteur, date | Une ligne par essai de génération. Sert à proposer plusieurs images et à suivre la dépense. |

**États d'une plaquette.** `draft` s'affiche « Brouillon », `ready` s'affiche « PDF prêt ». Une plaquette passe à `ready` quand un PDF a été produit. Modifier une plaquette `ready` ne la repasse pas en brouillon : le PDF existant reste téléchargeable jusqu'au suivant.

**Version du gabarit.** Chaque plaquette retient la version du gabarit qui l'a produite, pour qu'une évolution de mise en page ne modifie pas en silence les anciennes plaquettes.

**Lecture d'un plan.** Le résultat de la lecture automatique (section 7) se range dans `data.plan` : le fichier source, le tracé de la parcelle et des parcelles voisines en coordonnées, l'orientation, l'échelle si elle est lue, et un drapeau `corrected` quand la personne a repris le tracé à la main.

## 5. Gabarit propriétaire

La plaquette fait 4 pages A4 (794 × 1123 px, marges latérales 56 px). Sa mise en page est celle de `maquettes/plaquette/plaquette-proprietaire-C.html` ; cette section dit quelles valeurs y entrent.

### Les champs saisis

| Clé dans `data` | Libellé à l'écran | Type | Exemple | Où il apparaît |
| --- | --- | --- | --- | --- |
| `address` | Adresse | texte | Avenue Bourguiba | En-tête de chaque page, nom du fichier, liste |
| `district` | Commune | texte | Fann – Amitié – Point E | Liste et recherche seulement |
| `city` | Ville | texte | Dakar | En-tête de chaque page |
| `surface_m2` | Surface | entier | 502 | Page 2, liste |
| `land_title` | Référence foncière | texte | TF 6794/GR | Page 2 |
| `lot` | Lot | texte | A | Page 2, légende « titre foncier, lot A » |
| `position` | Position | choix : En angle, En façade, En retrait | En angle | Page 2 ; « parcelle d'angle » page 3 |
| `position_detail` | Précision de position | texte | sur l'avenue Bourguiba | Page 2, sous la position |
| `height` | Gabarit envisagé | texte `R+n` | R+9 | Page 3 : chapô, « Étages 1 à 9 », mention de réserve |
| `amount_fcfa` | Montant proposé | entier | 50000000 | Couverture et page 2 |
| `share_percent` | Quote-part | nombre | 30 | Couverture et page 2 |
| `parking_spaces` | Places de parking | entier | 5 | Couverture et page 2 |
| `cover_title` | Titre de couverture | texte, 45 caractères conseillés | Une nouvelle adresse avenue Bourguiba | Couverture |

Référence foncière et lot sont deux champs distincts à l'écran 5, parce que la plaquette les affiche à deux endroits.

### Le programme (page 3)

Ces valeurs se saisissent dans le groupe « Le programme » de l'écran 5. Elles sont préremplies avec les valeurs ci-dessous et restent modifiables.

| Clé | Contenu | Valeur par défaut |
| --- | --- | --- |
| `typologies[]` | nom, surface mini, surface maxi, composition ; 2 à 4 lignes | F2, 50 à 65 m², 1 chambre et séjour · F3, 75 à 95 m², 2 chambres et séjour · F4, 105 à 130 m², 3 chambres et séjour |
| `levels[]` | nom et description ; 6 lignes au plus | Sous-sol, Rez-de-chaussée, Étages 1 à n, Toiture, Services, Climat, avec les textes de la maquette |
| `program_lead` | chapô, 2 lignes | Une résidence {height} envisagée sur votre parcelle {d'angle}, associant logements familiaux et services résidentiels. |

### Ce qui est fixe

Sur-titres, titres des pages 2 à 4, légendes des chiffres, les quatre arguments, les quatre étapes, l'appel « Rencontrons-nous sur place », les mentions de réserve et le pied de page. Les reprendre mot pour mot de la maquette. Les lignes de contact (France, Sénégal) viennent de `settings`, pas de la plaquette.

Deux phrases fixes contiennent des variables :

- Page 2 : « Les trois éléments se cumulent. Les modalités de paiement, la base de calcul des {share_percent} % et l'attribution des {parking_spaces} places de parking seront précisées dans l'accord de partenariat. »
- Page 3 : « Le gabarit {height}, les surfaces, les équipements et le stationnement restent soumis aux études de faisabilité et aux autorisations applicables. »

### Règles d'écriture

| Valeur | Règle | Exemple |
| --- | --- | --- |
| Montant | En mots quand il tombe rond au million ou au milliard, avec une décimale au plus ; sinon en chiffres groupés par trois. L'unité va dans la légende. Jamais de retour à la ligne. | 50000000 → « 50 millions » ; 1500000000 → « 1,5 milliard » ; 47250000 → « 47 250 000 » |
| Ajouts | Signe plus, espace insécable, valeur. | « + 30 % », « + 5 » |
| Pourcentage | Espace insécable avant %. Virgule décimale. | « 30 % », « 27,5 % » |
| Surface | Entier, espace insécable, vrai caractère ². | « 502 m² », « 50 à 65 m² » |
| Singulier et pluriel | Accorder la légende. | « 1 place de parking », « 5 places de parking » |
| Étages | Déduits du gabarit. | R+9 → « Étages 1 à 9 » |
| Titre de couverture | Deux lignes, coupées de façon équilibrée (`text-wrap: balance`) ; la personne peut forcer la coupure. | « Une nouvelle adresse / avenue Bourguiba » |
| En-tête | Ville, barre oblique, adresse, en capitales espacées. | « DAKAR / AVENUE BOURGUIBA » |
| Téléphone | Format international groupé. | « +221 77 218 51 38 » |
| Nom du fichier | `Solavi - Proposition de partenariat - {address}.pdf` | Solavi - Proposition de partenariat - Avenue Bourguiba.pdf |

Tous les chiffres sont en `tabular-nums` et `white-space: nowrap`. Ces règles formatent l'affichage ; elles ne refusent aucune saisie.

## 6. Fabrication du PDF

Le PDF est une page HTML imprimée par un navigateur sans interface. Le PDF de référence a été produit ainsi, avec Chrome en mode headless ; la même méthode sert en production.

**Un seul gabarit HTML pour l'aperçu et le PDF.** L'aperçu de l'écran est le même HTML, affiché réduit. Il n'y a pas deux mises en page à maintenir, et ce qu'on voit est ce qu'on télécharge.

**Le gabarit**

- Quatre blocs de 794 × 1123 px, `overflow: hidden`, un saut de page après chacun sauf le dernier.
- `@page { size: 794px 1123px; margin: 0 }`, ce qui donne un A4 exact (595,92 × 841,92 points).
- `print-color-adjust: exact` sur tout le document, sinon les aplats de couleur disparaissent à l'impression.
- Images et logos référencés en local ou en données intégrées : le rendu ne doit dépendre d'aucun réseau.

**Les polices.** Sora (400) et Geist (300, 400, 500) sont embarquées dans l'application en fichiers woff2 (fournis dans `assets/fonts/`) et déclarées par `@font-face`. Ne pas les charger depuis Google Fonts au moment du rendu. L'ancienne plaquette de Solavi retombait sur Helvetica pour les lettres accentuées et perdait le « ² » de m² : attendre `document.fonts.ready` avant d'imprimer.

**Après le rendu, trois contrôles automatiques**, qui alimentent les vérifications de la section 8 :

1. Le PDF a exactement 4 pages.
2. Les seules polices du PDF sont Sora et Geist.
3. Le texte extrait contient bien « m² » et les lettres accentuées attendues.

**Sorties enregistrées** : le PDF (environ 1,2 Mo pour la référence) et une vignette de la couverture pour la liste. Les images sont réduites avant insertion : 1600 px de large suffisent pour une page de 794 px.

**Jeu d'essai obligatoire.** Une plaquette de test dont les champs contiennent `é è ê à â ù û ô î ç É À Ô`, « m² », un montant non rond (47 250 000), une adresse longue et un titre de 45 caractères.

## 7. Visuels

Une plaquette a deux emplacements d'image : la couverture (794 × 800 px, image entière, jamais rognée en hauteur) et le bandeau de la page 2 (794 × 290 px, pleine largeur).

| Emplacement | Choix possibles | Génération d'image |
| --- | --- | --- |
| Couverture | Illustration générée ; image importée | Oui, si générée |
| Page 2 | Plan de situation ; illustration générée ; image importée | Seulement pour l'illustration |

### Générer une illustration

Les images de la maquette ont été produites avec Nano Banana 2.1, le modèle d'image de Google, via l'application Higgsfield. Pour le dashboard, appeler le modèle directement par l'API Gemini, identifiant `gemini-nano-banana-2.1` ([documentation](https://ai.google.dev/gemini-api/docs/image-generation), consultée le 2 décembre 2026). L'API de Higgsfield est un produit séparé de l'abonnement, facturé en dollars, et sa présentation ne cite pas Nano Banana parmi ses modèles d'image ([source](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api)). Isoler l'appel derrière une interface `ImageGenerator`, pour pouvoir changer de fournisseur.

**Enchaînement**

1. Couverture d'abord. Entrées : une photo du site si la personne en fournit une (conseillée, de jour, depuis la rue), le type de vue, la lumière, le gabarit et la position saisis à l'étape 2.
2. Page 2 ensuite. L'image de couverture retenue est passée en référence : même immeuble, autre point de vue (entrée, détail). C'est ce qui garde les deux images cohérentes.
3. Chaque essai est une ligne de `image_generations`. La personne retient une image ou en demande une autre.

**Prompts.** Un prompt fixe par type de vue (façade depuis la rue, entrée de la résidence, détail d'architecture), en anglais, complété par les variables : nombre de niveaux, parcelle d'angle ou non, lumière. Toujours demander une photographie d'architecture réaliste, des verticales droites, aucun texte, aucun logo, aucune enseigne. Style constaté sur les images validées : immeuble résidentiel contemporain en pierre claire de type travertin, balcons filants à angles arrondis, végétation en toiture, rue de Dakar réelle autour.

**Limite connue : le nombre d'étages.** Demandé en R+9, le modèle a rendu 7, 7 puis 6 étages sur trois essais. L'image de couverture de référence a été corrigée à la main par retouche. Le dashboard ne refait pas cette retouche : il indique le gabarit dans le prompt, affiche le rappel « Pensez à regarder le nombre d'étages et l'environnement » et laisse la personne choisir.

**Mention obligatoire.** Sous tout visuel généré, la légende « Illustration d'ambiance. L'architecture sera définie lors des études de conception. » est ajoutée automatiquement. Sous une image importée, la légende est libre.

**Dépense.** Enregistrer le coût de chaque essai. L'écran « Équipe et accès » affiche, sous les membres, le nombre d'images générées, la dépense du mois et la dépense depuis le début. Pas de plafond qui bloque.

**Échecs.** Une génération peut échouer ou être refusée par le fournisseur : le dire en une phrase à l'endroit de l'image, avec un bouton pour réessayer. L'import reste toujours possible.

### Lire le plan cadastral

Le choix « Plan de situation » ne génère pas d'image : le système dessine lui-même un plan vectoriel aux couleurs de la charte à partir du plan cadastral importé (photo, scan ou PDF). Un exemple du résultat attendu : `assets/images/plan-situation.svg`.

1. **Lecture automatique.** Un modèle de vision reçoit le plan et renvoie en JSON : le contour de la parcelle concernée, les contours des parcelles voisines, les voies, l'orientation (flèche du nord), l'échelle si elle figure, et le texte lu (lot, surface, titre foncier).
2. **Dessin.** Le système trace le plan en SVG : la parcelle en `forest`, les voisines en `paper-warm` avec un filet `hairline-strong`, un élément remarquable éventuel en `sage`, la flèche du nord et la barre d'échelle. Cadrage 794 × 290, parcelle centrée.
3. **Report des valeurs.** Lot, surface et titre foncier lus complètent les champs de l'étape 2 s'ils sont vides ; s'ils diffèrent d'une saisie existante, proposer la valeur lue sans écraser.
4. **Correction.** « Corriger le tracé » ouvre le plan importé avec le contour par-dessus : la personne déplace les sommets ou clique les coins de la parcelle. L'écran annonce « Parcelle repérée automatiquement » et ne prétend jamais à l'exactitude.

La lecture automatique n'a été essayée sur aucun plan : le plan de la maquette a été retracé à la main d'après une photo du plan cadastral de l'avenue Bourguiba. Sa fiabilité sur des plans sénégalais réels est le premier risque technique du projet : la tester sur plusieurs plans avant de construire l'écran autour.

## 8. Vérifications indicatives

À l'étape 4, le système relit la plaquette et affiche le résultat sous le titre « Vérifications automatiques ». Aucune ne bloque : le bouton « Télécharger le PDF » reste actif dans tous les cas.

| Vérification | Comment la mesurer | Message si à revoir |
| --- | --- | --- |
| Aucun montant ne se coupe sur deux lignes | Hauteur rendue de chaque chiffre égale à une ligne ; aucun débordement horizontal de son conteneur | « Le montant dépasse sa colonne en couverture. » |
| Accents et m² dans la bonne police | Contrôles 2 et 3 de la section 6 | « Un caractère sort dans une police de remplacement. » |
| Le titre de couverture tient sur deux lignes | Hauteur rendue du titre | « Le titre de couverture dépasse deux lignes. » |
| Aucune page ne déborde | Hauteur du contenu de chaque page inférieure ou égale à 1123 px | « Le bas de la page 3 est coupé. » |
| Mention d'illustration présente | Légende présente sous chaque visuel généré | « La mention d'illustration manque en page 2. » |
| Les deux emplacements d'image sont remplis | Fichiers présents | « La page 2 n'a pas de visuel. » |

Un point conforme s'affiche avec une pastille sauge et une phrase affirmative ; un point à revoir avec une pastille terracotta, « À revoir. » en gras, la phrase, et un lien vers le champ ou l'étape concerné. Voir le composant Feedback du design system.

Les six figurent sur l'écran 7. Celle du débordement de page existe parce que les pages ont une hauteur fixe et que le programme (typologies, niveaux) est de longueur variable.

## 9. Technologies

Cette pile a été validée par le porteur du projet le 2 décembre 2026 ; rien n'est encore installé. Les contraintes qui la guident sont une application web avec comptes, une base de données, un stockage de fichiers privé et un navigateur sans interface pour le PDF.

| Brique | Choix | Pourquoi | Alternative |
| --- | --- | --- | --- |
| Application | Next.js en TypeScript | Pages, formulaires et API dans un seul projet ; le gabarit HTML de la plaquette sert à l'aperçu et au PDF | Tout autre cadre web maîtrisé |
| Base, comptes, fichiers | Supabase : PostgreSQL, authentification par e-mail avec invitation, stockage privé | Les trois besoins du socle en un service, sans les réécrire | PostgreSQL seul, avec une bibliothèque d'authentification et un stockage compatible S3 |
| PDF | Playwright avec Chromium, dans le même conteneur que l'application | C'est la méthode du PDF de référence | Un service de rendu séparé si l'hébergement ne permet pas Chromium |
| Images | API Gemini, modèle `gemini-nano-banana-2.1` | Le modèle déjà validé sur les maquettes | Un autre fournisseur, derrière la même interface |
| Lecture du plan | Un modèle de vision qui renvoie du JSON | Voir section 7 ; à choisir après essai sur de vrais plans | Tracé manuel seul |
| Hébergement | Un conteneur qui tourne en continu | Chromium s'accommode mal des fonctions sans serveur, limitées en taille et en durée | À décider selon l'hébergeur de Solavi |

**Contraintes indépendantes du choix**

- Les clés d'API (images, vision) restent côté serveur, jamais dans le navigateur.
- Les fichiers sont privés ; l'accès passe par des liens signés de courte durée.
- La génération d'image et le rendu PDF prennent plusieurs secondes : les lancer en tâche de fond et afficher un état d'attente, sans bloquer la page.
- Interface en français, dates au format « 2 déc. 2026 », nombres au format français.
- Chaque section vit dans son propre dossier (écrans, logique, tables), pour qu'en ajouter une ne touche pas aux autres.
- Les couleurs, polices et mesures viennent des jetons du design system, pas de valeurs écrites dans les composants.

## 10. Ordre de développement

Sept lots, chacun utilisable et vérifiable avant de passer au suivant. Le lot 2 vient tôt parce qu'il porte la valeur du projet ; le lot 6 commence par un essai parce qu'il porte le plus grand risque.

1. **Socle minimal.** Connexion, session, rôles, coque d'écran avec le menu, accueil. Un administrateur créé à la main. Écrans 1 et 2.
2. **Gabarit et PDF.** Le gabarit HTML de la plaquette C alimenté par un jeu de données fixe, les règles d'écriture de la section 5, le rendu PDF et ses trois contrôles. Critère : reproduire le PDF de référence de l'avenue Bourguiba, puis réussir le jeu d'essai de la section 6.
3. **Saisie et liste.** Étapes 1 et 2 avec l'aperçu en direct, brouillons, liste avec recherche et filtres. Écrans 3, 4 et 5.
4. **Visuels importés et aperçu final.** Étape 3 limitée à l'import d'images, étape 4 avec vérifications et téléchargement. À ce stade l'outil produit une plaquette complète de bout en bout. Écrans 6 (en partie) et 7.
5. **Génération d'illustrations.** Couverture, puis page 2 avec la couverture en référence ; historique des essais et suivi de la dépense.
6. **Plan de situation.** D'abord un essai de lecture automatique sur plusieurs plans cadastraux réels, hors interface. Selon le résultat : lecture automatique avec correction, ou tracé manuel assisté. Ensuite l'écran.
7. **Équipe et accès.** Invitations par e-mail, changement de rôle, retrait d'accès. Écran 8.

À chaque lot : comparer les écrans aux maquettes, tester au clavier, tester sur un écran étroit.

## 11. Points ouverts

Ce qui reste à trancher par Solavi Group ou par le porteur du projet. Aucun n'empêche de commencer les lots 1 à 4.

| Point | Pourquoi il compte | Qui tranche |
| --- | --- | --- |
| Surface et référence de la parcelle de l'avenue Bourguiba : 502 m² et TF 6794/GR, lot A, lus sur le plan cadastral, contre 645 m² et lot 4231 dans l'ancienne plaquette | Ce sont les valeurs du PDF de référence | Solavi Group |
| Faisabilité d'un R+9 et des surfaces F2, F3, F4 sur 502 m² | Le programme de la page 3 en dépend | Solavi Group |
| Hébergement et nom de domaine | Conditionne le rendu PDF | Solavi Group |
| Adresse d'expédition des e-mails d'invitation | Nécessaire au lot 7 | Solavi Group |
| Compte et budget pour l'API d'images | Nécessaire au lot 5 ; le prix par image n'a pas été vérifié | Solavi Group |
| Plans cadastraux réels pour l'essai de lecture | Nécessaires au lot 6 ; un seul plan disponible aujourd'hui | Solavi Group |
| Contenu du gabarit Investisseur | Hors périmètre tant qu'il n'est pas fourni | Solavi Group |
| Découpage du suivi des dépenses d'images (par mois et depuis le début, écran 8) | À ajuster si Solavi veut un autre découpage, par personne par exemple | Porteur du projet |

## Sources

- [Nano Banana image generation, documentation de l'API Gemini](https://ai.google.dev/gemini-api/docs/image-generation), consultée le 2 décembre 2026.
- [What is the Higgsfield API, centre d'aide Higgsfield](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api), consulté le 2 décembre 2026.
