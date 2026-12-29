# Barrio Latino — site vitrine

Restaurant latino-américain à Clermont-Ferrand. Site statique publié par
GitHub Pages sur la branche `main`, dossier racine, à l'adresse
`https://barriolatino.github.io/Barrio-latino/`.

## Mémoire et reprise

Commencer par `memory/HANDOFF.md` (état, décisions, tâches, automatisations du site). Mémoire globale commune : `~/.claude/global-memory/` (source `claude-studio/global-memory/`). Commandes : `/resume`, `/handoff`, `/memory-update`, `/automation-status`, `/automation-resume`. Dépôt public : rien de personnel ni de secret dans `memory/`.

@~/.claude/global-memory/TOKENS.md

## Architecture

Site multi-fichiers sans framework ni étape de compilation : ce qui est dans le
dépôt est exactement ce qui est servi.

- `index.html` : la page unique. Contenus fixes, ornements SVG en ligne,
  données structurées JSON-LD.
- `assets/css/style.css` : tous les styles. `assets/css/fonts.css` : les
  `@font-face` des polices auto-hébergées.
- `assets/js/main.js` : toutes les interactions, en un seul IIFE sans
  dépendance.
- `assets/data/{menu,avis,evenements}.json` : les contenus que le
  propriétaire édite lui-même, chargés en `fetch` au runtime.
- `outils/optimiser-image.sh` : conversion d'une photo en WebP + JPG.
- `outils/carte-statique.py` : recopie `menu.json` en dur dans `index.html` (carte + JSON-LD
  `Menu` + lien Uber Eats) pour les moteurs de recherche. **À relancer après chaque
  modification de `menu.json`** ; `--verifier` échoue si `index.html` est en retard. Le
  visiteur voit toujours le JSON : `main.js` redessine la carte au chargement.
- `en/index.html`, `es/index.html` : pages courtes pour les touristes, **écrites par
  `outils/pages-langues.py`** (textes traduits dans le script, prix lus dans `menu.json` ;
  relancé automatiquement par `carte-statique.py`). Sélecteur FR · EN · ES dans la
  navigation, `hreflang` réciproques, `sitemap.xml` avec les trois versions. Changer un
  horaire, la fermeture des fêtes ou un prix traiteur : le faire aussi dans ce script.

## Contraintes à ne pas casser

- **Chemins relatifs uniquement** (`assets/img/...`). Le site vit dans le
  sous-dossier `/Barrio-latino/` : un chemin absolu casse tout.
- **Jamais d'image en base64** dans le HTML. Une version antérieure du site
  embarquait 1,71 Mo d'images encodées, soit 97 % du poids de la page, sans
  mise en cache possible. Toute nouvelle image passe par
  `outils/optimiser-image.sh` et arrive en WebP + JPG de secours dans
  `assets/img/`.
- **Le trafic vient du lien en bio Instagram**, donc du mobile : le poids de la
  page est le premier critère de qualité. Référence à tenir : **403 ko et 16
  requêtes au premier affichage mobile, CLS 0** (mesuré à 390 px).
  Seize photos ont été ajoutées depuis la refonte pour seulement deux
  requêtes de plus au chargement : toute nouvelle image doit rester sous la
  ligne de flottaison et porter `loading="lazy"`, sans quoi ce budget saute.
- **Toute couleur portant du texte blanc** doit utiliser une variante « deep »
  (`--coral-deep`, `--turquoise-deep`, `--sun-deep`). Les teintes de marque
  brutes n'atteignent pas le ratio WCAG AA 4.5:1 sur fond clair. Elles passent
  en revanche sur le bleu nuit.
- **`[hidden]` est déclaré `!important`** dans `style.css` : plusieurs
  composants portent `display:flex` ou `display:grid`, qui l'emporterait
  sinon et laisserait visible un élément masqué par le JS.
- **La note et le nombre d'avis Google sont écrits à plusieurs endroits** (`avis.json`,
  trois `data-note`, trois `data-nb-avis` — pastille, bandeau sous le titre, section avis —,
  meta description, og:description,
  JSON-LD `aggregateRating`). Ne jamais les modifier à la main :
  `python3 outils/maj-avis-google.py --note 4.8 --nombre 299`. Une tâche
  planifiée Claude relève la fiche Google chaque jour, lance ce script et
  pousse sur `main` (seule branche publiée depuis le 8 novembre 2026).
- **Les horaires sont écrits à trois endroits** qu'il faut modifier ensemble :
  le tableau `<dl class="hours">`, le JSON-LD `openingHoursSpecification` et
  la constante `SERVICES` de `main.js` (minutes depuis minuit).
- **Fermetures exceptionnelles** : constante `FERMETURES` de `main.js` (dates
  ISO), lue par le statut « Ouvert / Fermé » et le calendrier de réservation.
  L'encadré « Horaires des fêtes » (`[data-fetes]` dans `index.html`) se
  masque seul après sa date `data-jusqua` ; le retirer ensuite avec ses
  règles `.fetes` de `style.css`. Fêtes 2026 : fermé du
  24 décembre au 2 janvier inclus (décision du 13 déc. 2026), sauf le samedi 26 décembre ouvert midi et soir (décision du 19 déc. 2026), réouverture le 6 janvier ;
  dates dans `FERMETURES` et `specialOpeningHoursSpecification` du JSON-LD.

## Animations (mises en ligne le 15 novembre 2026)

Toutes coupées en mouvement réduit (`prefers-reduced-motion`) ; aucune ne décale la mise en page.

- **Logo** : `@keyframes logo-leve` / `nom-glisse` sur `.brand` (masque + opacité, jamais de déformation).
- **Guirlande** : `<animateTransform type="skewX">` dans chaque fanion du motif `#pk-flags` ; `main.js` fige le SVG (`pauseAnimations`) en mouvement réduit.
- **Apparitions** : `.reveal` avec courbe `cubic-bezier(.22,1,.36,1)` et décalage `--d` posé par `main.js` (80 ms, 4 au plus).
- **Boutons, onglets, vignettes** : enfoncement au toucher (`:active`), survol réservé à `(hover:hover)`.
- **Note « 4,8 » en points** : canvas décoratif posé sur `.rating-big` à l'arrivée dans la section, puis retiré ; le texte `[data-note]` reste dans la page. Il suit donc automatiquement `maj-avis-google.py`.
- **Vidéo du traiteur** : `assets/video/traiteur-ambiance.mp4` (557 ko, 960×540, sans son, fondus bleu nuit pour boucler), créée à partir de 3 photos de plats sans personne. Chargée par `main.js` seulement à l'écran, jamais en économie de données ni en mouvement réduit ; sinon l'image `traiteur-ambiance.webp` reste. Gianella ne doit jamais apparaître dans une vidéo.

## Réservations (confirmation immédiate par Barrio Latino OS)

- « Réserver ma table » envoie à l'OS (`OS_RESA`, `immediate: true`) et **attend** sa réponse : `confirmee` (table
  attribuée), `a_confirmer` (9 ou plus, tables à réunir), `complet` et `ferme` (rien d'enregistré). Toute erreur ou
  20 s sans réponse : « pas confirmée », jamais l'inverse. WhatsApp prérempli proposé dans tous les cas.
- « Demander par WhatsApp » et « par e-mail » : ancien fonctionnement, demande « Demandée » dans l'OS.
- Copie par e-mail via Formspree (`FORMSPREE`, formulaire `xkjjljal`, 50 envois/mois partagés avec la demande de groupe),
  sujet avec le statut. La tâche de l'étoile Gmail est arrêtée depuis le 29 déc. 2026 : tout se suit dans l'OS.
- Fermetures exceptionnelles : `FERMETURES` de `main.js` **et** Réservations → Tables et réglages dans l'OS.
- La page des mentions légales décrit ces envois : la mettre à jour si le mécanisme change.

## Carrousel d'avis (rotation hebdomadaire)

`outils/avis-reserve.json` garde des extraits d'avis Google 5 étoiles, copiés
mot pour mot (auteur en prénom + initiale). `python3 -I outils/rotation-avis.py`
en affiche 5 différents chaque semaine ISO dans `assets/data/avis.json`, sans
toucher à la note ni au nombre d'avis. Une tâche planifiée Claude ajoute chaque
lundi les nouveaux avis 5 étoiles, lance la rotation et pousse sur `main`.
Ne jamais reformuler un extrait ; seule une faute de frappe évidente peut être
corrigée.

## Allergènes

`assets/docs/tableau-allergenes.pdf` (plat par plat) et `assets/docs/affiche-allergenes.pdf`
(les 14 allergènes) sont liés sous la carte et dans le pied de page. Ils sont
générés depuis le dépôt claude-studio (`templates/affiches/allergenes/`) :
toute modification de recette ou de carte impose de régénérer et de recopier
les deux PDF.

## Reste à compléter par le propriétaire

- **Médiateur de la consommation** : le restaurant n'a adhéré à aucun
  dispositif de médiation à ce jour. L'obligation (articles L.612-1 et
  R.616-1 du code de la consommation) porte sur l'entreprise, pas sur le
  site. Tant qu'il n'y a pas d'adhésion, il n'y a **rien à écrire** : la page
  énonce le droit du consommateur et renvoie d'abord au restaurant, et un
  commentaire `À COMPLÉTER` dans `mentions-legales.html` tient le bloc prêt.
  Ne pas remettre de `<span class="todo">` visible sur une page publique.
  Tout le reste des informations légales est renseigné.
- **Photos manquantes** : la devanture reste en basse résolution (retirée de
  « Notre histoire » le 16 nov. 2026, remplacée par `salle-mur-rose`, la salle sans personne) ; les desserts et la bandeja n'ont pas de
  photo de carte. Onze plats sur trente-six sont illustrés (tequeños ajoutés le 26 nov. 2026).

Déjà réglés : lien Uber Eats, stationnement (parking de la cathédrale ; les deux places
devant sont des places handicapés, à ne pas annoncer), accessibilité (dérogation),
identité légale (PELISSIER ARANIBAR, SARL, SIREN 989 353 354, cogérance).

## Galeries et affichage plein écran

Tout conteneur portant `data-galerie` forme un groupe de photos : les flèches
de la lightbox tournent à l'intérieur du groupe cliqué. Il y en a douze — la
galerie photos (`.mosaic`), la galerie traiteur (`.traiteur-gallery`), le flyer
entreprises (`.flyer-pro`) et les neuf panneaux de la carte. Ajouter une galerie ne demande aucun code, juste
l'attribut.

Le déclencheur est `[data-galerie] [data-full]`, capté par **délégation sur
`document`** : le jeu de photos est construit au moment du clic. C'est ce qui
permet aux vignettes de la carte, rendues après le `fetch` du JSON, de
fonctionner sans réinitialisation. Un élément peut porter `data-alt` pour
donner à la photo agrandie une légende différente de l'`alt` de sa vignette.

Les deux grilles sont calibrées pour ne jamais laisser de case vide à leurs
points de rupture : la mosaïque tient 10 vignettes dont 2 panoramiques
(12 cases, donc 4, 3 ou 2 colonnes tombent juste), la galerie traiteur une
photo pleine largeur plus quatre carrées (4 colonnes ou 2 x 2). Changer le
nombre de vignettes casse cet équilibre.

## Vignettes de la carte

Un plat de `menu.json` portant une clé `photo` affiche une vignette 4:3
(232 × 174 px) lue dans `assets/img/plats/vignettes/`. Les lignes sans photo
gardent une grille à deux colonnes, celles avec photo passent à trois : le
prix reste calé à droite dans les deux cas, donc **aucune case vide ne troue
la liste** et la couverture peut rester partielle sans que cela se voie. Les
vignettes portent `alt=""` : le nom du plat est juste à côté, une description
d'image ferait doublon pour un lecteur d'écran.

## Photos de plats et badge Uber Eats

Les photos de plats ont été fournies avec un badge Uber Eats incrusté en bas
à droite. Il a été retiré en reconstituant le fond par ajustement polynomial
sur les pixels propres voisins — aucun plat n'était recouvert, la vérification
est faite avant chaque retrait. Les fichiers d'origine avec badge sont
conservés dans `assets/img/_sources/*-avec-badge.jpg`. Ces photos ayant été
produites dans le cadre de l'inscription à Uber Eats, leurs droits
d'utilisation hors de la plateforme sont à confirmer par le propriétaire.

## Outillage Claude Code

Les 5 outils sont déclarés dans `.claude/settings.json`. Pour les réinstaller
dans une nouvelle session cloud : `bash setup-claude-toolchain.sh`.

Arbitrage entre outils qui réclament la priorité en début de session :

1. **superpowers** est injecté automatiquement ; ses skills de processus
   (`brainstorming`, `systematic-debugging`) passent avant l'implémentation.
2. **task-observer** seulement pour une tâche réellement multi-étapes
   (~15k tokens par invocation) — jamais pour une question simple.
3. **impeccable** prend la main sur tout travail de design frontend.

`claude-mem` fonctionne uniquement par hooks et ne s'invoque pas manuellement.

## Catalogue de l'épicerie (`catalogue/`)

Application Next.js séparée du site vitrine (base PostgreSQL, administration).
Elle ne passe pas par GitHub Pages : elle se déploie sur Vercel (Root Directory
`catalogue`). Voir `catalogue/README.md` et `docs/catalogue/00-cadrage.md`.

- Next.js 16 : lire `catalogue/node_modules/next/dist/docs/` avant d'utiliser une API
  (proxy.ts au lieu de middleware, `revalidateTag(tag, profile)`, params asynchrones).
- Toute écriture publique passe par `src/lib/products.ts` (historique des prix,
  révisions, texte de recherche) puis `revalidateCatalogue()`.
- Vérifier avant de pousser : `npm run typecheck && npm run lint && npm run test:e2e`.

## Preuves sociales et FAQ (13 déc. 2026)

- Bandeau `.preuves` sous le titre : note Google (`data-note`, suivi par le script), Petit Futé
  « Recommandé 2026 », N°1 du top 5 Amérique du Sud d'En Vrai (article de juillet 2021) et la
  citation de La Montagne. Changer un palmarès = vérifier la source avant.
- Section `#faq` : le texte visible et le JSON-LD `FAQPage` doivent rester identiques (modifier
  les deux). La réponse sur les horaires renvoie à l'encadré des fêtes au lieu de dates.
- Témoignage `.temoignage` (section traiteur, et `pages-langues.py` pour EN/ES) : France Active Auvergne, buffet de Noël du 11 déc. 2026, citation autorisée par écrit le 14 déc. 2026. Ne jamais la reformuler ni y ajouter d’étoiles.
- Flyer entreprises `.flyer-pro` (section traiteur, 19 déc. 2026) : `assets/img/traiteur/flyer-evenements-entreprises*`, version validée par Clément avec la photo de la soirée Auverboost du 18 déc. (accord de Régis Lachaud). Le flyer est une image : nombre d'avis retiré le 29 déc. 2026 (« 4,8 sur Google ») ; `maj-avis-google.py` prévient si la note change.
- Traiteur (13 déc. 2026) : buffet 20 à 30 € par personne, jarre de cocktail 40 € (3 l) ou
  100 € (8 l). Privatisation : 40 à 50 personnes dans la salle, plus à l'extérieur. Écrit dans `.tarifs` (section traiteur), la FAQ (texte + JSON-LD) et `pages-langues.py`.

## Bandeau de repères et demande de groupe (29 déc. 2026)

- Bandeau `.reperes` sous le titre (FR dans `index.html`, EN/ES dans `pages-langues.py`) : la ligne de réouverture
  se masque seule après sa date `data-jusqua` ; les horaires y sont écrits une fois de plus (à changer avec les autres).
  Les pages EN/ES affichent la note Google lue dans `avis.json` (régénérées par `maj-avis-google.py`).
- Formulaire de groupe `#grpForm` (section traiteur, `#groupe`) : envoi par Formspree (même formulaire que la copie des
  réservations, 50 envois/mois à partager), réponse attendue avant d'afficher la confirmation ; en cas d'échec, lien
  WhatsApp prérempli. Pot de miel `_gotcha`. Aucun délai de réponse promis. Pages EN/ES : devis par WhatsApp seulement.

## Fiestas Latina 2027 (13 déc. 2026)

Calendrier des 15 soirées dans `assets/data/evenements.json` (clé `fiestas`, dates ISO, `horaire` commun).
`main.js` affiche seul la prochaine fiesta non passée (date de Paris, jusqu'au soir même) dans l'encart
`#nextEvent` et dans la carte `recurrents` marquée `"fiesta": true` (« Soirée spéciale »). Après la dernière :
l'encart reprend `prochain`, la carte affiche « À venir ». Les cartes bachata et karaoké sont fixes.
