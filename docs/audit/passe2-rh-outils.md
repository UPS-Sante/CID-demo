# Passe 2, lot RH, infrastructures et outils : 23, 29, 30, 36, 37, 38, vues-rh-infra.css, vues-outils.css

## Corrigé
- RH > toutes vues (rh-apercu à rh-service, rh-qualif, c10-moyens) : cartes de navigation complétées à huit (Qualifications et Intégrations ajoutées, ordre du menu), grille de 4 colonnes (2 sous 1100 px, 1 sous 640 px), `nav` avec `aria-current` ; les cartes figurent aussi sur rh-qualif et c10-moyens.
- RH > Personnel par service : barres de coefficient sans fond (`.rh-fam-g i.rhi-b1` n'avait aucune règle), couleur d'accent ajoutée.
- RH > Agents en formation : « (vide) » affiché « Spécialité non renseignée », « XXX » affiché « Spécialité codée « XXX » » ; 48 libellés fautifs de la source corrigés à l'affichage (Microbiolgie, Gastroentérilogie, Odontostomalogie, Otorinolaryngologie, Rhumatoloie, Réssources…), casse de phrase, note dans la vue (effectifs inchangés, nombre d'agents sans spécialité) ; la note sur les doublons ne prétend plus « non fusionnés » (le fichier n'en porte qu'un libellé).
- RH > Aperçu, Qualifications, Intégrations : DONNEES_RH et « fichier DONNEES_RH » remplacés par « base des effectifs (de la DRH) » ; « Mai 2025 » en milieu de liste mis en minuscule.
- RH > Effectifs et service : nuage à graduations rondes (`rhiGrad`), libellés de points au nom court du référentiel et omis s'ils chevauchent, police 10 à 10,5 unités (≥ 12 px à 1440 px) ; « couverture penta 3 » corrigé (minuscule sur l'initiale seule, `rhMinInit`).
- RH, INF, FON > cartes provinciales (rhCarte, infraCarte, foncCarteSVG, carte des stocks) : nouvelle aide `rhiEtiqCarte` : corps 16,5 et 17,5 unités (environ 11 à 12 px avec la carte bornée à 72vh), encre sur halo clair, nom au-dessus sinon au-dessous, omis seulement s'il chevauche (infobulle) ; vérifié par calcul de boîtes : toutes les valeurs posées, deux noms au plus omis (Tandjilé ou Mayo-Kebbi-Ouest, Logone-Occidental).
- INF > Lecture provinciale : étiquettes blanches minuscules sur rouge remplacées par les étiquettes ci-dessus, avec nom de province.
- INF > Analyse approfondie : histogramme « état selon la taille du réseau » doté de sa légende de couleurs ; source de l'inventaire chaîne du froid « analyse de gap » rendue « analyse des écarts ».
- INF > Équipements : « institut national de la statistique » avec majuscule.
- INF > Ouvrages livrés : 5 tuiles sur une rangée de 5 (au-delà de 1280 px) au lieu de 4 + 1 orpheline ; Composition : 6 tuiles en 3 + 3.
- INF et RH, fils d'Ariane alignés sur le menu (« Ouvrages livrés de 2022 à 2026 », « Composition et financement », « Intégrations à la fonction publique »).
- LOG > Stocks de fin de mois (dpml-dispo, défini dans 23) : carte refaite avec légende des cinq classes de volume, stock nul, négatif et ND ; étiquettes sans chevauchement au sud ; source sans nom de fichier ni « dépôt Drive » (`rhiSource`) ; « 22 / 22 provinces » remplacé par « 22 / 23 » avec Wadi-Fira absente (graphie du référentiel via `cidNomProvince`) ; « 1% », « 5% » des libellés produits avec espace insécable.
- FON > État de fonctionnalité : HTML du tableau des conditions vérifié (4 colonnes, pas de cellule manquante) ; la cible passe sous la valeur (colonne valeur plus étroite, plus de « / » en tête) ; état de chaque condition annoncé aux lecteurs d'écran ; « SMI.csv · DHIS2 » remplacé par « DHIS2 · relevé santé maternelle et infantile, DSR ».
- FON > toutes vues : « juin 2026 » en début de phrase capitalisé ; « 12 /31 » écrit « 12 / 31 » ; frise du suivi en mois complets.
- FON, et courbes partagées avec PEV, DSR, SI (foncSerieSVG) : graduations rondes, police 11,5 unités au lieu de 9,5, libellé de mois trop proche du dernier supprimé (plus de chevauchement en fin d'axe).
- SIM > Tests d'inférence : liste des indicateurs sur toute la largeur (plus de texte coupé), champ « Cible » étroit et de même hauteur que les listes (36 px) ; verdicts « indécis » en gris foncé au lieu de gris clair, chiffres de verdict 18 px au lieu de 22 ; dates ISO (2025-01) écrites en clair dans le texte et la liste des dates d'intervention.
- SIM > Tests économétriques : les 90 puces de variables remplacées par la liste des variables retenues (bouton de retrait) et une liste déroulante groupée par domaine pour en ajouter ; corrélogramme redessiné en 1000 unités (polices 11 à 12 px au lieu d'environ 18 px), graduations rondes symétriques ; dates de série et de rupture en clair.
- SIM et Cadre, fils d'Ariane : « Simulation de scénarios › Tests… » et « Cadre d'indicateurs › Indicateurs retenus par direction ».
- Toutes mes vues : signe moins typographique « − » (nouvelle `rhiNb`, `rhiSigne`), zéro arrondi sans signe ; tous les `cidNb` de mes fichiers passent par `rhiNb`.

## Non corrigé, et pourquoi
- INF > État du parc froid et Vieillissement (financeurs Cceop, Pnud…, unité « $ », histogramme) : vues définies dans 22, hors de mes fichiers.
- Cadre d'indicateurs : les libellés de source et de commentaire viennent de 25 ; « SMI.csv » et « câblés » n'y figurent déjà plus (autre lot).
- Libellés du catalogue transversal (« Taux de couverture CPN 1 (national) », doublons Quinine) : catalogue tenu hors de mes fichiers ; seuls « 1% » et « 5% » sont corrigés à l'affichage dans mes listes.
- Accord « 1,5 points » dans les textes de tests : l'unité est construite sans la valeur (`ecoEcartUnite`) ; changement de signature évité.
- Rendu non vu (pas de navigateur) : tailles calculées sur 1440 x 900 ; sur un écran moins haut la carte rapetisse avec 72vh et les étiquettes aussi.

## À faire hors de mon lot
- 00-socle.js, `cidNb` : rendre le signe moins en U+2212 ; `rhiNb` deviendra un simple alias.
- 20-extension-catalogue-alertes.js, `cidCarte` : étiquettes de 13 unités, soit environ 9 px avec la carte bornée à 72vh (et non 11 px comme l'annonce le commentaire de app.css), chevauchements au sud ; `rhiEtiqCarte(liste)` (23) peut être réutilisée telle quelle.
- 22-dpsis-dgpml-cdf.js : sigles des financeurs, unité « $ », vues froid.

## Vérification
- `node --check` : six fichiers sans erreur.
- Banc d'essai (`/tmp/p2-rh-3.json`) : 73 vues, 0 erreur, aucune vue en erreur ; mes 23 vues sans NaN, undefined, null ni tiret cadratin.
- Banc complémentaire sur 23 états non par défaut (filtres RH, échelons INF, modes FON, 0 et 5 variables économétriques, date d'intervention, province témoin identique, produits LOG, direction du cadre) : 0 erreur, aucune anomalie d'affichage.
