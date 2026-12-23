# Lot transversal : 20-extension-catalogue-alertes.js, 21-apercu-ministre.js, 22-dpsis-dgpml-cdf.js, 26-explorateur.js, 35-dpsis-explorateur.js, assets/css/vues-transversal.css (nouvelle)

Vues : min-overview (définie une seule fois, dans 21), dpsis-comp, dpsis-qual, dpsis-carte, diem-cdf, diem-cdf-renouv (22), explor-comp, explor-alert, explor-rech, explor-mdo, explor-dd (26), dpsis-explo (35). dpml-dispo (23), dpml-perim (24 puis 27) et vacc-cold (10 puis 27) ne sont pas dans mes fichiers.

## Constaté et corrigé

### Calculs et données
- [calcul] 22:dpsis-comp : la carte sanitaire additionnait toutes les clés de `carte_sanitaire`, ligne `National` comprise. Elle affichait donc le double : 398 districts au lieu de 199, 166 HD au lieu de 83, 5 030 CS PEV au lieu de 2 515. Elle lit maintenant la ligne nationale, ou à défaut la somme des seules provinces.
- [calcul] 22:dpsis-comp : les « 100 % » venaient de l'arrondi `Math.round` (Bahr-el-Gazel 99,68, Mayo-Kebbi-Est 99,9). Les taux sont maintenant à une décimale via cidPct ; aucun taux de la vue ne dépasse 100 en juin 2026.
- [calcul] 22:dpsis-comp : ajout d'un tableau « Contrôle du dénominateur » (saisis / attendus, recalculés depuis `volumes`). CS 93,11 % et HD-HP 70,29 % se retrouvent sur les comptes. Le RMA global de la source (90,91 %) diffère des comptes CS + HD-HP (91,17 %, soit la valeur de `rma_global_2025`). L'écart et la raison sont affichés.
- [calcul] 22:dpsis-comp : les tuiles « Rapports saisis » affichent le taux recalculé saisis / attendus. Si la ligne nationale manque, la somme des provinces est signalée comme telle.
- [calcul] 35:dpsis-explo matrice : la colonne « Moyenne » faisait une moyenne simple de taux mensuels. Pour rma_cs et rma_hdhp, elle vaut maintenant Σ saisis / Σ attendus (Σ délai pour la promptitude) sur la fenêtre. Pour les autres systèmes, elle porte la mention « moyenne non pondérée ». Le tri ne traite plus un ND comme -1.
- [calcul] 26:explor-dd : « 667 % », « 333 % », « 556 % », « 111 % » étaient des faux positifs. textContent collait l'effectif (6) et la part (67 %) de deux cellules voisines. Les cellules sont maintenant séparées et la part passe par cidPct. Les vraies valeurs (60 %, 40 %, 10 %, 60 %, 30 %) étaient justes.
- [calcul] 26:explor-dd : les CPN 1 provinciales au-delà de 100 (Sila 195,1, Batha 121,9, Guéra 113,9, Lac 109,9, Moyen-Chari 100,2) s'affichaient sans mention. Elles portent maintenant « hors bornes », une couleur neutre, et sont comptées à part.
- [calcul] 26:explor-dd : l'écart interquartile d'un taux était donné en « % » ; il est maintenant en points. La « part du quart le plus haut » (somme de taux, sans sens) n'est plus calculée que pour les effectifs.
- [calcul] 26:explor-dd : la liste d'indicateurs excluait toutes les séries DPSIS, IDS et DGPML qui ont pourtant une ventilation provinciale. Seul le relevé DSR national (sans provinces) est exclu désormais.
- [calcul] 21:min-overview : Penta 3 à 103,6 % s'affichait « Bon » en vert, avec le message « Immunisation au niveau ». C'est maintenant « Hors bornes », en couleur neutre ; le message est retiré.
- [calcul] 21:min-overview : la complétude RMA était arrondie à l'entier (91 %) ; elle est maintenant à 90,9 %.
- [calcul] 21:min-overview : le stock d'amoxicilline était tronqué en « 1085k » ; il s'affiche maintenant 1 084 883 unités.
- [calcul] 21:min-overview : la sparkline DSR concaténait 2025-01..06 et 2026-01..06, ce qui masquait le trou de 2025-07..12. Elle porte maintenant une fenêtre de 12 mois avec les ND.
- [calcul] 22:diem-cdf : `N.fosa / 2762` était un nombre magique ; le dénominateur est maintenant Σ `provinces[].parc` (2 762, même valeur).
- [calcul] 22:diem-cdf croisé : la médiane était l'élément `floor(n/2)` ; elle est maintenant la vraie médiane (`cdfMediane`), et le calcul en double (`critiques`) est retiré.
- [calcul] 22:diem-cdf-renouv : `echu = annee <= 2026` était écrit en dur ; l'année vient maintenant de `meta.version`. Un contrôle compare Σ calendrier ≤ année et `en_retard` (153 = 153).
- [bogue] 22:diem-cdf : la légende des quintiles s'inversait pour les mesures à sens -1, si bien que la couleur « favorable » était libellée « moins favorable ». Elle suit maintenant cdfCoul.
- [bogue] 20:cidCarte, 22, 26, 35 : le nom court donnait « Logone-O. » pour les deux Logone. Il donne maintenant « Logone-Occ. » et « Logone-Or. » (nouveau `cidProvCourt`).

### Seuils et alertes
- [données] 20:CID_CIBLES et cidStatut : les seuils viennent maintenant de seuils_rag.json pour couv-penta3, couv-cpn1, comp-dhis2 et chol-letalite. Sinon, le réglage général de seuils_rag.json s'applique à une cible déclarée une seule fois (promptitude 90, mortalité maternelle 700), marquée « à valider ». La CPN 1 passe de « cible 95 » (sans source) au seuil vert 80, et la complétude RMA de 95 à 90 (comp-dhis2).
- [données] 20:cidStatut : un taux supérieur à 100 renvoie le statut « hb », jamais vert ; cidCouleur lui donne `accentClair`.
- [données] 20:cidAlertes : il y avait douze blocs ad hoc, des seuils écrits en dur (80, 90, 700, 1500, « ≥ 8 provinces ») et des niveaux fixés à la main. Le registre CID_REGLES porte maintenant pour chaque règle son seuil, sa source, sa nature et son niveau de réponse. Le niveau suit le pire statut des unités concernées. Aucune alerte ne naît d'un ND.
- [données] 26:explor-alert : « Règles évaluées : 12 » était écrit en dur ; le compte vient maintenant du registre. Un tableau des règles (seuil, source, état, nombre d'alertes) a été ajouté.
- [données] 20 et 21 : les textes « foyers Hadjer Lamis et N'Djamena », « en 2026 » et « Indicateur … sans relevé en 2026 » étaient écrits en dur ; ils sont maintenant tirés de `CHOL_P.global.provinces` et de `DPML.meta`.
- [données] 20:penta3 : le texte disait « Ennedi ouest » (capitalisation reconstruite) et ne précisait pas la période ; il utilise maintenant pevNomAffiche et `PEV.meta.periode`.
- [données] 26:explor-alert : chaque carte affiche maintenant l'âge du relevé (« relevé de 6 mois »).
- [données] 20:cidSurvPeriode : la période de surveillance était calculée de deux façons différentes, dans 20, 21 et 26 ; il n'y a plus qu'une règle.

### Valeurs inventées ou fixées à la main
- [vibe-coding] 21 : la bannière « Situation » portait des textes rédigés (« sous tension », « lecture à consolider », « réapprovisionnement à surveiller »). Elle liste maintenant les alertes rouges et orange du moteur.
- [vibe-coding] 21 : le statut de la rougeole (0 vert, < 2 jaune, sinon orange) et celui de l'amoxicilline (orange si −20 %) étaient inventés. Les deux tuiles portent maintenant « Aucun seuil défini ».
- [vibe-coding] 21 : les champs `n`, `action` et `trendDir` mal numérotés étaient du code mort ; ils sont retirés. Le commentaire « dix indicateurs » était faux (six tuiles).
- [vibe-coding] 22 : des statuts étaient posés à la main (`"green"`, `"orange"`, `"red"`, `part_hs > 5`, `> 8`), dans dpsis-carte, diem-cdf, diem-cdf-renouv et dpsis-qual (pastilles > 50). Les tuiles passent en neutre.
- [vibe-coding] 22:diem-cdf-renouv : « Médiane d'installation en 2022 » n'avait pas de source ; c'est retiré.
- [vibe-coding] 35 : les seuils de couleur et de statut KPI étaient inventés (5/15/30 points, étendue > 40 ou > 20, statut déduit en comparant des hex). Ils sont remplacés par cidStatut ; l'écart reste sans statut, et un écart négatif passe en hors bornes.
- [vibe-coding] 26:explor-mdo : « suivies par le comité technique national » n'avait pas de source ; c'est retiré. Le champ `det` jamais lu est supprimé.
- [vibe-coding] 26:explor-dd : du texte de plaidoyer (« sans ciblage explicite, la moyenne nationale progressera… ») et des pieds `cond ? "" : ""` morts sont retirés.
- [vibe-coding] 35 : les notes rédigées que piedFactuel supprimait de toute façon (code mort), dont « c'est le cas ici sur plusieurs mois » (affirmation non vérifiée), sont retirées.

### Code mort, doublons, styles
- [maintenabilité] 20 : `cidFilAlertes` (jamais appelée), `cidAlNature` et `cidAlNiveauReponse` (replis morts) sont supprimés. La classe `ck2-anim` et le collage des clics par `setTimeout` sont retirés (21).
- [maintenabilité] 22, 26, 35 : les formateurs locaux `nb`, `d1`, `d2`, `fmt`, `pc`, `f` sont remplacés par cidNb, cidPct et cidPctTexte. `cidFmtNb` délègue maintenant à cidNb.
- [maintenabilité] 20, 21, 22, 26, 35 : environ 60 couleurs en dur, ainsi que `var(--border-2)`, `var(--muted)` et `var(--ink)` dans des attributs SVG, sont remplacées par PAL, palStatut et cidCouleur. Il ne reste aucun hex dans mes fichiers.
- [vibe-coding] 21 : la barre latérale colorée (`copil-barre`), le bandeau plein rouge, l'ombre et le dégradé de la sparkline du cockpit sont retirés. Le cockpit utilise ses propres classes `tv-` (vues-transversal.css) et garde `ck2-wrap`, `ck2-hero-*`, `ck2-srcs` et `ck2-surv-carte`, lus par 06 et 07.
- [maintenabilité] Les styles en ligne répétés deviennent des classes `tv-`. Il ne reste en ligne que les couleurs et largeurs dynamiques (pastilles de légende, barres).
- [maintenabilité] 22 : `.catch(() => {})` sur `cce_inventaire.json` était muet. Un fichier absent affiche maintenant « Inventaire indisponible » au lieu d'un « chargement » sans fin.
- [maintenabilité] 22 : `kpi(…, true)` passait `inverse=true` à tort ; corrigé.

### Sécurité, accessibilité, ergonomie
- [sécurité] 22:dpsis-carte et 26:explor-rech : la saisie n'échappait que `"`, et les noms (FOSA, indicateurs, anomalies, COPIL) entraient bruts dans innerHTML. Tout passe maintenant par `cidEsc`. Test : `<img src=x onerror=…>` ne crée aucun élément.
- [sécurité] 26:explor-rech : `onclick` interpolait `c.id` sans échappement ; il passe maintenant par JSON puis cidEsc.
- [sécurité] 20:cidChips : les libellés sont échappés.
- [données] 20:cidExportCSV : chaque export commence par la mention « certaines valeurs sont simulées », et toute cellule vide, nulle ou non finie s'écrit « ND ». Les colonnes ajoutées sont l'unité (comparateur), la source (recherche), la règle et l'âge (alertes).
- [accessibilité] Les boutons ont `type="button"` et `aria-pressed`. Les champs de recherche et les sélecteurs ont un `aria-label`, les SVG `role="img"` et `aria-label`. Les tuiles du cockpit sont des `<button>`, et les lignes cliquables du tableau CDF passent par un bouton.
- [ergonomie] Les mois s'écrivent en minuscule (`cidMois` : « juin 2026 »). La mention « données simulées » est ajoutée dans l'en-tête du cockpit. La COPIL est en tableau, avec « échéance dépassée » calculée à la date du jour ; le statut du registre n'est pas modifié.

## Constaté, non corrigé (et pourquoi)
- Le cockpit annonce « 10 KPI » (libellé dans 01-referentiel.js:172) mais n'en porte que six, chacun sourcé. Je n'ajoute pas d'indicateur sans liste validée : à décider (promptitude RMA est disponible).
- Le RMA global de la source (90,91 %) et les comptes (91,17 %) divergent. J'affiche la valeur de la source, qui est l'agrégat DHIS2, et le contrôle à côté. Le dénominateur exact (hôpitaux nationaux ?) n'est pas documenté.
- La cible de promptitude (90) et la cible de mortalité maternelle hospitalière (700 pour 100 000) n'ont pas de source. Je les garde, marquées « à valider », pour ne pas retirer deux règles d'alerte.
- Trois règles (repli DSR de 15 points, létalité supérieure à 0 pour 4 maladies, repli de 20 % de l'amoxicilline) sont propres au CID. Elles sont visibles dans le tableau des règles avec la mention « seuil à valider ».
- `miniSpark` (10-vues-base.js) garde son aire teintée et son tracé `spark-runner`, et `renderBars` (12) son animation `data-w`. Ce sont des fichiers d'autres lots.
- Les faux positifs du banc sur min-overview (« 103,6 % ») et explor-dd (CPN 1 > 100) sont des taux réellement hors bornes, affichés avec la mention.

## Supposé, à vérifier
- `copil_decisions.json` : les quatre décisions (échéances août et septembre 2026, trois « en cours » ou « à lancer ») semblent illustratives ; aucun relevé de séance n'est joint.
- `seuils_rag.json` `comp-dhis2` (vert 90) vise bien la complétude RMA DPSIS. L'ancien « 95 % » de l'interface n'avait pas de source.
- `pev_data.json` `v2025` est supposé couvrir la même période (janvier à juin) que `v2026` ; le delta « sur 2025 » en dépend.
- Les montants de maintenance et d'énergie de cce_inventaire.json sont supposés en dollars US (outil OMS) ; l'unité n'est pas dans meta.

## Anomalies de données signalées (fichier JSON, clé, valeur)
- dpsis_qualite.json `carte_sanitaire.National` présente avec les provinces : la somme naïve double les effectifs (corrigé à la lecture, pas dans la source).
- dpsis_qualite.json `valeurs.2026-06.National.rma_global.comp` = 90,91, alors que les comptes CS + HD-HP donnent 91,17 (= `rma_global_2025`).
- dpsis_qualite.json `anomalies` : 136 complétudes et 24 promptitudes hors bornes (ex. Barh El Gazal ids 2026-04 = 121). Autres signalements : `denominateurs_constants` (attendus identiques sur 84 périodes, 22 641 CS), `zero_non_distinguable` et `series_globales_paralleles`, désormais affichés dans dpsis-comp.
- dpsis_qualite.json 2026-07 : promptitude = complétude partout (`promptitude_non_mesuree`), mois écarté par le plafond.
- pev_data.json `national.couvertures.Penta3.v2026` = 103,6 ; 14 provinces au-delà de 100 (Lac 121,1, Kanem 118,0). pev_mensuel_prov.json `national.couv.Penta3` va de 122 à 134 de janvier à juin 2026.
- dsr_prov.json `cpn1.2026-06` : Sila 195,1, Batha 121,9, Guéra 113,9, Lac 109,9, Moyen Chari 100,2.
- dsr_prov.json `Barh El Gazal.mort_mat_hosp` : 0 (janv., févr., juil.), puis 1 173, 1 203, 3 001, 3 551. Les zéros ressemblent à des absences de rapport, et 3 551 sert de maximum dans l'alerte.
- dsr_national.json `mort_mat_hosp` : 1 219,6, 1 688,3, 1 087,9 d'avril à juin 2026 (variation de −600 en un mois). C'est dans l'intervalle de Tukey sur 12 mois, donc non marqué « atypique ». Les séries ont un trou de 2025-07 à 2025-12.
- surveillance.json `meta.provinces_absentes` = Wadi Fira ; `grippe humaine.let` = 100,0 en 2026-06.
- dpml_stocks.json `anomalies` : 15 stocks négatifs (14 après le plafond), par exemple Mayo Kebbi Ouest `trac_amox_ad` 2026-07 = −6 378.
- copil_decisions.json : quatre échéances dépassées au 23 décembre 2026, dont trois au statut « en_cours » ou « a_lancer ».
- config_sources.json : il n'est lu par aucun fichier JS ni par index.html. C'est la configuration d'un lecteur Drive (matrice_provinces ou format_long), donc du pipeline d'ingestion, et il est inutile au site.

## À faire hors de mon lot
- index.html : ajouter `<link rel="stylesheet" href="assets/css/vues-transversal.css">` après app.css.
- 01-referentiel.js:172 : `label:"Tableau de bord 10 KPI"` → `"Tableau de bord"`, ou valider quatre indicateurs de plus.
- 03-seuils-rag.js:55, 02-donnees-demo-et-reelles.js:375, 06-navigation.js:58 et 207 : `ckAnim` n'est plus lu par 21 (classe `ck2-anim` retirée). Il faut supprimer la variable et ses affectations, ainsi que `.ck2-anim` dans app.css s'il existe.
- seuils_rag.json : ajouter `prompt-dhis2` (promptitude RMA) et `mort-mat-hosp` (sens décroissant) une fois leurs cibles validées, puis renseigner `metrique` dans `CID_CIBLES` (20). Les règles DSR repli, létalité IDS et amoxicilline attendent aussi leur entrée.
- config_sources.json : le sortir de data/ (pipeline d'ingestion) ou le documenter dans le README.
- 10-vues-base.js:miniSpark : retirer le `<polygon>` d'aire et la polyligne `spark-runner`, qui sont décoratifs.
- Autres lots : quatre changements dans mes fonctions partagées modifient leur texte. `cidMois` écrit le mois en minuscule (« juin 2026 »). `cidFmtNb` rend un entier sans décimale et un décimal à une décimale, en espace fine. `cidCarte`, par défaut, formate en `cidPctTexte(v, 1)` et colore en PAL, hors bornes neutre. `cidChips` échappe les libellés. Aucune signature n'a changé.
- 12-composants.js:piedFactuel : il supprime silencieusement les pieds de carte rédigés. Mes vues n'en passent plus, mais d'autres lots peuvent encore y compter.

## Vérification
- `node --check` réussit sur les 5 fichiers.
- Banc d'essai `node run.js /tmp/work/repo /tmp/transversal.json` : 76 vues, 0 erreur JS, 0 vue en erreur, 0 NaN, undefined ou null sur mes vues.
- Pourcentages > 100 restants sur mes vues : min-overview « 103,6 % » (Penta 3, avec mention hors bornes) et explor-dd (CPN 1 provinciales, avec mention). Ce sont de vraies valeurs. dpsis-comp et dpsis-qual ne sont plus signalés.
- Test complémentaire (jsdom, /tmp/tvtest/t.js) : 18 états hors défaut sans erreur ni ND anormal. Il couvre les 5 vues de dpsis-explo, l'écart, la matrice pondérée rma_cs, les 3 vues CDF, dpsis-carte filtrée, l'injection HTML dans les deux recherches, le classement mensuel, le filtre d'alertes et explor-dd sur DGPML et IDS.
- Différences de texte notables, d'après le banc, sur mes vues :
  - min-overview : 4 rouges, 3 orange et 3 jaunes (au lieu de 2, 4 et 3) ; Penta 3 « Hors bornes » ; complétude 90,9 %.
  - dpsis-comp : carte sanitaire 199 districts au lieu de 398.
  - explor-alert : 10 alertes au lieu de 9 (promptitude RMA à 80,3 % ; provinces de complétude sous 90 % au lieu de 80 %).
- 64 vues d'autres lots ont un texte différent de step2.json. Les autres lots travaillent en parallèle et la cause n'est pas isolable, mais une partie vient de `cidMois` et `cidFmtNb`.
