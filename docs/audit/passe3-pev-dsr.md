# Passe 3, lot PEV et DSR : assets/js/24, 25, 27, 28, 31, 32, 33, 34, vues-pev.css, vues-dsr.css

## Constaté et corrigé
- [ergonomie] 24:pevEtiqueteur : les étiquettes évitaient les autres étiquettes mais pas les cercles (Mandoul, Tandjilé, Logone-Oriental posés sur les cercles voisins). Nouvelle méthode eviter(cx, cy, r) (test exact boîte-cercle), marge de 2 unités entre boîtes, chasse portée à 7,8 unités par caractère à 12,5 px (0,62 em).
- [ergonomie] 28:vacc-deepdive, nuage : 18 noms candidats, il en reste 8 au plus : provinces sous la cible (Salamat, Ennedi-Est, Borkou, Ennedi-Ouest, Tibesti), couverture la plus haute (Lac), stock le plus bas (Hadjer-Lamis), plus gros effectif (N'Djamena), chacun seulement si la place est libre. Tous les cercles et les libellés « Cible », « 100 % », « 1 mois de stock » sont évités. Les autres noms restent dans l'infobulle ; la légende le dit.
- [ergonomie] 32:dsr-deepdive, nuage oxytocine : candidats limités aux cinq plus gros déficits et aux extrêmes de couverture et de stock, cercles évités ; 6 noms placés (N'Djamena, au cœur de l'amas, n'a pas de place : infobulle et classement du déficit). Convergence : 23 noms candidats ramenés aux provinces en recul, aux trois plus fortes progressions et aux départs extrêmes (10 placés), cercles évités. Notes de lecture mises à jour.
- [ergonomie] 34:dsr-explo, croisement : même évitement des cercles, chasse 6,6 pour 11 px.
- [ergonomie] vues-pev.css : à 900 px et moins, .sc-grid passe sur une colonne. Sans ça, une fois la largeur minimale commune retirée, le graphique de trajectoire de SIM > Simulation aurait eu environ 100 px de large à 500 px (colonne fixe de 330 px pour le panneau). Aucun SVG de mes vues ne pose width, min-width ni défilement propre (vérifié : tous en viewBox avec .pev-svg / .dsrv-svg, width 100 %, height auto).
- [ergonomie] 25:dsrCibleTexte et vues-dsr.css : pieds de tuiles DSR écrasés (« Cible / : / 95 % ») parce que .ck2-tile hérite d'overflow-wrap anywhere et que la variation, en nowrap, comprimait le repère. Espaces insécables dans le libellé et dans la valeur (« Cible : » puis « ≤ 700 /100 000 »), pied en flex-wrap, overflow-wrap normal : le repère tient sur une ligne ou passe à la ligne entre libellé et valeur, la variation passe dessous si la place manque ; variation vide masquée.
- [texte] 32:dsrTuilesCockpit : « Juin 26 » → « juin 2026 » (cidMois, espace insécable) ; 24:vacc-surv, tableau des MEV : « Juin 26 » → « Juin 2026 » (pevMoisTitre).
- [donnees] 28:vacc-scenario : « Provinces ciblées 7 » contre « 1 province ciblée ». Le curseur va de 1 au nombre de provinces sous la cible et affiche le nombre effectivement retenu (« 1 sur 1 sous la cible » pour Penta3) ; sans province sous la cible, texte explicite au lieu du curseur. Le moteur n'a pas changé (il tronquait déjà la liste).
- [donnees] 28:vacc-deepdive, « Évolution par indicateur » : sous-titre bâti sur meta.mois_max, que le chargement ramène au plafond (juin) alors que le cumul RIM, lui, va de janvier à juillet 2026 (meta.periode, note et nom du fichier source). Afficher « janvier à juin » aurait été faux : le sous-titre reprend la période déclarée par la source, et une note dit qu'elle ne suit pas la période choisie (drMoisReference, plafonnée à juin 2026), qu'elle dépasse le plafond et qu'aucun cumul arrêté au mois choisi n'existe dans le relevé.
- [donnees] 28:vacc-scenario et simu-dd : « Niveau actuel 125,5 % » sans période. Nouvelle simNiveauPeriode : quand le niveau égale au dixième la moyenne simple des six derniers mois de la série, la période est dite (« moyenne simple des taux mensuels, janvier à juin 2026 »), sinon « période non précisée par la source ». Panneau du simulateur : période et mesure (note du catalogue : doses Penta consommées rapportées au tiers). Tableaux de simu-dd : période sous chaque niveau.
- [donnees] 28:vacc-apercu : tuile « Penta3 national » sans période ni mesure ; devient « Couverture Penta3 nationale », « Janvier à juin 2026, couverture du semestre · cible 90 % · 2025 : 106,2 % ». Même chose pour la rougeole 2e dose.
- [ergonomie] 28:vacc-apercu : complétude 98,9 % affichée deux fois (ma tuile et le détail vacc-overview) ; ma tuile retirée, cinq tuiles en grille auto (.pev-kpi-5) au lieu de six colonnes.
- [donnees] 28:vacc-deepdive : axe du nuage « moyenne du semestre » contre « cumul du semestre » (rétention, équité) pour les mêmes couvertures ; les trois libellés donnent la période (« janvier à juin 2026 ») sans affirmer moyenne ni cumul, la source ne le précise pas.
- [ergonomie] 24:pevEchelleSeq : vacc-surv montrait des classes 20 à 30 et 30 à 40 pour un maximum de 22,1. Le nombre de classes suit le maximum (quatre au plus, même largeur ronde), la classe haute garde la teinte la plus foncée ; sous-titres « 3 classes de même largeur jusqu'au maximum du mois ».
- [ergonomie] 25:dsr-stock : carte sans légende des volumes ; cidLegendeVolume ajoutée.
- [ergonomie] 31:dpsis-pev-qual et 32:dpsis-dsr-qual : en-têtes collés « Cases signaléesTous indicateurs » (th.an sans marge) ; marge de 14 px, retour à la ligne permis, classes propres .pev-q-hm et .dsrv-hm.
- [texte] 31:dpsis-pev-qual : « 2 sur 3 · DPSIS et INSEED ; DLMVSE » ambigu ; devient « DPSIS et INSEED (dénominateurs), DLMVSE (saisie) ».
- [texte] 33:vacc-sup-effet : décimales mêlées (« 8,11 », « +0,40 % », « −1,19 », « +19,14 »). Deux décimales pour le Penta3 local (valeurs proches de 8, écarts de quelques dixièmes), une pour l'abandon et le score ; écart en « point(s) (% de la cible annuelle) » au lieu de « % de la cible annuelle » ; sous-titre de la matrice « Écart en points ».

## Valeurs de Penta3 national dans mes vues (aucune valeur changée)
- vacc-apercu, tuile : 103,6 %, janvier à juin 2026, couverture du semestre (pev_deepdive.json, antigenes_nat.Penta3.v2026).
- vacc-apercu, encart cidTestCible("pev:Penta3") : 122,4 %, juin 2026, doses du mois rapportées à la cible mensuelle (composant hors lot ; c'est aussi la valeur de juin de la série sim_catalogue et celle de FON).
- vacc-apercu, détail vacc-overview (11-cholera.js, hors lot) : 103,6 % et 106,2 %.
- vacc-deepdive, rétention Penta1 → Penta3 : 103,6 %, janvier à juin 2026.
- vacc-deepdive, évolution RIM : 105,6 % → 103,5 %, cumul janvier à juillet 2025 et 2026 (pev_rim.json, trajectoire).
- vacc-scenario et simu-dd : 125,5 %, moyenne simple des taux mensuels de janvier à juin 2026, doses Penta consommées rapportées au tiers sur la cohorte mensuelle (sim_catalogue.json, actuel).
- Pas de Penta3 national dans vacc-super (médianes de districts, 97,1 % et 108,2 %) ni dans vacc-sup-effet (Penta3 local simulé, % de la cible annuelle).

## Cibles posées dans mes fichiers (non harmonisées)
- 25-dsr-cadre.js, DSR_RETENUS (tuile) : mortalité maternelle hospitalière ≤ 700 /100 000 (l. 15), CPN 1 95 % (l. 17), CPN 4 65 % (l. 19), accouchements assistés 70 % (l. 22), césarienne repère 5 à 15 % (l. 24), CPoN 70 % (l. 29) ; DSR_CIBLES_HORS_REGISTRE GATPA 90 % (l. 229). Vues : dsr-apercu (tuiles, traceurs, cidTestCible acc. assistés l. 481 de 32), dsr-mat, dsr-neonat, dsr-pf, dsr-explo.
- data/dsr_deepdive.json, meta.cible_acc 80 % : dsr-deepdive (32, l. 50) ; la vue signale déjà l'écart avec les 70 % du registre (noteCible).
- data/sim_catalogue.json : vaccins 90 %, CPN 1 95 %, CPN 4 70 % (registre DSR : 65 %), accouchements assistés 80 % (registre DSR : 70 %), GATPA 90 %, partogramme 90 %, prévalence contraceptive 30 % : vacc-scenario, simu-dd.
- data/pev_deepdive.json : antigènes 90 %, complétude 100 %, promptitude 80 % : vacc-apercu, vacc-deepdive.
- data/pev_rim.json, trajectoire : complétude 100 %, promptitude 80 %, antigènes 90 %, Td2+ 95 %, abandons ≤ 10 % : vacc-deepdive (28, l. 235).
- 28, l. 11 : seuils de stock PEV_MOS_TENDU 0,5 mois et PEV_MOS_UN_MOIS 1 mois (nuage, mois de stock).

## Constaté, non corrigé (et pourquoi)
- PEV > Zéro-dose : vue vacc-zd dans 11-cholera.js, hors lot (voir plus bas).
- PEV > Aperçu, « intervalle de 107,6 à 117,2 » sans % : texte de cidTestCible, hors lot.
- Évolution RIM : la période ne peut pas suivre la période choisie, le relevé ne porte qu'un cumul unique ; c'est dit dans la carte.
- Nuages à 500 px : une fois réduits à la largeur de la carte, le texte du dessin (12,5 unités) s'affiche vers 8 px. Grossir la police à cette largeur fausserait le placement des étiquettes, calculé en unités du dessin ; non fait.
- Rendu non vu : la largeur des étiquettes reste une estimation (7,8 unités par caractère à 12,5 px gras, 6,9 à 11 px).

## Supposé, à vérifier
- sim_catalogue.json, actuel : égal à la moyenne simple des six derniers mois de la série pour les douze indicateurs dans le fichier brut. Pour les six indicateurs DSR, ces six mois vont de février à juillet 2026 ; le chargement retire juillet, la vue affiche donc « période non précisée par la source ».
- pev_deepdive.json et pev_rim.json donnent tous deux 103,6 % de Penta3 national, l'un pour janvier à juin, l'autre pour janvier à juillet 2026 ; coïncidence ou période mal décrite dans l'un des deux.

## Anomalies de données signalées
- data/pev_rim.json, meta.mois_max « 2026-07 », meta.periode « janvier à juillet 2026, cumul » : cumul au-delà du plafond, extrait le 22 juillet (mois partiel probable).
- data/sim_catalogue.json, catalogue[cpn1, cpn4, acc_qualifie, gatpa, partogramme, prev_contra].serie : mois 2026-07 présent, inclus dans actuel.
- data/sim_catalogue.json, cpn4 cible 70 et acc_qualifie cible 80, contre 65 et 70 au registre DSR (25-dsr-cadre.js).

## À faire hors de mon lot
- 11-cholera.js, VIEWS["vacc-zd"] : la colonne calcule x.val − 100 (« Écart à 100 % ») alors que le texte parle de la cible de 90 %. Garder le calcul et aligner le texte : en-tête « Écart à la couverture complète (100 %) », et sous-titre de la carte « … sous la cible d'accès de 90 %, écart mesuré à la couverture complète ».
- 12-composants.js ou 38 (cidTestCible) : ajouter « % » aux bornes de l'intervalle (« de 107,6 à 117,2 % »).
- 11-cholera.js, l. 712 à 714 : `cidCouleur` est appelée au chargement du fichier alors qu'elle est définie dans 20-extension-catalogue-alertes.js, chargé après ; le banc relève « cidCouleur is not defined » à l'initialisation (changement en cours d'un autre lot, pas de mes fichiers).

## Vérification
- `node --check` sans erreur sur les huit fichiers JS.
- Banc d'essai (`/tmp/passe3-pev-dsr.json`) : 73 vues, 0 vue en erreur ; 2 erreurs JS à l'initialisation, toutes deux « cidCouleur is not defined » (11-cholera.js, hors lot). Sur les 18 vues du lot : aucune erreur, aucun NaN, undefined ou null, aucun tiret cadratin ni demi-cadratin (code et feuilles compris).
- Pourcentages > 100 : inchangés hors graduations ; aucune valeur modifiée.
- Textes vérifiés dans le rendu : « Provinces ciblées 1 sur 1 sous la cible » ; « Niveau actuel 125,5 % … moyenne simple des taux mensuels, janvier à juin 2026 » ; tuiles DSR « national · juin 2026 » ; tableau MEV « Juin 2026 » ; note de fenêtre RIM présente ; plus aucun format « Juin 26 » dans les vues du lot.
