# Passe 3, lot socle : 00 à 13, 20, 21, 22, 26, 35, 39, 99, tokens.css, app.css, vues-socle.css, vues-cholera.css, vues-transversal.css

## Constaté et corrigé
- [ergonomie] app.css body : `font-variant-numeric: tabular-nums` retiré du corps ; posé seulement sur les nombres (`td.num`, `th.num`, `td.tv-num`, `.num`, `.num-tab`, `.kpi-value`, valeurs de tuiles `-v`, cellules de `.chart-values`, graduations de `renderLineChart`) ; première colonne de `.sc-tbl` et `.ec-tbl` repassée en chiffres normaux. Hypothèse « Hadjer - Lamis » non vérifiable à l'écran (voir Supposé).
- [bogue] app.css, écran de 900 px et moins : `min-width: 760px` sur tout SVG de carte et `min-width: 600px` sur `.map-svg-wrap` imposaient le défilement horizontal (cartes PEV et DSR, nuage PEV, trajectoire SIM). Remplacés par `min-width: 0; max-width: 100%` : chaque figure se réduit à sa carte, viewBox conservé. `bornerGraphiques` (07) ne pose qu'un `max-width`, sans effet sur ce point.
- [bogue] 21 et vues-transversal.css, histogramme choléra de MIN : barres SVG en `preserveAspectRatio="none"` bornées à 375 px par `bornerGraphiques`, libellés dans une grille HTML pleine largeur, d'où le décalage progressif. Refait en une seule grille HTML : chaque barre et sa semaine partagent la colonne ; résumé des valeurs dans `aria-label`.
- [ergonomie] 20 : nouveau placement d'étiquettes `cidEtiqCarte` / `cidEtqDisposer` / `cidEtqAjuster` / `cidEtqAjusterTout` (repris de `rhiEtiqCarte`). Corps fixe à l'écran (nom 11 px, valeur 12 px) quelle que soit la largeur, recalculé après rendu (07), au zoom (09 `applyMapView`) et au redimensionnement (ResizeObserver unique, repli sur `resize` dans 99). Valeur au point, ou une ligne au-dessus ou au-dessous ; nom au-dessus ou au-dessous ; boîte ramenée dans le cadre (Massaguet) ; ce qui n'a pas de place est masqué et reste dans l'infobulle de la zone. Simulation sur la carte pays : aucune valeur masquée de 380 à 780 px ; noms masqués : aucun à 620 px, 1 à 520 px, 2 à 440 px, 5 à 380 px (tous au sud).
- [ergonomie] Étiquettes passées à `cidEtiqCarte` : `renderMap` (13), `cidCarte` (20), `vcCarteProv` (11, PEV couverture et cinq cartes PRG), carte des foyers CHO `carteCholeraChoix` (11), parc froid `diem-cdf` (22), explorateur SI (35), carte maladies EXP (26). Létalité d'un district sans cas : « ND » au lieu de « 0 ».
- [bogue] app.css `.chol-grappes` : `1fr 1fr` laissait la carte de N'Djamena élargir sa colonne (« 71 ca… » coupé, défilement) ; passé à `minmax(0, 1fr)`, `min-width: 0` sur la grappe, nombre de cas insécable, SVG `width: 100%; height: auto; max-height: 300px` au lieu de `height: 300px; width: auto`.
- [ergonomie] app.css : cartes pays (`.cid-fig-carte`, `.map-svg-wrap` taille M) bornées en largeur à `max(50vh, 300px)` : la carte tient dans la hauteur de l'écran (INF > Lecture provinciale comprise). Règle `max-height: 72vh; width: auto` au-delà de 1100 px retirée (elle ne bornait pas la boîte).
- [données] Légende ND et hors bornes : nouveau jeton `--c-hb` (`PAL.hb`, `PAL.hbPale`, liste de 00) ; `cidCouleur("hb")` le rend, `cidCouleur("na")` rend le gris clair `ndPale`. Couverture vaccinale (11) : plus de 100 % en teinte hors bornes, ND en gris clair, deux entrées « plus de 100 % : hors bornes, dénominateur à revoir » et « ND : donnée absente ». Même chose pour `renderMap` (`.rag-hb`), `tvLegendeStatut` (22), `siLegende` (35), dispersion EXP (26), cartes PRG en pourcentage (taux au-delà de 100 % sortis de l'échelle, Nutrition jusqu'à 1 171,4 %).
- [calcul] 11 PDA : le score de domaine avait deux définitions (métrique `pda-D1` pour la carte et la barre, moyenne des indicateurs pour « Score D1 »). Une seule fonction `vcPdaDomScore` (moyenne des indicateurs renseignés de la province) sert désormais au compteur, aux barres, aux cartes de province et aux deux cartes ; `renderMap` accepte `opts.valeur(id, decalage)` (13). Contrôle au banc : barre D1 et agrégat de la carte à 75,3 %. Chaque carte nomme son indicateur (« Score du domaine D1 (Gestion et financement) par province, même calcul que la barre D1 »).
- [ergonomie] 07 `cidRail` : une seule rangée ; la famille courante y est remplacée par ses pages (PEV > PDA : Synthèses, Résultats, Moyens, Conduite du programme, puis « Dispositifs dédiés » avec Vaccin antipaludique et PDA). Vaut pour toutes les sections. Le domaine PDA reste une liste.
- [ergonomie] 26 Comparateur : séries `PAL.serie1`, `PAL.vigilance`, `PAL.serie2` (tirets), `PAL.attention` (tirets), national en `PAL.serie3`.
- [calcul] 04 : indice SAO et indice vaccinal en ND sous la moitié des indicateurs notés (`SAO_PART_NOTEE = 0.5`, `saoIndiceCalculable`, seuil ramené de 0,75 à 0,5 le 25 décembre 2026) ; méthode et légende (10) mises à jour. Avec le seuil à 0,75, le classement vaccinal tombait à 9 provinces.
- [ergonomie] app.css, tableaux à 900 px et moins : `white-space: nowrap` sur tout le tableau retiré ; seules les cellules numériques restent insécables. Le tableau du périmètre (SI > Complétude) passe à la ligne et tient dans sa carte, sinon il défile dans la carte.
- [données] 22 dpsis-comp : mois postérieurs au relevé laissés vides (et non ND) dans le tableau des valeurs, avec la note « Cases vides : mois postérieurs au dernier relevé » (`couvertJusqua` ajouté à `renderLineChart`, 12) ; sous-libellé de périmètre affiché seulement s'il ajoute un mot (fin de « Hôpitaux de district et provinciaux / Hôpitaux de district et hôpitaux provinciaux »).
- [ergonomie] 20 `cidMoisC` : « Juin 26 » devient « juin 2026 » (mois abrégé à l'usage français, année sur quatre chiffres : « janv. 2026 ») ; `CID_MOIS_C` inchangé pour les en-têtes étroits des autres lots.
- [ergonomie] 21 : « pour 100 000 » insécable (fin de « 100 / 000 ») ; six tuiles en 3, 2 puis 1 colonne ; comité de pilotage : « 4 à échéance dépassée à ce jour, dont 1 marquée en retard au registre ».
- [ergonomie] app.css en-tête sous 560 px : réglages sur deux lignes (hauteur 150 px), plus de défilement ni de sélecteur coupé.
- [ergonomie] 11 zéro-dose : colonne « Écart à la cible de 90 % » calculée sur la cible (le texte parlait de la cible, la colonne de 100 %). 11 vue d'ensemble PEV : tuiles de couverture sans lecture mensuelle disent « cumul janvier à juin 2026 ».
- [ergonomie] 39 `cidTestCible` : bornes de l'intervalle avec leur unité (« 107,6 % à 117,2 % »), « intervalle de confiance à 95 % » dans les deux cas.
- [données] 22 diem-cdf : « 208 districts » suivi de l'écart avec les 199 du répertoire des formations sanitaires ; « VF » écrit « version finale ».
- [vibe-coding] 07 panneau Seuils : « les défauts institutionnels du dépôt » retiré (doublon de la note finale). app.css : règles `.cid-rail-s`, `.map-label-val` sans usage retirées ; pastilles de légende `.fn-lg i` cernées d'un filet (gris clair lisible sur blanc).

## Constaté, non corrigé (et pourquoi)
- Penta 3 national : valeurs non modifiées. Chaque affichage dit sa période et sa mesure :
  - MIN tuile (21:57-67) : 103,6 %, « RIM PEV · Cumul janvier à juin 2026 » (doses cumulées sur cible cumulée).
  - PEV > Aperçu (28, corps tiré de 11 `vacc-overview`) : 103,6 % « cumul janvier à juin 2026 » ; 122,4 % « Penta 3 · Juin 2026, doses du mois / cible mensuelle ».
  - FON > État de fonctionnalité (37) : 122,4 % « couverture mensuelle », mois non nommé (hors lot).
  - SIM > Simulation et SIM > Analyse (28) : 125,5 % « moyenne simple des taux mensuels, janvier à juin 2026 » (hors lot).
  - Alertes EXP et MIN (20 `cidAlertes`) : provinces sous 90 % en « Cumul janvier à juin 2026 ».
  - PEV > Couverture vaccinale (11) : par province, mois choisi (Ennedi-Ouest 58,0 % en juin), sans valeur nationale.
- Cibles différentes selon les vues (non harmonisées, décision métier) :
  - Complétude RMA : 90 % (seuils_rag.json `comp-dhis2.vert`, lu par 20:82, MIN 21:102, SI 22, 35) ; 95 % (37:70 `sr_comp_rma`, 37:108 `pma_comp_cs`) ; 100 % (11:677 PEV vue d'ensemble, 03:106 vue hors période) ; 90 % (01:137 PDA `d6_02`) ; 90 % (37:49 complétude IDS).
  - Promptitude : 90 % « à valider » (20:83 `prompRMA`, SI) ; 80 % (11:678, 03:107 PEV) ; 90 % (01:138 PDA `d6_03`) ; 80 % (seuils_rag.json `surv-tlohprompt`).
  - CPN 1 : 80 % (seuils_rag.json `couv-cpn1.vert`, lu par 20:81, MIN 21:87, alerte 20:464) ; 95 % (25:17, DSR) ; 95 % (37:64 `sr_cpn1`).
  - Accouchements assistés : 70 % (25:22, et seuils_rag.json `accouch.vert`) ; 80 % (seuils_rag.json `couv-acc.vert`, 37:62 `sr_acc_qual`, 38:544 `INFS.cible`, 38:308 `ECOS.seuil`).
  - Penta 1 zéro-dose : 90 % codé en dur (11:796), égal à `PEV.meta.cible_couverture`.
- Logo UPS masqué sous 1024 px : laissé, ses dimensions à 500 px ne sont pas vérifiables sans rendu.
- Cartes des autres lots (33, 34 en `.cid-map-lbl` directe ; 23, 30, 36, 37 via `rhiEtiqCarte`) : non converties, hors lot.
- Rendu non vu : placement et tailles raisonnés sur les dimensions, contrôlés par simulation du placement (jsdom, largeurs fictives), pas à l'écran.

## Supposé, à vérifier
- Trait d'union élargi par `tabular-nums` : hypothèse de la consigne, non reproductible sans rendu ; si l'espace persiste, chercher une police de repli.
- « VF » lu comme « version finale ».
- `min()` à trois arguments et `max()` imbriqué en CSS : pris en charge par les navigateurs récents, sans effet dans les anciens (la carte garde alors sa largeur de base).

## Anomalies de données signalées
- carte_fosa.json `meta.n_districts` 199 contre cce_inventaire.json `meta.n_districts` 208 : désormais dit dans la vue du parc froid.
- prog_mensuel.json nutrition : taux jusqu'à 1 171,4 %, désormais en teinte hors bornes.

## À faire hors de mon lot
- 23 `rhiEtiqCarte` (utilisée par 23, 30, 36, 37) : déléguer à `cidEtiqCarte(liste, { classe: "rhi-carte-lbl" })` et poser `data-etq="1"` sur le SVG, pour le corps fixe à l'écran et le même placement.
- 33:88 et 34:96 : remplacer les groupes `.cid-map-lbl` écrits à la main par `cidEtiqCarte`, et `data-etq="1"` sur le SVG.
- 24 : `cidMoisC(p).split(" ")[0]` donne maintenant « janv. », « févr. »… sur l'axe ; à garder ou à remplacer par `CID_MOIS_C`.
- 37 (FON) : nommer le mois de la couverture Penta 3 (« juin 2026, couverture mensuelle »).
- 25 (DSR > Stocks SR) : `cidLegendeVolume` disponible pour la légende des volumes.
- Toute carte de taux des autres lots : `PAL.hb` / `cidCouleur("hb")` pour le hors bornes, `cidCouleur("na")` (gris clair) pour le ND, libellés « plus de 100 % : hors bornes, dénominateur à revoir » et « ND : donnée absente ».

## Vérification
Banc d'essai `/tmp/passe3-socle.json` : 73 vues ouvertes (consolide.json et catalogue.json absents, comme dans la référence), 0 erreur JS, 0 vue en erreur, aucun NaN, undefined ou null, aucun tiret cadratin ou demi-cadratin dans le texte rendu ni dans mes fichiers. `node --check` passe sur tous mes fichiers. Une passe intermédiaire a montré `rhiEtiqCarte is not defined` (lot 23 en cours de modification), disparu au banc final. Différences de texte notables : classement vaccinal SAO à 9 provinces (au lieu de 17) ; PDA, scores de province et de domaine recalculés (score global 76,0 % au lieu de 74,3 %) ; légendes ND et hors bornes séparées ; rail de section sur une rangée ; « Écart à la cible de 90 % » en zéro-dose ; mois futurs vides dans SI > Complétude.
