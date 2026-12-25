# Passe 2, lot socle : 01 à 13, 20, 21, 22, 26, 35, 39, 99, app.css, vues-socle.css, vues-cholera.css, vues-transversal.css

## Corrigé (une ligne par point)

### Composants partagés
- [kpi] 12:kpi, app.css : un statut « na » garde la valeur à l'encre ; seule une valeur ND (classe `nd`) est grisée. La ligne valeur passe en `flex-wrap` : « hors bornes » ne déborde plus de la tuile.
- [renderLineChart] 12 : graduations rondes (1, 2, 5 × 10^n) par le nouvel assistant `cidGraduations(min, max, n)` ; corps des axes porté de 9 à 11 (le SVG est borné à 200 px de haut, donc 11 px au plus) ; marge gauche élargie ; décimales du tableau homogènes dans la figure ; tableau des valeurs replié par défaut (`aria-expanded`), dans un conteneur défilant, en-têtes de mois centrés ; `opts.w` pour une figure pleine largeur (`.chart-svg-large`, hauteur auto) ; « dash » accepté comme « dashed » (trois appels le passaient et traçaient un trait plein).
- [renderBars] app.css : libellé jamais tronqué (colonne `minmax(150px, 36%)`, retour à la ligne), colonne valeur à 72 px.
- [nouveaux assistants] 12 : `cidNbSigne` (+ / − typographique), `cidNbTypo` (− typographique), `cidPts` (écart signé, « pt » ou « pts » accordé) ; 20 : `cidSourceLisible` (retire noms de fichiers, « dépôt Drive », « orgunit », traduit « analyse de gap »), `cidLegendeVolume` (légende de `cidEchelleVolume`), `cidLibIndicateur` (casse de titre ramenée, « - » de plage en « à », espace avant %).
- [cartes 13] renderMap : panneaux de légende et de fiche sortis de la superposition (grille et requête de conteneur : à droite au-delà de 760 px de large, dessous sinon) ; étiquettes encre sur halo clair, 13 unités (11 px à la taille M), deux lignes espacées ; nom court du référentiel partout (abréviations propres à la carte supprimées) ; N'Djamena étiquetée à gauche du territoire ; points PDA sans légende retirés (le contour PDA a la sienne) ; valeur d'étiquette à une décimale sans « (hors bornes) » (lu à la teinte et à la légende) ; « Tendance vs mois précédent » devient « Évolution sur un mois », écart accordé et signé ; « 22 / 23 » devient « 22 sur 23 », « 100% » devient « 100 % ». Vue district : SVG placé dans `.map-svg-wrap` (il était borné à 1,25 fois un viewBox d'environ 120 unités), étiquettes à corps proportionnel au cadre.
- [cidCarte 20, `.cid-map-lbl`] app.css : étiquettes encre sur halo clair, 13 unités (vaut pour toutes les cartes pays, autres lots compris).
- [cidProvCourt] 20 : rend `PROVINCES[].short` ; abréviations harmonisées dans 01 (Bahr-el-G., Mayo-Kebbi-O., Mayo-Kebbi-E., Logone-Occ., Logone-Or., au lieu de BeG, M-Kebbi-O, Logone-O, Logone-Or, MK-O, Log-E).
- [fil d'Ariane] 07:renderMainNoyau : section et page tirées des libellés du menu (PROGRAMS), détail propre à la vue au-delà du deuxième niveau. Règle les écarts Chaîne du froid / État du parc froid, Immunisation, PNT, Système d'Information, Outils transversaux, Cabinet du Ministre, Programmes, Santé Reproductive, pour toutes les vues.
- [i18n 05] « Gates Foundation » devient « Fondation Gates », « Immunisation » devient « vaccination » ; 16 clés jamais lues supprimées.
- [menu 01] « Sao Health Challenge » devient « Défi santé Sao » ; domaines PDA en clair (Surveillance épidémiologique, Logistique et chaîne du froid…) ; « ≥ 80% » corrigé.
- [pastilles] app.css : `.pill.yellow` texte à l'encre (contraste olive sur jaune).
- [tableaux] app.css : en-têtes `th.num` et `th.tv-num` des `.dt` alignés à droite sur leurs nombres.
- [espace avant %] 08 (échelle d'impression), 09 (zoom de carte).

### Vues
- [MIN] 21 : « Delivery Unit » devient « UPS-Santé » ; badges de source en « juin 2026 », insécables ; écarts signés avec −, « pt »/« pts » accordés, décimales de l'écart alignées sur la valeur (mortalité : plus de « −600,5 » sous « 1 088 ») ; axe de l'histogramme hebdomadaire : une étiquette par semaine sous chaque barre (fin de « S24S32 ») ; provinces du choléra par `cidNomProvince`.
- [MIN] 10:renderCarteCholera : étiquettes SVG superposées remplacées par un point sur la carte et une liste lisible des foyers actifs sous la carte.
- [CHO] app.css `.chol-map-lbl` : la règle CSS imposait 11 unités et écrasait le corps proportionnel du dessin (étiquettes énormes) ; corps et halo laissés au dessin, agrandis à 2,9 k / 3,2 k, étiquettes ramenées dans le cadre (Massaguet coupé au bord droit), encre sur halo clair, « NDJ » devient « N'Dj. ».
- [CHO] 11:cousp-deepdive : contenu placé dans `.content` (cartes collées au menu) ; « OR » devient « RC » (rapport de cotes) ; « chol_analyse.json » retiré du sous-titre ; « Hadjer Lamis » corrigé (tableau, texte d'analyse, zone).
- [CHO] 10:cholCarteNationale : courbe à graduations rondes, corps 11 dans un dessin de 420, noms de province du référentiel, étiquettes de la carte agrandies.
- [CHO] 39:cholCourbeProv : dessin ramené de 900 à 560 (corps d'axe à 11 px dans une demi-carte), graduations rondes, provinces par `cidNomProvince` (41 « Hadjer Lamis » dans le rapport de situation) ; déshydratation : « Hadjer-Lamis ».
- [CHO] 10:cousp-surv : « cholera_data.json » et « chol_series.json » retirés du texte ; provinces corrigées ; écart signé. 11:cousp-sitrep : jalons en « 19 juillet 2026 ». Pyramide : « 1 homme » accordé. Pluviométrie : provinces corrigées, coefficient signé avec −.
- [PEV couverture, PRG] 11:vacc-couv, carteDomaine : étiquettes (nom court et valeur), légende en pastilles, classement des provinces à la place du panneau vide ; PRG : libellés bruts tronqués (« Nutrition_Pourcentage… », « VIH_ARV_… ») remplacés par des libellés tirés du libellé DHIS2, celui-ci affiché en note ; montants en millions de FCFA sur la carte et la série, solde négatif avec −.
- [PEV zéro-dose] grille de deux tuiles (plus d'orphelines), dénominateurs dits « provinces renseignées », sous-titre accordé, écart à 100 % signé.
- [PEV aperçu] 11:vacc-overview : mention hors bornes plus doublée dans la cible (la tuile la porte), écarts signés et accordés, « Classement immunisation » devient « Classement des provinces ».
- [PDA] 11 : domaines en liste déroulante (une seule rangée d'onglets, celle de la section) ; graphique D1 masqué quand la base réelle ne porte pas de série (il était toujours vide) ; moyennes à une décimale partout (plus de « 100 » pour 99,7) ; en-têtes du tableau en noms courts ; « 70% » devient « 70 % ».
- [SI complétude] 22:dpsis-comp : courbes en deux demi-colonnes égales (le tableau des valeurs n'est plus coupé à droite, il défile et se replie) ; contrôle du dénominateur à une décimale, écart signé ; « seuils_rag.json (comp-dhis2) » devient « seuils de complétude (bouton Seuils) » ; sous-libellé de périmètre en double supprimé ; dénominateur « sur celles renseignées » ; signalements : système et province en clair.
- [SI qualité] 22:dpsis-qual : 28 types de signalement en français, codes d'indicateur, de produit et de système remplacés par leurs libellés, provinces corrigées, mois en clair ; « Taux hors bornes » compte aussi `superieur_150` (manquait) ; « ouvrir la vue » capitalisé.
- [SI carte sanitaire] 22:dpsis-carte : légende des volumes ajoutée, source sans nom de fichier, provinces corrigées.
- [SI explorateur] 35 : nuage à graduations rondes et corps 12, noms à 11,5 ; écarts « pt »/« pts » accordés ; étiquettes de carte à une décimale.
- [INF parc froid] 22:diem-cdf : étiquettes lisibles (CSS partagée) ; « gap » traduit ; graduations rondes et corps 12 du croisement ; tuile « Alimentés en solaire » signalée quand l'effectif égale celui des appareils en bon état.
- [INF vieillissement] 22:diem-cdf-renouv : histogramme ramené à 240 de haut, « après 2040 » sur deux lignes, corps 12 ; en-tête « Répartition » visible ; « $ » devient « dollars US » ; sigles des financeurs rétablis (CCEOP, UNICEF, PNUD, RSS, MSP, COVAX, ACF, CDC Afrique, PEV et MSP).
- [EXP comparateur] 26 : libellé visible du sélecteur ; figure pleine largeur ; séries distinguées par teinte et trait (deux bleus proches et l'encre auparavant) ; libellés nationaux réduits au libellé court suivi de « · national », casse de titre ramenée ; « Quinine injectable » précisée « dosage non précisé ».
- [EXP alertes] 26, 20 : « Août 26, relevé de 4 mois » devient « Relevé d'août 2026, ancienneté 4 mois » ; « seuils_rag.json, couv-penta3 » devient « référentiel des seuils, paliers propres à l'indicateur » ; provinces corrigées ; boutons capitalisés.
- [EXP carte maladies] 26:explor-mdo : cadre 16/9 (carte à environ 0,45 d'échelle, chiffres à 6 ou 7 px) remplacé par tuiles, carte en deux tiers avec nom court et taux des provinces ayant notifié (encre sur halo), tableau complet, courbe nationale sur douze mois à graduations rondes.
- [EXP analyse approfondie] 26 : libellé visible du sélecteur d'indicateur ; mois en clair.
- [SAO] 10 : légende sous le tableau (« = », « * », « † », Score, IPI : la note de pied qui les expliquait était filtrée par `piedFactuel`) ; « Immunization League Table » et « Immunisation » traduits ; valeur négative avec −.

### Vérifiées, restent corrigées
- En-tête 500 px, tuiles et bandeau choléra, hauteur des cartes, classement Sao sans indice sous la moitié des indicateurs : inchangés par cette passe.

## Non corrigé, et pourquoi
- Signe moins dans `cidNb` (00-socle.js, hors lot) : `toLocaleString("fr-FR")` rend le trait d'union. Corrigé localement avec `cidNbTypo`/`cidNbSigne` là où un négatif est plausible dans mes vues ; la correction de fond est dans le socle (voir plus bas).
- Taille S des cartes (380 px) : les étiquettes y descendent à 8 px ; choix explicite de l'utilisateur, non modifié.
- Matrice de l'explorateur SI : en-têtes de mois « 26·01 » laissés (36 colonnes étroites).
- Vues des autres lots citées dans la revue (SIM, FON, DSR, RH, INF lecture provinciale, LOG, PEV analyse approfondie, surveillance, grille de supervision, surcouche 27) : hors de mes fichiers. Elles profitent des changements partagés (kpi, courbes, barres, `.cid-map-lbl`, fil d'Ariane, pastille jaune).
- Rendu non vu : changements de mise en page raisonnés sur le CSS et les dimensions, non contrôlés à l'écran (requête de conteneur de `.map-wrap` notamment).

## Supposé, à vérifier
- « dollars US » pour les coûts de l'outil d'inventaire OMS de la chaîne du froid : la source écrit « $ » ; devise de l'outil supposée.
- « CDC Afrique » pour « Cdc Africa », « PEV et MSP » pour « Pev/Msp » : lecture des sigles de l'inventaire.
- Libellés d'affichage PRG tirés de libellés DHIS2 tronqués à la source (marqués « libellé tronqué à la source » quand la fin manque).

## Anomalies de données signalées
- cce_inventaire.json, national.solaire = 2 517 = national.mb : effectif solaire égal à celui des appareils en bon état (91,3 % des deux côtés), signalé dans la vue.
- prog_mensuel.json, ptme : « FE testées VIH » a pour libellé DHIS2 « Proportion des femmes enceintes dépistées positives pour la syphi… » ; « Nourrissons exposés sous ARV (%) » a pour libellé « …nourrissons exposés au VIH recevant un test de con… ». Libellés courts et libellés DHIS2 divergents, le libellé DHIS2 est désormais affiché en note.
- dpml_stocks.json, produits : ess_quinine_inj « Quinine injectable » sans dosage, à côté de ess_quinine_600 « Quinine injectable 600 mg » (doublon possible).
- carte_fosa.json n_districts 199 contre cce_inventaire.json meta.n_districts 208.
- prog_mensuel.json, nutrition : taux jusqu'à 1 171,4 % (Mayo-Kebbi-Ouest), affiché hors bornes.

## À faire hors de mon lot
- 00-socle.js, `cidNb` : remplacer le trait d'union initial par « − » (`.replace(/^-(?=\d)/, "\u2212")`) ; `cidNbTypo` deviendrait alors redondant.
- index.html : rien à changer (aucune nouvelle feuille).
- Lots 23 et 25 (cartes de volumes par `cidEchelleVolume`, dont LOG > Stocks sans légende) : `cidLegendeVolume(valeurs, unite)` est disponible.
- Tous lots : `cidGraduations`, `cidPts`, `cidSourceLisible`, `cidLibIndicateur` disponibles pour les graduations, écarts et sources.

## Vérification
Banc d'essai `/tmp/passe2-socle.json` : 73 vues ouvertes (consolide.json et catalogue.json absents, comme dans l'état de référence), 0 erreur JS, 0 vue en erreur, aucun NaN, undefined ou null affiché, aucun tiret cadratin ou demi-cadratin dans le texte rendu. `node --check` passe sur tous mes fichiers. Différences de texte notables : fils d'Ariane alignés sur le menu, provinces au référentiel (plus de « Hadjer Lamis », « Barh El Gazal », « Wadi Fira »…), plus aucun nom de fichier ni code snake_case dans mes vues.
