# Lot socle : 01-referentiel.js, 02-donnees-demo-et-reelles.js, 03-seuils-rag.js, 04-sao-classement.js, 05-etat-i18n.js, 06-navigation.js, 07-rendu-entetes.js, 08-impression.js, 09-carte-controles.js, 12-composants.js, 13-carte-rendu.js, 99-init.js, assets/css/vues-socle.css (nouvelle)

## Constaté et corrigé

### Données et calculs
- [bogue] 02:demoValue : en mode trimestre, `drMoisPrecedent("2026-Q2")` rendait "NaN-NaN" et toutes les valeurs simulées valaient NaN (vue PDA : « Valeur ND », « Tandjilé · ND » trié en tête). Nouvelle `drMoisReference()` ; trimestre = moyenne des trois mois, comme la couche réelle.
- [bogue] 02:drMoisCibles : en mode trimestre le décalage `monthOffset` était ignoré (12 points identiques sur une série, tendance toujours nulle). Fenêtre de trois mois reculée de n mois.
- [calcul] 02:demoValue : bornage `p.max*1.08` fabriquait des taux simulés jusqu'à 102,6 % (profil couvertures, max 95). Profils en pourcentage bornés à 100 ; ratios pour 10 000 habitants (rh-as, rh-medecins, rh-sf) marqués `ratio:true`, non bornés. Vérifié : maximum simulé sur 23 provinces × 36 mois = 100.
- [calcul] 02:nationalAggregate, valeurNatPeriode : moyenne simple non pondérée présentée comme valeur nationale. Ajout de `nationalAggregateInfo()`, `valeurNatPeriodeInfo()` et `libelleMethodeAgregat()` qui disent la méthode (ligne nationale, moyenne de n provinces) ; signatures existantes inchangées. Les appelants de 11 n'affichent pas la méthode (voir hors lot).
- [calcul] 13:renderMap : la valeur d'ensemble de la carte était la moyenne non pondérée des provinces sans le dire, même pour les métriques PEV dont le relevé porte une ligne TCHAD, et en focus PDA elle prenait la ligne nationale de la base réelle. Désormais : ligne TCHAD du relevé PEV ou ligne National, sauf focus PDA ; sinon moyenne avec la mention « Moyenne non pondérée des n provinces renseignées ». vacc-zd : 105,7 % (moyenne) devient 114,2 % (ligne TCHAD).
- [calcul] 13:renderMap : la tendance d'une province PEV comparait la couverture RIM réelle à `genValue(…, 1)`, valeur simulée : écart sans signification. Métriques PEV : tendance ND. Tendance d'ensemble calculée à périmètre constant (provinces renseignées aux deux mois) au lieu d'exiger les 16 ou 23 provinces.
- [calcul] 13:renderMap, carteStatut : un taux > 100 % prenait la couleur « Bon ». Nouveau statut `hb` (« Hors bornes », contour tireté, légende dédiée). Le seuil absolu tient compte de `sens` de seuils_rag.json comme `ragPour`.
- [calcul] 12:kpi : un taux > 100 % pouvait s'afficher en vert sans mention. Mention « hors bornes » ajoutée, classe verte remplacée par `na`. 12:renderBars : même règle sur l'échelle 100, valeurs via `cidPct`.
- [calcul] 04:saoValeurBrute, imValeur : zéro-dose `Math.max(0, 100 - Penta1)` ramenait à 0 en silence quand Penta1 > 100 % (17 provinces sur 23 dans pev_data.json). Rend ND ; `imAnomalie` signale l'exclusion avant le test de nullité.
- [calcul] 04:fmt : `Intl.format(null)` rendait « 0 » ; rend « ND ». Locale figée fr-FR.
- [données] 04:ragLabel : statut absent affiché « tiret cadratin » ; affiché « ND ».

### Vibe coding, code mort, valeurs figées
- [vibe-coding] 02:chargerDonneesReelles : vingt et un `await` séquentiels dans des try/catch muets, relance à 5 s, `setInterval` de six heures sur un site statique. Table `CID_JEUX`, chargement parallèle (`Promise.all`), échec de `drConstruire` consigné, un seul message pour l'absence attendue de consolide.json et catalogue.json (option `silencieux` de `cidJSON`, rétrocompatible).
- [vibe-coding] 01:PROGRAMS : 76 `status:"red|orange|…"` codés à la main, lus nulle part (grep `status` sur tous les modules) : retirés. Champs `dir` et `c` (couleur par direction via `data-c`) retirés ; `i18n_key` retiré.
- [vibe-coding] 01 : commentaires contradictoires « 3 PROVINCES PDA » / « 16 » et commentaires en anglais remplacés. `ZONES.count` codé en dur calculé sur `PROV_ZONE` ; couleurs de zones (#E8D9B5, #A36A2D, #1E3A5F) remplacées par la gamme `PAL.serie4/2/1`. `PDA_DOMAINS.color` (jamais lu) retiré.
- [vibe-coding] 06:selectSub, setScope : « 3 Provinces PDA » écrit dans le bandeau alors que la liste en compte 16. Nouvelle `majPortee()` (compte réel) ; `setScope` jamais appelée, supprimée.
- [vibe-coding] 06:renderMain : recadrage en cascade (rAF, setTimeout 120, 420, 900 ms, puis 360 et 1200 ms) réduit à une remise en haut synchrone et un seul `requestAnimationFrame`. `remonterSiIntact`, `_hautAuDernierRendu` supprimés.
- [accessibilité] 06:ajusterCockpit : l'aperçu ministériel était réduit jusqu'à 55 % par `transform: scale` avec `overflow: hidden` sur la zone principale : texte illisible et contenu coupé, non atteignable au défilement. Supprimé (et ses appels dans 09 et 99).
- [vibe-coding] 07:renderMainNoyau : animation des barres (rAF + setTimeout 30 ms), classe `fade-in`, try/catch autour d'opérations qui ne peuvent échouer : retirés ; largeur posée directement.
- [vibe-coding] 07:renderTopbar : `modes`, `provinceOptions`, `langs`, `CRUMB_MAP` calculés et jamais rendus : supprimés. 07:renderProvinceBanner : pictogramme vide `prov-banner-icon` retiré.
- [vibe-coding] 03 : `derniereValeurNat`, `moisReculLabel`, `setPevAntigene` jamais appelées : supprimées ; `dateMinistre` via `toLocaleDateString`. `pevVueNonDisponible` : « sur 199 » codé en dur calculé sur `PEV.districts`, « conformément au cycle de données M+5 » (sans source) retiré, style en ligne remplacé.
- [vibe-coding] 02 : `sparklineData` jamais appelée : supprimée.
- [vibe-coding] 05 : `periodYear`, `periodValue`, `ANNEES` partaient de 2026 en dur : tirés de `CID_PLAFOND`. Libellés de trimestre « T1 (Jandemi-cadratinMar) » (demi-cadratin) devenus « T1 (janvier à mars) ». « Mis à jour mensuel » corrigé ; « Alertes PDA · T1 2026 » et « Comparaison 2026 vs 2025 » (périodes figées) rendus neutres ; nombres de provinces, domaines et indicateurs PDA calculés.
- [vibe-coding] 05:majTextesFixes : le pied de barre affichait « Prochaine revue : Mer. 20 mai · 12h00 » et le cycle « M+5 · J+1 à J+5… », sans source, réécrits par JS depuis le dictionnaire. La revue est masquée, le cycle remplacé par « Dernier mois consolidé : juin 2026. Valeurs en partie simulées (démonstration). »
- [vibe-coding] 07:virgulesDecimales : MutationObserver sur toute la zone principale. Mesuré sur les 76 vues sans l'observateur : 0 nombre à point décimal en mode mois national, en mode trimestre et avec un filtre province (les vues formatent désormais elles-mêmes). Supprimé. Contrôle à rejouer à l'intégration : regex `(?<![\d.,/])\d+\.\d+(?![\d.])` sur `rapport[].texte`.
- [vibe-coding] 12:renderLineChart : aires colorées décoratives, gris codés en dur (#E2E8F0, #989A9D, #94A3B8), police JetBrains Mono, « tiret cadratin » pour ND : retirés ou remplacés par `PAL` et « ND » ; `xStep` infini quand une série n'a qu'un point : protégé. 12:yoySeriesData : couleurs `PAL`, légende « moyenne non pondérée des provinces » quand la valeur vient d'une moyenne.
- [vibe-coding] 13 : couleurs en dur (#5A3F1A, var(--gold), var(--rag-*)) et styles en ligne de légende : classes `soc-leg-*` ; « 161 » et « 23 » codés en dur calculés ; `showProvInfo` (dont le résultat était écrasé aussitôt par le rendu complet) supprimée ; « tiret cadratin » remplacé par ND.
- [vibe-coding] 03, 09, 99 : try/catch muets (localStorage, pointer capture, mural, renderMain) remplacés par `console.warn` ou supprimés quand l'opération ne peut échouer.
- [maintenabilité] 09:setupScrollableTabs : un écouteur `resize` ajouté sur window à chaque rendu pour chaque onglet ou tableau, jamais retiré (fuite). Un seul écouteur global (`majTousDebordements`).

### Traduction
- [ergonomie] 05, 07 : sélecteur FR, EN, AR. Mesure sur les 76 vues : en anglais, 2,6 % des mots affichés changent (992 sur 38 872) ; le reste du contenu reste en français, avec un avertissement le disant. Sélecteur, dictionnaires EN et AR, `setLang`, `cidTraduireEntete`, `VUE_TITRES`, `VUE_SURTITRES`, `VUE_HERO`, `VUE_AVIS` supprimés. `t(cle)` rend le libellé français (48 clés réellement appelées gardées, 142 mortes retirées) ; `saoT(fr)` garde sa signature et rend le français. Libellés de la barre latérale portés directement dans `PROGRAMS` (rendu identique).

### Accessibilité, ergonomie, sécurité
- [accessibilité] 06 : en-têtes de programme et pages de la barre latérale étaient des `div onclick`. Boutons avec `aria-expanded`, `aria-controls`, `aria-current` ; liste repliée rendue invisible au clavier.
- [accessibilité] 07:rendreCliquablesAccessibles + 99:activerAuClavier : tout `[onclick]` non natif de la zone principale (div, span, path SVG) reçoit `tabindex="0"` et `role="button"` (focus seul pour tr, td, th, li) ; Entrée et Espace l'activent. Vérifié : Entrée sur un contour de province applique le filtre.
- [accessibilité] 07:ouvrirSeuils, ouvrirExportPDF : `role="dialog"`, `aria-modal`, titre `h2`, Échap ferme, focus placé puis rendu ; champs du tableau étiquetés ; `fieldset/legend` dans l'export. 08 : atelier en dialogue, boutons ◀ ▶ ⤢ ✕ étiquetés et atteignables au clavier (affichés en permanence à 35 % d'opacité).
- [accessibilité] 12:card : `role="heading"` sur le titre ; 12:renderLineChart : `role="img"` et `aria-label`, en-têtes de tableau `th scope`. 13 : boutons de mode avec `aria-pressed`, zoom étiqueté. 06:renderHeaderControls : `aria-label` sans accents corrigés, « * » devant les provinces PDA remplacé par des `optgroup`.
- [ergonomie] 09 : la molette zoomait la carte et bloquait le défilement de la page ; zoom à la molette avec Ctrl ou Cmd (pincement compris).
- [ergonomie] 06:filtrerMenu : le champ « Rechercher un indicateur… » de la barre latérale n'avait aucun gestionnaire. Il filtre désormais les pages du menu ; libellé « Filtrer le menu ».
- [bogue] 07:appliquerSeuils : un champ vide donnait NaN et tout passait au rouge. Valeur précédente conservée.
- [bogue] 08:atelierImprimer : `nettoyer` exécuté deux fois (afterprint puis setTimeout). Garde ajoutée.
- [sécurité] 07:ouvrirSeuils : clés et libellés venant de seuils_rag.json et de la base réelle injectés sans échappement ; 13 : noms de districts de districts.json dans `<title>` et `<text>` : échappés (`cidEsc`).
- [données] 07:genererPDF : l'en-tête de page imprimée ne disait pas que les valeurs sont simulées : mention ajoutée.

## Constaté, non corrigé (et pourquoi)
- 12:piedFactuel filtre en silence les phrases des pieds de carte qui ne commencent pas par « Source : », « Cible : »… : pansement pour du texte rédigé encore présent dans les vues ; le retirer ferait réapparaître ce texte ailleurs. À supprimer quand les lots auront nettoyé leurs pieds.
- 12:alert et aiBox : bouchons vides ; `alert` masque `window.alert`. Ils restent tant que 10, 11, 23, 29 les appellent.
- 01:PDA_DOMAINS.icon vide conservé : 11-cholera.js lit `${d.icon}` (lignes 833 et 1010) ; le retirer afficherait « undefined ».
- 03:pevRag (bornes 1 et 0,8) et 13:carteStatut (barème fixe 80, 60, 40) diffèrent de `rag()` (proportions de SEUILS) : trois barèmes coexistent ; les unifier change les couleurs de nombreuses vues d'autres lots.
- 02:valeurReelle, demoValue : sur un trimestre, moyenne simple de taux mensuels (non pondérée par les volumes) ; la base ne fournit pas les dénominateurs.

## Supposé, à vérifier
- 01:PROV_ZONE et ZONES.desc (pluviométrie « 200 à 800 », « 800 à 1 200 mm/an ») : aucune source dans le dépôt.
- 05:pda_ph_sub « Cadre d'engagement Gates Foundation × MSPP », wave_1 « Vague 1 · Cadre Gates » : le commentaire d'origine disait « Gates/GAVI » ; partenaire à confirmer.
- 05:pda_actives_13 « 16/16 actives », all_activated « Tous activés » : sens de « active » non documenté.

## Anomalies de données signalées (fichier JSON, clé, valeur)
- pev_data.json, provinces[nom="TCHAD"].cv.Penta1 = 114,2 ; national.couvertures.Penta1.v2026 = 114,1 : deux valeurs nationales différentes, toutes deux hors bornes.
- pev_data.json, provinces[].cv : Penta1 > 100 dans 17 provinces sur 23, Penta3 dans 13, BCG dans 13, VAR1 dans 7 ; districts[].cv.Penta1 > 100 dans 155 districts sur 199 : dénominateurs à revoir.
- pev_data.json, provinces[nom="TIBESTI"].abandon_p1p3 = -29,0 (plus de Penta3 que de Penta1).
- pev_data.json, districts : 199 districts ; districts.json, districts : 161 contours. Bases différentes.

## À faire hors de mon lot
- index.html : ajouter `<link rel="stylesheet" href="assets/css/vues-socle.css">` après app.css. Lignes 52 à 54 : retirer « Prochaine revue : Mer. 20 mai · 12h00 », le `<br>` et le cycle « M+5… » (le JS les masque ou les réécrit déjà). Ligne 46 : placeholder « Filtrer le menu ».
- 00-socle.js : y déplacer `cidEsc` (défini dans 20-extension-catalogue-alertes.js, appelé par 07, 12, 13).
- app.css : supprimer les règles mortes `[dir="rtl"]` (16), `.h-seg.h-lang`, `.cid-avis-langue`, `.prog[data-c=…]` et `--dir-*`, `.fade-in`, `.cid-load-spin`, `.prov-banner-icon`, `.sp-status`, `.prog.priority::before` (contenu vide), ombres `drop-shadow` de `.map-prov` (neutralisées dans vues-socle.css).
- 11-cholera.js : lignes 833 et 1010, retirer `${d.icon} ` (puis je retire `icon` de PDA_DOMAINS) ; lignes 856, 866, 984 `sum += genValue(…)` comptent un ND comme 0 : filtrer les null et diviser par le nombre de valeurs ; lignes 1226 à 1248, KPI RH sur `nationalAggregate` : afficher `libelleMethodeAgregat(nationalAggregateInfo(m))` dans la ligne cible ; ligne 884 « /16 » et `"16"` codés en dur : `PDA_PROVINCES.length` ; lignes 885-886 statut `"green"` fixé à la main ; ligne 953 retirer l'appel `alert(…)`.
- 10, 11, 23, 29 : retirer les appels `aiBox(…)`, puis je supprime les bouchons.
- 10-vues-base.js ligne ~101 (classement SAO) : quand `d.val` est null et `d.anomalie` présent, afficher « ND † » (la cellule est vide depuis la correction du zéro-dose) ; échapper les libellés `saoT(d.libelle_fr…)` lus dans sao_league.json.
- 21-apercu-ministre.js : l'ajustement « tient en un écran » par mise à l'échelle est retiré ; si une mise en page sur un écran est voulue, la faire en CSS (grille, `clamp`), sans `overflow: hidden`.
- 26-explorateur.js (recherche transversale) : vérifier l'échappement de `window.__rechQ` partout où il est réinjecté.
- Tous les lots : employer `<button>` plutôt que `div onclick` (le passage `rendreCliquablesAccessibles` ne couvre que la zone principale).

## Vérification
- `node --check` : 12 fichiers sans erreur.
- Banc d'essai `/tmp/socle.json` : 76 vues, 0 erreur JS, 0 vue en erreur, 0 NaN, undefined ou null affiché ; seuls manquants : data/consolide.json et data/catalogue.json (attendus).
- Comparaison à périmètre isolé (dépôt courant avec mes 12 fichiers remis à HEAD, `/tmp/socle-ref.json`, contre le dépôt courant) : 21 vues diffèrent, uniquement par « tiret cadratin » devenu ND, la mention « hors bornes » (vacc-zd : 36 occurrences, liste et carte), l'espace insécable avant %, « Mise à jour mensuelle », « non pondéré », la valeur nationale de la carte PEV (ligne TCHAD), les mois « Juin, Juil, Août » des courbes et le zéro-dose ND du classement SAO.
- Banc en mode trimestre et avec filtre province : 0 erreur, aucune valeur NaN (avant : valeurs simulées ND sur toute la vue PDA en trimestre).
- Contrôles d'interface (jsdom) : filtre du menu, `aria-expanded` et `aria-current`, Entrée sur un contour de province, ouverture et Échap du dialogue Seuils, bandeau « 16 provinces PDA », pied de barre.
