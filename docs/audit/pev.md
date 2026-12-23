# Lot pev : 24-dgpml-pev-surveillance.js, 27-surcouche-demo.js, 28-pev-analyse-apercu-simulation.js, 31-pev-qualite.js, 33-pev-rim-supervision.js, assets/css/vues-pev.css

Vues traitées (définies dans mes fichiers) : dpml-rupt, vacc-surv (24) ; vacc-cold, vacc-coord, prog-tb, dpml-perim, dsr-com (27, surcouche) ; vacc-deepdive, vacc-apercu, vacc-scenario, simu-dd (28) ; dpsis-pev-qual (31) ; vacc-super, vacc-sup-effet (33).
Non traitées car définies ailleurs : vacc-couv, vacc-zd, vacc-pda, vacc-overview (11-cholera.js), vacc-intrants, vacc-palu (10-vues-base.js).

## Constaté et corrigé

### 27-surcouche-demo.js
- [bogue] prov() : `PROVINCES.slice(0, 10)` n'affichait que 10 provinces sur 23 dans les tableaux de vacc-cold, prog-tb, dpml-perim, dsr-com ; les 23 provinces sont listées.
- [données] vue/kpi : cibles (90 %, 95 %, 85 %, < 10 %, 100 %…) et statuts RAG calculés sur des valeurs simulées, sans source ; retirés, chaque carte porte « Valeur simulée » et un statut neutre.
- [ergonomie] vue : mention réécrite « Données simulées, en attente du branchement de la source » et « valeurs simulées » ajouté au sous-titre de chaque graphique et tableau, infobulles des barres « (simulé) » avec le mois.
- [vibe-coding] dbar : 4 couleurs en dur et seuils inventés (seuil × 0,75, × 1,6) ; barres monochromes PAL.accentMoyen, axes PAL.
- [vibe-coding] valeurs brutes non formatées dans les tableaux (« 0,6 », « 8,1 » via String) ; cidNb.
- [vibe-coding] `try { renderMain(); } catch (e) {}` final : supprimé (99-init.js fait le premier rendu, 27 se charge avant).
- [maintenabilité] styles en ligne `text-align:right` répétés et `style` du SVG : classes pev-num, pev-svg.

### 24-dgpml-pev-surveillance.js
- [maintenabilité] dpml-perim (version « en attente de source ») : code mort, écrasé par 27 ; supprimé.
- [données] dpml-rupt : cible « ≤ 5 % » et seuils 5/15/25 % sans source (carte, barres, KPI « Provinces au delà de 25% ») ; remplacés par une échelle séquentielle relative au maximum du mois (légende affichée) et des KPI factuels (national, province la plus touchée, provinces renseignées 18 sur 23).
- [données] dpml-rupt : textes figés « depuis janvier 2026 », « série disponible depuis janvier 2024 », « Série nationale 2024 et 2025 » ; lus dans DPML.meta (ruptures_note, ruptures_mois_min/max, provinces_absentes).
- [bogue] dpml-rupt : style "dash" non reconnu par renderLineChart (qui attend "dashed") : la série N-1 s'affichait pleine ; corrigé.
- [vibe-coding] dpml-rupt : pictogramme « ◷ » dans le bandeau, couleurs en dur (#2E7D32, #C9A227, #D97B29, #B3372F, #8C4038, #989A9D) ; retirés, PAL.
- [données] vacc-surv : « Wadi Fira est absente de l'export » et « / 22 » codés en dur ; lus dans SURV.meta.provinces_absentes et nombre de provinces renseignées.
- [calcul] vacc-surv : `pic = Math.max(0, …)` rendait 0 au lieu de ND sans valeur ; ND.
- [calcul] vacc-surv : taux d'attaque (pour 100 000) et létalité (%) sur un même axe ; deux graphiques séparés.
- [vibe-coding] vacc-surv : `le.v + "%"`, `v + " /100 000"`, couleurs de carte en dur ; cidPct, cidNb, échelle PAL.
- [maintenabilité] outils partagés par mes 5 fichiers créés en tête de 24 : pevEchelleSeq, pevLegendeSeq, pevSw, pevMoisPhrase, pevEtatChargement.

### 28-pev-analyse-apercu-simulation.js
- [calcul] vacc-deepdive nuage : provinces à 100,7 à 121,1 % de Penta3 colorées en vert « conforme » (N'Djamena 119,3 %, Lac 121,1 %, Kanem 118 %…) ; catégorie grise « hors bornes, dénominateur à revoir », infobulles via cidPctTexte.
- [calcul] vacc-deepdive équité : quintiles 102,3 / 112 / 137,6 % en vert ; gris hors bornes, cidPct, échelle calculée (0 à 140 %) au lieu de « 0 à 150 % » figé.
- [calcul] vacc-deepdive rétention : seule la perte en points était affichée ; abandon recalculé (D1 − D2) / D1 : Penta 9,2 %, VPI 17,5 %, VAR 17,2 % ; largeur des barres sur le maximum observé au lieu de 125 figé.
- [calcul] vacc-deepdive concentration : cumul fondé sur le champ `part` ; recalculé sur les effectifs de déficit (vérifié : somme = total_deficit = 24 407).
- [calcul] vacc-deepdive trajectoire RIM : indicateurs > 100 % (BCG, Penta1, Penta3, VPO3, VPI1, PCV1, Td2+ 2025) colorés en progrès/recul ; barre grise, exclus des comptes « reculent » et « atteignent la cible » ; cible ND au lieu de « tiret cadratin ».
- [données] vacc-deepdive : « Vingt mois de relevés district réels, 2023 et 2025 », « non significatif », « lecture trompeuse » figés ; calculés (sK.length, années, I.p < 0,05), libellé neutre ; seuil de la bande grise affiché (|r| < 0,171 pour 132 paires).
- [vibe-coding] vacc-deepdive / vacc-apercu : variables mortes `constats`, `actions`, `reserves`, `insights`, `plan`, `tendu`, `abond`, `casMax`, `n80`, `cible`, `nomsAbond`, `nomsComb`, `sup100`, `ndAnt`, `iH`, `${""}` ; supprimées. Quatre rectangles de fond pastel décoratifs du nuage supprimés.
- [données] vacc-apercu : « Rougeole 2e dose … le point bas du calendrier » faux (Td2+ 50,8 %, ROTA3 51,8 % sont plus bas) ; remplacé par la valeur 2025.
- [calcul] vacc-apercu : « Districts en rupture » = moyenne simple de 8 taux ; recalculé sur les comptes (31 couples district × antigène à zéro sur 1 312 renseignés = 2,4 %), « 8 antigènes » lu dans les données.
- [calcul] vacc-apercu : Penta3 103,6 % coloré vert par un seuil local (ragC) ; pevKpiTaux : statut neutre et mention « hors bornes » au-delà de 100 %, sinon rag() du socle ; seuils inventés (rupture 2 %, tampon 1 mois, volume « r ») retirés.
- [vibe-coding] vacc-apercu : `try { VIEWS["vacc-overview"] … } catch (e) { return ""; }` muet ; console.warn et message explicite.
- [calcul] vacc-scenario / simu-dd : Penta3 125,5 %, BCG 108,9 %, PCV1 101,3 % jugés « Cible atteinte au national » (vert) ; nouvel état « Hors bornes, dénominateur à revoir » dans simAtteignabilite, statut neutre.
- [calcul] vacc-scenario : pente de la trajectoire = pts × part de population ciblée, sans plafond à la cible (incohérent avec le moteur) ; remplacée par le gain national pondéré par les dénominateurs, réparti sur l'horizon.
- [ergonomie] vacc-scenario : hypothèses incomplètes ; ajout des hypothèses Gain, Rythme et Trajectoire (horizon tracé sur les 6 mois de prévision seulement), suppression du paragraphe « Aide à la lecture » redondant.
- [données] vacc-scenario : seuils RAG inventés (80/50/20 % pour la part comblée, vert fixe pour « personnes atteintes ») retirés ; « 1 provinces » accordé ; curseur provinces borné à ind.provinces.length au lieu de 23.
- [accessibilité] vacc-scenario : curseurs sans label associé, select sans nom ; label for/id, aria-label.
- [vibe-coding] vacc-scenario : encadré « Lecture réservée » avec barre latérale rouge (border-left) ; classe pev-reserve sans barre.
- [calcul] simu-dd : « Province la plus basse » prenait la province au plus gros déficit (Barh El Gazal 35,2 % pour GATPA) ; vraie valeur minimale (Borkou 34 %).
- [vibe-coding] simu-dd / vacc-deepdive : pieds de carte narratifs (filtrés par piedFactuel, donc jamais affichés) supprimés ; `detEtat` jamais lu supprimé ; tiret cadratin « tiret cadratin » remplacé par « sans objet ».
- [vibe-coding] 28 entier : formateurs locaux nb, d1, vg, dd, ~70 couleurs en dur, styles en ligne répétés (tuiles, inférence, légendes) ; cidNb/cidPct/cidPctTexte, PAL, classes pev-*.
- [maintenabilité] fenetreFixe : affirmation non vérifiée sur les autres vues (« couvrent les 42 mois ») retirée. Commentaires plaidoyers (« Trois pièges se cumulaient… ») remplacés.
- [bogue] `.catch(() => {})` muets sur cidJSON ; jeu absent = `false` et message « indisponible : ND » (pevEtatChargement) au lieu d'un chargement sans fin.

### 31-pev-qualite.js
- [données] KPI « Complétude des séries 99,1 % » codé en dur, non reproductible ; recalculé : 7 310 relevés renseignés sur 7 728 (94,6 %), dont 2 554 à 0 % signalés, 339 ND documentés, 79 non documentés.
- [données] KPI « Directions concernées 3 » codé en dur ; calculé (2 sur 3, DGPML sans écart).
- [données] bloc DGPML : « colonnes à zéro sur les 42 mois, les 23 provinces et les sept antigènes » non vérifiable dans les JSON ; retiré. Bloc DPSIS : « non à une sur-vaccination » affirmé ; ramené au constat.
- [bogue] matrice : toute case signalée passait en « au-dessus de 110 % » même pour une rupture de série ; couleur selon le type d'anomalie (150, 110, saut/négatif).
- [calcul] provinces les plus concernées : lues dans par_prov qui mélange des graphies (« Ndjamena », « Wadifira »…) ; recomptées par identifiant sur les seuls écarts > 110 %.
- [vibe-coding] 966 `style="background:…"` de la matrice, couleurs par direction (classes a/b/c), lecture répétée 8 fois dans le tableau ND ; classes pev-q-*, texte unique en sous-titre, tableau ND complet (23 lignes au lieu de 8).
- [calcul] tableau des écarts : « 1123,4% » sans mention ; cidPct (« 1 123,4 % hors bornes »).
- [données] « 42 mois et 23 provinces », « 2026-06 » codés en dur ; lus dans PEVPROV.meta.

### 33-pev-rim-supervision.js
- [données] vacc-super : « sept mois », « janvier à juillet 2026 » codés en dur alors que le plafond CID (2026-06) retire juillet des séries mensuelles : la supervision porte sur 6 mois ; fenêtre lue dans les données.
- [données] vacc-super : « ces deux gestes sont posés une fois sur deux » ; remplacé par les taux calculés (52,3 % et 46,1 %).
- [données] vacc-super : « Cible 80 % » et seuils 65/35 % des pastilles sans source ; retirés (statut neutre, carte en classes descriptives monochromes).
- [calcul] vacc-super : districts à plus de 100 % (7 en supervision, 6 en monitorage) affichés en pastille verte ; cidPct « hors bornes » et note listant les districts.
- [calcul] vacc-super : abandon Penta1-Penta3 lu dans `abandon_p1p3` (entier, faux pour 12 districts, ex. BIRACK 12 au lieu de 24,8) ; recalculé (P1 − P3) / P1, 10 abandons négatifs signalés, corrélation recalculée.
- [bogue] vacc-super : tri `(p || 0)` plaçait les ND en tête comme des 0 ; ND en fin de liste.
- [bogue] vacc-super : étiquettes de carte « Logone-O. » identiques pour Logone-Occidental et Logone-Oriental ; noms courts du référentiel.
- [ergonomie] vacc-super : Penta3 sans « % » et sans hors bornes (« 116,1 ») ; cidPct. Nom de province en capitales de la source (« NDJAMENA ») ; cidProvNom.
- [vibe-coding] kpi() appelé avec tendance « tiret cadratin » (tiret cadratin affiché) et inverse=true sans objet, sur les 8 KPI des deux vues ; corrigé.
- [ergonomie] vacc-sup-effet : courbes « Penta 3 local × 8 » et « Abandon × 4 » mises à l'échelle par des facteurs arbitraires non affichés ; retirées, valeurs dans le tableau.
- [données] vacc-sup-effet : seuils 85/70 % des pastilles et KPI sans source sur un jeu simulé ; statut neutre, « données simulées » sur chaque KPI et carte.
- [ergonomie] vacc-sup-effet : hypothèses de la simulation (meta.note) tronquées par piedFactuel à « Jeu simulé. » ; note complète, effectifs et écart de calage affichés.
- [données] vacc-sup-effet : « 23 provinces », « 2023 à 2026 », « 2020 à 2023 » codés en dur ; lus dans S.provinces, S.annees, meta.cale_sur. Unité « pts de cible » corrigée en « % de la cible annuelle ».
- [vibe-coding] couleurs rgba en dur de la matrice des croisements, palette RIM_SUP_PAL, formateurs d1/d2, `String(x).replace(".", ",")` ; classes pev-mx-*, PAL, cidNb.

## Constaté, non corrigé (et pourquoi)
- vacc-apercu intègre le corps de vacc-overview (11-cholera.js) : couvertures 104,5 à 114,1 % marquées « atteint » sans hors bornes, « Rougeole ND % », tiret « tiret cadratin » ; hors de mon lot.
- Le banc signale encore « 840 % » / « 459,9 % » : artefacts de textContent qui colle deux cellules (« 79 » + « 90,4 % ») ; vérifié, aucune valeur réelle > 100 % sans mention dans mes vues.
- Seuils de lecture du stock (0,5 et 1 mois) et classes de carte 35/50/65/80 % conservés comme repères descriptifs, affichés en légende ; aucune source ne les fixe.

## Supposé, à vérifier
- pev_deepdive.json `deficit` positif pour des provinces à couverture moyenne ≥ 90 % (Tandjilé 95,4 % : 2 458) : probablement somme des déficits mensuels ; méthode à confirmer.
- sim_catalogue.json `prev[].lo/hi` présenté autrefois comme « intervalle à 95 % » : l'écart (± 21,5 pour se = 10,5) ne correspond pas exactement à 1,96 × se ; libellé ramené à « intervalle ».
- `I.rmin` = 0,171 cohérent avec 1,96 / √(n − 2) pour n = 132 ; lu comme seuil à 5 %.

## Anomalies de données signalées (fichier JSON, clé, valeur)
- Penta3 national : sim_catalogue.json catalogue[Penta3].actuel = 125,5 ; pev_deepdive.json antigenes_nat.Penta3.v2026 = 103,6 ; pev_rim.json national.penta3 = 103,59. Trois valeurs pour le même indicateur (méthodes différentes : doses Penta / 3 contre RIM).
- pev_rim.json districts[].abandon_p1p3 : arrondi à l'entier et divergent de (P1 − P3) / P1 de plus d'un point pour 12 districts (BIRACK 12 contre 24,8 ; LIWA 8 contre 13,6) ; 10 districts à abandon négatif (WOUR −62,5, BARDAÏ −40,2, YEBIBOU −33,8, AOUZOU −23,3…).
- pev_rim.json supervision : 7 districts f > t (10è, 8è, 9e ARRONDISSEMENT, BA-ILLI, CHINGUIL, GUENE, MALANGA) ; monitorage : 6 districts.
- pev_rim.json meta.mois_max = 2026-07 et couvertures « janvier à juillet 2026, cumul » : au-delà du plafond CID 2026-06 ; les séries mensuelles sont élaguées, pas les cumuls.
- pev_mensuel_prov.json provinces[].couv : 2 554 valeurs à 0,0 pour PCV1-3 et ROTA1-3 (avant introduction probablement) au lieu de ND.
- pev_qualite.json par_prov : graphies dupliquées (« Ndjamena », « Logone Oriental », « Wadifira », « Guera », « Mayo Kebbi Est/Ouest », « Ennedi Est ») ; 51 anomalies de niveau district à id null.
- dpml_stocks.json ruptures : 5 provinces sans aucune valeur (Tibesti, Borkou, Bahr-el-Gazel, Wadi Fira, Ouaddaï) alors que meta.provinces_absentes ne cite que Wadi Fira.

## À faire hors de mon lot
- index.html : ajouter `<link rel="stylesheet" href="assets/css/vues-pev.css">` après app.css.
- 00-socle.js ou app.css : la classe `.hors-bornes` produite par cidPct n'a aucun style (grep vide dans assets/css) ; proposer `.hors-bornes{font-size:10.5px;font-weight:600;color:var(--c-vigilance);margin-left:4px}`.
- 10-vues-base.js : VIEWS["vacc-cold"] et VIEWS["vacc-coord"] sont écrasés par 27 (code mort) ; 25-dsr-cadre.js : VIEWS["dsr-com"] et VIEWS["prog-tb"] de même. Supprimer ces définitions ou retirer celles de 27 (décision de fond : vue « en attente » contre vue simulée).
- 11-cholera.js VIEWS["vacc-overview"] : appliquer cidPct et ne pas marquer « atteint » une couverture > 100 % (reprise dans vacc-apercu).
- 20-extension-catalogue-alertes.js cidCarte : abréviation regex qui donne « Logone-O. » aux deux Logone ; utiliser PROVINCES[].short.
- 12-composants.js renderLineChart : accepter "dash" comme "dashed" ou documenter la valeur attendue ; tiret « tiret cadratin » dans le tableau des valeurs.
- 02-donnees-demo-et-reelles.js demoValue : `drMoisPrecedent(state.periodValue)` casse en mode trimestre (« 2026-Q2 ») ; ramener au dernier mois du trimestre.

## Vérification
- `node --check` : OK sur les 5 fichiers.
- Banc isolé (/tmp/pevtest = HEAD + mes 5 fichiers et ma feuille, pour écarter les chantiers en cours) : 76 vues, 0 erreur JS, 0 vue en erreur, aucun NaN/undefined/null.
- Banc sur /tmp/work/repo : 4 erreurs d'initialisation (« DSRDD / DSR_SENS already declared », 25-dsr-cadre.js et 32-dsr-analyse-qualite-apercu.js, lot DSR) ; mes 14 vues s'affichent sans erreur ni anomalie.
- Différences de texte notables : tableaux de la surcouche passés de 10 à 23 provinces (vacc-cold 977 → 1 675 caractères) ; vacc-super 4 911 → 6 976 (fenêtre 6 mois, notes hors bornes et abandon) ; « Cible atteinte au national » remplacé par « Hors bornes » pour Penta3, BCG, PCV1 ; complétude 99,1 % → 94,6 % recalculée ; abandon affiché dans la rétention entre doses.
- Pourcentages > 100 restants dans mes vues : tous suivis de « hors bornes » (contrôle par script), sauf ceux du corps de vacc-overview (11) et de cidTestCible (39) inclus dans vacc-apercu, et les artefacts de concaténation cités plus haut.
