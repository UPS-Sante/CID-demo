# Passe 2, lot PEV et DSR : assets/js/24, 25, 27, 28, 31, 32, 33, 34, vues-pev.css, vues-dsr.css

## Constaté et corrigé

### Outils communs (24)
- [maintenabilite] 24 : nouveaux utilitaires pour les fichiers 24 à 34 : pevNb (signe moins U+2212), pevSigne, pevPct (taux négatif), pevPoints (« 1,5 point », « 2 points »), pevAccord (pluriel à partir de 2), pevMoisTitre, pevMinuscule, pevSource (retire noms de fichiers, « orgunit », « dépôt Drive »), pevCourbe (enveloppe défilante autour de renderLineChart), pevEtiqueteur (placement d'étiquettes SVG sans chevauchement ; une étiquette sans place libre est omise et reste dans l'infobulle).
- [ergonomie] 24:pevEchelleSeq : les classes de carte valaient max/4 (légende « 0 à 14, 14 à 28, 28 à 43 ») ; elles ont maintenant une largeur ronde (1, 2, 2,5 ou 5 × 10^n), décimales ajustées. Sous-titres des cartes mis à jour.

### PEV
- [ergonomie] vacc-apercu : mention « hors bornes » en double sur la tuile Penta3 (kpi() la pose déjà, pevKpiTaux l'ajoutait au contexte) ; doublon retiré, contexte raccourci (« Cible 90 % · 2025 : 106,2 % (hors bornes) »). La mini-courbe (doses Penta, sans légende, autre grandeur que le taux affiché) recouvrait le libellé : retirée. Effectifs « 31 sur 1312 » formatés (« 1 312 »).
- [ergonomie] vacc-deepdive, nuage : police du dessin relevée à 12,5 (11,2 px affichés dans la colonne de 608 px de .pd-grid2, contre 9,8 px avant) ; graduations X tous les 20 au lieu de 30 ; étiquettes placées par pevEtiqueteur (aucune superposition) ; noms par cidNomProvince (« Barh El Gazal » → « Bahr-el-Gazel »).
- [accessibilite] vacc-deepdive, rétention entre doses : « hors bornes » orange dans la barre bleue ; la barre porte la valeur seule, l'abandon et la mention hors bornes passent dans une troisième colonne (.pev-casc), ce qui supprime aussi le chevauchement du texte d'abandon avec la barre la plus longue.
- [texte] vacc-deepdive : antigènes en anglais du relevé district (YF, IPV, Measles, bVPO) affichés VAA, VPI, VAR, VPOb.
- [ergonomie] vacc-deepdive, saisonnalité : graduations rondes (cidGraduations) au lieu de max × 1,15 ; libellés de mois abrégés et année ; viewBox 900 × 220 ; décimales homogènes dans les infobulles.
- [texte] vacc-deepdive : r négatifs, écarts RIM signés en « − » ; accords « 0 indicateur », « 1 dépasse ».
- [bogue] vacc-scenario : la colonne droite de .sc-grid (minmax auto) débordait à droite ; `.sc-grid > * { min-width: 0 }` dans vues-pev.css.
- [ergonomie] vacc-scenario : verdict texte (« Hors bornes », « Rythme non établi ») en 26 px dans la tuile ; affiché en 17 px (.pev-kpi-txt), le ratio numérique garde la taille normale. Graduations rondes du graphique de trajectoire ; trajectoire et intervalle bornés au cadre. Fil d'Ariane aligné sur le menu.
- [texte] vacc-scenario, simu-dd : « 10,5 point », « 0,05 point » accordés par pevPoints ; pentes négatives en « − » ; noms de provinces par cidNomProvince.
- [donnees] vacc-scenario, simu-dd : unité « femmes en âge de procréer » pour CPN, accouchements, GATPA, partogramme et prévalence alors que la note du catalogue dit le dénominateur « approché à partir de la cohorte de moins d'un an » ; libellé remplacé par « personnes (dénominateur approché sur la cohorte de moins d'un an) » (en-tête de tableau : « Dénominateur approché »). Volumes inchangés.
- [ergonomie] vacc-surv : courbes enveloppées par pevCourbe (tableau des valeurs défilant, sans retour à la ligne) ; en-têtes numériques alignés à droite ; province absente « Wadi Fira » → « Wadi-Fira ».
- [ergonomie] vacc-sup-effet : points décalés au-delà du bord droit (décalage de ±15,5 unités pour une marge de 14) ; cx borné au cadre. Graduations rondes de l'ordonnée, police 11 au lieu de 9,5, axe X en %. Écarts de la matrice et du compteur signés en « − » ; « point » accordé. Fil d'Ariane « Grille de supervision ».
- [texte] vacc-super : « 0 visites » accordé dans les infobulles de carte ; abandons négatifs et r en « − ».
- [ergonomie] dpml-rupt : source sans « (Medicaments essentiels.csv), dépôt Drive DGPML » ; province absente par cidNomProvince ; tuile « Dernier relevé » en texte réduit.

### Surcouche de démonstration (27)
- [ergonomie] dbar : pas de libellés X ; graduations 31/62/94 et 102 pour un pourcentage (max × 1,2). Graduations rondes en %, bornées à 100, libellés de mois tous les trois mois et année, police 11.
- [donnees] kpiD : unité % appliquée à des effectifs ; « Réunions tenues », « Partenaires actifs », « ASC actifs » sans unité, colonne « ASC actifs » sans « (%) », « Lots tracés » renommé « Part des lots tracés ».
- [bogue] dpml-perim (et prog-tb, dsr-com) : valeurs décalées d'une colonne. Cause : `.tbl-s th { text-align: left }` l'emportait sur `.pev-num`, en-têtes à gauche au-dessus de nombres à droite ; classes passées à `num` (`.tbl-s th.num` existe) et règle `table th.pev-num` ajoutée.
- [calcul] décimales : 0 ou 1 selon que la valeur tombait juste (« 5 » à côté de « 5,3 ») ; décimales fixées par le profil de la métrique (decDemo).
- [bogue] moisDemo lisait state.periodValue, demoValue lit drMoisReference() (diverge en mode trimestre) ; aligné. Fil d'Ariane « Santé reproductive ».

### Qualité des séries PEV (31)
- [donnees] dpsis-pev-qual : colonne « Signalés » = écarts de tous les antigènes (Kanem 129) en regard de 42 cases Penta3 ; deux colonnes : « Cases signalées » (≤ 42) et « Tous indicateurs ».
- [donnees] 51 écarts sans identifiant (graphies « Ndjamena », « Wadifira », « Logone Oriental »…) étaient exclus en silence des décomptes ; rattachés par cidNomProvince et signalés sous la matrice.
- [ergonomie] carte de chaleur : rangée des années (colspan), initiales des mois, séparation à chaque janvier.
- [texte] compteur « Directions concernées 2 sur 3 » suivi de quatre noms ; devient « Destinataires concernés » avec la liste des seuls concernés. Textes de lecture repris de la source : « 150% », « 6.5% » → « 150 % », « 6,5 % » ; provinces par cidNomProvince ; type inconnu → « Écart non typé » ; fil d'Ariane « Séries PEV ».

### DSR (25, 32, 34)
- [texte] 25 : sources affichées sans « SMI.csv », « (data.csv) », « (orgunit TCHAD) », « dépôt Drive DSR » (pevSource) ; registre : « SMI.csv · DHIS2… » → « Relevé SMI du DHIS2… » ; « câblés » → « branchés » ; dsrFmt et dsrFmtTexte en « − » ; dsrPts en « points » accordés ; dsrPeriodeTexte en mois complets (fin du mélange « Jan 25 » et « janvier 2025 ») ; fils d'Ariane « Santé reproductive ».
- [ergonomie] dsr-mat : tableau des valeurs coupé (« No… ») : courbe dans une colonne de 397 px ; première rangée en .grid-2 et courbe dans pevCourbe (le tableau défile dans la carte). Même traitement pour dsr-neonat (police des courbes à 11 px au moins).
- [ergonomie] dsr-stock : période en 26 px dans la tuile « Série disponible » réduite (.pev-kpi-txt) ; variation écrasée contre le sous-titre, placée sur sa propre ligne ; « vs » → « par rapport à » ; signe moins.
- [ergonomie] dsr-apercu : onglets de section insérés sous les tuiles (le rail se place au début de .content) ; héros et tuiles déplacés dans .content. Valeur, unité « /100 000 » et mini-courbe se chevauchaient : .ck2-mid passe à la ligne, valeur en 30 px. Variations en « − » et « points ».
- [ergonomie] dsr-deepdive : nuage avec police 12,5, graduations rondes du stock, marge gauche 78 (le titre de l'axe Y recouvrait « 30 000 »), étiquettes sans chevauchement ; convergence : graduations rondes, marge 64, 23 étiquettes placées sans superposition, zone « Progression / Recul » réservée ; profil mensuel à graduations rondes ; cascade en trois colonnes ; r et écarts en « − » ; « pts » et « pt » → « points » et « point » accordés ; provinces par cidNomProvince (« Chari Baguirmi », « Guera », « Ouaddai »… corrigés).
- [donnees] dpsis-dsr-qual : même incohérence « Signalés » (Lac 27 pour 18 cases) ; deux colonnes ; en-tête à deux rangées et séparation des années ; police 9 px de l'en-tête portée à 11 ; libellé de repli « indicateur non référencé » au lieu du code ; « Écart non typé » ; provinces par cidNomProvince ; fil d'Ariane « Séries DSR » ; nom de fichier retiré du message d'indisponibilité.
- [ergonomie] dsr-explo : liste des indicateurs coupée (max-width 340 px de .fn-sel) ; portée à 560 px dans .dsrv-explo-f. Croisement : police 8,5 et 9,5 → 11, graduations rondes, titre d'axe Y ajouté, étiquettes sans chevauchement. Matrice : initiales des mois et année en janvier au lieu de « 25·01 », séparation par année. Signalements : provinces par cidNomProvince, type inconnu en clair. « pts » → « points ».
- [accessibilite] vues-dsr.css : en-têtes de la matrice de corrélation 9,5 px → 11 px.

## Constaté, non corrigé (et pourquoi)
- vacc-apercu : la partie basse (« -0,5 pts », « 0 pts ») vient de VIEWS["vacc-overview"] (11-cholera.js), hors lot.
- Courbes renderLineChart (vacc-surv, vues DSR) : police et graduations dupliquées relèvent de 12-composants.js ; l'autre lot y passe déjà à 11 px avec cidGraduations, mes vues en profitent.
- Valeurs KPI grises : règle `.kpi.na .kpi-value` d'app.css, déjà remplacée par l'autre lot (`.kpi-value.nd`).
- Abréviations de carte (Bahr-el-G., Mayo-Kebbi-O.) et étiquettes de cidCarte : référentiel et 20-extension, hors lot.
- foncSerieSVG (vacc-super, vacc-sup-effet, dsr-explo, séries) : 37-fonctionnalite.js, hors lot.
- Rendu non vu (pas de navigateur) : largeurs et tailles calculées à 1440 px (barre latérale 268 px, contenu 1128 px, agrandissement des SVG plafonné à 1,25 par bornerGraphiques). La chasse des étiquettes (7 unités par caractère à 12,5 px gras) est une estimation.

## Supposé, à vérifier
- Les décomptes par province de pev_qualite.json et dsr_qualite.json peuvent porter plusieurs écarts sur un même mois (types différents) ; « Tous indicateurs » les compte tous.
- Le rattachement de « Ndjamena », « Wadifira », etc. aux provinces du référentiel suppose qu'il s'agit d'unités d'organisation doublonnées dans le DHIS2, et non de zones distinctes.

## Anomalies de données signalées
- data/pev_qualite.json, anomalies[] : 51 écarts sans `id`, province écrite « Logone Oriental » (17), « Wadifira » (17), « Ndjamena » (10), « Ennedi Est » (3), « Mayo Kebbi Est » (2), « Guera » (1), « Mayo Kebbi Ouest » (1), à côté des graphies canoniques : double graphie probable dans l'export.
- data/sim_catalogue.json, catalogue[cpn1, cpn4, acc_qualifie, gatpa, partogramme, prev_contra] : `denom_lib` « femmes en âge de procréer » contredit `note` « Dénominateur approché à partir de la cohorte de moins d'un an ».
- data/pev_deepdive.json, log_serie[].antigenes : clés en anglais (Measles, YF, IPV, bVPO) alors que mos_antigene utilise VAR, VAA, VPI.
- data/dsr_national.json et dsr_prov.json, meta.source : noms de fichiers et lieu de dépôt dans le libellé de source (« SMI.csv », « data.csv », « orgunit TCHAD », « dépôt Drive DSR ») ; même chose dans data/dpml_stocks.json (« Medicaments essentiels.csv »).

## À faire hors de mon lot
- 11-cholera.js, VIEWS["vacc-overview"] : écarts « -0,5 pts » en trait d'union et « pts » ; à passer en « − » et « points ».
- 37-fonctionnalite.js, DSR_RETENUS équivalents (src « SMI.csv · DHIS2 ») : même nettoyage du libellé de source.
- Dépendance : mes vues appellent cidGraduations (12-composants.js, ajouté par l'autre lot dans cette passe) ; ne pas la renommer.

## Vérification
- `node --check` sans erreur sur les huit fichiers.
- Banc d'essai (`/tmp/passe2-pev-dsr.json`) : 73 vues, 0 erreur JS, 0 vue en erreur ; sur les 22 vues du lot, aucun NaN, undefined ou null, aucun tiret cadratin ni demi-cadratin (code et feuilles compris).
- Pourcentages > 100 nouveaux : graduations d'axe (« 125 % » sur le nuage DSR, « 100 % » en haut des histogrammes de démonstration), pas des données.
- Texte : plus aucun nom de fichier, « Drive », « orgunit », « vs », « YF », « IPV » ni graphie provinciale hors référentiel dans les vues du lot, sauf les graphies citées entre guillemets dans la note de dpsis-pev-qual, voulues.
