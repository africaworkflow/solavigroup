# Dashboard Solavi Group

Outil interne de Solavi Group : chaque tâche automatisée de l'entreprise y devient une section.
Le cahier des charges complet est dans [`docs/dossier/`](docs/dossier/) (`SPEC.md`, maquettes, design system).

Pile : Next.js 16 (TypeScript) · Supabase (PostgreSQL, authentification, stockage privé).

## Avancement (SPEC §10)

| Lot | Contenu | État |
| --- | --- | --- |
| 1 | Socle : connexion, session, rôles, menu, accueil | Fait, vérifié avec Supabase (2 déc. 2026) |
| 2 | Gabarit HTML de la plaquette et rendu PDF | Fait : identique à la maquette, 16/16 contrôles (2 déc. 2026) |
| 3 | Saisie (étapes 1-2), brouillons, liste | Fait : aperçu en direct, enregistrement automatique, recherche et filtres (2 déc. 2026) |
| 4 | Visuels importés, aperçu final, vérifications | Fait : import, PDF enregistré « PDF prêt », vignette, remplacement (2 déc. 2026) |
| 5 | Génération d'illustrations | À faire |
| 6 | Plan de situation | Fait : lecture automatique (Claude, deux passes), plan redessiné, correction du tracé (2 déc. 2026) |
| 7 | Équipe et accès (invitations) | Fait : invitation par lien, rôles, retrait et rétablissement d'accès (2 déc. 2026) |

## Démarrer

1. Créer un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, exécuter dans l'ordre les fichiers de `supabase/migrations/` (`0001_socle.sql`, `0002_plaquettes.sql`…).
3. Copier `.env.example` en `.env.local` et le remplir (Project Settings → API Keys : clé publishable et clé secrète).
4. Dans **Authentication → URL Configuration**, mettre l’adresse du site (`http://localhost:3000` en local).
5. Installer et créer le premier administrateur :

   ```
   npm install
   npm run create-admin -- prenom.nom@solavigroup.com Prénom Nom
   ```

6. Lancer : `npm run dev`, puis ouvrir http://localhost:3000.

Pour les e-mails « Mot de passe oublié », le modèle d'e-mail *Reset password* de Supabase doit pointer vers
`{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/nouveau-mot-de-passe`.

## Mise en production (Railway + domaine IONOS)

Le PDF est fabriqué par Chromium : il faut un conteneur qui tourne en continu (SPEC §9). Le `Dockerfile`
part de l'image officielle Playwright (Chromium de la même version que la dépendance `playwright`) ;
`railway.json` le désigne et surveille `/hors-ligne`. Chaque push sur `master` redéploie.

1. **Railway** → *New Project* → *Deploy from GitHub repo* → `africaworkflow/solavigroup`.
2. **Variables** du service (*Variables*), les mêmes que `.env.local` :
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`,
   et `SITE_URL=https://dashboard.solavigroup.com` (l'adresse publique définitive).
3. **Domaine** : *Settings → Networking → Custom Domain* → `dashboard.solavigroup.com`, port **8080** (celui que Railway
   détecte : il fournit la variable `PORT`, qui l’emporte sur le 3000 du Dockerfile).
   Railway affiche un enregistrement **CNAME** (et parfois un **TXT** de vérification).
4. **IONOS** → *Domaines & SSL* → le domaine → *DNS* → ajouter le CNAME `dashboard` → cible donnée par
   Railway (et le TXT s'il est demandé). Propagation : de quelques minutes à quelques heures ;
   Railway fournit ensuite le certificat HTTPS.
5. **Supabase** → *Authentication → URL Configuration* :
   *Site URL* = `https://dashboard.solavigroup.com` ; *Redirect URLs* : ajouter
   `https://dashboard.solavigroup.com/**` (garder `http://localhost:3000/**` pour le développement).
6. Vérifier en ligne : connexion, nouvelle plaquette, import d'image, téléchargement du PDF,
   invitation (le lien doit commencer par l'adresse publique), installation sur téléphone.

Mise à jour de Playwright : changer la version dans `package.json` **et** dans la première ligne du `Dockerfile`.

## Structure

```
src/
  app/
    (auth)/            écran 1 : connexion, mot de passe oublié, nouveau mot de passe
    (dashboard)/       coque (menu latéral) + accueil (écran 2)
      plaquettes/      routes de la section Plaquettes
      equipe/          écran 8, réservé aux administrateurs (contrôle serveur)
    auth/confirm/      cible des liens envoyés par e-mail
  sections/            une section = un dossier + une ligne dans sections/index.ts
  design-system/       tokens.json (source) → tokens.css (généré : npm run tokens)
  lib/                 authentification, clients Supabase
  proxy.ts             session et redirection vers la connexion
supabase/migrations/   schéma SQL
docs/dossier/          dossier de développement d'origine
```

### Ajouter une section

1. Créer `src/sections/<nom>/section.ts` (libellé, icône, carte d'accueil).
2. L'ajouter à `SECTIONS` dans `src/sections/index.ts` : elle apparaît dans le menu et sur l'accueil.
3. Créer ses routes dans `src/app/(dashboard)/<nom>/` et ses tables dans une nouvelle migration.

Le socle ne change pas.

## Équipe et accès (lot 7)

- Réservé aux administrateurs (contrôle serveur, puis règles RLS en base).
- **Invitation** : crée le compte (« Invitation envoyée ») et produit un lien personnel pour choisir son
  mot de passe, à copier ou à envoyer depuis sa messagerie (« Envoyer par e-mail »). L'envoi automatique
  attend l'adresse d'expédition de Solavi Group (point ouvert de la SPEC) : il faudra alors configurer un
  SMTP dans Supabase (Authentication → Emails) et utiliser `inviteUserByEmail`.
- **Retirer l'accès** : statut « Accès retiré » et compte bloqué côté authentification ; ses plaquettes
  restent avec son nom. « Rétablir l'accès » le débloque.
- **Garde-fou** : il reste toujours un administrateur actif (déclencheur SQL) ; c'est la seule action refusée.
- Durée de validité des liens : Supabase → Authentication → Emails → *Email OTP Expiration*.

## Plaquette et PDF (lot 2)

- Gabarit : `src/sections/plaquettes/templates/owner/` — `schema.ts` (données, version du gabarit),
  `format.ts` (règles d'écriture : « 50 millions », « 502 m² », « + 30 % »…), `render.ts` (le HTML des
  4 pages, le même pour l'aperçu et le PDF), `fixtures.ts` (Bourguiba et jeu d'essai).
- PDF : `src/sections/plaquettes/pdf/` — Chromium via Playwright, sans réseau (polices et images servies
  depuis `public/`), puis les contrôles : 4 pages, polices Sora/Geist seules, accents et « m² » présents,
  plus les mesures de la SPEC §8 (montants, titre, débordement, mention, visuels).
- Dans le dashboard : **Plaquettes → plaquettes de test** (`/plaquettes/essai`).
- En ligne de commande :

  ```
  npm run pdf:essai   # PDF et contrôles des deux jeux, dans out/plaquettes/
  npm test            # règles d'écriture
  ```

- Installation de Chromium (une fois par machine ou dans le conteneur) : `npx playwright install chromium`.
- PDF d'une plaquette : produit à l'étape 4 (ou au téléchargement) et enregistré avec sa vignette.
  Une empreinte des données (`pdf_hash`) évite de le refaire tant que rien n'a changé ; une modification
  produit un nouveau PDF qui remplace l'ancien. Deux demandes simultanées partagent le même rendu.
- Images importées : réduites dans le navigateur avant l'envoi, puis à 1600 px de large en JPEG côté
  serveur ; stockage privé, affichage par lien signé (`/plaquettes/fichiers/{id}`).
- Limite connue : avec 4 typologies, « 105 à 130 m² » ne tient pas dans sa carte ; la vérification le signale.

## Plan de situation (lot 6)

- Étape 3 → page 2 → « Plan de situation » : on importe une photo ou un scan du plan cadastral (image ; PDF pas
  encore pris en charge). La lecture tourne en tâche de fond (~2 min, ~0,25 $) avec Claude Opus 5.5
  (`ANTHROPIC_API_KEY`, modèle modifiable par `CLAUDE_VISION_MODEL`) : passe 1 sur le plan entier (cartouche,
  nord, parcelle), passe 2 sur un gros plan (parcelles voisines, rond-point). Code : `src/sections/plaquettes/plan/`.
- Le plan est redessiné aux couleurs de la charte (SVG 794 × 290) et devient le bandeau de la page 2.
  Lot, surface et titre foncier lus remplissent les champs vides ; une valeur différente est proposée, jamais imposée.
- « Corriger le tracé » : coins déplaçables à la souris, au doigt ou au clavier.
- La lecture et ses corrections sont rangées dans `plan_readings` (migration 0005), avec leur coût, affiché dans
  « Équipe et accès ». Écart à la SPEC : elles ne sont pas dans `brochures.data.plan`, pour que l'enregistrement
  automatique de la saisie ne puisse jamais les écraser.
- Essai hors interface : `npm run essai:plan -- "docs/plans-cadastraux/plan.jpg"` (résultats dans `out/plans/`).

## Responsive et application installable (PWA)

Toute la plateforme, de la connexion à l'usage, doit fonctionner sur téléphone, tablette et ordinateur.

- **Points de rupture** : sous 800px, le menu latéral devient une barre avec un bouton « Menu » ;
  sous 600px, les rangées de boutons s'empilent (classe `actions-stack`). Les tableaux gardent
  leur largeur minimale et défilent (classe `table-scroll`).
- **Zones sûres** des téléphones (encoche, barre du bas) respectées via `env(safe-area-inset-*)`.
- **Cibles tactiles** de 44px au moins, champs en 16px (pas de zoom automatique sur iPhone).
- **Installation** : manifeste `src/app/manifest.ts`, icônes `public/icons/` (régénérées par `npm run icons`).
- **Service worker** `public/sw.js`, actif en production seulement : met en cache le code, les polices
  et les logos ; ne garde **aucune page privée** sur l'appareil ; affiche `/hors-ligne` sans réseau.
  Changer `VERSION` dans `sw.js` pour forcer la mise à jour du cache.
- L'installation demande HTTPS en production (localhost est accepté pour les essais).

À chaque nouvel écran : vérifier en 375px, 768px et 1280px.

## Règles qui priment

- Le système signale, il n'empêche pas, avec deux exceptions :
  - on ne peut pas retirer le dernier administrateur (garanti en base par un déclencheur) ;
  - **décision du 2 déc. 2026, qui modifie la SPEC** : le PDF ne se télécharge pas tant qu'un champ
    essentiel est vide ou qu'un des deux visuels manque (`src/sections/plaquettes/readiness.ts`).
    Les points de mise en page (montant, titre, débordement) restent des avertissements.
- Une plaquette passe à « PDF prêt » au téléchargement, et repasse en brouillon si elle redevient incomplète.
- Suppression d'une plaquette (menu « … » de la liste) : par son auteur ou un administrateur (migration 0004).
- Couleurs, polices et mesures viennent des jetons (`var(--forest)`…), jamais de valeurs en dur.
- Les polices Sora et Geist sont embarquées (`src/app/fonts/`), jamais chargées depuis Google Fonts.
