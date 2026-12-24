# Lot dsr : assets/js/25-dsr-cadre.js, assets/js/32-dsr-analyse-qualite-apercu.js, assets/js/34-dsr-explorateur.js, assets/css/vues-dsr.css (nouvelle)

## Constaté et corrigé

- [données] 32:dsrTuile, 11:dsr-overview via 32:dsr-apercu : « 278,4 % » (tuile) et « 278,39 % » (vue d'ensemble incrustée) pour la même valeur. Source : dsr_national.json, `cpon.serie["2026-06"] = 278.39`. Vrai taux hors bornes transmis par le DHIS2, pas une erreur de calcul du code : la série passe de 60 à 65 % en 2025 à 239,5 à 283 % chaque mois de 2026, avec 1 119,86 % en avril 2026 (mois aberrant). Rupture de dénominateur au 1er janvier 2026. Désormais : une seule écriture (`cidPct`, 1 décimale), mention « hors bornes », tuile marquée « Hors bornes », sans courbe ni variation, cible remplacée par « dénominateur à reprendre ».
- [calcul] 25:dsr-mat : la barre CPoN était plafonnée en silence (`Math.min(100, …)`), ornée de « ⚠ » et colorée en vert (`pevRag(278, 60)` donne « green »). Désormais : statut neutre, valeur avec « hors bornes », note expliquant la troncature de la barre.
- [données] 32:dsr-deepdive : les valeurs 103,2 %, 112,5 % et 100,6 % viennent telles quelles de dsr_deepdive.json (`quadrant` Salamat `couv` 103.2, Ennedi Est 112.5 ; `convergence` Ennedi Est `debut` 100.4 ; `quintiles[4]` 100.6, moyenne de 94,5, 95,4, 97,4, 103,2 et 112,5). Ce sont de vrais taux hors bornes (accouchements assistés supérieurs aux naissances attendues, donc dénominateur de population trop bas), pas une erreur de calcul. Ils sont désormais tous suivis de « hors bornes », colorés en gris neutre (jamais en vert), et une note les compte.
- [calcul] 32:dsr-deepdive : la cascade écartait en silence CPN 4 (2,6 %) et CPoN 2 (419,4 %) par un filtre arbitraire 10 à 110. Désormais les quatre étapes sont affichées ; une étape hors bornes ou sous réserve de qualité est montrée sans barre, avec son motif, et sort du calcul des pertes.
- [calcul] 32:dsr-deepdive : le nuage couverture × stock plafonnait l'abscisse à 110 % (`Math.min(v, 110)`). Désormais l'axe va jusqu'à la valeur maximale, avec un repère à 100 %.
- [données] 32:dsr-deepdive : la carte « Concentration du déficit » affichait « 162 551 naissances sans personnel qualifié ». Vérifié : `deficit = naiss × (80 − couv) / 100`. C'est donc le nombre d'accouchements assistés qui manquent pour atteindre la cible de 80 %. Libellé corrigé, formule affichée.
- [calcul] 32:dsr-deepdive : « significatif » et « non significatif » étaient écrits en dur. Ils sont maintenant déduits de p (< 0,05) ; r, p, la pente et les écarts types (sd_debut, sd_fin), déjà présents dans le JSON, sont affichés.
- [calcul] 25:dsrValProv, dsrMedianeProv : chaque province était lue à son propre dernier mois, et le résultat s'affichait sous un seul mois. Exemple : TD2, « Médiane des 23 provinces · juin 2026 », alors que 2 provinces seulement déclarent en juin. Désormais tout est lu au mois commun, le plus récent où au moins la moitié des provinces déclarent (`dsrPeriodeCommune`), et l'affichage dit « Médiane non pondérée de n provinces sur 23 · mois ». TD2 se lit maintenant en janvier 2026, sur 23 provinces.
- [calcul] 25:dsr-sraj, dsr-pf : la part des moins de 19 ans comptait toute tranche manquante pour 0 (`(j.v || 0) + (a.v || 0)`) et mélangeait les mois des deux tranches (deux `cidDerniere` séparés). Désormais : même mois pour les deux tranches, et seules les provinces qui déclarent les deux entrent dans le calcul (`dsrPartJeunes`).
- [calcul] 25:dsr-stock, dsrSommeProv : les valeurs négatives entraient dans les sommes (Moyen Chari −7 412, Ouaddai −5 074), et la variation mensuelle portait sur des ensembles de provinces différents d'un mois à l'autre. Désormais les valeurs négatives sont exclues et listées, la variation est calculée sur les provinces qui déclarent les deux mois, et le nombre de provinces est affiché.
- [calcul] 25:dsr-mat : les barres « Provinces à surveiller » de la mortalité maternelle utilisaient l'échelle par défaut (max 100), si bien que toutes les barres étaient pleines. Le maximum suit maintenant les valeurs.
- [bogue] 25:dsr-mat, dsr-neonat, dsr-stock : `style: "dash"` n'est pas reconnu par `renderLineChart`, qui attend "dashed" : les séries 2025 s'affichaient en trait plein. Corrigé.
- [bogue] 34:dsr-explo (vue Croisement) : `d1(rho * 10) / 10` divisait une chaîne de caractères et affichait NaN. Remplacé par `cidNb(rho, 2)`. Le coefficient de Spearman gère aussi les ex aequo (rangs moyens).
- [bogue] 34:dsr-explo : la médiane prenait la valeur haute quand le nombre de provinces est pair (`v[floor(n/2)]`). Elle est remplacée par une vraie médiane (`dsrMediane`).
- [bogue] 34:dsr-explo : les deux Logone recevaient la même étiquette sur la carte (« Logone-O. »). L'étiquette vient maintenant de `cidProvCourt`.
- [données] 34:dsr-explo : la liste de signalements qualifiait toute anomalie de « hors bornes », valeurs négatives comprises. Le libellé suit maintenant le type, et les valeurs négatives trouvées dans les séries mais absentes de `anomalies` sont ajoutées et signalées comme telles.
- [données] 34:dsr-explo : le texte annonçait « vingt-quatre indicateurs » alors que le relevé en compte 23 (`DSRP.indicateurs`). Le nombre est désormais calculé.
- [données] 32:dpsis-dsr-qual : le titre parlait de « La moitié… », le chiffre clé affichait « 8 /23 » et l'aperçu « /16 » en dur. Les 8 indicateurs structurellement faux sont nationaux et le relevé national en compte 16 : titre et dénominateur sont désormais calculés (« 8 indicateurs nationaux DSR sur 16 »). Les textes de routage (« huit indicateurs », « Tibesti… », « TD2 et stocks ») sont tirés de `struct`, `manque_ind` et `manque_prov`. Retirés : « La saisie de terrain tient » et « Même origine qu'en vaccination », affirmations sans source.
- [données] 32:dpsis-dsr-qual : un nombre de signalements absent valait 0 (`anProv[pr] || 0`), il vaut désormais ND. La grille hors bornes est fixée à > 100 % au lieu de > 110 %.
- [données] 25:dsr-pf : « Cible 2027 : 30 % » (prévalence) et les seuils 30/15/5 du post-partum ne figurent pas au registre (`DSR_RETENUS`, `tuile.cible: null`). Ils sont retirés ; la carte passe en classes relatives (quintiles).
- [données] 25:dsr-neonat : les seuils 1/2/4, 5/10/15 et 10/20/30 étaient inventés sans source. Retirés : statut neutre, carte en quintiles.
- [données] 25:dsr-mat : la cible CPoN valait 60 dans la vue et 70 au registre, la mortalité était à 350/700/1 500 dans la vue et ≤ 700 au registre, et un même 1 088/100 000 passait en orange dans dsr-mat mais en rouge dans l'aperçu. Une seule règle désormais, `dsrStatut`, lue dans le registre (inverse : ≤ cible vert, ≤ 1,5 × cible orange, sinon rouge, comme le cockpit du Ministre). Statuts inventés retirés : TD2 et syphilis « cible 80 », complications « yellow », acceptation « green », dénombrements « green ».
- [données] 25:dsr-mat : la césarienne avait une gradation inventée (« ≥ 3 orange, sinon rouge »). Remplacée par le repère du registre, 5 à 15 % : dans le repère vert, hors repère jaune.
- [données] 25:dsr-neonat, tuiles : les décès néonatals précoces s'affichaient en « ‰ » (unité du registre) alors que le relevé national les déclare en « % ». Chaque valeur porte maintenant l'unité de sa source.
- [données] 25:DSR_RETENUS, voisin : textes chiffrés en dur et périmés (« 2 % en juin… CPN 1 à 85 % »), « Une province dépasse 100 % » (en réalité 6 provinces), et deux promesses de fonctionnement fausses (« s'afficheront d'eux-mêmes… sans nouvelle intervention », « il s'affichera dès que le champ sera renseigné ») : tout cela supposait un branchement manuel du code. Textes réécrits.
- [données] 25:zéros mensuels : 120 zéros en mortalité maternelle, 131 en décès néonatals précoces, 20 en faible poids et 20 en mortinatalité ; Chari Baguirmi est à 0 en juin 2026 pour une moyenne de 2 554/100 000. Le zéro reste affiché, mais il est coloré « zéro déclaré, à confirmer » et ne passe plus en vert.
- [données] 25, 32, 34 : les réserves de qualité (`struct` de dsr_qualite.json) apparaissent désormais sur les chiffres clés et les tuiles concernés (« Lecture réservée : numérateur vraisemblablement incomplet »).
- [données] 32:dsr-deepdive : la cible de l'analyse (80, `meta.cible_acc`) diffère de celle du registre (70) : l'écart est maintenant signalé dans la vue. 32:dsr-apercu : le test embarqué utilisait 80 alors que la tuile affichait 70 ; il utilise maintenant la cible du registre.
- [maintenabilité] 32:dsr-apercu : la vue d'ensemble `VIEWS["dsr-overview"]` était incrustée par un découpage d'HTML à l'expression régulière dans un `try {} catch (e) { return ""; }` muet, et elle dupliquait les tuiles avec d'autres cibles. Elle est remplacée par deux cartes construites sur DSRN avec les cibles du registre : traceurs comparés au même mois N−1, signalements du mois.
- [vibe-coding] 32 : code mort supprimé, soit `veille`, `insights`, `plan`, `ins`, `insDSR`, `nRouge/nOrange/nVert`, `constats`, `cascNote`, `actions`, `n80` et `susp`, `sparkline`, `serN`, `K`, `rag`, `RAGN`, `rr` (aperçu), le champ `n` des tuiles et `--rc`. `${""}` vides. Les textes morts affirmaient des faits sans source (« la mieux dotée en plateaux techniques »).
- [vibe-coding] 25 : `VIEWS["dsr-com"]` et `VIEWS["prog-tb"]` supprimées, car 27-surcouche-demo.js les redéfinit après coup (code mort). Supprimés aussi : le doublon `sommeNat` de dsr-pf, `typeof dsrMedianeProv === "function"` toujours vrai, le `setTimeout` qui posait les clics des tuiles (remplacé par `onclick`, `role="button"`, `tabindex` et la touche Entrée) et le pictogramme « ◷ ».
- [vibe-coding] 25, 32, 34 : environ 45 couleurs en dur remplacées par `PAL.*` (SVG) et `var(--c-…)` (attributs style, via `dsrVar`). Les teintes par domaine (`tuile.col`) et les aplats de zone du nuage (rose et vert) sont supprimés. Corrélations : bleu pour les valeurs positives, orange pour les négatives, sans couleur de statut.
- [vibe-coding] 25, 32, 34 : les formateurs locaux (`d1`, `nb`, `vg`, `uni`, `String(x).replace(".", ",")`, `cidFmtNb`) sont remplacés par `cidNb`, `cidPct`, `cidPctTexte` et les enveloppes `dsrFmt` / `dsrFmtTexte` (unité, ND, hors bornes).
- [vibe-coding] 25, 32, 34 : les styles en ligne répétés passent dans des classes `dsrv-*` (vues-dsr.css). Seules les largeurs et couleurs calculées restent en ligne.
- [vibe-coding] 25:dsrTableauSources : la ligne de direction était un bandeau plein (`.dsr-src tr.dsr-dir`, fond royal, texte blanc). La hiérarchie passe désormais par la typographie (`dsrv-reg`) ; le tiret cadratin de la colonne Unité est retiré.
- [vibe-coding] 25, 32, 34 : commentaires narratifs ou plaidoyers (« Vingt-quatre indicateurs vivaient répartis… », « Sans cette table, une carte colore à l'envers… ») remplacés par des commentaires courts et factuels.
- [ergonomie] 34:dsr-explo : les notes passées en pied de carte étaient filtrées par `piedFactuel` et n'apparaissaient jamais. Elles sont déplacées dans le corps, raccourcies, et l'affirmation non calculée « une seule province déplace sensiblement la valeur » est retirée.
- [ergonomie] 34:dsr-explo : la carte en dégradé rouge-vert suggérait une norme alors que les classes sont relatives. Elle passe en échelle séquentielle d'accent ; le sens de lecture est indiqué dans la légende ; ND, hors bornes et zéro déclaré ont chacun leur teinte.
- [accessibilité] 32, 34 : `role="img"` et `aria-label` ajoutés aux SVG, `scope` aux en-têtes de tableau, `aria-pressed` aux bascules de représentation, tuiles cliquables accessibles au clavier.
- [performance] 34:dsr-explo : dans la vue Matrice, `dsrBornes` était recalculé pour chaque ligne. Il est calculé une seule fois.
- [bogue] 25, 32 : les jeux DSRDD et DSRQ sont déclarés dans 25, qui se charge en premier. Les vues de 25 peuvent donc lire les réserves sans risque d'erreur TDZ. Un échec de lecture affiche « indisponible » au lieu d'un chargement sans fin ; l'aperçu se rafraîchit aussi à l'arrivée de l'analyse.

## Constaté, non corrigé (et pourquoi)

- Agrégation par numérateurs et dénominateurs impossible. Ni dsr_national.json ni dsr_prov.json ne contiennent de comptes : seulement des taux, et aucun identifiant DHIS2. Les agrégats provinciaux sont donc des médianes, annoncées comme « non pondérées ». La pondération par `quadrant.naiss` (naissances attendues) ne vaudrait que pour l'accouchement assisté du semestre ; elle n'a pas été introduite.
- Aucun identifiant DHIS2 dans les JSON de mon lot : rien à conserver ni à afficher.
- Mois aberrant CPoN national (avril 2026, 1 119,86 %) : non exclu, car toute la série 2026 est hors bornes et n'alimente aucun calcul (plus de courbe ni de variation sur la tuile).
- Les chemins de la carte de l'explorateur restent cliquables à la souris seulement ; la liste « Province » assure l'accès au clavier.
- La cible GATPA (90) n'est pas au registre ; elle est conservée dans `DSR_CIBLES_HORS_REGISTRE`, source non documentée, comme dans la vue d'ensemble.

## Supposé, à vérifier

- Cibles du registre : CPN 1 95, CPN 4 65, accouchements assistés 70, CPoN 70, mortalité ≤ 700. Aucune source dans le code ; dsr_deepdive.json retient 80 pour l'accouchement assisté. À confirmer par la DSR.
- Cascade de dsr_deepdive.json non reproductible depuis les relevés : CPN 1 86,9 contre une moyenne provinciale des cellules de 85,4 ; accouchement assisté 64,1 contre 65,4 ; CPoN 2 419,4 alors que `cpon2` provincial a une moyenne de 56,1 et un maximum de 169,2. La valeur 419,4 semble venir de la CPoN nationale de 2026 (moyenne de janvier à juin : 412,1), mélangée à une série provinciale.
- Les quintiles de dsr_deepdive.json sont des moyennes de groupes de 4, 5, 4, 5 et 5 provinces (vérifié sur `quadrant.couv`).
- Tranches d'âge des nouvelles acceptantes (« moins de 19 ans », « 20 ans et plus ») : on ne sait pas où sont comptées les femmes de 19 ans. C'est signalé dans la vue.
- Décès néonatals précoces : « % » au national, « ‰ » au provincial, pour des valeurs du même ordre. La définition est à trancher par la DSR et la DPSIS.

## Anomalies de données signalées (fichier JSON, clé, valeur)

- dsr_national.json, `indicateurs.cpon.serie` : 239,5 à 283,05 % de janvier à juillet 2026 et 1 119,86 % en 2026-04, contre 60 à 65 % en 2025. Rupture de dénominateur.
- dsr_national.json, `indicateurs.couv_acc.serie` : 144,9 à 166,6 % puis 1 093,75 à 1 427,63 % à partir de 2026-02. Facteur 6,5 d'un mois à l'autre.
- dsr_national.json, `indicateurs.cpn4.serie` : 1,99 à 2,99 % pour une CPN 1 de 69 à 98 % (cascade incohérente, signalée dans `anomalies`).
- dsr_prov.json, `anomalies` : la liste omet 10 valeurs négatives de `faible_poids` (N'Djamena 2025-07 −3,6, Salamat 2025-03 −1,9, N'Djamena 2026-05 −0,8, etc.) que dsr_qualite.json relève bien.
- dsr_prov.json, `accept_pp` : maximum de 4 144,4 % ; dépassements de 100 % dans 6 provinces (Barh El Gazal, Batha, Mandoul, Mayo Kebbi Est, Sila, Wadi Fira).
- dsr_prov.json, `mort_mat_hosp` : maximum de 42 442/100 000 et 120 zéros mensuels, dont Chari Baguirmi et Sila en 2026-06.
- dsr_prov.json, `td2` : 23 provinces jusqu'en 2026-01, puis 11, 2, 1, 3, 2 et 2.
- dsr_prov.json, stocks négatifs : Tandjile `stock_oxytocine` 2026-07 −29 359, Moyen Chari 2025-10 −7 412, Ouaddai 2025-07 −5 074, Borkou `stock_implant` 2026-02 −28.
- dsr_prov.json, `acc_qualifie` : 56 valeurs au-dessus de 100 % (Ennedi Est jusqu'à 126,8, Salamat, Wadi Fira, Guera, Tandjile) ; `cpn1` : 119 valeurs au-dessus de 100 % (maximum 195,1).
- dsr_deepdive.json, `quadrant[].cpn1` : 8 provinces au-dessus de 100 % entrent dans la régression `retention`, et `quadrant[].mort` vaut 0,0 pour Borkou et Tibesti.

## À faire hors de mon lot

- index.html : ajouter `<link rel="stylesheet" href="assets/css/vues-dsr.css">` après app.css.
- 11-cholera.js, `VIEWS["dsr-overview"]` : elle n'est plus incrustée dans dsr-apercu, mais les alertes y mènent encore (20-extension-catalogue-alertes.js:243 et 254, 22-dpsis-dgpml-cdf.js:112). Ses cibles divergent du registre : CPoN 60 (registre 70), prévalence 30, césarienne 5, faible poids 10, partogramme 80 (non retenues au registre). Deux options : faire pointer les alertes vers "dsr-apercu" et supprimer la vue, ou lire les cibles via `dsrRepere(code)` et `dsrCibleTexte(code, u)`.
- 12-composants.js, `kpi()` : quand `val == null`, la fonction force `trend` à un tiret cadratin ou à « ND », d'où un « ND » répété sous chaque indicateur en attente. Laisser `trend` vide dans ce cas.
- 39-tests-embarques-cholera-courbes.js, `cidTestClassement("dsr:acc_qualifie")` : le « Podium fragile » classe Salamat et Ennedi-Est, deux provinces hors bornes, en tête. Exclure ou signaler les moyennes supérieures à 100 %. `cidTestCible` : ramener le garde-fou de `m > 110` à `m > 100`.
- 21-apercu-ministre.js, `kDSR(…, 95 …)` et `kDSR(…, 700, true …)` : cibles recopiées en dur. Les lire via `dsrRepere(code).cible`.
- 37-fonctionnalite.js:~91 : `cible: 30` pour `pf_prev` et `pf_accept_pp`, et « cible ≥ 80 % » pour le personnel qualifié. Ces cibles sont absentes du registre (qui porte 70) : les aligner.
- 07-rendu-entetes.js:66 : le titre anglais de dpsis-dsr-qual (« Half the reproductive health indicators… ») est fixe, alors que le titre français est désormais calculé.
- 01-referentiel.js:217-225 : statuts de menu fixés à la main (« red », « orange ») pour les vues DSR.
- app.css:3086 : `.dsr-src tr.dsr-dir td` (bandeau royal) reste utilisé par d'autres modules (26, 35…). Mes vues ne l'emploient plus.
- 12-composants.js, `renderLineChart` : le tableau de valeurs reprend la donnée brute. Mes séries sont désormais arrondies en entrée ; les autres modules ne le sont pas.

## Vérification

- `node --check` : sans erreur sur 25, 32 et 34.
- Banc d'essai `node run.js /tmp/work/repo /tmp/dsr.json` : 76 vues, 0 erreur JS, 0 vue en erreur, aucun NaN, undefined ou null sur mes vues (dsr-apercu, dsr-explo, dsr-deepdive, dsr-mat, dsr-neonat, dsr-sraj, dsr-pf, dsr-stock, dpsis-dsr-qual, cadre-suivi ; dsr-com et prog-tb viennent de 27).
- Pourcentages supérieurs à 100 restant dans mes vues : tous suivis de « hors bornes ». Exemples : CPoN 278,4 %, couverture effective 1 299,3 %, Ennedi Est 111,4 % et 112,5 %, quintile 5 100,6 %, CPoN 2 419,4 %. « CPN 185,3 % » est une simple juxtaposition de texte (« CPN 1 » suivi de « 85,3 % »).
- Script complémentaire (/tmp/dsrtest/t.js) : 14 états interactifs sans erreur (cartes mat et neonat sur chaque indicateur, trois produits de stock, cinq représentations de l'explorateur, td2, stocks).
- Différences de texte notables : « Médiane … de 23 provinces · juin 2026 » pour TD2 devient « janvier 2026 » ; dsr-apercu perd le bloc incrusté de la vue d'ensemble (CPN 1 mensuelle, tuiles en double) et gagne les cartes traceurs et signalements ; le titre de dpsis-dsr-qual devient « 8 indicateurs nationaux DSR sur 16 ne sont pas pilotables en l'état ».
