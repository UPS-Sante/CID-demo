# Audit critique et refonte du site de démonstration CID

Version 1.0, branche `refonte-audit`, 23 décembre 2026. Dépôt audité :
`UPS-Sante/CID-demo`, commit `3a90c97`. Le détail ligne à ligne de chaque
module est dans `docs/audit/` (huit rapports). Ce document en donne la
synthèse et l'état final.

## État avant la refonte

Le site tenait dans un seul `index.html` de 1,2 Mo et 18 996 lignes : 4 550
lignes de CSS, 14 400 lignes de JavaScript en un seul script, deux logos
encodés en base64, 46 fichiers JSON à la racine. 608 fonctions, environ 80
teintes codées en dur, 468 attributs `style` construits dans le JavaScript,
59 `!important`, une vingtaine de blocs `catch (e) {}` muets.

Un banc d'essai sans navigateur (jsdom) a ouvert les 76 vues. Il ne relevait
aucune erreur JavaScript : les défauts sont des défauts de calcul, de données
et de présentation, pas des plantages.

## Ce qui a été corrigé

### Calculs et données (constaté)

- **Plafond de période contourné.** Quatorze lectures de données passaient
  par `fetch` direct au lieu du chargeur commun : `pev_rim.json` affichait
  juillet 2026 alors que l'affichage est borné à juin 2026. Toutes les
  lectures passent désormais par `cidJSON()`, qui ne télécharge qu'une fois
  chaque fichier (`pev_mensuel_prov.json`, 220 Ko, était lu deux fois).
- **Mode trimestre cassé.** Toutes les valeurs simulées valaient NaN
  (période « 2026-Q2 » mal lue) et les séries trimestrielles étaient plates.
- **Taux au-delà de 100 %.** Ils s'affichaient en vert ou « cible atteinte »
  (Penta 3 national à 103,6 % noté « Bon » sur le tableau de bord du
  Ministre ; CPoN à 278,4 % ; Penta 3 au-dessus de 100 % dans 13 provinces).
  Ils portent maintenant partout la mention « hors bornes », ne sont jamais
  colorés comme une réussite et ne sont plus notés dans le classement Sao.
  La couche de simulation fabriquait elle-même des taux jusqu'à 102,6 % :
  elle est bornée à 100.
- **ND compté comme zéro.** Zéro-dose ramené à 0 quand Penta 1 dépasse
  100 % (17 provinces), moyennes PDA, part des moins de 19 ans, tris et
  classements, `fmt(null)` qui affichait « 0 ». Corrigé partout : ND reste ND.
- **Agrégats nationaux.** Les moyennes simples de taux provinciaux étaient
  présentées comme valeurs nationales. Quand le relevé porte une ligne
  nationale (ligne TCHAD du RIM, ligne National DPSIS), elle est utilisée ;
  sinon l'interface écrit « moyenne non pondérée de n provinces ». Aucun
  fichier DSR ne fournit numérateurs ni dénominateurs : les agrégats DSR
  sont des médianes annoncées comme telles.
- **Carte sanitaire DPSIS.** La ligne National était comptée en plus des
  provinces : 398 districts au lieu de 199.
- **Choléra.** La létalité mélangeait deux méthodes (cas d'issue connue :
  5,6 % ; cas notifiés : 5,4 %). Elle est calculée sur les cas notifiés dans
  toutes les vues, la variante étant donnée en note. Cartes, tableaux et
  courbes reposent sur le même état des districts : Karal ne paraît plus
  éteint en pleine épidémie. Des pourcentages étaient lus comme des effectifs
  (« 101 cas »). La période affichée (13 juin au 3 août 2026) est dite
  clairement, avec le fait qu'elle échappe au plafond de juin.
- **PEV.** La surcouche de démonstration n'affichait que 10 provinces sur 23.
  L'abandon Penta 1 à 3 est recalculé depuis les doses (12 districts
  divergent de la source, 10 ont un abandon négatif : signalés). La
  complétude affichée (99,1 % figé) est recalculée à 94,6 %. La chaîne du
  froid affiche l'inventaire réel au lieu de valeurs simulées qui l'écrasaient.
- **DSR.** Chaque province était lue à son propre dernier mois : un
  indicateur annoncé « 23 provinces · juin » n'en comptait que 2.
- **Fonctionnalité des programmes.** La condition d'abandon lisait une clé
  absente (ND partout) ; une condition non remplie laissait le programme
  « Fonctionnel » ; un taux négatif comptait comme rempli.
- **Tests statistiques.** Le test de Dickey-Fuller rejetait la racine
  unitaire dans 30 % des cas au lieu de 5 %, le test de Chow à date inconnue
  dans 35 %. Remplacés par un ADF avec constante et un Chow corrigé
  (Bonferroni) ; les conclusions par défaut s'inversent. Les classements de
  provinces écartent les moyennes hors bornes.
- **Ressources humaines.** Des écarts relatifs de +570 % étaient affichés en
  pourcentage : ils s'écrivent en multiples (« 6,65 fois l'attendu »).
  « Une agente pour quatre » était faux (19,8 %, une sur cinq).

### Contenus sans source retirés (constaté)

Statuts de menu codés à la main sur 76 entrées, cibles non sourcées
(« Cible 2027 : 30 % », « cible 80 % » de supervision), analyses rédigées
affirmant des chiffres (« 820 M FCFA », « Confiance 91 % »), notes de
trajectoire de Chantier 10 dont une fausse (« plus une seule province sans
ouvrage » alors qu'une province n'en a aucun), tableau du parc froid sans
source, date figée « Prochaine revue : Mer. 20 mai », cycle « M+5 », libellé
« 3 provinces PDA » alors que la liste en compte 16, « 10 KPI » pour un
tableau qui en a 6. Les règles de dimensionnement des équipements sont
présentées comme hypothèses de calcul, pas comme normes nationales.

### Code superflu retiré (« vibe coding »)

- Traduction EN et AR partielle : 2,6 % des mots changeaient, avec un
  avertissement disant que le reste n'était pas traduit. Sélecteur,
  dictionnaires et couche de traduction supprimés ; le site est en français.
- Correcteur de décimales par `MutationObserver` sur tout le contenu : les
  vues formatent elles-mêmes avec `cidNb`, `cidPct`, `cidPctTexte` (contrôle :
  aucun nombre à point décimal dans les 73 vues).
- Une trentaine de formateurs locaux, toutes les couleurs codées en dur des
  modules (palette unique `PAL` lue sur les jetons CSS), styles en ligne
  répétés passés en classes, blocs `catch` muets, rechargement toutes les six
  heures, chargement séquentiel de vingt et un fichiers (désormais en
  parallèle), recadrages en cascade à coups de `setTimeout`, animations de
  barres, mise à l'échelle forcée du tableau de bord du Ministre (jusqu'à
  55 %, texte illisible), bouchons `aiBox()` et `alert()` (ce dernier masquait
  la fonction du navigateur), vues mortes (`drh-*`, `dsr-overview`,
  doublons écrasés par la surcouche), fichiers jamais lus (`meteo.json`,
  `config_sources.json`), police Google Fonts (dépendance externe).

### Sécurité et accessibilité

Saisies et libellés lus dans les fichiers échappés avant `innerHTML`
(recherche, export, puces, cartes). Export CSV : mention « données
simulées » en tête et ND pour toute absence. Barre latérale en vrais
boutons, éléments cliquables atteignables au clavier, focus visible, lien
d'évitement, `aria-expanded` sur le bouton menu, `alt` des logos, contrastes
AA (quatre jetons foncés), `prefers-reduced-motion`. Le champ de recherche de
la barre latérale n'avait aucun effet : il filtre maintenant les pages. La
molette ne zoome plus la carte sans Ctrl ou Cmd.

### Design

Base noir et gris, un seul accent : l'indigo du drapeau (#00205B), proche du
bleu du logo UPS-Santé. **Aucune charte graphique officielle du gouvernement
ou du ministère n'a été retrouvée** : la valeur de l'indigo est la valeur
publique du drapeau, non vérifiée auprès du Secrétariat général du
Gouvernement. Armoiries et logo UPS-Santé conservés, aucun logo ajouté. Les
statuts utilisent une seule gamme (ok, attention, vigilance, critique, ND).
Supprimés : ombres, dégradés de fond, animations, capitales forcées,
filets colorés en haut ou à gauche des cartes, aplats sous les titres,
couleurs par direction, arrondis au-delà de 4 px. Police système, chiffres
tabulaires, corps de 14 px. `app.css` passe de 4 550 à 3 373 lignes, 467
règles mortes retirées, aucune couleur en dur hors `tokens.css`.

## Structure du site

```
index.html              coquille : bandeau, en-tête, barre latérale
assets/css/tokens.css   jetons de couleur et de police (source unique)
assets/css/app.css      mise en page et composants
assets/css/vues-*.css   styles propres à chaque domaine
assets/js/00-socle.js   palette, formatage des nombres, échappement
assets/js/01..39-*.js   référentiel, données, vues par domaine
assets/js/99-init.js    démarrage, chargé en dernier
assets/img/             armoiries, logo UPS-Santé
data/*.json             jeux de données (dont valeurs simulées)
```

Le site reste statique, sans framework ni étape de construction, compatible
GitHub Pages. JavaScript : 14 400 lignes ramenées à 12 500.

## Vérification

- Banc d'essai jsdom sur les 73 vues : 0 erreur JavaScript, 0 vue en
  erreur, aucun `NaN`, `undefined` ni `null` affiché, aucun tiret
  cadratin, aucun nombre à point décimal. Tous les pourcentages au-delà de
  100 % restants portent « hors bornes » ; les autres signalements du banc
  sont des cellules voisines collées à la lecture du texte.
- `node --check` sur chaque module.
- **Non fait : contrôle visuel en navigateur** (ordinateur et mobile). Cet
  environnement ne dispose d'aucun navigateur. La mise en page reste à
  contrôler à 360, 900, 1366 et 1920 px et en mode mural avant fusion.

## Anomalies de données signalées, non corrigées

À remonter aux producteurs des fichiers. Elles sont affichées telles quelles
dans les vues, avec mention quand c'est utile.

- `pev_data.json` : Penta 1 au-dessus de 100 % dans 17 provinces sur 23 et
  155 districts sur 199 ; abandon de −29 % au Tibesti ; deux valeurs
  nationales Penta 1 (114,2 et 114,1).
- Penta 3 national : 125,5 (`sim_catalogue.json`), 103,6
  (`pev_deepdive.json`), 103,59 (`pev_rim.json`).
- `pev_rim.json` couvre juillet 2026, au-delà du plafond.
- `pev_qualite.json` : plusieurs graphies d'une même province.
- `districts.json` : 161 contours pour 199 districts dans le RIM.
- `dsr_national.json` : CPoN de 60 à 65 % en 2025 puis de 239 à 283 % en
  2026 (1 119,9 % en avril) : changement de dénominateur au 1er janvier 2026.
- `dsr_deepdive.json` : accouchements assistés au-dessus des naissances
  attendues (Salamat 103,2 %, Ennedi Est 112,5 %) ; cascade non reproductible
  depuis les relevés (CPoN 2 à 419,4 %).
- `chol_periodes.json` : létalité calculée sur les cas d'issue connue ;
  population de N'Djamena Centre et Est comptée deux fois (633 023) ; une
  localité sous deux graphies.
- `chol_complement.json` : champ `mix` en pourcentages là où des effectifs
  sont attendus.
- `rh_drhfp.json` : Barh El Gazel non rapprochée dans le recoupement ;
  `ecart_median` 26,1 dans le fichier, 25,85 recalculé.
- `rh_donnees.json` : CPN 4 entre 0,3 et 5,5 %, ordre de grandeur peu
  plausible.
- `dpml_stocks.json` : `stocks_mois_min` à 2026-01 alors que le fichier
  contient des relevés 2025.
- RMA global DPSIS : 90,91 % dans la source, 91,17 % recalculé sur les
  comptes.

## Supposé, à vérifier

- Cibles du registre DSR (CPN 1 95, CPN 4 65, accouchements assistés 70,
  CPoN 70, mortalité maternelle ≤ 700) : aucune source dans le dépôt ;
  l'analyse approfondie retient 80 pour l'accouchement assisté. Cibles de
  promptitude DHIS2 (90) et de mortalité maternelle hospitalière (700)
  marquées « à valider » ; elles devraient entrer dans `seuils_rag.json`.
- Zones agroclimatiques et pluviométries citées : sans source dans le dépôt.
- Partenaire du PDA : « Gates Foundation × MSPP » dans les libellés,
  « Gates/GAVI » dans un ancien commentaire.
- Repères RH (23 agents, 1,5 médecin, 5 sages-femmes pour 10 000) : le
  premier rappelle le seuil OMS de 22,8 ; les deux autres sans source.
- `copil_decisions.json` : quatre décisions qui semblent illustratives.
- Montants de `cce_inventaire.json` supposés en dollars US (unité absente).
- Tibesti, supervision PEV : 0 visite sur 14 attendues chaque mois de 2026,
  vrai zéro ou absence de saisie.

## Restant ouvert

- Contrôle visuel en navigateur (voir Vérification).
- Couche de données réelles (`data/consolide.json`, `data/catalogue.json`) :
  conservée pour la parité avec la production, absente de la démonstration ;
  un seul avertissement console à chaque chargement.
- Sous 900 px, certains tableaux passent en `display: block` pour défiler,
  ce qui peut leur faire perdre leur rôle de tableau pour un lecteur
  d'écran ; à remplacer par un conteneur défilant.
- Quelques cibles recopiées dans `37-fonctionnalite.js` (planification
  familiale 30 %) divergent du registre DSR ; à aligner une fois les cibles
  validées.

## Deuxième passe : contrôle du site en ligne (24 décembre 2026)

Le site publié a été ouvert dans un navigateur, à 1440 px puis à 500 px de
large, sur les 73 vues. La revue complète est dans
`docs/audit/revue-visuelle-2026-12-24.md` ; les corrections par module dans
`docs/audit/passe2-*.md`. Principales corrections :

- en-tête sur deux rangées sous 760 px, sans perte du choix de période ni du
  filtre province ;
- grilles qui ne débordent plus (`minmax(0, 1fr)`), tableaux larges qui
  défilent dans leur carte, graphiques SVG bornés à 1,25 fois leur largeur
  de dessin, carte pays bornée à la hauteur de l'écran ;
- polices de graphiques relevées, graduations rondes, libellés d'axe et
  légendes ajoutés, étiquettes de carte lisibles et non superposées ;
- classement Sao : indice ND quand moins de la moitié des indicateurs est
  notée (des provinces presque entièrement en ND étaient classées en tête) ;
- textes : plus d'anglais, de noms de fichiers ni de codes internes visibles ;
  noms de province du référentiel ; signe moins typographique ; fils
  d'Ariane alignés sur le menu ; coquilles et accords corrigés.

Les mêmes réserves s'appliquent : la mise en page de cette passe n'est
vérifiable qu'une fois en ligne.

## Troisième passe : contre-revue du site en ligne (25 décembre 2026)

La contre-revue (`docs/audit/contre-revue-2026-12-25.md`) a confirmé la
correction des six défauts bloquants et relevé les défauts gênants restants.
Corrections de cette passe (détail dans `docs/audit/passe3-*.md`) :

- étiquettes de carte à taille fixe à l'écran, placées sans chevauchement,
  le reste dans l'infobulle ; cartes bornées à la hauteur de l'écran ;
- graphiques qui se réduisent à la largeur de l'écran sur mobile, sans
  défilement horizontal ;
- légendes qui séparent « ND » (donnée absente) et « hors bornes »
  (plus de 100 %, dénominateur à revoir) ;
- nuages de points : seuls les points sous la cible ou extrêmes sont nommés ;
- classement Sao : indice ND quand moins de la moitié des indicateurs sont notés (seuil confirmé le 25 décembre 2026) ;
- Penta 3 : chaque affichage dit sa période et sa mesure (cumul du
  semestre, mois de juin, moyenne des taux mensuels).

Points laissés ouverts parce qu'ils relèvent d'une décision métier : les
cibles divergent selon les vues (complétude RMA 90, 95 ou 100 % ; CPN 1 80
ou 95 % ; accouchements assistés 70 ou 80 %). La liste des fichiers et
lignes est dans `docs/audit/passe3-socle.md`.

## Cibles nationales retenues (25 décembre 2026)

Sur décision de l'utilisateur, le site applique les cibles nationales pour
2026, une même cible dans toutes les vues (table `CID_CIBLES_NAT` dans
`assets/js/00-socle.js`, paliers dans `data/seuils_rag.json`) :

- accouchements assistés : 66,2 %, dossier d'investissement GFF SRMNIAN
  2023-2027, cible 2026 (p. 100) ;
- CPN 4 : 40,78 %, même source (p. 100) ;
- complétude et promptitude du rapportage RMA : 88,89 %, PNDS 4 2022-2030,
  jalon 2025 (p. 130). Le PNDS 4 ne donne pas de jalon 2026 (le suivant est
  95,56 % en 2028) ; aucune valeur n'a été interpolée. Une autre ligne du
  même cadre fixe 100 % dès 2025 pour les données DHIS2 au niveau national ;
- CPN 1 : aucune cible nationale (le dossier GFF ne cible que la CPN 1 au
  premier trimestre). L'indicateur est affiché sans couleur et la condition
  « Recrutement prénatal » est retirée du référentiel de fonctionnalité.

Non modifiés : la complétude et la promptitude du rapport RIM du PEV (100 et
80 %, propres au programme), les objectifs du PDA, et la cible de 80 % du
fichier source de l'analyse approfondie DSR, dont les déficits sont calculés
sur cette valeur (l'écart avec la cible nationale y est affiché). Le simulateur
recalcule ses déficits sur les cibles nationales.
