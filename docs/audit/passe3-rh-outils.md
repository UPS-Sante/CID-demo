# Passe 3, lot RH, infrastructures et outils : 23, 29, 30, 36, 37, 38, vues-rh-infra.css, vues-outils.css

## Constaté et corrigé
- [ergonomie] 23:rhiCarte (nouvelle), utilisée par rhCarte (36), infraCarte (30), foncCarteSVG (37), dpmlCarte et c10-traj (23) : cartes de RH, INF > Lecture provinciale, FON > Lecture provinciale, LOG > Stocks et Chantier 10. Hauteur bornée par `.rhi-carte` : largeur `max(min(100%, 384px), min(100%, 45.6vh, 431px))`, `aspect-ratio` du repère, soit 72vh et 680 px de haut au plus (606 px au moins, sauf conteneur plus étroit que 384 px), jamais plus large que le conteneur, donc pas de défilement horizontal à 500 px (conteneur de 438 px, carte de 410 px).
- [ergonomie] 23:rhiPlacer : étiquettes en HTML par-dessus le SVG, 11 px (nom) et 12 px (valeur), position en % du repère : la taille ne suit plus celle de la carte. Placement sans chevauchement calculé pour la plus petite largeur (384 px) : candidats en anneaux autour du centroïde, coût (distance, sortie de la province, recouvrement d'une autre province ou d'un autre point), 40 ordres gloutons, trait de rappel quand l'étiquette quitte son point. Nom toujours au-dessus de sa valeur (plus de « Ennedi-E. » inversé ni de N'Djamena séparé). Largeurs estimées sur une police large (DejaVu Sans) pour majorer. Contrôle par calcul et rendu hors navigateur (WeasyPrint, 384 px, valeurs de 9 caractères) : 23 étiquettes sur 23 avec leur nom, deux traits de rappel (Mayo-Kebbi-O., Tandjilé), aucun recouvrement. Coût mesuré : environ 50 ms par carte, grille de provinces calculée une fois.
- [ergonomie] 23:dpmlCarte, rhiListeCarte : LOG > Stocks, plus aucun nom masqué, et liste des 23 valeurs à côté de la carte (dessous quand la place manque), de la plus basse à la plus haute, ND en fin.
- [ergonomie] 23:dpmlEchelle, dpmlLegende : bornes de légende rondes (ex. « moins de 50 000 », « 50 000 à moins de 100 000 », « 100 000 et plus ») au lieu de 23 708…, classes de même largeur à pas entier (rhiGrad), stock nul, négatif et ND à part. La carte n'utilise plus cidEchelleVolume.
- [accessibilité] 23:rhiCarte : carte FON (contours focalisables) en `role="group"` et non `img`.
- [données] 37:FONC_MESURE, foncPeriodeMesure : chaque valeur de FON > État de fonctionnalité porte sa période et sa mesure ; Penta 3 : « 122,4 % hors bornes · juin 2026 · couverture du mois, doses rapportées à la cohorte mensuelle » (méthode de pev_mensuel_prov.json, meta.methode) ; abandon : « janvier à juin 2026 · cumul » ; relevés DIEM : « part en bon état, relevé annuel 2026 ». Valeur inchangée.
- [ergonomie] 36 : ratios d'effectif (densité, agents par structure, par zone) à une décimale partout (tableaux, titre, indicateur, infobulle, matrice) : « 16,30 » devient « 16,3 ». Corrélations laissées à deux décimales.
- [bogue] 23:rhiNb : cidNb rend désormais « −0,0 » (U+2212, changement du lot socle) ; rhiNb retire aussi ce signe (graduation « −0,0 » du corrélogramme de SIM > Tests économétriques).
- [maintenabilité] 37, 38 : `(x > 0 ? "+" : "") + rhiNb(x)` remplacé par rhiSigne (effet marginal, lecture du modèle, doubles différences, évolution sur la fenêtre) : plus de « +0,0 ».
- [ergonomie] vues-outils.css, vues-rh-infra.css : sous 640 px, textes des graphiques vo-svg (courbes foncSerieSVG partagées avec PEV, DSR, SI ; corrélogramme) et graduations du nuage RH à 18 et 19 unités (environ 9 px au lieu de 5 à 6 px) ; noms des points du nuage RH laissés à l'infobulle à cette largeur (ils figurent dans la matrice). Tous mes SVG sont en width 100 %, height auto, viewBox conservé.
- [ergonomie] vues-rh-infra.css : sous 760 px, app.css masque les barres `.rh-bar .sup-av-g` ; règle propre `.rh-bars .rh-bar` qui garde la barre (libellé sur sa ligne, barre et valeur dessous).
- [ergonomie] vues-rh-infra.css : halo des étiquettes en contour net d'un pixel (huit ombres) plus flou de 3 px, lisible sur les aplats foncés.

## Cibles et seuils posés dans mes fichiers (non harmonisés)
- FON, 37-fonctionnalite.js, FONC_REF : Penta 3 ≥ 90 % (l. 40) ; abandon Penta 1 à 3 ≤ 10 % (l. 42) ; supervision ≥ 80 % (l. 46) ; complétude surveillance IDS ≥ 90 % (l. 49) ; personnel qualifié à l'accouchement ≥ 80 % (l. 62) ; CPN1 ≥ 95 % (l. 64) ; CPN4 ≥ 65 % (l. 66) ; HD en état ≥ 80 % (l. 68) ; complétude RMA ≥ 95 % (l. 70) ; prévalence contraceptive ≥ 30 % (l. 79) ; acceptation post-partum ≥ 30 % (l. 81) ; CS en état ≥ 80 % (l. 99) ; complétude RMA des CS ≥ 95 % (l. 108). Paliers de carte par quart 25, 50, 75 % (foncCoulQuart, l. 549).
- INF, 30-infrastructures.js l. 25 : paliers de lecture 40, 55, 70 % (libellés « non normatifs »).
- RH > Allocation, 36 l. 154 : seuil de lecture 25 % de l'attendu ; RH > Statuts, 36 l. 213 : 40 % hors budget ; teintes de matrice 15, 30, 45 % (l. 220).
- SIM > Tests d'inférence, 38 l. 544 : cible par défaut 80 (modifiable) ; SIM > Tests économétriques, 38 l. 308 : seuil par défaut 80.

## Constaté, non corrigé (et pourquoi)
- INF > État du parc froid (étiquettes d'environ 7 px superposées, « 208 districts », « VF ») : vue diem-cdf définie dans 22-dpsis-dgpml-cdf.js, hors de mon lot.
- Cibles divergentes entre vues (complétude RMA 95 % en FON contre 90 % en MIN et SI ; CPN1 95 % ; accouchement 80 % contre 70 % en DSR) : non harmonisées, comme demandé ; liste ci-dessus.
- Sous 384 px de conteneur (écran de moins d'environ 446 px de large), la carte rétrécit encore et les étiquettes, en pixels fixes, peuvent se toucher au sud.
- Sous 842 px de haut d'écran, la carte garde 606 px de haut (plus de 72vh) pour la lisibilité des étiquettes ; elle reste moins haute que l'écran au-dessus de 700 px.

## Supposé, à vérifier
- Rendu non vu dans un navigateur : halo en text-shadow, `aspect-ratio` et `max()`/`min()` mêlant %, px et vh supposés pris en charge (navigateurs depuis 2021). Contrôle fait par calcul et par rendu WeasyPrint (qui ignore text-shadow).
- La supervision RIM (pev_rim.json) est libellée « taux du mois », comme dans 33 ; les numérateurs croissants de mois en mois (1 306, 1 399, 1 431 pour 2 515 attendues) pourraient traduire un cumul : à confirmer auprès de la DLMVSE.

## Anomalies de données signalées
- Aucune nouvelle.

## À faire hors de mon lot
- 11-cholera.js l. 712 et 714 : `cidCouleur("hb")` appelé au chargement alors que cidCouleur est défini dans 20 ; erreur « cidCouleur is not defined » à l'initialisation (2 erreurs du banc), qui interrompt la fin de ce script.
- 22-dpsis-dgpml-cdf.js, VIEWS["diem-cdf"] (carte l. 389 à 403) : remplacer le SVG et ses étiquettes par `rhiCarte(paths, ids.map(id => ({ id, nom: cidProvCourt(id), val })), "Carte du parc froid par province")` ; rhiCarte est défini dans 23, chargé après 22, mais n'est appelé qu'au rendu, quand tous les scripts sont chargés.
- 20-extension-catalogue-alertes.js, cidCarte (PEV, PRG, DSR) : même remplacement possible par rhiCarte pour tenir la taille des étiquettes et la hauteur.

## Vérification
- `node --check` : six fichiers sans erreur.
- Banc d'essai (`/tmp/passe3-rh-outils.json`) : 73 vues, 2 erreurs, toutes deux à l'initialisation (11-cholera.js, ci-dessus), aucune vue en erreur ; mes 23 vues sans NaN, undefined, null, tiret cadratin ni demi-cadratin.
- Contrôle DOM (jsdom) : rh-apercu, rh-repart, rh-statut, diem-prov, dpml-dispo, fonc-carte : 23 étiquettes posées sur 23, 23 noms, 2 traits de rappel ; c10-traj sans étiquette (inchangé).
- Différences de texte notables : les noms de province figurent tous sur les cartes et la liste des stocks s'ajoute (textes plus longs) ; FON > État de fonctionnalité gagne la période et la mesure de chaque valeur.
