"use strict";
/* ==============================================================
   DSR : sante maternelle sur releves national et provincial
============================================================== */
/* ==============================================================
   DSR · INDICATEURS RETENUS PAR LA DIRECTION
   Registre unique des indicateurs demandes par la DSR pour le cadre
   de suivi SMNI, complete des indicateurs adosses a la consultation
   prenatale transmis par le PNLP et le PNPTME. Chaque entree porte sa
   source : celles qui ne sont pas encore alimentees restent en ND et
   nomment le releve attendu, aucune valeur n'est reconstituee.
============================================================== */
const DSR_RETENUS = [
  /* --- Sante maternelle : huit indicateurs retenus --- */
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de mortalité maternelle en milieu hospitalier", calc: { num: "Décès maternels survenus en formation sanitaire, multipliés par 100 000", den: "Naissances vivantes en formation sanitaire" }, tuile: { cible: 700, inverse: true, repere: null, col: "#8C4A5E" }, ajout: true,
    code: "mort_mat_hosp", niv: "national et provincial", unite: "/100 000", src: "SMI.csv · DHIS2 national et relevé provincial" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de couverture de la CPN 1", calc: { num: "Femmes enceintes vues au moins une fois en consultation prénatale", den: "Grossesses attendues sur la période" }, tuile: { cible: 95, inverse: false, repere: null, col: "#3E6E78" }, ajout: false,
    code: "cpn1", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de couverture de la CPN 4", calc: { num: "Femmes enceintes ayant effectué au moins quatre consultations prénatales", den: "Grossesses attendues sur la période" }, tuile: { cible: 65, inverse: false, repere: null, col: "#3E6E78" }, ajout: false,
    code: "cpn4", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial",
    voisin: "Le relevé national porte 2% en juin, valeur incompatible avec une CPN 1 à 85% : écart signalé à la DPSIS, affiché sans correction." },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux d'accouchements assistés par personnel qualifié", calc: { num: "Accouchements assistés par un personnel de santé qualifié", den: "Accouchements attendus sur la période" }, tuile: { cible: 70, inverse: false, repere: null, col: "#3E6E78" }, ajout: false,
    code: "acc_qualifie", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de césarienne", calc: { num: "Césariennes réalisées", den: "Naissances attendues sur la période" }, tuile: { cible: null, inverse: false, repere: "repère 5 à 15%", col: "#856722" }, ajout: false,
    code: "cesarienne", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Proportion des femmes référées pour complications obstétricales", calc: { num: "Femmes référées vers un niveau supérieur pour complication obstétricale", den: "Femmes ayant présenté une complication obstétricale" }, ajout: true,
    code: null, unite: "%", src: "Registre de référence et contre-référence, à extraire du DHIS2",
    voisin: "La série disponible porte la proportion d'accouchements avec complication, qui mesure la survenue et non la référence." },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de couverture en CPoN", calc: { num: "Femmes ayant effectué au moins une consultation postnatale dans les six semaines suivant l'accouchement", den: "Accouchements attendus sur la période" }, tuile: { cible: 70, inverse: false, repere: null, col: "#3E6E78" }, ajout: false,
    code: "cpon", niv: "national", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial",
    voisin: "Le relevé national dépasse 100% : dénominateur à reprendre avant toute fixation de cible." },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de létalité des complications obstétricales", calc: { num: "Décès maternels consécutifs à une complication obstétricale", den: "Complications obstétricales prises en charge" }, ajout: true,
    code: null, unite: "%", src: "Décès maternels rapportés au nombre de complications prises en charge, couple de variables à ouvrir dans le DHIS2" },

  /* --- Sante de l'enfant : quatre indicateurs, tous issus de la demande --- */
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Taux de mortalité néonatale intrahospitalière", calc: { num: "Décès de nouveau-nés de zéro à vingt-huit jours survenus en structure, multipliés par 1 000", den: "Naissances vivantes institutionnelles" }, ajout: true,
    code: null, unite: "‰", src: "Décès néonatals en structure rapportés aux naissances vivantes institutionnelles, à ouvrir dans le DHIS2",
    voisin: "La mortalité périnatale est disponible : elle agrège mortinaissances et décès de la première semaine, elle ne s'y substitue pas." },
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Taux de décès néonatals précoces, de zéro à sept jours", calc: { num: "Décès de nouveau-nés de zéro à sept jours, multipliés par 1 000", den: "Naissances vivantes" }, tuile: { cible: null, inverse: true, repere: "suivi", col: "#8C4A5E" }, ajout: true,
    code: "deces_neonat", niv: "national et provincial", unite: "‰", src: "SMI.csv · DHIS2 national et relevé provincial",
    voisin: "Unité déclarée en pourcentage au national et en pour mille au provincial, pour des valeurs du même ordre : définition à trancher entre la DSR et la DPSIS." },
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Proportion de faible poids de naissance", calc: { num: "Nouveau-nés pesant moins de 2 500 grammes à la naissance", den: "Nouveau-nés pesés à la naissance" }, tuile: { cible: null, inverse: true, repere: "suivi", col: "#8C4A5E" }, ajout: true,
    code: "faible_poids", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial" },
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Proportion des décès néonatals liés à l'asphyxie", calc: { num: "Décès néonatals dont la cause enregistrée est l'asphyxie", den: "Décès néonatals enregistrés" }, ajout: true,
    code: null, unite: "%", src: "Cause de décès néonatal, champ non codé dans le rapportage actuel" },

  /* --- Planification familiale : quatre indicateurs --- */
  { dir: "DSR", grp: "Planification familiale", lib: "Prévalence contraceptive, toutes méthodes", calc: { num: "Femmes en âge de procréer utilisant une méthode contraceptive, quelle qu'elle soit", den: "Femmes en âge de procréer" }, tuile: { cible: null, inverse: false, repere: "suivi", col: "#2E6B3F" }, ajout: false,
    code: "prev_contra", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national et relevé provincial" },
  { dir: "DSR", grp: "Planification familiale", lib: "Taux de prévalence contraceptive moderne", calc: { num: "Femmes en âge de procréer utilisant une méthode contraceptive moderne", den: "Femmes en âge de procréer" }, ajout: true,
    code: null, unite: "%", src: "Ventilation par méthode de la prévalence contraceptive, à demander au DHIS2",
    voisin: "La prévalence contraceptive toutes méthodes est disponible et sert de plafond à l'indicateur moderne." },
  { dir: "DSR", grp: "Planification familiale", lib: "Taux d'acceptation des contraceptifs du post-partum immédiat", calc: { num: "Accouchées ayant accepté une méthode contraceptive avant leur sortie de la maternité", den: "Accouchements" }, tuile: { cible: null, inverse: false, repere: "suivi", col: "#2E6B3F" }, ajout: true,
    code: "accept_pp", niv: "provincial", unite: "%", src: "Relevé provincial DSR · DHIS2",
    voisin: "Une province dépasse 100% : dénominateur mal apparié entre accouchements et acceptantes, anomalie remontée sans correction." },
  { dir: "DSR", grp: "Planification familiale", lib: "Part des formations sanitaires sans rupture d'une méthode traceuse dans le mois", calc: { num: "Formations sanitaires n'ayant déclaré aucun jour de rupture d'une méthode traceuse dans le mois", den: "Formations sanitaires déclarantes" }, ajout: true,
    code: null, unite: "%", src: "SIGL, dénombrement des formations sanitaires déclarantes et de celles en rupture",
    voisin: "Les volumes de stock d'implants, d'injectables et d'oxytocine sont suivis, mais le dénominateur des formations déclarantes manque." },

  /* --- Sante des adolescents et des jeunes : trois indicateurs --- */
  { dir: "DSR", grp: "Santé des adolescents", lib: "Taux de grossesses précoces, dix à dix-neuf ans", calc: { num: "Grossesses enregistrées chez les femmes de dix à dix-neuf ans", den: "Grossesses attendues chez les femmes de dix à dix-neuf ans" }, ajout: true,
    code: null, unite: "%", src: "Grossesses par tranche d'âge, ventilation absente du relevé transmis" },
  { dir: "DSR", grp: "Santé des adolescents", lib: "Proportion des accouchements chez les adolescentes de dix à dix-neuf ans", calc: { num: "Accouchements de femmes de dix à dix-neuf ans", den: "Accouchements enregistrés" }, ajout: true,
    code: null, unite: "%", src: "Accouchements par tranche d'âge, ventilation absente du relevé transmis" },
  { dir: "DSR", grp: "Santé des adolescents", lib: "Taux de prévalence contraceptive chez les dix à vingt-quatre ans", calc: { num: "Utilisatrices d'une méthode contraceptive âgées de dix à vingt-quatre ans", den: "Femmes de dix à vingt-quatre ans" }, ajout: true,
    code: null, unite: "%", src: "Prévalence contraceptive ventilée par âge, à demander au DHIS2",
    voisin: "Le nombre de nouvelles acceptantes de moins de dix-neuf ans est disponible et donne la part des jeunes dans le recrutement, sans en donner la prévalence." },

  /* --- Prestations adossees au contact prenatal --- */
  { dir: "DSR", grp: "Indicateurs adossés à la consultation prénatale", lib: "Femmes enceintes ayant reçu au moins trois doses de sulfadoxine-pyriméthamine", calc: { num: "Femmes enceintes ayant reçu au moins trois doses de sulfadoxine-pyriméthamine", den: "Femmes vues en consultation prénatale" }, ajout: true,
    code: null, unite: "%", src: "Programme national de lutte contre le paludisme" },
  { dir: "DSR", grp: "Indicateurs adossés à la consultation prénatale", lib: "Femmes vues en CPN 1 dépistées au VIH et ayant reçu leur résultat", calc: { num: "Femmes vues en CPN 1 dépistées au VIH et à qui le résultat a été rendu", den: "Femmes vues en CPN 1" }, ajout: true,
    code: null, unite: "%", src: "Programme national de prévention de la transmission mère-enfant",
    voisin: "Le dépistage de la syphilis en CPN 1 est renseigné dans le relevé provincial et suit le même circuit de collecte." },
  { dir: "DSR", grp: "Indicateurs adossés à la consultation prénatale", lib: "Femmes enceintes positives au VIH mises sous traitement", calc: { num: "Femmes enceintes dépistées positives au VIH et mises sous antirétroviraux", den: "Femmes enceintes dépistées positives au VIH" }, ajout: true,
    code: null, unite: "%", src: "Programme national de prévention de la transmission mère-enfant" },
  { dir: "DSR", grp: "Indicateurs adossés à la consultation prénatale", lib: "Femmes enceintes sous traitement dont la charge virale est supprimée", calc: { num: "Femmes enceintes sous antirétroviraux dont la charge virale est inférieure au seuil de détection", den: "Femmes enceintes sous antirétroviraux ayant bénéficié d'une mesure de charge virale" }, ajout: true,
    code: null, unite: "%", src: "Programme national de prévention de la transmission mère-enfant" }
];

/* ==============================================================
   CADRE D'INDICATEURS · AUTRES DIRECTIONS
   Le registre ne recense que des cadres effectivement transmis par
   une direction. Une direction dont le cadre n'est pas encore
   arrete figure a sa place, sans indicateur, pour que l'etat
   d'avancement du CID se lise d'un seul tenant.
============================================================== */
const CID_AUTRES = [
  /* --- Cabinet du Ministre : tuiles du tableau de bord ministeriel --- */
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Couverture en Penta 3", calc: { num: "Enfants de moins d'un an ayant reçu la troisième dose de vaccin pentavalent", den: "Enfants de moins d'un an attendus dans la population" },
    code: "Penta3", niv: "national et provincial", unite: "%", src: "RIM PEV · DLMVSE" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Couverture de la CPN 1", calc: { num: "Femmes enceintes vues au moins une fois en consultation prénatale", den: "Grossesses attendues sur la période" },
    code: "cpn1", niv: "national et provincial", unite: "%", src: "SMI.csv · DHIS2 national, relevé DSR" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Mortalité maternelle hospitalière", calc: { num: "Décès maternels survenus en formation sanitaire, multipliés par 100 000", den: "Naissances vivantes en formation sanitaire" },
    code: "mort_mat_hosp", niv: "national et provincial", unite: "/100 000", src: "SMI.csv · DHIS2 national, relevé DSR" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Complétude du rapportage RMA", calc: { num: "Rapports mensuels d'activité reçus", den: "Rapports mensuels attendus" },
    code: "rma_comp", niv: "national et provincial", unite: "%", src: "Relevé qualité · DPSIS" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Rougeole · taux d'attaque", calc: { num: "Cas de rougeole notifiés, multipliés par 100 000", den: "Population totale" },
    code: "rougeole_att", niv: "national et provincial", unite: "/100 000", src: "Surveillance intégrée des maladies · IDS" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Stock national d'amoxicilline adulte", calc: { def: "Quantité en stock au dernier jour du mois dans les entrepôts centraux" },
    code: "trac_amox_ad", niv: "national", unite: "unités", src: "Relevé de stocks · DGPML" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Quatre tuiles restantes du tableau de bord", calc: { def: "Mode de calcul à définir avec les indicateurs eux-mêmes" },
    code: null, unite: "", src: "Arbitrage du Cabinet sur les indicateurs complétant les six premières tuiles",
    voisin: "Le tableau de bord est annoncé à dix indicateurs et six sont câblés sur source réelle. Les quatre autres attendent une décision." },

  /* --- COUSP : hierarchisation arretee pour la veille cholera --- */
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Cas cumulés", calc: { def: "Somme des cas notifiés depuis le début de l'épisode, tous districts atteints" },
    code: "chol_cas", niv: "district", unite: "effectif", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Décès cumulés", calc: { def: "Somme des décès notifiés depuis le début de l'épisode" },
    code: "chol_deces", niv: "district", unite: "effectif", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Létalité globale", calc: { num: "Décès cumulés, multipliés par 100", den: "Cas dont l'issue est renseignée" },
    code: "chol_cfr", niv: "district", unite: "%", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Décès communautaires et leur part dans les décès", calc: { num: "Décès survenus hors structure de santé, multipliés par 100", den: "Décès cumulés" },
    code: null, unite: "%", src: "Lieu de décès, champ non codé dans la liste linéaire de surveillance",
    voisin: "Le tableau de bord porte déjà l'emplacement de l'indicateur : il s'affichera dès que le champ sera renseigné." },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Taux d'attaque par district", calc: { num: "Cas notifiés dans le district, multipliés par 100 000", den: "Population du district" },
    code: "chol_attaque", niv: "district", unite: "/100 000", src: "Liste linéaire, populations du rapport de situation",
    voisin: "Les populations de N'Djamena Centre et Est y sont reprises à l'identique : les taux de ces deux districts restent en ND." },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Statut de confirmation par district", calc: { def: "Niveau de preuve le plus élevé atteint dans le district : culture positive, puis test rapide positif, puis cas suspect. Un district sans notification depuis dix jours passe en foyer éteint." },
    code: "chol_conf", niv: "district", unite: "culture, TDR, suspect, éteint", src: "Résultats de laboratoire · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "État de déshydratation à l'admission", calc: { num: "Cas relevant d'un degré de déshydratation donné, multipliés par 100", den: "Cas dont le degré de déshydratation est renseigné" },
    code: "chol_desh", niv: "province et national", unite: "%", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Structure par âge et par sexe des cas", calc: { def: "Effectifs de cas par tranche d'âge et par sexe, rapportés à la structure par âge de la population du pays" },
    code: "chol_pyr", niv: "national", unite: "effectif", src: "Liste linéaire, rapportée à la structure de population du pays" },

  /* --- Directions dont le cadre reste a transmettre --- */
  { dir: "DLMVSE", grp: "Programme élargi de vaccination", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction de la lutte contre la maladie, la vaccination et la santé de l'environnement",
    voisin: "Le tableau de bord affiche quinze antigènes, l'abandon spécifique et la qualité du rapportage. La liste des indicateurs que la direction retient pour son pilotage n'a pas encore été transmise." },
  { dir: "DPSIS", grp: "Système d'information sanitaire", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction de la planification et du système d'information sanitaire",
    voisin: "Complétude et promptitude du rapportage sont suivies. Le cadre de qualité des données que la direction retient reste à formaliser." },
  { dir: "DGPML", grp: "Pharmacie et logistique", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction générale de la pharmacie, du médicament et des laboratoires",
    voisin: "Stocks de fin de mois, ruptures et péremptions sont suivis sur les traceurs. La liste des traceurs retenus reste à valider." },
  /* --- DIEM : le cadre est arrete, l'etat du bati est servi, les
     equipements et la fonctionnalite attendent leur releve. --- */
  { dir: "DIEM", grp: "État du bâti", lib: "Part des centres de santé en bon état",
    calc: { num: "Centres de santé relevés en bon état", den: "Centres de santé recensés" },
    code: "cs_bon", niv: "province et district", unite: "%", src: "Relevé DIEM 2026" },
  { dir: "DIEM", grp: "État du bâti", lib: "Part des hôpitaux de district en bon état",
    calc: { num: "Hôpitaux de district relevés en bon état", den: "Hôpitaux de district recensés" },
    code: "hd_bon", niv: "province", unite: "%", src: "Relevé DIEM 2026" },
  { dir: "DIEM", grp: "État du bâti", lib: "Part des hôpitaux de province en bon état",
    calc: { num: "Hôpitaux de province relevés en bon état", den: "Hôpitaux de province, un par province" },
    code: "hp_etat", niv: "province", unite: "%", src: "Relevé DIEM 2026" },
  { dir: "DIEM", grp: "Équipements et mobilité", lib: "Couverture du besoin en ambulances",
    calc: { num: "Ambulances en activité, parc diminué des véhicules en panne", den: "Besoin calculé selon la règle de dimensionnement retenue" },
    code: null, unite: "%", src: "Parc d'ambulances par district, à relever par la DIEM",
    voisin: "Le besoin est déjà calculé depuis le nombre d'hôpitaux de district. Seule la disponibilité manque." },
  { dir: "DIEM", grp: "Équipements et mobilité", lib: "Part des ambulances immobilisées",
    calc: { num: "Ambulances en panne", den: "Ambulances du parc" },
    code: null, unite: "%", src: "Parc d'ambulances par district, à relever par la DIEM" },
  { dir: "DIEM", grp: "Équipements et mobilité", lib: "Couverture du besoin en motos",
    calc: { num: "Motos en état de marche affectées aux centres de santé", den: "Centres de santé recensés" },
    code: null, unite: "%", src: "Parc de motos par centre de santé, à relever par la DIEM" },
  { dir: "DIEM", grp: "Équipements et mobilité", lib: "Part des centres de santé équipés d'un kit solaire",
    calc: { num: "Centres de santé dotés d'un kit solaire en marche", den: "Centres de santé recensés" },
    code: null, unite: "%", src: "Inventaire des kits solaires, à relever par la DIEM",
    voisin: "Conditionne la chaîne du froid et les accouchements de nuit : à croiser avec le suivi des vaccins de la DLMVSE." },
  { dir: "DIEM", grp: "Fonctionnalité des services", lib: "Part des hôpitaux de district au bloc opératoire fonctionnel",
    calc: { num: "Hôpitaux de district dont le bloc opératoire est équipé, en marche et doté d'un chirurgien", den: "Hôpitaux de district recensés" },
    code: null, unite: "%", src: "Relevé de fonctionnalité par hôpital, DIEM et DOSS",
    voisin: "L'état du bâti est disponible et ne s'y substitue pas : un hôpital debout n'est pas un hôpital qui opère." },
  { dir: "DIEM", grp: "Fonctionnalité des services", lib: "Part des hôpitaux de district pleinement fonctionnels",
    calc: { num: "Hôpitaux réunissant bloc, maternité, laboratoire, imagerie, banque de sang et oxygène en marche", den: "Hôpitaux de district recensés" },
    code: null, unite: "%", src: "Relevé de fonctionnalité par hôpital, DIEM et DOSS" },
  { dir: "DIEM", grp: "Fonctionnalité des services", lib: "Population provinciale de référence",
    calc: { def: "Population totale projetée par province, année de projection déclarée" },
    code: null, unite: "effectif", src: "INSEED, via la DPSIS",
    voisin: "Sans elle, aucun besoin ne peut être rapporté à la population : les règles démographiques de dimensionnement restent inapplicables." },

  { dir: "DRH", grp: "Ressources humaines", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction des ressources humaines" },
  { dir: "PNLP", grp: "Paludisme", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Programme national de lutte contre le paludisme",
    voisin: "La chimioprévention pendant la grossesse est déjà attendue au titre du cadre DSR." },
  { dir: "PNT", grp: "Tuberculose", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Programme national de lutte contre la tuberculose" },
  { dir: "PSLS", grp: "VIH et sida", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Programme sectoriel de lutte contre le sida",
    voisin: "Les trois indicateurs de prévention de la transmission mère-enfant sont déjà attendus au titre du cadre DSR." }
];
const CID_CADRE = DSR_RETENUS.concat(CID_AUTRES);
const CID_DIR_ORDRE = ["Cabinet du Ministre", "DSR", "COUSP", "DLMVSE", "DPSIS", "DGPML", "DIEM", "DRH", "PNLP", "PNT", "PSLS"];


/* Lecture nationale d'un indicateur du registre. */
function dsrLireNat(code) {
  if (!code || !DSRN || !DSRN.indicateurs[code]) return { p: null, v: null };
  return cidDerniere(DSRN.indicateurs[code].serie, DSRN.meta.mois_max);
}
/* Valeurs provinciales du dernier mois disponible. */
function dsrValProv(code) {
  const out = {}; let der = null;
  if (!DSRP) return { val: out, per: null };
  Object.keys(PROV_CANON).forEach(id => {
    const d = cidDerniere((DSRP.provinces[PROV_CANON[id]] || {})[code], DSRP.meta.mois_max);
    out[id] = d.v == null ? null : Math.round(d.v * 10) / 10;
    if (d.p && (!der || d.p > der)) der = d.p;
  });
  return { val: out, per: der };
}
/* Une proportion provinciale ne s'additionne pas sans son denominateur :
   la mediane des provinces est retenue et annoncee comme telle. */
function dsrMedianeProv(code) {
  const { val, per } = dsrValProv(code);
  const v = Object.values(val).filter(x => x != null).sort((a, b) => a - b);
  if (!v.length) return { v: null, p: per, n: 0 };
  const m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  return { v: Math.round(m * 10) / 10, p: per, n: v.length };
}
/* Somme provinciale d'un effectif, par periode. */
function dsrSommeProv(code) {
  const s = {};
  if (!DSRP) return s;
  Object.keys(DSRP.provinces).forEach(pv => {
    const serie = DSRP.provinces[pv][code] || {};
    Object.keys(serie).forEach(p => { if (serie[p] != null) s[p] = (s[p] || 0) + serie[p]; });
  });
  return s;
}
/* Chiffre cle d'un indicateur en attente de source : la valeur reste ND et
   le releve attendu occupe la place de la cible. */
function dsrKpiAttente(lib, unite, src) {
  return kpi(lib, null, unite, "Source attendue : " + src, "—", "flat", "na");
}
/* Tableau de suivi de l'alimentation des indicateurs retenus. */
/* Mode de calcul rendu en fraction, numerateur sur denominateur. Un
   indicateur qui n'est pas un rapport porte sa definition operatoire. */
function cidModeCalcul(c) {
  if (!c) return '<span class="dsr-o">à préciser</span>';
  if (c.def) return `<span class="cad-def">${c.def}</span>`;
  return `<span class="cad-frac"><span class="cad-num">${c.num}</span><span class="cad-den">${c.den}</span></span>`;
}
/* Registre filtre sur une direction, ou registre entier. */
function cidRegistre(dir) {
  return dir ? CID_CADRE.filter(i => i.dir === dir) : CID_CADRE;
}
/* Tableau de suivi de l'alimentation, groupe par direction puis composante. */
function dsrTableauSources(dir, sansDir) {
  const reg = cidRegistre(dir);
  let d0 = "", g0 = "", out = "";
  CID_DIR_ORDRE.forEach(dd => {
    reg.filter(i => i.dir === dd).forEach(i => {
      if (!sansDir && i.dir !== d0) {
        d0 = i.dir; g0 = "";
        const n = reg.filter(x => x.dir === d0).length;
        const a = reg.filter(x => x.dir === d0 && x.code).length;
        out += `<tr class="dsr-dir"><td colspan="5">${d0}
          <span class="dsr-dir-n">${a} sur ${n} alimenté${a > 1 ? "s" : ""}</span></td></tr>`;
      }
      if (i.grp !== g0) { g0 = i.grp; out += `<tr class="dsr-grp"><td colspan="5">${g0}</td></tr>`; }
      const dispo = !!i.code;
      out += `<tr>
        <td class="ind">${i.lib}</td>
        <td class="cad-calc">${cidModeCalcul(i.calc)}</td>
        <td class="num">${i.unite || "—"}</td>
        <td>${dispo ? `<span class="pill green">alimenté</span>` : `<span class="pill na">en attente</span>`}
          ${dispo ? `<span class="dsr-o"> · relevé ${i.niv}</span>` : ""}</td>
        <td>${i.src}${i.voisin ? `<div class="dsr-o">${i.voisin}</div>` : ""}</td>
      </tr>`;
    });
  });
  const tot = reg.length, n = reg.filter(i => i.code).length;
  const aj = reg.filter(i => i.ajout).length, ajOk = reg.filter(i => i.ajout && i.code).length;
  return `<table class="dsr-src dsr-src-5"><thead><tr><th>Indicateur retenu</th><th>Mode de calcul</th><th>Unité</th><th>État</th><th>Source</th></tr></thead>
    <tbody>${out}</tbody></table>
    <div class="dsr-o" style="margin-top:10px;">${n} des ${tot} indicateurs recensés sont alimentés par les relevés déjà déposés.
    ${aj ? `Sur les ${aj} indicateurs demandés par la direction de la santé de la reproduction, ${ajOk} sont servis et ${aj - ajOk} attendent l'ouverture de leur variable. ` : ""}
    Les indicateurs en attente restent en ND : ils s'afficheront d'eux-mêmes dès que la variable correspondante sera transmise,
    sans nouvelle intervention sur le tableau de bord.</div>`;
}

VIEWS["dsr-mat"] = () => {
  const crumbs = ["Santé Reproductive", "Santé maternelle"];
  const et = `<div class="ph"><div class="ph-tag">Santé maternelle · DSR</div><div class="ph-title">Santé maternelle · continuum de soins</div>`;
  if (!DSRN) return { crumbs, html: et + `<div class="ph-sub">Données DSR en cours de chargement.</div></div>` };
  const lireN = code => cidDerniere(DSRN.indicateurs[code] ? DSRN.indicateurs[code].serie : null, DSRN.meta.mois_max);
  const cpn1 = lireN("cpn1"), cpn4 = lireN("cpn4"), acc = lireN("acc_qualifie"), mm = lireN("mort_mat_hosp"), cpon = lireN("cpon"), gatpa = lireN("gatpa");
  /* Indicateurs retenus par la DSR : complications obstétricales et
     prestations adossées au contact prénatal. */
  const compl = lireN("compl_acc"), cesa = lireN("cesarienne");
  const td2 = dsrMedianeProv("td2"), syph = dsrMedianeProv("syphilis");

  const carteInd = window.__dsrMatCarte || "mort_mat_hosp";
  const valProv = {};
  let derPProv = null;
  if (DSRP) {
    Object.keys(PROV_CANON).forEach(id => {
      const s = (DSRP.provinces[PROV_CANON[id]] || {})[carteInd];
      const d = cidDerniere(s, DSRP.meta.mois_max);
      valProv[id] = d.v == null ? null : Math.round(d.v * 10) / 10;
      if (d.p && (!derPProv || d.p > derPProv)) derPProv = d.p;
    });
  }
  const inverse = carteInd === "mort_mat_hosp";
  const seuil = { mort_mat_hosp: [350, 700, 1500], cpn1: [95, 80, 60], acc_qualifie: [70, 55, 40], gatpa: [90, 75, 60] }[carteInd] || [80, 60, 40];
  const coul = v => {
    if (v == null) return "#C5C7CA";
    if (inverse) return v <= seuil[0] ? "#2E7D32" : v <= seuil[1] ? "#C9A227" : v <= seuil[2] ? "#D97B29" : "#B3372F";
    return v >= seuil[0] ? "#2E7D32" : v >= seuil[1] ? "#C9A227" : v >= seuil[2] ? "#D97B29" : "#B3372F";
  };
  const libCarte = DSRP && DSRP.indicateurs[carteInd] ? DSRP.indicateurs[carteInd].libelle : carteInd;
  const uniteCarte = DSRP && DSRP.indicateurs[carteInd] ? DSRP.indicateurs[carteInd].unite : "%";
  const pires = Object.keys(valProv).filter(id => valProv[id] != null)
    .sort((a, b) => inverse ? valProv[b] - valProv[a] : valProv[a] - valProv[b]).slice(0, 8);

  return { crumbs, html: et + `<div class="ph-sub">Relevé national de ${cidMois(DSRN.meta.mois_max)} et détail provincial de ${derPProv ? cidMois(derPProv) : "ND"}. Valeurs brutes, ND pour toute absence.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("CPN 1", cpn1.v == null ? null : Math.round(cpn1.v), "%", "Cible : 95% · " + (cpn1.p ? cidMois(cpn1.p) : ""), "", "flat", pevRag(cpn1.v, 95))}
        ${kpi("CPN 4", cpn4.v == null ? null : Math.round(cpn4.v), "%", "Cible : 65% · " + (cpn4.p ? cidMois(cpn4.p) : ""), "", "flat", pevRag(cpn4.v, 65))}
        ${kpi("Accouchements assistés", acc.v == null ? null : Math.round(acc.v), "%", "Cible : 70% · " + (acc.p ? cidMois(acc.p) : ""), "", "flat", pevRag(acc.v, 70))}
        ${kpi("Mortalité maternelle hospitalière", mm.v == null ? null : Math.round(mm.v), "/100k", "Repère : 700 · " + (mm.p ? cidMois(mm.p) : ""), "", "flat", mm.v == null ? "na" : mm.v <= 350 ? "green" : mm.v <= 700 ? "yellow" : mm.v <= 1500 ? "orange" : "red", true)}
      </div>
      <div class="g-2-1">
        ${card("Continuum de la grossesse à l'accouchement", "Relevé national · " + cidMois(DSRN.meta.mois_max), renderBars([
          { label: "CPN 1", val: cpn1.v == null ? null : Math.round(cpn1.v), target: 95, rag: pevRag(cpn1.v, 95), showVal: cpn1.v == null ? "ND" : Math.round(cpn1.v) + "%" },
          { label: "CPN 4", val: cpn4.v == null ? null : Math.round(cpn4.v), target: 65, rag: pevRag(cpn4.v, 65), showVal: cpn4.v == null ? "ND" : Math.round(cpn4.v) + "%" },
          { label: "Acc. assisté", val: acc.v == null ? null : Math.round(acc.v), target: 70, rag: pevRag(acc.v, 70), showVal: acc.v == null ? "ND" : Math.round(acc.v) + "%" },
          { label: "GATPA", val: gatpa.v == null ? null : Math.round(gatpa.v), target: 90, rag: pevRag(gatpa.v, 90), showVal: gatpa.v == null ? "ND" : Math.round(gatpa.v) + "%" },
          { label: "CPoN", val: cpon.v == null ? null : Math.min(100, Math.round(cpon.v)), target: 60, rag: pevRag(cpon.v, 60), showVal: cpon.v == null ? "ND" : Math.round(cpon.v) + "%" + (cpon.v > 100 ? " \u26a0" : "") },
        ]), "Source : " + DSRN.meta.source)}
        ${card("Mortalité maternelle hospitalière · série nationale", "Pour 100 000 naissances vivantes en formation sanitaire", renderLineChart([
          { name: "2026", data: cidAnnee(DSRN.indicateurs.mort_mat_hosp.serie, 2026), color: "#8C4A5E", style: "solid" },
          { name: "2025", data: cidAnnee(DSRN.indicateurs.mort_mat_hosp.serie, 2025), color: "#989A9D", style: "dash" },
        ]), "")}
      </div>
      ${card("Indicateurs adossés à la consultation prénatale", "Contenu attendu de la CPN", `
        <div class="kpi-grid">
          ${kpi("Vaccination antitétanique TD2+", td2.v == null ? null : td2.v, "%",
                "Médiane des " + td2.n + " provinces · " + (td2.p ? cidMois(td2.p) : "ND"), "", "flat", pevRag(td2.v, 80))}
          ${kpi("Dépistage de la syphilis en CPN 1", syph.v == null ? null : syph.v, "%",
                "Médiane des " + syph.n + " provinces · " + (syph.p ? cidMois(syph.p) : "ND"), "", "flat", pevRag(syph.v, 80))}
          ${dsrKpiAttente("Trois doses de sulfadoxine-pyriméthamine", "%", "PNLP")}
          ${dsrKpiAttente("Dépistage VIH en CPN 1 avec résultat rendu", "%", "PNPTME")}
          ${dsrKpiAttente("Femmes enceintes positives au VIH mises sous traitement", "%", "PNPTME")}
          ${dsrKpiAttente("Charge virale supprimée chez les femmes enceintes traitées", "%", "PNPTME")}
        </div>`,
        "")}
      ${cidChips([["mort_mat_hosp", "Mortalité maternelle"], ["cpn1", "CPN 1"], ["acc_qualifie", "Accouchements assistés"], ["gatpa", "GATPA"]].map(([v, l]) => ({ v, l })), "__dsrMatCarte", carteInd)}
      <div class="g-2-1">
        ${card(libCarte + " par province · " + (derPProv ? cidMois(derPProv) : "ND"), inverse ? "Vert bas · rouge élevé · gris ND" : "Vert au dessus de la cible · rouge en deçà · gris ND",
          DSRP ? cidCarte(valProv, { couleur: coul, format: v => v == null ? "ND" : v + (uniteCarte === "%" ? "%" : " " + uniteCarte) }) : '<div class="cid-res-note">Relevé provincial non chargé.</div>', DSRP ? "Source : " + DSRP.meta.source : "")}
        ${card("Provinces à surveiller", libCarte, renderBars(pires.map(id => ({
          label: cidProvNom(id), val: valProv[id], target: inverse ? null : seuil[0],
          rag: (c => { const v = valProv[id]; return v == null ? "na" : inverse ? (v <= seuil[0] ? "green" : v <= seuil[1] ? "yellow" : v <= seuil[2] ? "orange" : "red") : (v >= seuil[0] ? "green" : v >= seuil[1] ? "yellow" : v >= seuil[2] ? "orange" : "red"); })(),
          showVal: valProv[id] + (uniteCarte === "%" ? "%" : "")
        }))), "")}
      </div>
      ${card("Complications obstétricales", "Référence, prise en charge et issue des complications", `
        <div class="kpi-grid">
          ${kpi("Accouchements avec complication", compl.v == null ? null : Math.round(compl.v * 10) / 10, "%",
                "Survenue · " + (compl.p ? cidMois(compl.p) : "ND"), "", "flat", compl.v == null ? "na" : "yellow")}
          ${kpi("Taux de césarienne", cesa.v == null ? null : Math.round(cesa.v * 10) / 10, "%",
                "Norme OMS : 5 à 15% · " + (cesa.p ? cidMois(cesa.p) : "ND"), "", "flat",
                cesa.v == null ? "na" : (cesa.v >= 5 && cesa.v <= 15) ? "green" : cesa.v >= 3 ? "orange" : "red")}
          ${dsrKpiAttente("Femmes référées pour complications obstétricales", "%", "registre de référence et contre-référence")}
          ${dsrKpiAttente("Létalité des complications obstétricales", "%", "décès maternels rapportés aux complications prises en charge")}
        </div>`,
        "")}
    </div>` };
};

/* ==============================================================
   DSR : sante neonatale
   Composante retenue par la direction dans le cadre de suivi SMNI.
   Deux des quatre indicateurs sont alimentes par les releves deja
   deposes, les deux autres attendent l'ouverture de leur variable.
============================================================== */
VIEWS["dsr-neonat"] = () => {
  const crumbs = ["Santé Reproductive", "Santé néonatale"];
  const et = `<div class="ph"><div class="ph-tag">Santé néonatale · DSR</div><div class="ph-title">Santé néonatale</div>`;
  if (!DSRN) return { crumbs, html: et + `<div class="ph-sub">Données DSR en cours de chargement.</div></div>` };
  const nn = dsrLireNat("deces_neonat"), fp = dsrLireNat("faible_poids"), pn = dsrLireNat("mort_perinat");
  const mortinat = dsrMedianeProv("mortinat");
  /* Le relevé national déclare les décès néonatals précoces en pourcentage
     et le relevé provincial en pour mille, pour des valeurs du même ordre :
     l'unité de chaque source est reprise telle quelle et l'écart signalé. */
  const uNat = (DSRN.indicateurs.deces_neonat || {}).unite || "";
  const d1 = v => v == null ? null : Math.round(v * 100) / 100;

  const carteInd = window.__dsrNeoCarte || "deces_neonat";
  const { val: valProv, per: derPProv } = dsrValProv(carteInd);
  const bornes = { deces_neonat: [1, 2, 4], faible_poids: [5, 10, 15], mortinat: [10, 20, 30] }[carteInd] || [1, 2, 4];
  const coul = v => v == null ? "#C5C7CA" : v <= bornes[0] ? "#2E7D32" : v <= bornes[1] ? "#C9A227" : v <= bornes[2] ? "#D97B29" : "#B3372F";
  const libCarte = DSRP && DSRP.indicateurs[carteInd] ? DSRP.indicateurs[carteInd].libelle : carteInd;
  const uniteCarte = DSRP && DSRP.indicateurs[carteInd] ? DSRP.indicateurs[carteInd].unite : "%";
  const pires = Object.keys(valProv).filter(id => valProv[id] != null)
    .sort((a, b) => valProv[b] - valProv[a]).slice(0, 8);

  return { crumbs, html: et + `<div class="ph-sub">Relevé national de ${cidMois(DSRN.meta.mois_max)} et détail provincial de ${derPProv ? cidMois(derPProv) : "ND"}. Valeurs brutes, ND pour toute absence.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Décès néonatals précoces", d1(nn.v), uNat, "Zéro à sept jours · " + (nn.p ? cidMois(nn.p) : "ND"), "", "flat",
              nn.v == null ? "na" : nn.v <= 1 ? "green" : nn.v <= 2 ? "yellow" : nn.v <= 4 ? "orange" : "red", true)}
        ${kpi("Faible poids de naissance", d1(fp.v), "%", "Parmi les nouveau-nés à terme · " + (fp.p ? cidMois(fp.p) : "ND"), "", "flat",
              fp.v == null ? "na" : fp.v <= 5 ? "green" : fp.v <= 10 ? "yellow" : fp.v <= 15 ? "orange" : "red", true)}
        ${dsrKpiAttente("Mortalité néonatale intrahospitalière", "‰", "décès néonatals en structure rapportés aux naissances vivantes institutionnelles")}
        ${dsrKpiAttente("Part des décès néonatals liés à l'asphyxie", "%", "cause de décès néonatal, champ non codé")}
      </div>
      <div class="g-2-1">
        ${card("Décès néonatals précoces et faible poids · séries nationales", "Relevé mensuel, 2026 rapporté à 2025", renderLineChart([
          { name: "Décès néonatals précoces ‰", data: cidAnnee(DSRN.indicateurs.deces_neonat.serie, 2026), color: "#8C4A5E", style: "solid" },
          { name: "Faible poids de naissance %", data: cidAnnee(DSRN.indicateurs.faible_poids.serie, 2026), color: "#1F3864", style: "solid" },
          { name: "Décès néonatals précoces 2025", data: cidAnnee(DSRN.indicateurs.deces_neonat.serie, 2025), color: "#989A9D", style: "dash" },
        ]), "Source : " + DSRN.meta.source)}
        ${card("Limites des deux séries", "Portée des deux indicateurs alimentés", `
          <table class="tbl-s">
            <tr><th>Série voisine</th><th class="num">Valeur</th><th>Périmètre</th></tr>
            <tr><td><strong>Mortalité périnatale</strong></td>
              <td class="num">${pn.v == null ? "ND" : String(d1(pn.v)).replace(".", ",") + " ‰"}</td>
              <td>Mortinaissances et décès de la première semaine · ${pn.p ? cidMois(pn.p) : "ND"}</td></tr>
            <tr><td><strong>Mortinatalité</strong></td>
              <td class="num">${mortinat.v == null ? "ND" : String(mortinat.v).replace(".", ",") + " ‰"}</td>
              <td>Médiane des ${mortinat.n} provinces · ${mortinat.p ? cidMois(mortinat.p) : "ND"}</td></tr>
          </table>
          <div class="cid-res-note" style="margin-top:12px;">La mortalité périnatale agrège les mortinaissances et les décès de la première semaine de vie. Elle ne peut pas tenir lieu de mortalité néonatale intrahospitalière, qui rapporte les décès survenus en structure aux seules naissances vivantes institutionnelles et mesure la qualité des soins délivrés sur place. Les deux indicateurs sont conservés côte à côte tant que le second n'est pas produit.</div>
          <div class="cid-res-note" style="margin-top:10px;">Les décès néonatals précoces sont déclarés en pourcentage dans le relevé national et en pour mille dans le relevé provincial, pour des valeurs du même ordre de grandeur. L'unité de chaque source est reprise sans arbitrage : la définition est à faire trancher par la DSR et la DPSIS avant toute fixation de cible.</div>`,
          "")}
      </div>
      ${cidChips([["deces_neonat", "Décès néonatals précoces"], ["faible_poids", "Faible poids de naissance"], ["mortinat", "Mortinatalité"]].map(([v, l]) => ({ v, l })), "__dsrNeoCarte", carteInd)}
      <div class="g-2-1">
        ${card(libCarte + " par province · " + (derPProv ? cidMois(derPProv) : "ND"), "Vert bas · rouge élevé · gris ND",
          DSRP ? cidCarte(valProv, { couleur: coul, format: v => v == null ? "ND" : v + " " + uniteCarte }) : '<div class="cid-res-note">Relevé provincial non chargé.</div>',
          DSRP ? "Source : " + DSRP.meta.source : "")}
        ${card("Provinces les plus exposées", libCarte, renderBars(pires.map(id => ({
          label: cidProvNom(id), val: valProv[id], target: null,
          rag: valProv[id] <= bornes[0] ? "green" : valProv[id] <= bornes[1] ? "yellow" : valProv[id] <= bornes[2] ? "orange" : "red",
          showVal: valProv[id] + " " + uniteCarte
        }))), "")}
      </div>
    </div>` };
};

/* ==============================================================
   DSR : planification familiale sur donnees reelles
============================================================== */
VIEWS["dsr-pf"] = () => {
  const crumbs = ["Santé Reproductive", "Planification familiale"];
  const et = `<div class="ph"><div class="ph-tag">Planification familiale · DSR</div><div class="ph-title">Planification familiale</div>`;
  if (!DSRN) return { crumbs, html: et + `<div class="ph-sub">Données DSR en cours de chargement.</div></div>` };
  const prev = cidDerniere(DSRN.indicateurs.prev_contra.serie, DSRN.meta.mois_max);
  const acc = cidDerniere(DSRN.indicateurs.accept_contra.serie, DSRN.meta.mois_max);
  /* Acceptation du post-partum immédiat, indicateur retenu par la DSR. */
  const pp = dsrMedianeProv("accept_pp");

  const sommeNat = code => {
    const s = {};
    if (!DSRP) return s;
    Object.keys(DSRP.provinces).forEach(pv => {
      const serie = DSRP.provinces[pv][code] || {};
      Object.keys(serie).forEach(p => { if (serie[p] != null) s[p] = (s[p] || 0) + serie[p]; });
    });
    return s;
  };
  const longues = sommeNat("acc_implants"), courtes = sommeNat("acc_courtes");
  const jeunes = sommeNat("acc_moins19"), adultes = sommeNat("acc_plus20");
  const dL = cidDerniere(longues, DSRP ? DSRP.meta.mois_max : null);
  const dC = courtes[dL.p] != null ? courtes[dL.p] : null;
  const partJeunes = {};
  Object.keys(jeunes).forEach(p => {
    const tot = (jeunes[p] || 0) + (adultes[p] || 0);
    if (tot > 0) partJeunes[p] = Math.round(jeunes[p] / tot * 1000) / 10;
  });
  const dJ = cidDerniere(partJeunes, DSRP ? DSRP.meta.mois_max : null);

  const valProv = {};
  let derPProv = null;
  if (DSRP) {
    Object.keys(PROV_CANON).forEach(id => {
      const d = cidDerniere((DSRP.provinces[PROV_CANON[id]] || {}).prev_contra, DSRP.meta.mois_max);
      valProv[id] = d.v == null ? null : Math.round(d.v * 10) / 10;
      if (d.p && (!derPProv || d.p > derPProv)) derPProv = d.p;
    });
  }

  return { crumbs, html: et + `<div class="ph-sub">Prévalence et acceptation issues du relevé national, volumes de nouvelles acceptantes agrégés depuis le relevé provincial. Aucun indicateur composite au delà de la source.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Prévalence contraceptive", prev.v == null ? null : Math.round(prev.v * 10) / 10, "%", "Cible 2027 : 30% · " + (prev.p ? cidMois(prev.p) : ""), "", "flat", pevRag(prev.v, 30))}
        ${kpi("Acceptation des contraceptifs", acc.v == null ? null : Math.round(acc.v * 10) / 10, "%", "nouvelles utilisatrices · " + (acc.p ? cidMois(acc.p) : ""), "", "flat", acc.v == null ? "na" : "green")}
        ${kpi("Nouvelles acceptantes · méthodes longues", dL.v == null ? null : cidFmtNb(dL.v), "", "implants et DIU · " + (dL.p ? cidMois(dL.p) : "ND") + (dC != null ? " · méthodes courtes " + cidFmtNb(dC) : ""), "", "flat", dL.v == null ? "na" : "green")}
        ${kpi("Part des moins de 19 ans", dJ.v, "%", "parmi les nouvelles acceptantes · " + (dJ.p ? cidMois(dJ.p) : "ND"), "", "flat", dJ.v == null ? "na" : "green")}
      </div>
      ${card("Indicateurs retenus par la direction", "Méthodes modernes, post-partum immédiat et continuité de l'approvisionnement", `
        <div class="kpi-grid">
          ${kpi("Contraception du post-partum immédiat", pp.v, "%", "Médiane des " + pp.n + " provinces · " + (pp.p ? cidMois(pp.p) : "ND"), "", "flat",
                pp.v == null ? "na" : pp.v >= 30 ? "green" : pp.v >= 15 ? "yellow" : pp.v >= 5 ? "orange" : "red")}
          ${dsrKpiAttente("Prévalence contraceptive moderne", "%", "ventilation par méthode de la prévalence contraceptive")}
          ${dsrKpiAttente("Formations sanitaires sans rupture d'une méthode traceuse", "%", "SIGL, dénombrement des formations déclarantes et en rupture")}
        </div>`,
        "")}
      <div class="g-2-1">
        ${card("Nouvelles acceptantes par mois · national", "Somme des 23 provinces · méthodes longues et courtes", renderLineChart([
          { name: "Implants et DIU", data: cidAnnee(longues, 2026), color: "#1F3864", style: "solid" },
          { name: "Pilules et injectables", data: cidAnnee(courtes, 2026), color: "#B4913C", style: "solid" },
        ]), DSRP ? "Source : " + DSRP.meta.source : "")}
        ${card("Prévalence contraceptive par province · " + (derPProv ? cidMois(derPProv) : "ND"), "Vert ≥ 30 · jaune ≥ 20 · orange ≥ 10 · rouge en deçà · gris ND",
          DSRP ? cidCarte(valProv, { couleur: v => v == null ? "#C5C7CA" : v >= 30 ? "#2E7D32" : v >= 20 ? "#C9A227" : v >= 10 ? "#D97B29" : "#B3372F" }) : '<div class="cid-res-note">Relevé provincial non chargé.</div>', "")}
      </div>
    </div>` };
};

/* ==============================================================
   DSR : sante des adolescents et des jeunes
   Les trois indicateurs retenus supposent une ventilation par age
   absente du releve transmis. Le seul element disponible porte sur
   le recrutement en planification familiale des moins de dix-neuf
   ans : il est affiche pour ce qu'il mesure, sans tenir lieu de
   prevalence ni de taux de grossesse.
============================================================== */
VIEWS["dsr-sraj"] = () => {
  const crumbs = ["Santé Reproductive", "Santé des adolescents"];
  const et = `<div class="ph"><div class="ph-tag">Santé des adolescents et des jeunes · DSR</div>
    <div class="ph-title">Santé des adolescents</div>`;
  if (!DSRP) return { crumbs, html: et + `<div class="ph-sub">Relevé provincial DSR en cours de chargement.</div></div>` };

  const jeunes = dsrSommeProv("acc_moins19"), adultes = dsrSommeProv("acc_plus20");
  const part = {};
  Object.keys(jeunes).forEach(p => {
    const tot = (jeunes[p] || 0) + (adultes[p] || 0);
    if (tot > 0) part[p] = Math.round(jeunes[p] / tot * 1000) / 10;
  });
  const dJ = cidDerniere(part, DSRP.meta.mois_max);
  const dV = cidDerniere(jeunes, DSRP.meta.mois_max);

  const partProv = {}; let derP = null;
  Object.keys(PROV_CANON).forEach(id => {
    const pv = DSRP.provinces[PROV_CANON[id]] || {};
    const j = cidDerniere(pv.acc_moins19, DSRP.meta.mois_max);
    const a = cidDerniere(pv.acc_plus20, DSRP.meta.mois_max);
    const tot = (j.v || 0) + (a.v || 0);
    partProv[id] = tot > 0 ? Math.round(j.v / tot * 1000) / 10 : null;
    if (j.p && (!derP || j.p > derP)) derP = j.p;
  });
  const hauts = Object.keys(partProv).filter(id => partProv[id] != null)
    .sort((a, b) => partProv[b] - partProv[a]).slice(0, 8);

  return { crumbs, html: et + `<div class="ph-sub">Composante retenue par la direction. Les indicateurs de grossesse et d'accouchement chez les adolescentes demandent une ventilation par tranche d'âge que le relevé ne porte pas encore.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${dsrKpiAttente("Grossesses précoces, dix à dix-neuf ans", "%", "grossesses ventilées par tranche d'âge")}
        ${dsrKpiAttente("Accouchements chez les adolescentes", "%", "accouchements ventilés par tranche d'âge")}
        ${dsrKpiAttente("Prévalence contraceptive, dix à vingt-quatre ans", "%", "prévalence contraceptive ventilée par âge")}
        ${kpi("Part des moins de 19 ans parmi les nouvelles acceptantes", dJ.v, "%",
              "Relevé provincial agrégé · " + (dJ.p ? cidMois(dJ.p) : "ND"), "", "flat", dJ.v == null ? "na" : "green")}
      </div>
      <div class="g-2-1">
        ${card("Recrutement des moins de 19 ans en planification familiale", "Effectif mensuel et part dans le total des nouvelles acceptantes", renderLineChart([
          { name: "Moins de 19 ans", data: cidAnnee(jeunes, 2026), color: "#8C4A5E", style: "solid" },
          { name: "20 ans et plus", data: cidAnnee(adultes, 2026), color: "#989A9D", style: "solid" },
        ]), `Source : ${(DSRP.meta.source)}.`)}
        ${card("Portée de l'indicateur", "Portée de la seule série disponible", `
          <div class="cid-res-note">La part des moins de dix-neuf ans porte sur les femmes qui se présentent pour une première contraception. Elle décrit la composition du recrutement, elle ne dit rien du nombre d'adolescentes couvertes rapporté à leur effectif dans la population. Une part élevée peut signaler un bon accès des jeunes comme un faible recours des femmes plus âgées.</div>
          <div class="cid-res-note" style="margin-top:10px;">Les trois indicateurs retenus par la direction supposent tous une variable ventilée par tranche d'âge : grossesses de dix à dix-neuf ans, accouchements de dix à dix-neuf ans, utilisatrices de dix à vingt-quatre ans. La demande est à porter auprès de la DPSIS pour que ces désagrégations soient ouvertes dans le rapportage, faute de quoi la composante restera en ND.</div>`,
          "")}
      </div>
      <div class="g-2-1">
        ${card("Part des moins de 19 ans par province · " + (derP ? cidMois(derP) : "ND"), "Parmi les nouvelles acceptantes · gris ND",
          cidCarte(partProv, { couleur: v => v == null ? "#C5C7CA" : v >= 30 ? "#1F3864" : v >= 20 ? "#4A6B9A" : v >= 10 ? "#8FA6C4" : "#CBD5E2" }),
          "")}
        ${card("Provinces où les jeunes pèsent le plus dans le recrutement", "Part des moins de 19 ans", renderBars(hauts.map(id => ({
          label: cidProvNom(id), val: partProv[id], target: null, rag: "na", showVal: String(partProv[id]).replace(".", ",") + "%"
        }))), "")}
      </div>
    </div>` };
};

/* ==============================================================
   DSR : sante communautaire, en attente de source dediee
============================================================== */
VIEWS["dsr-com"] = () => ({
  crumbs: ["Santé Reproductive", "Santé communautaire"],
  html: `
    <div class="ph"><div class="ph-tag">En attente de source</div><div class="ph-title">Santé communautaire</div>
    <div class="ph-sub">Activités des agents de santé communautaire, causeries et références vers les formations sanitaires.</div></div>
    <div class="content"><div class="attente-carte">
      <div class="attente-ic">◷</div>
      <div class="attente-corps">
        <div class="attente-titre">Cette vue attend sa source de données</div>
        <div class="attente-txt">Les relevés DSR déposés dans le Drive couvrent la santé maternelle, la planification familiale et les stocks SR, sans volet communautaire. La vue s'alimentera dès qu'un extrait du rapportage communautaire sera déposé.</div>
        <div class="attente-repli">En attendant, l'information la plus proche se trouve ici :
          <button class="cid-rail-sb" onclick="selectSub('dsr','dsr-explo')">Explorateur des indicateurs →</button>
          <button class="cid-rail-sb" onclick="selectSub('dsr','dsr-pf')">Planification familiale →</button></div>
      </div>
    </div></div>`
});

/* ==============================================================
   DSR : stocks des produits de sante reproductive
============================================================== */
VIEWS["dsr-stock"] = () => {
  const crumbs = ["Santé Reproductive", "Stocks produits SR"];
  const et = `<div class="ph"><div class="ph-tag">Stocks SR · DSR</div><div class="ph-title">Stocks des produits de santé reproductive</div>`;
  if (!DSRP) return { crumbs, html: et + `<div class="ph-sub">Données DSR provinciales en cours de chargement.</div></div>` };
  const PRODS = [["stock_implant", "Implants (Implanon)"], ["stock_noristerat", "Injectables (Noristerat)"], ["stock_oxytocine", "Oxytocine injectable"]];
  if (!window.__dsrProd || !PRODS.some(([c]) => c === window.__dsrProd)) window.__dsrProd = "stock_oxytocine";
  const prod = window.__dsrProd;
  const lib = PRODS.find(([c]) => c === prod)[1];

  const valProv = {};
  let derPProv = null;
  const natSerie = {};
  Object.keys(PROV_CANON).forEach(id => {
    const s = (DSRP.provinces[PROV_CANON[id]] || {})[prod] || {};
    Object.keys(s).forEach(p => { if (s[p] != null) natSerie[p] = (natSerie[p] || 0) + s[p]; });
    const d = cidDerniere(s, DSRP.meta.mois_max);
    valProv[id] = d.v;
    if (d.p && (!derPProv || d.p > derPProv)) derPProv = d.p;
  });
  const dNat = cidDerniere(natSerie, DSRP.meta.mois_max);
  const prec = dNat.p ? natSerie[cidPrec(dNat.p)] : null;
  const delta = dNat.v != null && prec ? Math.round((dNat.v - prec) / prec * 100) : null;
  const aZero = Object.keys(valProv).filter(id => valProv[id] === 0);

  return { crumbs, html: et + `<div class="ph-sub">Stocks de fin de mois relevés par province dans DHIS2, sans consommation moyenne mensuelle disponible : le niveau se lit en tendance et ne se convertit pas en mois de stock.</div></div>
    <div class="content">
      ${cidChips(PRODS.map(([v, l]) => ({ v, l })), "__dsrProd", prod)}
      <div class="kpi-grid">
        ${kpi("Stock cumulé des provinces", dNat.v == null ? null : cidFmtNb(dNat.v), "unités", lib + " · " + (dNat.p ? cidMois(dNat.p) : "ND"), delta == null ? "" : (delta >= 0 ? "+" : "") + delta + "% vs mois précédent", delta == null ? "flat" : delta >= 0 ? "up" : "down", dNat.v == null ? "na" : "green")}
        ${kpi("Provinces renseignées", Object.values(valProv).filter(v => v != null).length, "/ 23", dNat.p ? cidMois(dNat.p) : "", "", "flat", "green")}
        ${kpi("Provinces à stock nul", aZero.length, "", aZero.length ? aZero.map(cidProvNom).slice(0, 3).join(", ") + (aZero.length > 3 ? "…" : "") : "aucune", "", "flat", aZero.length ? "orange" : "green")}
        ${kpi("Série disponible", cidMois(DSRP.meta.mois_min) + " · " + cidMois(DSRP.meta.mois_max), "", "avec référence 2025", "", "flat", "na")}
      </div>
      <div class="g-2-1">
        ${card("Stock par province · " + (derPProv ? cidMois(derPProv) : "ND"), "Teinte bleue selon le volume · gris ND",
          cidCarte(valProv, { couleur: cidEchelleVolume(valProv), format: v => v == null ? "ND" : cidFmtNb(v) + " unités" }), "Source : " + DSRP.meta.source)}
        ${card("Somme des provinces · 2026 contre 2025", lib, renderLineChart([
          { name: "2026", data: cidAnnee(natSerie, 2026), color: "#1F3864", style: "solid" },
          { name: "2025", data: cidAnnee(natSerie, 2025), color: "#989A9D", style: "dash" },
        ]), "")}
      </div>
    </div>` };
};

/* ==============================================================
   PNT : en attente de source
============================================================== */
VIEWS["prog-tb"] = () => ({
  crumbs: ["Programmes verticaux", "PNLT · Tuberculose"],
  html: `
    <div class="ph"><div class="ph-tag">En attente de source</div><div class="ph-title">Tuberculose · détection et traitement</div>
    <div class="ph-sub">Notification, succès thérapeutique et co-infection TB et VIH.</div></div>
    <div class="content"><div class="attente-carte">
      <div class="attente-ic">◷</div>
      <div class="attente-corps">
        <div class="attente-titre">Cette vue attend sa source de données</div>
        <div class="attente-txt">Aucun export du PNT ne figure encore dans le dépôt Drive. La vue s'alimentera dès le dépôt du premier relevé trimestriel du programme.</div>
      </div>
    </div></div>`
});
