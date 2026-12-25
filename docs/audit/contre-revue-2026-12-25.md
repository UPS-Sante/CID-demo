# Contre-revue visuelle du site en ligne (25 déc. 2026, version dbed7ba, 1440 px et 500 px)

Méthode : navigation par le menu latéral, capture de chaque vue à 1440 × 900, puis passe à 500 × 900 sur dix vues (en-tête, Aperçu ministériel, Santé maternelle, Aperçu DSR, Couverture vaccinale, Analyse approfondie PEV, Simulation de scénarios, Complétude et promptitude, État de fonctionnalité, Grille de supervision). Quelques points de texte ont été vérifiés dans le code (grep sur /tmp/work/repo) plutôt qu'à l'écran ; c'est précisé dans la ligne.

## Défauts de la revue du 24 décembre

| Vue | Défaut relevé | Verdict | Constat du jour |
|---|---|---|---|
| 500 · En-tête | Bascule Mois/Trimestre et sélecteur de province absents, titre coupé, Juin dépasse | Corrigé | Tout est présent, titre entier. Reste une rangée de sélecteurs qui défile à l'horizontale, sélecteur de province coupé à droite (mineur, voir plus bas) |
| 1440 · FON > État de fonctionnalité | Tableau des conditions écrasé, colonne source déborde | Corrigé | Tableau lisible, aussi à 500 |
| 1440 · SIM > Simulation | Carte du graphique de trajectoire déborde à droite | Corrigé | Le graphique tient dans sa carte à 1440 (à 500, voir défauts nouveaux) |
| 1440 · LOG > Péremption | Valeurs décalées d'une colonne | Corrigé | Colonnes alignées |
| 1440 · SI > Complétude | Tableau de promptitude coupé (Oct à Déc invisibles) | Corrigé | Tableau complet jusqu'à Déc |
| 1440 · DSR > Santé maternelle | Tableau coupé (« No… ») | Corrigé | Tableau complet |
| MIN > Aperçu | Mini-courbes qui débordent, bandeau Choléra écrasé, histogramme vide « S24S32 », étiquettes de carte superposées | Corrigé | Tuiles, bandeau, histogramme et carte corrects à 1440 ; carte des foyers avec liste à côté au lieu d'étiquettes. À 500, histogramme décalé (défaut nouveau) |
| CHO > Rapport de situation et Analyse approfondie | Carte des foyers de N'Djamena : étiquettes énormes, superposées, coupées à droite | Partiellement corrigé | Étiquettes devenues minuscules (environ 5 px), encore groupées sur N'Djamena et Karal, « Massaguet » coupé, panneau de détail de N'Djamena coupé à droite avec défilement horizontal (« 71 ca… ») |
| CHO > Analyse approfondie | Cartes collées au menu latéral | Corrigé | Marge présente |
| PEV > Aperçu | Tuile Penta3 : « hors bornes » coupé, libellé recouvert par la courbe | Corrigé | Tuile propre |
| PEV > Analyse approfondie | Nuage : étiquettes superposées ; « hors bornes » orange sur bleu | Partiellement corrigé | Hors bornes en gris, lisible. Étiquettes toujours superposées dans l'amas (Mandoul, Tandjilé, Logone-Oriental sur les cercles) |
| PEV > Couverture vaccinale ; PRG > PNLP, Nutrition, PSLS, Soins curatifs, Recouvrement | Carte d'environ 800 px sans étiquettes ni légende, panneau vide | Partiellement corrigé | Carte d'environ 620 px avec étiquettes, légende et classement rempli. Étiquettes d'environ 7 px, superposées au sud (Logone-Occ., Logone-Or., Tandjilé). Vérifié sur PEV ; les cinq vues PRG n'ont pas été rouvertes une à une |
| PEV > Zéro-dose | Encart sur la carte, étiquettes minuscules superposées | Corrigé | Encart sous la carte, étiquettes lisibles |
| PEV > Surveillance épidémio. et vues DSR (néonatale) | Police d'environ 8 px, graduations « 0 0 1 1 1 », tableaux mal alignés | Corrigé | Polices et graduations normales, tableaux alignés |
| PEV > PDA | Libellés de domaine tronqués, étiquettes blanches sur provinces pâles, graphique D1 vide, double rangée d'onglets | Partiellement corrigé | Libellés complets, étiquettes à contour, D1 rempli. La double rangée d'onglets reste (onglets de section, boutons de page, liste Domaine) |
| PEV > Grille de supervision | Points coupés au bord droit | Corrigé | Les points à 100 % sont décalés vers la gauche, aucun n'est coupé |
| PEV (histogrammes 24 mois, surcouche) | Pas de libellés en X, graduations 31/62/94 et 102 | Corrigé | Vérifié sur LOG > Péremption : mois en X, graduations en %. Vues PEV intrants et froid non rouvertes |
| DSR > Aperçu | Textes de tuiles écrasés, courbe sur « /100 000 », onglets sous les tuiles | Partiellement corrigé | Onglets au-dessus, courbe sous la valeur. Pieds de tuiles toujours écrasés à 1440 et à 500 (« Cible / : / 95 % », « Cible : ≤ / 700 /100 / 000 », « Repère / : 5 à / 15 % ») |
| DSR > Explorateur | Liste des indicateurs coupée | Corrigé | Liste déroulante, libellé complet |
| DSR > Analyse approfondie | Étiquettes superposées, titre de l'axe Y sur une valeur | Partiellement corrigé | Titre d'axe dégagé. Étiquettes toujours superposées (Salamat, Mandoul, Guéra ; Ouaddaï, Sila) |
| DSR > Stocks SR | Texte surdimensionné, écart écrasé | Corrigé | Tailles normales |
| RH > Personnel par service | Barres de coefficient sans remplissage | Corrigé | Barres visibles |
| RH > Aperçu | 6 cartes sur 5 colonnes, Qualifications et Intégrations absentes | Corrigé | 8 cartes sur 4 colonnes, les deux pages présentes |
| INF > Lecture provinciale | Carte plus haute que l'écran, petites étiquettes blanches sur rouge | Partiellement corrigé | Étiquettes à contour lisibles. Carte d'environ 830 px, toujours plus haute que l'écran ; au sud Tandjilé et Logone-Occ. sans nom, « Ennedi-E. » avec la valeur au-dessus du nom, N'Djamena séparé de sa valeur |
| INF > État du parc froid | Étiquettes blanches minuscules sur vert clair, superposées | Partiellement corrigé | Étiquettes à contour sombre, lisibles mais d'environ 7 px et toujours superposées au sud |
| INF > Vieillissement | Histogramme très haut, « 2040après 2040 », en-tête « Répartition » invisible | Corrigé | Histogramme d'environ 300 px, « après 2040 » sur deux lignes, en-tête visible |
| LOG > Stocks | Carte sans légende des volumes, étiquettes superposées au sud | Partiellement corrigé | Légende présente. La superposition est évitée en masquant des noms (Mayo-Kebbi-O., Logone-Occ. sans étiquette) |
| SI > Complétude (1440) | Polices d'axe d'environ 7 px ; « À surveiller » olive sur jaune | Corrigé (polices) | Axes d'environ 11 px. Contraste de l'olive non mesuré |
| SI > Complétude (500) | Tableau du périmètre : 2 colonnes visibles | Toujours là | Seules Périmètre et Complétude sont visibles, le reste en défilement horizontal |
| SI > Séries PEV | Carte de chaleur sans séparation ni mois ; « Signalés » supérieurs au nombre de cellules | Corrigé | Mois et séparations d'années présents ; colonnes « Cases signalées » (42 au plus) et « Tous indicateurs » distinctes |
| SI > Carte sanitaire | Étiquettes illisibles | Corrigé | Étiquettes d'environ 8 px, lisibles |
| EXP > Carte maladies | Chiffres de 7 px sombres sur bleu, pas de nom de province | Corrigé | Noms présents, texte à contour |
| EXP > Comparateur | Petit graphique centré, axes minuscules, 3 séries en bleus proches | Partiellement corrigé | Pleine largeur, axes lisibles. Deux des trois séries restent bleu marine (l'une en tirets) |
| SIM > Simulation | KPI « Hors bornes » énorme | Corrigé | Taille normale |
| SIM > Tests d'inférence | Sélecteur coupé, « Cible » mal aligné | Corrigé | Sélecteur pleine largeur, libellé aligné |
| SAO > Classement | Provinces pleines de ND en tête avec « 100,0 % Élevée » | Partiellement corrigé | Les provinces à 3 indicateurs sur 12 passent en ND. Celles à 6 sur 12 (Logone-Oriental, Mandoul…) restent à « 100,0 % Élevée » devant Bahr-el-Gazel à 11 sur 12 |
| Récurrent | Valeurs KPI en gris qui paraissent désactivées | Corrigé | Valeurs en noir, seul ND reste en gris |
| MINEUR (groupe) | Badges coupés, grilles orphelines, en-têtes mal alignés, couleurs voisines, histogramme sans légende, graduations bizarres, 2 décimales, sous-titre en double, « 100 » pour 99,7, liste sans libellé, 90 puces, « * » et « IPI » | Partiellement corrigé | « * » et « IPI » expliqués. Restent : « Juin / 26 » coupé à 500 (DSR > Aperçu), 6 tuiles sur 4 colonnes (MIN), sous-titre en double « Hôpitaux de district et provinciaux / Hôpitaux de district et hôpitaux provinciaux » (SI > Complétude), « 16,30 » (RH). Non rouverts : INF > Analyse approfondie, EXP > Analyse approfondie, SIM > Tests économétriques |
| Texte · anglais | Delivery Unit, Gates Foundation, orgunit, gap, vs, OR, YF, IPV, League Table, Health Challenge, Immunisation | Corrigé | Plus vu à l'écran ; aucune occurrence dans le code (« Fondation Gates ») |
| Texte · noms de fichiers | cholera_data.json, SMI.csv, seuils_rag.json, dépôt Drive… | Partiellement corrigé | Le panneau Seuils affiche encore « seuils_rag.json dans le dépôt » (07-rendu-entetes.js, ligne 203). Les autres ont disparu |
| Texte · codes snake_case (SI > Qualité) | promptitude_superieure_completude, couv_acc… | Corrigé | Codes traduits en libellés (22-dpsis-dgpml-cdf.js) |
| Texte · « Nutrition_… » (PRG) | Libellés bruts sans accents | Corrigé | Libellés réécrits (11-cholera.js) |
| Texte · Comparateur | Noms bruts « (national) », casse, doublons Quinine | Corrigé | « · national », Quinine « (dosage non précisé) » |
| Texte · provinces sans accents | Guera, Tandjile, Ouaddai… | Corrigé | Accents et traits d'union partout dans les vues vues |
| Texte · abréviations | BeG, MK-O, M-Kebbi-O, Logone-O… | Corrigé | Ennedi-O., Logone-Or., Logone-Occ., Mayo-Kebbi-O., Bahr-el-G. |
| Texte · tirets d'union espacés | « Logone - Oriental », « UPS - Santé » | Toujours là à l'écran | Les chaînes sont correctes dans le code ; l'espace autour du trait d'union vient de la police et reste visible (« Hadjer - Lamis », « Mayo - Kebbi - E. ») |
| Texte · signe moins | « -21,4 » | Corrigé | « − » dans toutes les vues vues |
| Texte · pourcentages sans espace | « 70% » | Corrigé | Espace présent dans les vues vues (pas de recherche exhaustive) |
| Texte · décimales incohérentes | Dans un même écran | Partiellement corrigé | Restent « 16,30 » (RH), « 8,11 » et « +0,40 » (Grille) |
| Texte · comptes incohérents | 22/22, 18 sur 23, Directions 2 sur 3, 8 sur 16, Provinces ciblées 7 contre 1, 91,3 % en double | Partiellement corrigé | « Provinces ciblées 7 » contre « 1 province ciblée » toujours là (SIM) ; 91,3 % signalé « à vérifier à la source » |
| Texte · dates | « relevé de 4 mois », « Juin 26 », ISO « 2025-01 » | Partiellement corrigé | « relevé de 4 mois » absent du code ; « Juin 26 » reste (DSR > Aperçu, PEV > Surveillance) |
| Texte · fils d'Ariane | Différents du menu | Corrigé | Parc froid aligné sur le menu ; les autres fils vus correspondent |
| Texte · accords et orthographe | « 10,5 point », « 1 hommes », Microbiolgie, câblés… | Corrigé | Aucune occurrence dans le code |
| RH > Agents en formation | « (vide) » | Corrigé | Libellé remplacé (36-rh-capital-humain.js) |
| INF > Vieillissement | Unité « $ », financeurs en casse de titre | Corrigé | « dollars US », CCEOP, PNUD, RSS, CDC Afrique, MSP, UNICEF |
| SIM > Analyse approfondie | « femmes en âge de procréer » | Corrigé | Absent du code (vue non rouverte) |

## Défauts nouveaux ou non relevés hier

### Bloquant

Aucun.

### Gênant

- 500 · PEV > Couverture vaccinale et DSR > Santé maternelle (composant de carte commun) : la carte est plus large que l'écran et placée dans un cadre à défilement horizontal. Sans défiler, l'est du pays (Ouaddaï, Sila, Salamat) est invisible.
- 500 · PEV > Analyse approfondie : le nuage est dans le même cadre défilant. Seule la plage 0 à 70 % de couverture est visible, alors que la plupart des provinces sont entre 95 et 120 % ; « Cible » et « Salamat » coupés, titre de l'axe Y tronqué.
- 500 · SIM > Simulation : le graphique de trajectoire défile à l'horizontale ; la prévision 2026, qui est l'objet de la page, est hors champ, et le titre d'axe est coupé (« Couverture Penta 3 ( »).
- 500 · MIN > Aperçu : histogramme hebdomadaire du choléra, les barres et les libellés se décalent progressivement. La barre de S30 (37 cas) tombe sous S29, celle de S32 sous S31, et S32 n'a plus de barre.
- PEV > Couverture vaccinale : la légende fusionne « ND ou plus de 100 % (hors bornes) » dans un seul gris. En juin, 21 provinces sur 23 sont hors bornes et ne se distinguent pas d'une absence de donnée.
- Couverture Penta3 nationale de juin 2026 affichée avec trois valeurs sans période explicite : 103,6 % (MIN, cumul janvier à juin), 122,4 % (FON), 125,5 % « niveau actuel » (SIM). Même chose pour Ennedi-Ouest : 27,1 % (MIN, cumul), 58,0 % (carte du mois), 41,4 % (SIM).
- Cibles différentes selon les vues : complétude RMA à 95 % (FON) contre seuil vert 90 % (MIN, SI) ; CPN1 à 95 % (DSR) contre 80 % (MIN, qui la classe « Bon » quand la DSR la classe « À surveiller ») ; accouchements assistés à 70 % (DSR) contre 80 % (FON, PEV AA).
- PEV > PDA : les cartes « Cartographie d'intervention » et « Cartographie D1 » affichent des valeurs sans nommer l'indicateur (Kanem 49 % contre 67,3 % sur la carte provinciale), et l'agrégat D1 de 70,4 % ne correspond pas au « Score D1 » de 75,3 %.
- PEV > Analyse approfondie : « Évolution par indicateur » annonce « janvier à juillet 2026 » alors que la période choisie est juin.
- PEV > Zéro-dose : le texte parle des provinces « sous la cible 90 % » mais la colonne est « Écart à 100 % ».

### Mineur

- 500 · En-tête : rangée de sélecteurs à défilement horizontal, sélecteur de province coupé à droite, logo UPS masqué.
- MIN > Aperçu (1440) : « Cible ≤ 700 pour 100 000 » coupé entre « 100 » et « 000 » ; « 4 recommandations · 1 en retard · 4 à échéance dépassée » alors que deux sont « En cours » et une « À lancer ».
- PEV > Aperçu : KPI de complétude 98,9 affiché deux fois ; intervalle « 107,6 à 117,2 » sans %.
- PEV > Surveillance : légende de carte avec classes 20 à 30 et 30 à 40 alors que le maximum est 22,1.
- SI > Séries PEV : en-têtes collés « Cases signaléesTous indicateurs » ; « 2 sur 3 · DPSIS et INSEED ; DLMVSE » ambigu.
- SI > Complétude : ND affiché pour les mois futurs (juillet à décembre 2026) ; cible de promptitude 90 % « à valider » contre 80 % côté PEV.
- LOG > Péremption : mois manquants (octobre 2024, septembre 2025) laissés en trou sans ND. LOG > Stocks : bornes de légende peu lisibles (23 708…).
- DSR > Stocks SR : carte sans légende des volumes.
- INF > État du parc froid : « 208 districts » contre 199 sur l'Aperçu ministériel ; abréviation « VF » non expliquée.
- FON > État de fonctionnalité : Nutrition rattachée à « DLMVSE », à vérifier.
