# Revue visuelle du site en ligne (24 déc. 2026, 1440 px et 500 px)

BLOQUANT
- 500 · En-tête · bascule Mois/Trimestre et sélecteur de province absents ; titre coupé ; sélecteur Juin dépasse. [CORRIGÉ par l'intégrateur]
- 1440 · FON > État de fonctionnalité · tableau des conditions écrasé, colonne source déborde. [CSS corrigé par l'intégrateur, à revérifier]
- 1440 · SIM > Simulation (vacc-scenario) · carte du graphique de trajectoire déborde à droite de l'écran.
- 1440 · LOG > Péremption (dpml-perim) · tableau par province : valeurs décalées d'une colonne vers la droite par rapport aux en-têtes.
- 1440 · SI > Complétude (dpsis-comp) · tableau des valeurs de promptitude coupé à droite (Oct, Nov, Déc invisibles).
- 1440 · DSR > Santé maternelle · tableau coupé (« No… »).

GÊNANT
- MIN > Aperçu · mini-courbes des tuiles débordent ; bandeau Choléra écrasé ; histogramme hebdomadaire vide, libellés « S24S32 » collés ; étiquettes de carte superposées. [CSS tuiles et bandeau corrigé par l'intégrateur]
- CHO > Rapport de situation et Analyse approfondie · carte des foyers de N'Djamena : étiquettes énormes, superposées, coupées au bord droit. CHO > Analyse approfondie · cartes collées au menu latéral sans marge.
- PEV > Aperçu · tuile Penta3 : « hors bornes » déborde et coupé ; libellé recouvert par la courbe.
- PEV > Analyse approfondie · nuage de points : étiquettes superposées ; « hors bornes » orange sur bleu illisible.
- PEV > Couverture vaccinale ; PRG > PNLP, Nutrition, PSLS, Soins curatifs, Recouvrement · carte d'environ 800 px sans étiquettes ni légende ; panneau de détail vide. [hauteur bornée par l'intégrateur]
- PEV > Zéro-dose · encart qui recouvre la carte ; étiquettes minuscules superposées.
- PEV > Surveillance épidémio. et vues DSR (dont néonatale) · petits graphiques en police d'environ 8 px ; graduations dupliquées « 0 0 1 1 1 » ; tableaux de valeurs mal alignés.
- PEV > PDA · libellés de domaine tronqués ; étiquettes blanches sur provinces pâles ; graphique D1 vide ; double rangée d'onglets.
- PEV > Grille de supervision · points coupés au bord droit.
- PEV (histogrammes sur 24 mois, surcouche de démonstration) · pas de libellés en X ; graduations 31/62/94 et 102 pour un pourcentage.
- DSR > Aperçu · textes de tuiles écrasés ; courbe sur « /100 000 » ; onglets placés sous les tuiles.
- DSR > Explorateur · liste des indicateurs coupée. DSR > Analyse approfondie · étiquettes superposées ; titre de l'axe Y sur une valeur. DSR > Stocks SR · texte surdimensionné ; texte d'écart écrasé.
- RH > Personnel par service · barres de coefficient sans remplissage visible. RH > Aperçu · cartes de navigation : 6 cartes sur 5 colonnes ; Qualifications et Intégrations absentes des cartes.
- INF > Lecture provinciale · carte plus haute que l'écran ; petites étiquettes blanches sur rouge. INF > État du parc froid · étiquettes blanches minuscules sur vert clair, superposées. INF > Vieillissement · histogramme très haut ; libellés X « 2040après 2040 » qui se chevauchent ; en-tête « Répartition » invisible.
- LOG > Stocks · carte sans légende des volumes ; étiquettes superposées au sud.
- SI > Complétude · polices d'axe d'environ 7 px ; « À surveiller » olive sur jaune, contraste faible. 500 : tableau du périmètre, 2 colonnes visibles.
- SI > Séries PEV · carte de chaleur sans séparation ni mois ; décomptes « Signalés » supérieurs au nombre de cellules (Kanem 129 pour 42 mois).
- SI > Carte sanitaire · étiquettes de carte illisibles.
- EXP > Carte maladies · chiffres sur la carte d'environ 7 px, sombres sur bleu foncé ; pas de nom de province. EXP > Comparateur · petit graphique centré, axes minuscules ; 3 séries en bleus proches.
- SIM > Simulation · texte KPI « Hors bornes » énorme. SIM > Tests d'inférence · texte du sélecteur coupé ; libellé « Cible » mal aligné.
- SAO > Classement · provinces pleines de ND classées en tête avec « 100,0 % Élevée ». [CORRIGÉ : indice ND si moins de la moitié des indicateurs est notée]
- Récurrent · valeurs KPI en gris qui paraissent désactivées (Ruptures, Péremption, Séries PEV et DSR, Tests).

MINEUR
- Badges de source coupés (« Juin / 26 »), grilles KPI orphelines, en-têtes de tableau alignés à gauche au-dessus de nombres alignés à droite, couleurs voisines difficiles à distinguer, histogramme sans légende (INF > Analyse approfondie), graduations aux valeurs bizarres (384 021 ; 0/5/11/16 ; 89/91/92/94/95), valeurs à 2 décimales (« 94,39 »), sous-titre en double « Centres de santé / Centres de santé », étiquettes « 100 » pour 99,7, liste d'indicateurs sans libellé (EXP > Analyse approfondie), 90 puces de variables (SIM > Tests économétriques), « * » et « IPI » non expliqués (SAO).

TEXTE ET COHÉRENCE
- Anglais visible : Delivery Unit, Gates Foundation, orgunit, gap, vs, OR, YF, IPV, « Immunization League Table », « Sao Health Challenge » ; « Immunisation ».
- Noms de fichiers et stockage interne visibles : cholera_data.json, chol_analyse.json, SMI.csv, data.csv, DONNEES_RH, seuils_rag.json (comp-dhis2), « Medicaments essentiels.csv, dépôt Drive DGPML », « ID_FOSA_DS_DPSP.csv (DPSIS), dépôt Drive ».
- Codes bruts snake_case dans SI > Qualité des données (promptitude_superieure_completude, superieur_100, cascade_cpn_incoherente, couv_acc, cpon, cpn1, gatpa, accept_pp, acc_qualifie).
- Libellés bruts tronqués et sans accents dans PRG (« Nutrition_Pourcentage… »).
- Comparateur : noms courts mêlés aux longs noms bruts suivis de « (national) », majuscules incohérentes, doublons Quinine.
- Provinces sans accents ni traits d'union (Guera, Tandjile, Ouaddai, Ennedi Est, Wadi Fira, Moyen Chari, Logone Oriental, Barh El Gazal, Chari Baguirmi, Hadjer Lamis…) : utiliser cidNomProvince(nom) du socle.
- Abréviations incohérentes : BeG, MK-O, M-Kebbi-O, Logone-O et Logone-Or, Ennedi-O.
- Tirets d'union rendus avec espaces : « Logone - Oriental », « UPS - Santé », « ci - dessous ».
- Trait d'union utilisé comme signe moins (« -21,4 ») alors que d'autres vues utilisent « − ».
- Pourcentages sans espace : « 70% », « 1% ».
- Décimales incohérentes dans un même écran.
- Nombre de provinces incohérent : « 22 / 22 provinces », « 18 sur 23 », « 19 / 21 » ; « Directions concernées 2 sur 3 » avec 4 noms ; « 8 sur 16 » contre « 23 indicateurs » ; « Provinces ciblées 7 » contre « 1 province ciblée » ; INF > parc froid : 91,3 % pour « marchent sans réserve » et pour « Alimentés en solaire ».
- Dates : « Août 26, relevé de 4 mois » pour juin 2026 (EXP > Alertes) ; formats « Juin 26 » et ISO « 2025-01 ».
- Fils d'Ariane différents du menu : « Chaîne du froid »/« État du parc froid » ; « Immunisation »/« Classement des provinces » ; « PNT »/« PNLT » ; « Système d'Information » ; « Outils transversaux › » contre « Simulation de scénarios › ».
- Accords et orthographe : « 10,5 point », « 0 indicateurs », « 1 hommes » ; Microbiolgie, Gastroentérilogie ; « câblés » ; minuscules fautives (« institut national de la statistique », « juin 2026 » après un point, « ouvrir la vue », « Borkou · ids »).
- RH > Agents en formation · valeur « (vide) » affichée.
- INF > Vieillissement : unité « $ » ambiguë ; financeurs en casse de titre (Cceop, Pnud, Rss, Cdc Africa, Msp, Pev/Msp, Unicef).
- SIM > Analyse approfondie · unité « femmes en âge de procréer » pour le partogramme et les accouchements.
