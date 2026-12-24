# Lot rh-infra : 23-chantier10.js, 29-rh-qualifications.js, 30-infrastructures.js, 36-rh-capital-humain.js, assets/css/vues-rh-infra.css (nouvelle)

Vues traitées : rh-apercu, rh-repart, rh-statut, rh-qualif, rh-form, rh-metier, rh-service, c10-moyens, c10-traj, c10-compo, diem-apercu, diem-dd, diem-prov, diem-fonct, diem-equip, et dpml-dispo (définie dans 23-chantier10.js). diem-cdf et diem-cdf-renouv sont définies dans 22-dpsis-dgpml-cdf.js, hors de mon lot : non modifiées.

## Constaté et corrigé

### Pourcentages supérieurs à 100 relevés par le banc
- [données] 36:rh-apercu : « 998,2 % », « 699,3 % », « 341,47100 % », « 764,1660 % » sont des artefacts de concaténation du banc (textContent colle les cellules : « 1,9 » par zone + « 98,2 % » sur budget de l'État ; « 1,47 » + « 100 % » pour Bahr-el-Gazel ; « 4,16 » + « 60 % »). Aucune valeur réelle ne dépasse 100. Unité portée dans l'en-tête (« Sur budget de l'État (%) »), cellules en nombre seul.
- [calcul] 36:rh-repart : « 356,2 % », « 439,6 % » sont aussi des concaténations (« +35 » + « 6,2 % »). Mais la colonne « Écart relatif » dépassait réellement 100 (Tibesti +122 agents pour 21 attendus, soit +570 %) : ce n'est pas un taux. Remplacée par « Effectif rapporté à l'attendu » en « 6,65 fois », avec note qui le dit.
- [données] 36:rh-metier et rh-service : vrais taux > 100 (Penta 3 dans 13 provinces jusqu'à 121,8 % ; accouchements assistés Ennedi-Est 111,7 % ; délivrance dirigée Batha, Moyen-Chari, Tandjilé). Avant : nombres nus sans mention. Après : cidPct / cidPctTexte (mention « hors bornes »), note comptant les provinces au-dessus de 100 % et rappelant que les coefficients sont calculés sur ces valeurs telles quelles.

### Chiffres codés en dur ou faux
- [données] 23:c10-traj : titre « 172 ouvrages », « sur 172 à horizon 2026 » et maxima de barres 118/21/15/18 en dur : tout lu dans chantier10.json (meta.total, trajectoire).
- [données] 23:c10-traj : notes annuelles de trajectoire affichées (« Plus une seule province sans ouvrage », « Le rythme double », « là où il manquait tout ») : non sourcées et la première est fausse (presence couvre 22 provinces sur 23, Ennedi-Ouest absent). Retirées ; la carte nomme la province sans ouvrage ; contrôle croisé avec meta.n_provinces_servies.
- [données] 23:c10-compo : titre de carte « 1,28 million de Tchadiens » en dur : remplacé par portee.population formatée.
- [données] 23:c10-compo : tableau « Parc froid : présentation et inventaire » avec « 2 750 », « 91 % », « 81 %, soit 1 783 sur 2 204 », « 2762 », « Sept appareils d'écart », « Concordant. » en dur, sans source dans les JSON : supprimé (le rapprochement DIEM et inventaire reste dans diem-dd, calculé).
- [données] 23:c10-moyens : « 10 870 agents (présentation) » en dur : remplacé par RH.meta.effectif_total, étiqueté « Fichier DONNEES_RH », à côté du total DRHFP 2026.
- [données] 29:rh-qualif : « 1 573 » non classés en dur : lu dans hors_province (« Non classé »).
- [données] 29:rh-qualif : KPI « Soins infirmiers et obstétricaux » supposait F[0] ; « Santé publique » cherché par préfixe (plantage si absent). Familles triées, première famille nommée depuis la donnée.
- [données] 36:rh-form : « Une agente pour quatre agents » alors que la part est 19,8 % (une sur cinq) : remplacé par « 223 femmes sur 1 126 agents » calculé.
- [données] 36:rh-service : « Aucun des quinze croisements ne fait apparaître de relation positive » faux (r = +0,062 par structure × supervision ; rho = +0,022 densité × accouchements). Phrase recalculée (nombre de coefficients positifs, le plus élevé).
- [données] 36:rh-service : « vingt-trois », « trois mesures », « cinq indicateurs », « quinze » en dur : calculés.
- [données] 36:rh-apercu : « Un tiers de l'effectif ne relève pas du budget » : remplacé par la part calculée sur les comptes (33,7 %).
- [données] 23:dpml-dispo : « / 22 », « Wadi Fira », « quatre traceurs », borne « 2026-01 » en dur : lus dans dpml_stocks.json (provinces_absentes, groupe, stocks_mois_min).
- [données] 30:diem-dd : « vingt-trois », « dont un doublon », « Trois écarts relevés » en dur : calculés depuis meta.anomalies et meta.croisement.
- [données] 30:diemRecoupement : « Relevé 2024, version arrêtée au 26 mars 2026 » et « Deux ans séparent » en dur : CCE.meta.version affiché.

### Calculs
- [calcul] 36:rh-statut : agents hors budget recalculés depuis part_etat arrondi (p.total × (100 − part_etat) / 100) : désormais somme des comptes contr_part + contr_coges (3 374).
- [calcul] 36:rh-apercu : médiane prise à l'indice floor(n/2) sans traiter n pair : rhMediane. Tris qui traitaient ND comme 0 (`a.dens || 0`) : rhTri place les ND en fin.
- [calcul] 30:diem-dd : corrélation de Spearman calculée par rangs sans ex aequo (formule 1 − 6Σd²) et jamais affichée : rangs moyens + Pearson sur rangs, valeur affichée (0,24). Coefficient phi calculé mais jamais affiché : affiché. Parts des groupes de réseau : pondérées par les comptes (inchangé, vérifié).
- [calcul] 30:diem-dd : `AN2.doublon = …` écrivait dans l'objet JSON partagé (INFRA.meta.anomalies) : supprimé, lecture seule ; garde si cs_nommes absent (NaN possible avant).
- [calcul] 30:diem-fonct : « 126 hôpitaux en mauvais état, ce qui donne une borne haute au nombre d'hôpitaux pleinement fonctionnels » : raisonnement faux (la borne viendrait des 73 en bon état, et encore par hypothèse). Retiré.
- [calcul] 29:rh-qualif : la province non appariée (Barh El Gazel) était filtrée sans le dire : ligne affichée en ND, note qui donne l'effectif DONNEES_RH (150) quand il est chargé. Médiane de l'écart relatif recalculée sur les lignes (voir anomalies).
- [calcul] 36:rh-service : `cur` non gardé (plantage si la combinaison manque) ; axes du nuage sans garde sur liste vide : gardes ajoutées.

### Seuils, normes et statuts posés à la main
- [vibe-coding] 30:diem-equip : règles de dimensionnement déjà décrites comme non normatives dans le code, mais l'interface ne le disait qu'à moitié (« c'est pourquoi la règle est affichée… plutôt que fixée dans le code »). Désormais : « hypothèse de calcul à arrêter avec la DIEM, non une norme nationale » dans le sous-titre, le KPI et la note.
- [vibe-coding] 30 : paliers 25/40/55/70 de la carte et 40/55/70 des pastilles incohérents (une province 60 % : vert clair sur la carte, jaune en pastille). Une seule échelle INFRA_PALIERS (40/55/70) libellée « paliers de lecture du tableau de bord, non normatifs ».
- [vibe-coding] 36 : couleurs RAG sur des quintiles de distribution (dernier quintile de densité en rouge, écart positif en vert, part de femmes < 15 % en rouge, coefficients positifs en vert) alors qu'aucune norme ne fonde ces jugements : échelle séquentielle d'accent (RHI_SEQ), teintes neutres, KPI sans statut.
- [vibe-coding] 36, 29, 23, 30 : KPI à statut fixé à la main (« red », « orange » sans règle) : neutres, sauf ceux de l'état du bâti rattachés à INFRA_PALIERS.
- [vibe-coding] 36:rh-repart, rh-statut : seuils de lecture 25 % et 40 % conservés mais affichés comme « retenus par le tableau de bord, non normatifs ».

### Code mort, doublons, styles
- [vibe-coding] Formateurs locaux supprimés : rhD1, rhD2, rhN, nb et d1 (×6 dans 30), c10Nb, c10D1, nb/d1 de 29 : remplacés par cidNb, cidPct, cidPctTexte ; rhiSigne pour les signes.
- [vibe-coding] Couleurs en dur supprimées (≈ 30 teintes : RH_PAL, RHQ_PAL, C10_COUL, INFRA_PAL, rgba(…) des matrices, #1F3864, #B4913C, #6E7073, #DEE0E3, #E8C9A0…) : PAL, palStatut, classes rhi-* sur var(--c-…). INFRA_PAL conservé (lu par 22-dpsis-dgpml-cdf.js) mais construit depuis PAL.
- [vibe-coding] Styles en ligne récurrents (text-align, background de ligne sélectionnée, paint-order des étiquettes, margin-top, tailles de police SVG) : classes dans vues-rh-infra.css ; seules restent les largeurs de barre calculées.
- [vibe-coding] Pieds de carte rédigés passés à card() : piedFactuel() (12-composants.js) les filtre, ils n'étaient jamais affichés (diem-apercu, diem-dd ×4, diem-equip, diem-fonct, c10-moyens). Code mort retiré ; les faits utiles passent dans le corps (rhi-note).
- [vibe-coding] aiBox() rend '' : appels morts retirés (29 « Ce que le relevé ne permet pas », 23 « Un poste hors décompte »). Le contenu factuel est rendu (meta.note, hors_decompte.note).
- [vibe-coding] Variables mortes : haut (diem-apercu), cohMoy (diem-dd), N (diemRecoupement), nActe/tiers/acteHaut (rh-metier), sans (c10-traj), champ hausse_2025 non lu (recalculé), INFRA_NIV.k, RH_ETAPES.n.
- [vibe-coding] Branches spéculatives lisant des champs absents de infra_sante.json (INFRA.equipements, INFRA.fonctionnalite) et `kpi(…, dispo ? null : null, …)` : supprimées ; les colonnes de disponibilité restent en ND.
- [vibe-coding] `.catch(() => {})` muets ×4 : cidJSON ne rejette jamais ; état « indisponible » explicite quand le fichier rend null (rhiAttente).
- [vibe-coding] Registre « présentation » de Chantier 10 (fond crème, chiffres de 88 px, ocre/navy/vert par type d'ouvrage, en-tête « République du Tchad… Chantier 10 », curseur d'année) : remplacé par kpi-grid, tableau annuel cumulé, barres d'accent, carte de présence. Classes .c10-* plus utilisées.
- [vibe-coding] Commentaires narratifs ou plaidoyers (« le cumul se lit en avancant… », « un hopital debout… », « c'est le sens de l'ecart qui compte… ») : remplacés par des commentaires courts et factuels.
- [vibe-coding] Textes affichés interprétatifs non sourcés retirés : « la chaîne de soins ne vaut que par son maillon le plus faible », « le problème est provincial, il tient à la maintenance et au financement », « le déficit s'y cumule », « Aucune masse critique n'y est constituée », « L'État a, dans le même temps, recruté et titularisé ceux qui y soignent ». Remplacés par des constats chiffrés.
- [vibe-coding] Tirets cadratins (U+2014) passés en tendance de KPI et en cellule HP de diem-dd : remplacés par "" et « 0 ».
- [ergonomie] 30, 29 : noms de province du JSON sans accents (« Tandjile », « Ouaddai », « Barh El Gazal ») : cidProvNom(id).
- [ergonomie] 36:rhCarte : « Logone-O. » pour les deux Logone : rhNomCourt (Logone-Occ., Logone-Or.).
- [ergonomie] 36:rh-service : sous-titre « la capitale distinguée » alors que le point distingué est la province la plus influente : corrigé. « Écart de Welch » renommé « t de Welch ».
- [ergonomie] 29:rh-qualif : ruban SVG cliquable (onclick sur <g>, non accessible au clavier) : barres + filtre par chips.
- [ergonomie] 23:dpml-dispo : losange « ◆ » devant les traceurs : mention « (traceur) ».
- [accessibilité] Cartes et nuage SVG : role="img" et aria-label ; en-tête de colonne vide de jauge : aria-label.

## Constaté, non corrigé (et pourquoi)
- Les autres pourcentages > 100 que le banc signale encore dans rh-metier et rh-service (« 301,1 % », « 880,3 % », « 142,0 % ») sont des concaténations (« 16,30 » + « 1,1 % ») ; les vrais dépassements portent « hors bornes ». Garder l'unité dans la cellule est nécessaire pour la mention.
- 36 : la population provinciale est déduite (cohorte des moins d'un an / 4,42 %) : affichée en note, non remplacée.
- 30:diem-equip : la règle « une pour 50 000 habitants » reste ND alors que rh_donnees.json porte une population déduite ; je ne l'ai pas branchée (dénominateur sans valeur de recensement, choix à faire par le responsable).
- 30 : groupes de « huit provinces » et seuils ±25 % / 40 % gardés, explicités comme choix de lecture.

## Supposé, à vérifier
- trajectoire de chantier10.json lue comme un cumul (libellé d'origine « cumul des ouvrages livrés » ; les sommes par catégorie tombent sur le total chaque année).
- Catégorie « Plateaux techniques » (18 en 2026) = centrales d'oxygène 9 + laboratoires 3 + plateaux d'urgence 6 de la composition : concordant, non affirmé dans l'interface.
- diem-equip, « Source pressentie » : DIEM pour les équipements et la fonctionnalité, « institut national de la statistique » pour la population. L'ancien code citait « INSEED, via la DPSIS » et « DIEM et DOSS » sans source ; retiré.
- diemRecoupement : 1 980 formations dotées pour 2 762 structures DIEM (71,7 %) n'implique pas que les premières soient incluses dans les secondes ; libellé en « rapport des deux comptes ».
- cpn4 (rh_donnees.json) entre 0,3 % et 5,5 % : ordre de grandeur peu plausible pour une couverture CPN4, unité ou dénominateur à vérifier.

## Anomalies de données signalées (fichier JSON, clé, valeur)
- chantier10.json, trajectoire[2026].note : « Plus une seule province sans ouvrage » contredit presence (22 provinces, Ennedi-Ouest absent) et meta.n_provinces_servies = 22.
- chantier10.json, trajectoire[].note : affirmations non sourcées (« le rythme double », provinces citées pour 2022). Non affichées.
- rh_drhfp.json, recoupement.provinces[BAR].donnees_rh = null alors que rh_donnees.json porte BAR total = 150 (appariement manqué, probablement sur « Barh El Gazel » / « Bahr-el-Gazel ») ; n_apparies = 22, total_donnees_rh = 9 745 au lieu de 9 895.
- rh_drhfp.json, recoupement.ecart_median = 26,1 : la médiane des 22 |ecart_pct| vaut 25,85 (moyenne des 11e et 12e valeurs 25,6 et 26,1) ; le fichier a pris la 12e. La vue affiche la valeur recalculée.
- rh_donnees.json, provinces[].penta3 > 100 dans 13 provinces (max LAC 121,8) ; acc_qual EES 111,7 ; gatpa BAT 102,0, MCH 100,7, TAN 104,2 : dénominateurs à revoir.
- rh_donnees.json, anomalies : libellés doubles « Pediatrie » / « Pédiatrie », « Santé de Réproduction » / « Santé de reproduction » (affichés dans rh-form).
- infra_sante.json, meta.anomalies : doublon d'Ounianga Kebbir (3 CS comptés deux fois), 12 CS de moins dans les listes nominatives que dans les comptes (affichés dans diem-dd).
- dpml_stocks.json, meta.stocks_mois_min = "2026-01" alors que stocks porte 2025-01 à 2025-12 (la courbe 2025 de dpml-dispo s'affiche ; le contrôle de période l'ignore).

## À faire hors de mon lot
- index.html : ajouter `<link rel="stylesheet" href="assets/css/vues-rh-infra.css">` après app.css.
- 12-composants.js, kpi() : quand val est null, `trend` reçoit un tiret cadratin (U+2014) qui s'affiche (visible dans rh-metier, diem-equip, diem-fonct, c10, dpml). Remplacer par `trend = ""`.
- app.css lignes 4386 à 4510 environ : bloc « CHANTIER 10 · RENDU DE LA PRESENTATION » (.c10, .c10-*, y compris les @media) plus utilisé par aucun module : à supprimer.
- app.css : `.sup-av-g` et `.rh-fam-g` ont `background:#EDEFF2` en dur : passer à `var(--c-trait-leger)`.
- 20-extension-catalogue-alertes.js, cidCarte : même abréviation fautive « Logone-O. » pour les deux Logone (regex `$1-$2.`) ; reprendre la logique de rhNomCourt (36).
- 20-extension-catalogue-alertes.js, MOIS_NOMS : mois en majuscule initiale en milieu de phrase (« Relevé de Juin 2026 ») : minuscules en français.
- 22-dpsis-dgpml-cdf.js (diem-cdf, diem-cdf-renouv) : lit INFRA_PAL (défini dans 30) ; je l'ai gardé à cinq classes mais construit depuis PAL. cdfCoul garde `"#C6C8CB"` en dur pour ND (PAL.ndPale). Le lot propriétaire peut préférer une échelle séquentielle pour des quintiles sans norme.
- chantier10.json : retirer ou sourcer les notes de trajectoire ; si les chiffres de la présentation sur le parc froid (2 750 appareils, 91 %, 1 783 sur 2 204) doivent revenir dans c10-compo, les verser dans le JSON avec leur source.
- rh_drhfp.json : refaire l'appariement de BAR dans recoupement et recalculer total_donnees_rh, ecart, ecart_pct, n_apparies, ecart_median.
- dpml_stocks.json : corriger meta.stocks_mois_min en "2025-01" si les relevés 2025 sont valides.

## Vérification
- `node --check` : OK sur les quatre fichiers.
- Banc sur le dépôt de travail (`node run.js /tmp/work/repo /tmp/rh-infra.json`) : 76 vues, 4 erreurs au chargement, toutes hors de mes vues (DSRDD et DSR_SENS déclarés deux fois, applyStaticTranslations absent : modules d'autres lots en cours). Effet de bord : DPML ne se charge pas, dpml-dispo et dpml-rupt restent sur « en cours de chargement ».
- Banc isolé (HEAD + mes quatre fichiers + ma feuille, `/tmp/rhi-test`) : 76 vues, 0 erreur, 0 vue en erreur ; mes vues sans NaN, undefined ni null. pct>100 : plus rien dans rh-apercu et rh-repart ; rh-metier et rh-service gardent des correspondances de concaténation et les vrais taux > 100 marqués « hors bornes ». dpml-dispo rendue (2 380 caractères contre 2 356 avant).
- Différences de texte notables : titres et sous-titres de c10 calculés ; c10-traj passe d'un curseur d'année à un tableau annuel complet ; c10-compo perd le tableau parc froid non sourcé ; diem-dd affiche ρ = 0,24 et φ ; rh-service affiche « Un coefficient linéaire est positif, le plus élevé à 0,06 » au lieu de « aucun » ; rh-qualif montre Barh El Gazel en ND.
