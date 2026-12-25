"use strict";
/* Sante de la reproduction (DSR) : registre des indicateurs retenus par
   chaque direction (lu par la vue cadre-suivi), lecture des releves
   national et provincial, vues du continuum de soins, de la planification
   familiale, des adolescents et des stocks SR.
   Les vues dsr-com et prog-tb sont definies dans 27-surcouche-demo.js. */

/* Indicateurs retenus par la DSR pour le cadre de suivi SMNI, completes des
   indicateurs adosses a la consultation prenatale (PNLP, PNPTME). code nul :
   variable non transmise, l'indicateur reste en ND. tuile : cible du
   registre (inverse quand une valeur basse est bonne, plage pour un repere
   en intervalle). */
const DSR_RETENUS = [
  /* Sante maternelle */
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de mortalité maternelle en milieu hospitalier", calc: { num: "Décès maternels survenus en formation sanitaire, multipliés par 100 000", den: "Naissances vivantes en formation sanitaire" }, tuile: { cible: 700, inverse: true }, ajout: true,
    code: "mort_mat_hosp", niv: "national et provincial", unite: "/100 000", src: "Relevé SMI du DHIS2 national et relevé provincial DSR" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de couverture de la CPN 1", calc: { num: "Femmes enceintes vues au moins une fois en consultation prénatale", den: "Grossesses attendues sur la période" }, tuile: { cible: null, inverse: false }, ajout: false,
    code: "cpn1", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de couverture de la CPN 4", calc: { num: "Femmes enceintes ayant effectué au moins quatre consultations prénatales", den: "Grossesses attendues sur la période" }, tuile: { cible: CID_CIBLES_NAT.cpn4.v, inverse: false }, ajout: false,
    code: "cpn4", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR",
    voisin: "Le relevé national reste sous 3 % sur toute la série, incompatible avec la CPN 1 du même mois : écart signalé à la DPSIS, affiché sans correction." },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux d'accouchements assistés par personnel qualifié", calc: { num: "Accouchements assistés par un personnel de santé qualifié", den: "Accouchements attendus sur la période" }, tuile: { cible: CID_CIBLES_NAT.acc_qualifie.v, inverse: false }, ajout: false,
    code: "acc_qualifie", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de césarienne", calc: { num: "Césariennes réalisées", den: "Naissances attendues sur la période" }, tuile: { cible: null, inverse: false, plage: [5, 15] }, ajout: false,
    code: "cesarienne", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR" },
  { dir: "DSR", grp: "Santé maternelle", lib: "Proportion des femmes référées pour complications obstétricales", calc: { num: "Femmes référées vers un niveau supérieur pour complication obstétricale", den: "Femmes ayant présenté une complication obstétricale" }, ajout: true,
    code: null, unite: "%", src: "Registre de référence et contre-référence, à extraire du DHIS2",
    voisin: "La série disponible porte la proportion d'accouchements avec complication, qui mesure la survenue et non la référence." },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de couverture en CPoN", calc: { num: "Femmes ayant effectué au moins une consultation postnatale dans les six semaines suivant l'accouchement", den: "Accouchements attendus sur la période" }, tuile: { cible: 70, inverse: false }, ajout: false,
    code: "cpon", niv: "national", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR",
    voisin: "Le relevé national dépasse 100 % chaque mois depuis janvier 2026 : dénominateur à reprendre avant toute fixation de cible." },
  { dir: "DSR", grp: "Santé maternelle", lib: "Taux de létalité des complications obstétricales", calc: { num: "Décès maternels consécutifs à une complication obstétricale", den: "Complications obstétricales prises en charge" }, ajout: true,
    code: null, unite: "%", src: "Décès maternels rapportés au nombre de complications prises en charge, couple de variables à ouvrir dans le DHIS2" },

  /* Sante de l'enfant */
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Taux de mortalité néonatale intrahospitalière", calc: { num: "Décès de nouveau-nés de zéro à vingt-huit jours survenus en structure, multipliés par 1 000", den: "Naissances vivantes institutionnelles" }, ajout: true,
    code: null, unite: "‰", src: "Décès néonatals en structure rapportés aux naissances vivantes institutionnelles, à ouvrir dans le DHIS2",
    voisin: "La mortalité périnatale est disponible : elle agrège mortinaissances et décès de la première semaine, elle ne s'y substitue pas." },
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Taux de décès néonatals précoces, de zéro à sept jours", calc: { num: "Décès de nouveau-nés de zéro à sept jours, multipliés par 1 000", den: "Naissances vivantes" }, tuile: { cible: null, inverse: true }, ajout: true,
    code: "deces_neonat", niv: "national et provincial", unite: "‰", src: "Relevé SMI du DHIS2 national et relevé provincial DSR",
    voisin: "Unité déclarée en pourcentage au national et en pour mille au provincial, pour des valeurs du même ordre : définition à trancher entre la DSR et la DPSIS." },
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Proportion de faible poids de naissance", calc: { num: "Nouveau-nés pesant moins de 2 500 grammes à la naissance", den: "Nouveau-nés pesés à la naissance" }, tuile: { cible: null, inverse: true }, ajout: true,
    code: "faible_poids", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR" },
  { dir: "DSR", grp: "Santé de l'enfant", lib: "Proportion des décès néonatals liés à l'asphyxie", calc: { num: "Décès néonatals dont la cause enregistrée est l'asphyxie", den: "Décès néonatals enregistrés" }, ajout: true,
    code: null, unite: "%", src: "Cause de décès néonatal, champ non codé dans le rapportage actuel" },

  /* Planification familiale */
  { dir: "DSR", grp: "Planification familiale", lib: "Prévalence contraceptive, toutes méthodes", calc: { num: "Femmes en âge de procréer utilisant une méthode contraceptive, quelle qu'elle soit", den: "Femmes en âge de procréer" }, tuile: { cible: null, inverse: false }, ajout: false,
    code: "prev_contra", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national et relevé provincial DSR" },
  { dir: "DSR", grp: "Planification familiale", lib: "Taux de prévalence contraceptive moderne", calc: { num: "Femmes en âge de procréer utilisant une méthode contraceptive moderne", den: "Femmes en âge de procréer" }, ajout: true,
    code: null, unite: "%", src: "Ventilation par méthode de la prévalence contraceptive, à demander au DHIS2",
    voisin: "La prévalence contraceptive toutes méthodes est disponible et sert de plafond à l'indicateur moderne." },
  { dir: "DSR", grp: "Planification familiale", lib: "Taux d'acceptation des contraceptifs du post-partum immédiat", calc: { num: "Accouchées ayant accepté une méthode contraceptive avant leur sortie de la maternité", den: "Accouchements" }, tuile: { cible: null, inverse: false }, ajout: true,
    code: "accept_pp", niv: "provincial", unite: "%", src: "Relevé provincial DSR · DHIS2",
    voisin: "Des valeurs provinciales dépassent 100 % : acceptantes et accouchements ne sont pas appariés, anomalie signalée sans correction." },
  { dir: "DSR", grp: "Planification familiale", lib: "Part des formations sanitaires sans rupture d'une méthode traceuse dans le mois", calc: { num: "Formations sanitaires n'ayant déclaré aucun jour de rupture d'une méthode traceuse dans le mois", den: "Formations sanitaires déclarantes" }, ajout: true,
    code: null, unite: "%", src: "SIGL, dénombrement des formations sanitaires déclarantes et de celles en rupture",
    voisin: "Les volumes de stock d'implants, d'injectables et d'oxytocine sont suivis, mais le dénominateur des formations déclarantes manque." },

  /* Sante des adolescents et des jeunes */
  { dir: "DSR", grp: "Santé des adolescents", lib: "Taux de grossesses précoces, dix à dix-neuf ans", calc: { num: "Grossesses enregistrées chez les femmes de dix à dix-neuf ans", den: "Grossesses attendues chez les femmes de dix à dix-neuf ans" }, ajout: true,
    code: null, unite: "%", src: "Grossesses par tranche d'âge, ventilation absente du relevé transmis" },
  { dir: "DSR", grp: "Santé des adolescents", lib: "Proportion des accouchements chez les adolescentes de dix à dix-neuf ans", calc: { num: "Accouchements de femmes de dix à dix-neuf ans", den: "Accouchements enregistrés" }, ajout: true,
    code: null, unite: "%", src: "Accouchements par tranche d'âge, ventilation absente du relevé transmis" },
  { dir: "DSR", grp: "Santé des adolescents", lib: "Taux de prévalence contraceptive chez les dix à vingt-quatre ans", calc: { num: "Utilisatrices d'une méthode contraceptive âgées de dix à vingt-quatre ans", den: "Femmes de dix à vingt-quatre ans" }, ajout: true,
    code: null, unite: "%", src: "Prévalence contraceptive ventilée par âge, à demander au DHIS2",
    voisin: "Le nombre de nouvelles acceptantes de moins de dix-neuf ans est disponible et donne la part des jeunes dans le recrutement, sans en donner la prévalence." },

  /* Prestations adossees au contact prenatal (PNLP, PNPTME) */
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

/* Registre des autres directions. Une direction dont le cadre n'est pas
   arrete y figure sans indicateur. */
const CID_AUTRES = [
  /* Cabinet du Ministre : tuiles du tableau de bord ministeriel */
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Couverture en Penta 3", calc: { num: "Enfants de moins d'un an ayant reçu la troisième dose de vaccin pentavalent", den: "Enfants de moins d'un an attendus dans la population" },
    code: "Penta3", niv: "national et provincial", unite: "%", src: "RIM PEV · DLMVSE" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Couverture de la CPN 1", calc: { num: "Femmes enceintes vues au moins une fois en consultation prénatale", den: "Grossesses attendues sur la période" },
    code: "cpn1", niv: "national et provincial", unite: "%", src: "Relevé SMI du DHIS2 national, relevé provincial DSR" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Mortalité maternelle hospitalière", calc: { num: "Décès maternels survenus en formation sanitaire, multipliés par 100 000", den: "Naissances vivantes en formation sanitaire" },
    code: "mort_mat_hosp", niv: "national et provincial", unite: "/100 000", src: "Relevé SMI du DHIS2 national, relevé provincial DSR" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Complétude du rapportage RMA", calc: { num: "Rapports mensuels d'activité reçus", den: "Rapports mensuels attendus" },
    code: "rma_comp", niv: "national et provincial", unite: "%", src: "Relevé qualité · DPSIS" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Rougeole · taux d'attaque", calc: { num: "Cas de rougeole notifiés, multipliés par 100 000", den: "Population totale" },
    code: "rougeole_att", niv: "national et provincial", unite: "/100 000", src: "Surveillance intégrée des maladies · IDS" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Stock national d'amoxicilline adulte", calc: { def: "Quantité en stock au dernier jour du mois dans les entrepôts centraux" },
    code: "trac_amox_ad", niv: "national", unite: "unités", src: "Relevé de stocks · DGPML" },
  { dir: "Cabinet du Ministre", grp: "Tableau de bord ministériel", lib: "Quatre tuiles restantes du tableau de bord", calc: { def: "Mode de calcul à définir avec les indicateurs eux-mêmes" },
    code: null, unite: "", src: "Arbitrage du Cabinet sur les indicateurs complétant les six premières tuiles",
    voisin: "Le tableau de bord est annoncé à dix indicateurs et six sont branchés sur une source réelle. Les quatre autres attendent une décision." },

  /* COUSP : veille cholera */
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Cas cumulés", calc: { def: "Somme des cas notifiés depuis le début de l'épisode, tous districts atteints" },
    code: "chol_cas", niv: "district", unite: "effectif", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Décès cumulés", calc: { def: "Somme des décès notifiés depuis le début de l'épisode" },
    code: "chol_deces", niv: "district", unite: "effectif", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Létalité globale", calc: { num: "Décès cumulés, multipliés par 100", den: "Cas dont l'issue est renseignée" },
    code: "chol_cfr", niv: "district", unite: "%", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Décès communautaires et leur part dans les décès", calc: { num: "Décès survenus hors structure de santé, multipliés par 100", den: "Décès cumulés" },
    code: null, unite: "%", src: "Lieu de décès, champ non codé dans la liste linéaire de surveillance",
    voisin: "Le tableau de bord porte l'emplacement de l'indicateur, à brancher une fois le champ codé." },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Taux d'attaque par district", calc: { num: "Cas notifiés dans le district, multipliés par 100 000", den: "Population du district" },
    code: "chol_attaque", niv: "district", unite: "/100 000", src: "Liste linéaire, populations du rapport de situation",
    voisin: "Les populations de N'Djamena Centre et Est y sont reprises à l'identique : les taux de ces deux districts restent en ND." },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Statut de confirmation par district", calc: { def: "Niveau de preuve le plus élevé atteint dans le district : culture positive, puis test rapide positif, puis cas suspect. Un district sans notification depuis dix jours passe en foyer éteint." },
    code: "chol_conf", niv: "district", unite: "culture, TDR, suspect, éteint", src: "Résultats de laboratoire · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "État de déshydratation à l'admission", calc: { num: "Cas relevant d'un degré de déshydratation donné, multipliés par 100", den: "Cas dont le degré de déshydratation est renseigné" },
    code: "chol_desh", niv: "province et national", unite: "%", src: "Liste linéaire de surveillance · COUSP" },
  { dir: "COUSP", grp: "Riposte au choléra", lib: "Structure par âge et par sexe des cas", calc: { def: "Effectifs de cas par tranche d'âge et par sexe, rapportés à la structure par âge de la population du pays" },
    code: "chol_pyr", niv: "national", unite: "effectif", src: "Liste linéaire, rapportée à la structure de population du pays" },

  /* Directions dont le cadre reste a transmettre */
  { dir: "DLMVSE", grp: "Programme élargi de vaccination", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction de la lutte contre la maladie, la vaccination et la santé de l'environnement",
    voisin: "Le tableau de bord affiche quinze antigènes, l'abandon spécifique et la qualité du rapportage. La liste des indicateurs que la direction retient pour son pilotage n'a pas encore été transmise." },
  { dir: "DPSIS", grp: "Système d'information sanitaire", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction de la planification et du système d'information sanitaire",
    voisin: "Complétude et promptitude du rapportage sont suivies. Le cadre de qualité des données que la direction retient reste à formaliser." },
  { dir: "DGPML", grp: "Pharmacie et logistique", lib: "Cadre d'indicateurs à arrêter", calc: { def: "Mode de calcul à arrêter avec les indicateurs" },
    code: null, unite: "", src: "Direction générale de la pharmacie, du médicament et des laboratoires",
    voisin: "Stocks de fin de mois, ruptures et péremptions sont suivis sur les traceurs. La liste des traceurs retenus reste à valider." },
  /* DIEM */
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

/* Analyse approfondie et controle de qualite DSR : charges ici pour que
   toutes les vues DSR puissent lire leurs reserves. Etat : "attente",
   "pret" ou "absent". */
let DSRDD = null;
let DSRQ = null;
const DSR_ETAT = { dd: "attente", q: "attente" };
cidJSON("dsr_deepdive.json").then(j => {
  DSRDD = j; DSR_ETAT.dd = j ? "pret" : "absent";
  if (["dsr-deepdive", "dsr-apercu"].includes(state.sub)) renderMain();
});
cidJSON("dsr_qualite.json").then(j => {
  DSRQ = j; DSR_ETAT.q = j ? "pret" : "absent";
  if (state.sub && state.sub.indexOf("dsr") >= 0) renderMain();
});

/* ---------- unites et formats ---------- */
const DSR_UNITES = { "p.100000": "/100 000", "p.1000": "‰" };
function dsrUnite(u) { return DSR_UNITES[u] || u || ""; }
function dsrDec(u) { return ["/100 000", "unités", "femmes", "effectif"].includes(u) ? 0 : 1; }
/* Une proportion hors de 0 a 100 % ne mesure rien : numerateur ou
   denominateur faux. */
function dsrHorsBornes(v, u) { return u === "%" && v != null && (v > 100 || v < 0); }
function dsrFmt(v, u) {
  if (u === "%" && v != null && v < 0) return pevNb(v, 1) + '\u00a0% <span class="hors-bornes" title="Proportion négative : valeur à revoir">hors bornes</span>';
  if (u === "%") return cidPct(v, 1);
  const s = pevNb(v, dsrDec(u));
  return s === "ND" || !u ? s : s + "\u00a0" + u;
}
function dsrFmtTexte(v, u) {
  if (u === "%" && v != null && v < 0) return pevNb(v, 1) + "\u00a0% (hors bornes)";
  if (u === "%") return cidPctTexte(v, 1);
  const s = pevNb(v, dsrDec(u));
  return s === "ND" || !u ? s : s + "\u00a0" + u;
}
function dsrMediane(liste) {
  const t = liste.filter(x => x != null).sort((a, b) => a - b);
  if (!t.length) return null;
  const m = t.length >> 1;
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}
const DSR_CHARGEMENT = `<div class="ph-sub">Données DSR en cours de chargement.</div></div>`;
function dsrEntete(tag, titre) {
  return `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">${titre}</div>`;
}

/* ---------- cibles et statuts ---------- */
/* GATPA n'est pas au registre : cible reprise de la vue d'ensemble DSR,
   source non documentee. */
const DSR_CIBLES_HORS_REGISTRE = { gatpa: { cible: 90, inverse: false } };
/* Sens de lecture : -1 quand une valeur haute est defavorable. */
const DSR_SENS = { mort_mat_hosp: -1, deces_neonat: -1, mortinat: -1, faible_poids: -1 };
/* Indicateurs pour lesquels un zero mensuel provincial est douteux
   (absence de saisie plausible) : affiche tel quel, jamais en vert. */
const DSR_ZERO_DOUTEUX = ["mort_mat_hosp", "deces_neonat", "mortinat", "faible_poids"];

function dsrRepere(code) {
  const i = DSR_RETENUS.find(x => x.code === code && x.tuile);
  return i ? i.tuile : (DSR_CIBLES_HORS_REGISTRE[code] || null);
}
function dsrZeroDouteux(code, v) { return v === 0 && DSR_ZERO_DOUTEUX.includes(code); }
/* Statut RAG d'une valeur, d'apres le registre. Sans cible : "na". */
function dsrStatut(code, v, u) {
  if (v == null || dsrHorsBornes(v, u) || dsrZeroDouteux(code, v)) return "na";
  const t = dsrRepere(code);
  if (!t) return "na";
  if (t.plage) return v >= t.plage[0] && v <= t.plage[1] ? "green" : "yellow";
  if (t.cible == null) return "na";
  if (t.inverse) return v <= t.cible ? "green" : v <= t.cible * 1.5 ? "orange" : "red";
  return pevRag(v, t.cible);
}
function dsrACible(code) { const t = dsrRepere(code); return !!(t && (t.cible != null || t.plage)); }
function dsrFmtCible(v, u) {
  const s = cidNb(v, Number.isInteger(v) ? 0 : 1);
  return s === "ND" || !u ? s : s + "\u00a0" + u;
}
/* Espaces insecables dans le libelle et dans la valeur : la ligne ne se
   coupe qu'entre les deux ("Cible :" puis "≤ 700 /100 000"). */
function dsrCibleTexte(code, u) {
  const t = dsrRepere(code), ins = x => String(x).replace(/ /g, "\u00a0");
  if (t && t.plage) return `Repère\u00a0: ${ins(t.plage[0] + " à " + t.plage[1] + " %")}`;
  if (!t || t.cible == null) return code === "cpn1" ? "Aucune cible nationale" : "Sans cible au registre";
  return "Cible\u00a0: " + ins((t.inverse ? "≤ " : "") + dsrFmtCible(t.cible, u));
}
/* Ecart en points de pourcentage, signe et accorde. */
function dsrPts(d) { return pevPoints(d, 1, true); }
/* Periode ecrite en clair : "2025-01 à 2026-06" devient "janvier 2025 à juin 2026". */
function dsrPeriodeTexte(s) { return String(s || "ND").replace(/\b(\d{4})-(\d{2})\b/g, (m) => cidMois(m)); }
/* Serie annuelle arrondie pour l'affichage des graphiques. */
function dsrAnnee(serie, an, dec) {
  const k = Math.pow(10, dec);
  return cidAnnee(serie, an).map(v => v == null ? null : Math.round(v * k) / k);
}
/* Reserve de lecture issue du controle de qualite DSR, ou null. */
function dsrReserve(code) {
  const src = DSRQ || DSRDD;
  const s = src && src.struct ? src.struct.find(x => x.i === code) : null;
  return s ? s.motif : null;
}
function dsrReserveHtml(code) {
  const m = dsrReserve(code);
  return m ? `<span class="dsrv-reserve">Lecture réservée : ${m}</span>` : "";
}

/* ---------- lecture des releves ---------- */
function dsrLireNat(code) {
  const ind = DSRN && code ? DSRN.indicateurs[code] : null;
  if (!ind) return { p: null, v: null, u: "" };
  const d = cidDerniere(ind.serie, DSRN.meta.mois_max);
  return { p: d.p, v: d.v, u: dsrUnite(ind.unite) };
}
function dsrUniteProv(code) {
  return DSRP && DSRP.indicateurs[code] ? dsrUnite(DSRP.indicateurs[code].unite) : "";
}
function dsrLibProv(code) {
  return DSRP && DSRP.indicateurs[code] ? DSRP.indicateurs[code].libelle : code;
}
function dsrValeur(id, code, p) {
  const s = (DSRP.provinces[PROV_CANON[id]] || {})[code];
  return s && s[p] != null ? s[p] : null;
}
function dsrNbProv() { return Object.keys(PROV_CANON).length; }
/* Mois de lecture commun a toutes les provinces : le plus recent ou au
   moins la moitie des provinces declarent, a defaut le plus recent
   renseigne. Melanger les mois d'une province a l'autre fausserait la
   comparaison. */
function dsrPeriodeCommune(code) {
  if (!DSRP) return null;
  const ids = Object.keys(PROV_CANON), seuil = Math.ceil(ids.length / 2);
  const per = new Set();
  ids.forEach(id => {
    const s = (DSRP.provinces[PROV_CANON[id]] || {})[code] || {};
    Object.keys(s).forEach(p => { if (s[p] != null && p <= DSRP.meta.mois_max) per.add(p); });
  });
  const tri = Array.from(per).sort().reverse();
  const compte = p => ids.filter(id => dsrValeur(id, code, p) != null).length;
  return tri.find(p => compte(p) >= seuil) || tri[0] || null;
}
/* Valeurs provinciales au mois commun. */
function dsrValProv(code) {
  const val = {};
  if (!DSRP) return { val, per: null, n: 0 };
  const per = dsrPeriodeCommune(code);
  Object.keys(PROV_CANON).forEach(id => { val[id] = per ? dsrValeur(id, code, per) : null; });
  return { val, per, n: Object.values(val).filter(v => v != null).length };
}
/* Mediane non ponderee des provinces : les releves ne donnent pas les
   denominateurs, aucune agregation ponderee n'est possible. */
function dsrMedianeProv(code) {
  const { val, per, n } = dsrValProv(code);
  return { v: dsrMediane(Object.values(val)), p: per, n };
}
function dsrMedianeTexte(m) {
  return `Médiane non pondérée de ${m.n} province${m.n > 1 ? "s" : ""} sur ${dsrNbProv()} · ${m.p ? cidMois(m.p) : "ND"}`;
}
/* Somme provinciale d'un effectif par mois, avec le nombre de provinces
   declarantes. Les valeurs negatives sont exclues et rendues a part. */
function dsrSommeProv(code) {
  const somme = {}, n = {}, exclus = [];
  if (!DSRP) return { somme, n, exclus };
  Object.keys(PROV_CANON).forEach(id => {
    const s = (DSRP.provinces[PROV_CANON[id]] || {})[code] || {};
    Object.keys(s).forEach(p => {
      const v = s[p];
      if (v == null || p > DSRP.meta.mois_max) return;
      if (v < 0) { exclus.push({ id, p, v }); return; }
      somme[p] = (somme[p] || 0) + v; n[p] = (n[p] || 0) + 1;
    });
  });
  return { somme, n, exclus };
}
function dsrExclusTexte(exclus, u) {
  if (!exclus.length) return "";
  return `<div class="dsrv-note">${exclus.length} valeur${exclus.length > 1 ? "s" : ""} négative${exclus.length > 1 ? "s" : ""} exclue${exclus.length > 1 ? "s" : ""} des sommes, signalée${exclus.length > 1 ? "s" : ""} sans correction : `
    + exclus.slice().sort((a, b) => a.p < b.p ? 1 : -1).map(x => `${cidProvNom(x.id)} (${cidMois(x.p)}, ${dsrFmtTexte(x.v, u)})`).join(", ") + ".</div>";
}
/* Part des moins de 19 ans parmi les nouvelles acceptantes d'un mois,
   sur les provinces qui declarent les deux tranches d'age. */
function dsrPartJeunes(ids, p) {
  let j = 0, t = 0, n = 0;
  ids.forEach(id => {
    const a = dsrValeur(id, "acc_moins19", p), b = dsrValeur(id, "acc_plus20", p);
    if (a == null || b == null || a < 0 || b < 0) return;
    j += a; t += a + b; n++;
  });
  return { v: t > 0 ? j / t * 100 : null, n };
}

/* ---------- couleurs et legendes ---------- */
const DSR_ECHELLE = ["accentPale", "serie4", "accentClair", "serie2", "accent"];
function dsrVar(nom) {
  return "var(--c-" + nom.replace(/[A-Z]/g, c => "-" + c.toLowerCase()).replace(/([a-z])(\d)/, "$1-$2") + ")";
}
function dsrPastille(nom) { return `<i class="dsrv-p" style="background:${dsrVar(nom)}"></i>`; }
/* Bornes des quintiles de la distribution observee, valeurs hors bornes
   exclues. */
function dsrBornes(valeurs, u) {
  const v = valeurs.filter(x => x != null && !dsrHorsBornes(x, u)).sort((a, b) => a - b);
  if (v.length < 5) return [];
  return [0.2, 0.4, 0.6, 0.8].map(f => v[Math.floor(v.length * f)]);
}
function dsrClasse(v, bornes) { let k = 0; while (k < bornes.length && v >= bornes[k]) k++; return k; }
function dsrNomRelatif(code, u, bornes, v) {
  if (v == null) return "nd";
  if (dsrHorsBornes(v, u)) return "vigilancePale";
  if (dsrZeroDouteux(code, v)) return "ndPale";
  return bornes.length ? DSR_ECHELLE[dsrClasse(v, bornes)] : "accentClair";
}
function dsrNomStatut(code, u, v) {
  if (v == null) return "nd";
  if (dsrHorsBornes(v, u)) return "vigilancePale";
  if (dsrZeroDouteux(code, v)) return "ndPale";
  return { green: "ok", yellow: "attention", orange: "vigilance", red: "critique" }[dsrStatut(code, v, u)] || "nd";
}
function dsrLegendeFin(code, u) {
  return (u === "%" ? `<span>${dsrPastille("vigilancePale")}hors de 0 à 100 % : hors bornes</span>` : "")
    + (DSR_ZERO_DOUTEUX.includes(code) ? `<span>${dsrPastille("ndPale")}zéro déclaré, à confirmer</span>` : "")
    + `<span>${dsrPastille("nd")}ND</span>`;
}
/* Classes relatives : quintiles des valeurs du mois, sans norme. */
function dsrLegendeRelative(code, u) {
  const sens = DSR_SENS[code] || 0;
  const libs = ["premier cinquième, valeurs basses", "deuxième", "troisième", "quatrième", "cinquième, valeurs hautes"];
  return `<div class="fn-lg">${DSR_ECHELLE.map((nom, k) => `<span>${dsrPastille(nom)}${libs[k]}</span>`).join("")}${dsrLegendeFin(code, u)}</div>`
    + `<div class="dsrv-note">Classes relatives aux provinces du mois, sans norme${sens < 0 ? " ; une valeur haute est défavorable" : sens > 0 ? " ; une valeur haute est favorable" : ""}.</div>`;
}
function dsrLegendeStatut(code, u) {
  const t = dsrRepere(code) || {};
  let it;
  if (t.plage) it = [["ok", `dans le repère ${t.plage[0]} à ${t.plage[1]} %`], ["attention", "hors repère"]];
  else if (t.inverse) it = [["ok", "≤ " + dsrFmtCible(t.cible, u)], ["vigilance", "jusqu'à 1,5 fois la cible"], ["critique", "au-delà"]];
  else it = [["ok", "cible atteinte, " + dsrFmtCible(t.cible, u)], ["attention", "80 % de la cible ou plus"], ["critique", "en deçà"]];
  return `<div class="fn-lg">${it.map(([n, l]) => `<span>${dsrPastille(n)}${l}</span>`).join("")}${dsrLegendeFin(code, u)}</div>`;
}
/* Carte provinciale coloree selon le registre (statut) ou, sans cible,
   selon les quintiles. */
function dsrCarte(code, val) {
  const u = dsrUniteProv(code);
  const statut = dsrACible(code);
  const bornes = statut ? [] : dsrBornes(Object.values(val), u);
  const nom = v => statut ? dsrNomStatut(code, u, v) : dsrNomRelatif(code, u, bornes, v);
  return cidCarte(val, { couleur: v => PAL[nom(v)], format: v => dsrFmtTexte(v, u) })
    + (statut ? dsrLegendeStatut(code, u) : dsrLegendeRelative(code, u));
}
/* Barres des provinces les plus eloignees de la cible ou les plus
   exposees. */
function dsrBarresProv(code, val, defavorableEnHaut) {
  const u = dsrUniteProv(code), t = dsrRepere(code) || {};
  const ids = Object.keys(val).filter(id => val[id] != null)
    .sort((a, b) => defavorableEnHaut ? val[b] - val[a] : val[a] - val[b]).slice(0, 8);
  const max = u === "%" ? 100 : Math.max(1, ...ids.map(id => val[id]));
  return renderBars(ids.map(id => ({
    label: cidProvNom(id), val: val[id], max,
    target: t.cible != null ? t.cible : null,
    rag: dsrStatut(code, val[id], u), showVal: dsrFmt(val[id], u)
  })));
}

/* ---------- chiffres cles ---------- */
function dsrKpi(lib, v, u, meta, rag) {
  if (v == null) return kpi(lib, null, "", meta, "", "flat", "na");
  const hb = dsrHorsBornes(v, u);
  const unite = u === "%" ? "%" + (hb ? ' <span class="hors-bornes" title="Taux supérieur à 100 % : dénominateur à revoir">hors bornes</span>' : "") : u;
  return kpi(lib, cidNb(v, dsrDec(u)), unite, meta, "", "flat", hb ? "na" : (rag || "na"));
}
/* Chiffre cle national d'un indicateur, avec sa cible et sa reserve. */
function dsrKpiNat(lib, code, d) {
  const meta = dsrCibleTexte(code, d.u) + " · " + (d.p ? cidMois(d.p) : "ND") + dsrReserveHtml(code);
  return dsrKpi(lib, d.v, d.u, meta, dsrStatut(code, d.v, d.u));
}
/* Indicateur en attente de source : ND, et le releve attendu a la place
   de la cible. */
function dsrKpiAttente(lib, src) {
  return kpi(lib, null, "", "Source attendue : " + src, "", "flat", "na");
}

/* ---------- registre ---------- */
/* Mode de calcul en fraction numerateur sur denominateur, ou definition. */
function cidModeCalcul(c) {
  if (!c) return '<span class="dsrv-o">à préciser</span>';
  if (c.def) return `<span class="cad-def">${c.def}</span>`;
  return `<span class="cad-frac"><span class="cad-num">${c.num}</span><span class="cad-den">${c.den}</span></span>`;
}
function cidRegistre(dir) {
  return dir ? CID_CADRE.filter(i => i.dir === dir) : CID_CADRE;
}
/* Tableau d'alimentation du registre, par direction puis composante. */
function dsrTableauSources(dir, sansDir) {
  const reg = cidRegistre(dir);
  let out = "";
  CID_DIR_ORDRE.forEach(dd => {
    const lignes = reg.filter(i => i.dir === dd);
    if (!lignes.length) return;
    let g0 = "";
    if (!sansDir) {
      const a = lignes.filter(x => x.code).length;
      out += `<tr class="dsrv-reg-dir"><td colspan="5">${dd}<span class="dsrv-reg-n">${a} sur ${lignes.length} alimenté${a > 1 ? "s" : ""}</span></td></tr>`;
    }
    lignes.forEach(i => {
      if (i.grp !== g0) { g0 = i.grp; out += `<tr class="dsrv-reg-grp"><td colspan="5">${g0}</td></tr>`; }
      out += `<tr>
        <td class="dsrv-reg-ind">${i.lib}</td>
        <td class="dsrv-reg-calc">${cidModeCalcul(i.calc)}</td>
        <td>${i.unite || ""}</td>
        <td>${i.code ? `<span class="pill green">alimenté</span> <span class="dsrv-o">relevé ${i.niv}</span>` : `<span class="pill na">en attente</span>`}</td>
        <td>${i.src}${i.voisin ? `<div class="dsrv-o">${i.voisin}</div>` : ""}</td>
      </tr>`;
    });
  });
  const tot = reg.length, n = reg.filter(i => i.code).length;
  const aj = reg.filter(i => i.ajout).length, ajOk = reg.filter(i => i.ajout && i.code).length;
  return `<div class="dsrv-defile"><table class="dsrv-reg"><thead><tr><th scope="col">Indicateur retenu</th><th scope="col">Mode de calcul</th><th scope="col">Unité</th><th scope="col">État</th><th scope="col">Source</th></tr></thead>
    <tbody>${out}</tbody></table></div>
    <div class="dsrv-bilan">${n} des ${tot} indicateurs recensés sont alimentés par les relevés déposés.
    ${aj ? `Sur les ${aj} indicateurs ajoutés à la demande de la direction de la santé de la reproduction, ${ajOk} sont servis et ${aj - ajOk} attendent l'ouverture de leur variable.` : ""}
    Les indicateurs en attente restent en ND jusqu'au branchement de leur variable dans le registre.</div>`;
}

/* ---------- vues ---------- */
VIEWS["dsr-mat"] = () => {
  const crumbs = ["Santé reproductive", "Santé maternelle"];
  const et = dsrEntete("Santé maternelle · DSR", "Santé maternelle · continuum de soins");
  if (!DSRN) return { crumbs, html: et + DSR_CHARGEMENT };
  const cpn1 = dsrLireNat("cpn1"), cpn4 = dsrLireNat("cpn4"), acc = dsrLireNat("acc_qualifie"),
        mm = dsrLireNat("mort_mat_hosp"), cpon = dsrLireNat("cpon"), gatpa = dsrLireNat("gatpa"),
        compl = dsrLireNat("compl_acc"), cesa = dsrLireNat("cesarienne");
  const td2 = dsrMedianeProv("td2"), syph = dsrMedianeProv("syphilis");
  const barre = (label, code, d) => ({ label, val: d.v, target: (dsrRepere(code) || {}).cible || null,
    rag: dsrStatut(code, d.v, d.u), showVal: dsrFmt(d.v, d.u) });

  const choix = [["mort_mat_hosp", "Mortalité maternelle"], ["cpn1", "CPN 1"], ["acc_qualifie", "Accouchements assistés"], ["gatpa", "GATPA"]];
  const carteInd = choix.some(([c]) => c === window.__dsrMatCarte) ? window.__dsrMatCarte : "mort_mat_hosp";
  const prov = DSRP ? dsrValProv(carteInd) : { val: {}, per: null, n: 0 };
  const inverse = !!(dsrRepere(carteInd) || {}).inverse;
  const libCarte = dsrLibProv(carteInd);

  return { crumbs, html: et + `<div class="ph-sub">Relevé national de ${cidMois(DSRN.meta.mois_max)}, détail provincial de ${cidMois(prov.per)}. Valeurs telles que transmises, ND pour toute absence.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${dsrKpiNat("CPN 1", "cpn1", cpn1)}
        ${dsrKpiNat("CPN 4", "cpn4", cpn4)}
        ${dsrKpiNat("Accouchements assistés", "acc_qualifie", acc)}
        ${dsrKpiNat("Mortalité maternelle hospitalière", "mort_mat_hosp", mm)}
      </div>
      <div class="grid-2">
        ${card("Continuum de la grossesse à l'accouchement", "Relevé national · " + cidMois(DSRN.meta.mois_max), renderBars([
          barre("CPN 1", "cpn1", cpn1), barre("CPN 4", "cpn4", cpn4), barre("Acc. assisté", "acc_qualifie", acc),
          barre("GATPA", "gatpa", gatpa), barre("CPoN", "cpon", cpon)
        ]) + (dsrHorsBornes(cpon.v, cpon.u) ? `<div class="dsrv-note">CPoN au-dessus de 100 % : la barre est tronquée à 100 %, la valeur est celle du relevé.</div>` : ""),
          "Source : " + pevSource(DSRN.meta.source))}
        ${card("Mortalité maternelle hospitalière · série nationale", "Pour 100 000 naissances vivantes en formation sanitaire", pevCourbe([
          { name: "2026", data: dsrAnnee(DSRN.indicateurs.mort_mat_hosp.serie, 2026, 0), color: PAL.serie1, style: "solid" },
          { name: "2025", data: dsrAnnee(DSRN.indicateurs.mort_mat_hosp.serie, 2025, 0), color: PAL.serie3, style: "dashed" }
        ]), "")}
      </div>
      ${card("Indicateurs adossés à la consultation prénatale", "Contenu attendu de la CPN", `
        <div class="kpi-grid">
          ${dsrKpi("Vaccination antitétanique TD2+", td2.v, "%", dsrMedianeTexte(td2))}
          ${dsrKpi("Dépistage de la syphilis en CPN 1", syph.v, "%", dsrMedianeTexte(syph))}
          ${dsrKpiAttente("Trois doses de sulfadoxine-pyriméthamine", "PNLP")}
          ${dsrKpiAttente("Dépistage VIH en CPN 1 avec résultat rendu", "PNPTME")}
          ${dsrKpiAttente("Femmes enceintes positives au VIH mises sous traitement", "PNPTME")}
          ${dsrKpiAttente("Charge virale supprimée chez les femmes enceintes traitées", "PNPTME")}
        </div>`, "")}
      ${cidChips(choix.map(([v, l]) => ({ v, l })), "__dsrMatCarte", carteInd)}
      <div class="g-2-1">
        ${card(libCarte + " par province · " + cidMois(prov.per), dsrCibleTexte(carteInd, dsrUniteProv(carteInd)) + " · " + prov.n + " provinces renseignées",
          DSRP ? dsrCarte(carteInd, prov.val) : '<div class="cid-res-note">Relevé provincial non chargé.</div>', DSRP ? "Source : " + pevSource(DSRP.meta.source) : "")}
        ${card(inverse ? "Provinces les plus exposées" : "Provinces les plus éloignées de la cible", libCarte,
          DSRP ? dsrBarresProv(carteInd, prov.val, inverse) : "", "")}
      </div>
      ${card("Complications obstétricales", "Référence, prise en charge et issue des complications", `
        <div class="kpi-grid">
          ${dsrKpiNat("Accouchements avec complication", "compl_acc", compl)}
          ${dsrKpiNat("Taux de césarienne", "cesarienne", cesa)}
          ${dsrKpiAttente("Femmes référées pour complications obstétricales", "registre de référence et contre-référence")}
          ${dsrKpiAttente("Létalité des complications obstétricales", "décès maternels rapportés aux complications prises en charge")}
        </div>`, "")}
    </div>` };
};

VIEWS["dsr-neonat"] = () => {
  const crumbs = ["Santé reproductive", "Santé néonatale"];
  const et = dsrEntete("Santé néonatale · DSR", "Santé néonatale");
  if (!DSRN) return { crumbs, html: et + DSR_CHARGEMENT };
  const nn = dsrLireNat("deces_neonat"), fp = dsrLireNat("faible_poids"), pn = dsrLireNat("mort_perinat");
  const mortinat = dsrMedianeProv("mortinat");
  const choix = [["deces_neonat", "Décès néonatals précoces"], ["faible_poids", "Faible poids de naissance"], ["mortinat", "Mortinatalité"]];
  const carteInd = choix.some(([c]) => c === window.__dsrNeoCarte) ? window.__dsrNeoCarte : "deces_neonat";
  const prov = DSRP ? dsrValProv(carteInd) : { val: {}, per: null, n: 0 };
  const libCarte = dsrLibProv(carteInd);
  const uProvNN = dsrUniteProv("deces_neonat");

  return { crumbs, html: et + `<div class="ph-sub">Relevé national de ${cidMois(DSRN.meta.mois_max)}, détail provincial de ${cidMois(prov.per)}. Valeurs telles que transmises, ND pour toute absence.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${dsrKpiNat("Décès néonatals précoces", "deces_neonat", nn)}
        ${dsrKpiNat("Faible poids de naissance", "faible_poids", fp)}
        ${dsrKpiAttente("Mortalité néonatale intrahospitalière", "décès néonatals en structure rapportés aux naissances vivantes institutionnelles")}
        ${dsrKpiAttente("Part des décès néonatals liés à l'asphyxie", "cause de décès néonatal, champ non codé")}
      </div>
      <div class="grid-2">
        ${card("Décès néonatals précoces et faible poids · séries nationales", "Relevé mensuel, 2026 et 2025", pevCourbe([
          { name: "Décès néonatals précoces 2026 (" + nn.u + ")", data: dsrAnnee(DSRN.indicateurs.deces_neonat.serie, 2026, 1), color: PAL.serie1, style: "solid" },
          { name: "Faible poids de naissance 2026 (" + fp.u + ")", data: dsrAnnee(DSRN.indicateurs.faible_poids.serie, 2026, 1), color: PAL.serie2, style: "solid" },
          { name: "Décès néonatals précoces 2025 (" + nn.u + ")", data: dsrAnnee(DSRN.indicateurs.deces_neonat.serie, 2025, 1), color: PAL.serie3, style: "dashed" }
        ]), "Source : " + pevSource(DSRN.meta.source))}
        ${card("Limites des deux séries", "Séries voisines et unités déclarées", `
          <table class="tbl-s">
            <tr><th scope="col">Série voisine</th><th scope="col" class="num">Valeur</th><th scope="col">Périmètre</th></tr>
            <tr><td><strong>Mortalité périnatale</strong></td><td class="num">${dsrFmt(pn.v, pn.u)}</td>
              <td>Relevé national, mortinaissances et décès de la première semaine · ${cidMois(pn.p)}</td></tr>
            <tr><td><strong>Mortinatalité</strong></td><td class="num">${dsrFmt(mortinat.v, dsrUniteProv("mortinat"))}</td>
              <td>${dsrMedianeTexte(mortinat)}</td></tr>
          </table>
          <div class="dsrv-note">La mortalité périnatale agrège mortinaissances et décès de la première semaine : elle ne tient pas lieu de mortalité néonatale intrahospitalière, qui rapporte les décès en structure aux naissances vivantes institutionnelles.</div>
          <div class="dsrv-note">Les décès néonatals précoces sont déclarés en « ${nn.u || "ND"} » dans le relevé national et en « ${uProvNN || "ND"} » dans le relevé provincial. L'unité de chaque source est reprise sans arbitrage, la définition reste à trancher par la DSR et la DPSIS.</div>`, "")}
      </div>
      ${cidChips(choix.map(([v, l]) => ({ v, l })), "__dsrNeoCarte", carteInd)}
      <div class="g-2-1">
        ${card(libCarte + " par province · " + cidMois(prov.per), prov.n + " provinces renseignées",
          DSRP ? dsrCarte(carteInd, prov.val) : '<div class="cid-res-note">Relevé provincial non chargé.</div>',
          DSRP ? "Source : " + pevSource(DSRP.meta.source) : "")}
        ${card("Provinces les plus exposées", libCarte, DSRP ? dsrBarresProv(carteInd, prov.val, true) : "", "")}
      </div>
    </div>` };
};

VIEWS["dsr-pf"] = () => {
  const crumbs = ["Santé reproductive", "Planification familiale"];
  const et = dsrEntete("Planification familiale · DSR", "Planification familiale");
  if (!DSRN) return { crumbs, html: et + DSR_CHARGEMENT };
  const prev = dsrLireNat("prev_contra"), acc = dsrLireNat("accept_contra");
  const pp = dsrMedianeProv("accept_pp");
  const ids = Object.keys(PROV_CANON);
  const longues = dsrSommeProv("acc_implants"), courtes = dsrSommeProv("acc_courtes");
  const pL = DSRP ? dsrPeriodeCommune("acc_implants") : null;
  const pJ = DSRP ? dsrPeriodeCommune("acc_moins19") : null;
  const jeunes = pJ ? dsrPartJeunes(ids, pJ) : { v: null, n: 0 };
  const prevProv = DSRP ? dsrValProv("prev_contra") : { val: {}, per: null, n: 0 };
  const effectif = (S, p) => `${cidMois(p)} · somme de ${p ? S.n[p] || 0 : 0} provinces sur ${ids.length}`;

  return { crumbs, html: et + `<div class="ph-sub">Prévalence et acceptation issues du relevé national, nouvelles acceptantes sommées depuis le relevé provincial.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${dsrKpiNat("Prévalence contraceptive", "prev_contra", prev)}
        ${dsrKpiNat("Acceptation des contraceptifs", "accept_contra", acc)}
        ${dsrKpi("Nouvelles acceptantes · implants et DIU", pL ? longues.somme[pL] : null, "femmes",
            effectif(longues, pL) + (pL && courtes.somme[pL] != null ? " · pilules et injectables : " + cidNb(courtes.somme[pL]) : ""))}
        ${dsrKpi("Part des moins de 19 ans", jeunes.v, "%", `Parmi les nouvelles acceptantes · ${cidMois(pJ)} · ${jeunes.n} provinces`)}
      </div>
      ${card("Indicateurs retenus par la direction", "Méthodes modernes, post-partum immédiat et continuité de l'approvisionnement", `
        <div class="kpi-grid">
          ${dsrKpi("Contraception du post-partum immédiat", pp.v, "%", dsrMedianeTexte(pp))}
          ${dsrKpiAttente("Prévalence contraceptive moderne", "ventilation par méthode de la prévalence contraceptive")}
          ${dsrKpiAttente("Formations sanitaires sans rupture d'une méthode traceuse", "SIGL, dénombrement des formations déclarantes et en rupture")}
        </div>`, "")}
      <div class="g-2-1">
        ${card("Nouvelles acceptantes par mois · 2026", "Somme des provinces déclarantes", pevCourbe([
          { name: "Implants et DIU", data: cidAnnee(longues.somme, 2026), color: PAL.serie1, style: "solid" },
          { name: "Pilules et injectables", data: cidAnnee(courtes.somme, 2026), color: PAL.serie2, style: "solid" }
        ]) + dsrExclusTexte(longues.exclus.concat(courtes.exclus), "femmes"), DSRP ? "Source : " + pevSource(DSRP.meta.source) : "")}
        ${card("Prévalence contraceptive par province · " + cidMois(prevProv.per), prevProv.n + " provinces renseignées",
          DSRP ? dsrCarte("prev_contra", prevProv.val) : '<div class="cid-res-note">Relevé provincial non chargé.</div>', "")}
      </div>
    </div>` };
};

VIEWS["dsr-sraj"] = () => {
  const crumbs = ["Santé reproductive", "Santé des adolescents"];
  const et = dsrEntete("Santé des adolescents et des jeunes · DSR", "Santé des adolescents");
  if (!DSRP) return { crumbs, html: et + `<div class="ph-sub">Relevé provincial DSR en cours de chargement.</div></div>` };
  const ids = Object.keys(PROV_CANON);
  const jeunes = dsrSommeProv("acc_moins19"), adultes = dsrSommeProv("acc_plus20");
  const per = dsrPeriodeCommune("acc_moins19");
  const nat = per ? dsrPartJeunes(ids, per) : { v: null, n: 0 };
  const partProv = {};
  ids.forEach(id => { partProv[id] = per ? dsrPartJeunes([id], per).v : null; });
  const nProv = Object.values(partProv).filter(v => v != null).length;
  const hauts = ids.filter(id => partProv[id] != null).sort((a, b) => partProv[b] - partProv[a]).slice(0, 8);
  const bornes = dsrBornes(Object.values(partProv), "%");

  return { crumbs, html: et + `<div class="ph-sub">Les indicateurs de grossesse et d'accouchement chez les adolescentes demandent une ventilation par tranche d'âge que le relevé ne porte pas encore.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${dsrKpiAttente("Grossesses précoces, dix à dix-neuf ans", "grossesses ventilées par tranche d'âge")}
        ${dsrKpiAttente("Accouchements chez les adolescentes", "accouchements ventilés par tranche d'âge")}
        ${dsrKpiAttente("Prévalence contraceptive, dix à vingt-quatre ans", "prévalence contraceptive ventilée par âge")}
        ${dsrKpi("Part des moins de 19 ans parmi les nouvelles acceptantes", nat.v, "%", `${cidMois(per)} · ${nat.n} provinces déclarant les deux tranches d'âge`)}
      </div>
      <div class="g-2-1">
        ${card("Recrutement des moins de 19 ans en planification familiale", "Nouvelles acceptantes par mois, 2026, somme des provinces déclarantes", pevCourbe([
          { name: "Moins de 19 ans", data: cidAnnee(jeunes.somme, 2026), color: PAL.serie1, style: "solid" },
          { name: "20 ans et plus", data: cidAnnee(adultes.somme, 2026), color: PAL.serie3, style: "solid" }
        ]), "Source : " + pevSource(DSRP.meta.source) + ".")}
        ${card("Portée de l'indicateur", "Seule série disponible sur les jeunes", `
          <div class="dsrv-note">La part des moins de 19 ans porte sur les femmes qui adoptent une première méthode. Elle décrit la composition du recrutement et ne rapporte pas les adolescentes couvertes à leur effectif dans la population.</div>
          <div class="dsrv-note">Le relevé déclare deux tranches, moins de 19 ans et 20 ans et plus : la part est calculée sur leur somme, sans savoir où sont comptées les femmes de 19 ans.</div>
          <div class="dsrv-note">Les trois indicateurs retenus par la direction supposent une variable ventilée par âge, à ouvrir dans le rapportage avec la DPSIS.</div>`, "")}
      </div>
      <div class="g-2-1">
        ${card("Part des moins de 19 ans par province · " + cidMois(per), nProv + " provinces renseignées",
          cidCarte(partProv, { couleur: v => PAL[dsrNomRelatif("", "%", bornes, v)], format: v => cidPctTexte(v, 1) }) + dsrLegendeRelative("", "%"), "")}
        ${card("Provinces où les jeunes pèsent le plus dans le recrutement", "Part des moins de 19 ans", renderBars(hauts.map(id => ({
          label: cidProvNom(id), val: partProv[id], rag: "na", showVal: cidPct(partProv[id], 1)
        }))), "")}
      </div>
    </div>` };
};

VIEWS["dsr-stock"] = () => {
  const crumbs = ["Santé reproductive", "Stocks produits SR"];
  const et = dsrEntete("Stocks SR · DSR", "Stocks des produits de santé reproductive");
  if (!DSRP) return { crumbs, html: et + `<div class="ph-sub">Données DSR provinciales en cours de chargement.</div></div>` };
  const PRODS = [["stock_implant", "Implants (Implanon)"], ["stock_noristerat", "Injectables (Noristerat)"], ["stock_oxytocine", "Oxytocine injectable"]];
  const prod = PRODS.some(([c]) => c === window.__dsrProd) ? window.__dsrProd : "stock_oxytocine";
  const lib = PRODS.find(([c]) => c === prod)[1];
  const ids = Object.keys(PROV_CANON);
  const S = dsrSommeProv(prod);
  const { val, per, n } = dsrValProv(prod);
  const valCarte = {};
  ids.forEach(id => { valCarte[id] = val[id] != null && val[id] >= 0 ? val[id] : null; });
  const total = per != null ? S.somme[per] : null;
  /* Variation sur les seules provinces declarantes aux deux mois. */
  let delta = null;
  if (per) {
    const pp = cidPrec(per);
    const communs = ids.filter(id => [per, pp].every(p => { const v = dsrValeur(id, prod, p); return v != null && v >= 0; }));
    const a = communs.reduce((s, id) => s + dsrValeur(id, prod, per), 0), b = communs.reduce((s, id) => s + dsrValeur(id, prod, pp), 0);
    if (communs.length && b > 0) delta = { v: (a - b) / b * 100, n: communs.length, p: pp };
  }
  const aZero = ids.filter(id => val[id] === 0);
  const an = per ? per.slice(0, 4) : null;
  const nMois = an ? Object.keys(S.n).filter(p => p.slice(0, 4) === an).map(p => S.n[p]) : [];

  return { crumbs, html: et + `<div class="ph-sub">Stocks de fin de mois relevés par province dans DHIS2. Sans consommation moyenne mensuelle, le niveau se lit en tendance et ne se convertit pas en mois de stock.</div></div>
    <div class="content">
      ${cidChips(PRODS.map(([v, l]) => ({ v, l })), "__dsrProd", prod)}
      <div class="kpi-grid">
        ${kpi("Stock cumulé des provinces", total == null ? null : cidNb(total), "unités", lib + " · " + cidMois(per) + " · " + (S.n[per] || 0) + " provinces"
          + (delta == null ? "" : `<div class="pev-kpi-var">${pevSigne(delta.v, 0)}\u00a0% par rapport à ${cidMois(delta.p)}, sur ${delta.n} provinces</div>`),
          "", "flat", "na")}
        ${kpi("Provinces renseignées", n, "/ " + ids.length, cidMois(per), "", "flat", "na")}
        ${kpi("Provinces à stock nul", aZero.length, "", aZero.length ? aZero.map(cidProvNom).join(", ") : "aucune", "", "flat", aZero.length ? "orange" : "na")}
        ${kpi("Série disponible", `<span class="pev-kpi-txt">${pevMoisTitre(DSRP.meta.mois_min)} à ${cidMois(DSRP.meta.mois_max)}</span>`, "", "Référence : " + dsrPeriodeTexte(DSRP.meta.n1), "", "flat", "na")}
      </div>
      <div class="g-2-1">
        ${card("Stock par province · " + cidMois(per), "Teinte selon le volume · gris ND",
          cidCarte(valCarte, { couleur: cidEchelleVolume(valCarte), format: v => v == null ? "ND" : cidNb(v) + " unités" }) + cidLegendeVolume(valCarte, "Unités"), "Source : " + pevSource(DSRP.meta.source))}
        ${card("Somme des provinces · 2026 et 2025", lib + (nMois.length ? " · " + (Math.min(...nMois) === Math.max(...nMois) ? Math.min(...nMois) + " provinces déclarantes chaque mois" : Math.min(...nMois) + " à " + Math.max(...nMois) + " provinces déclarantes selon le mois") + " en " + an : ""), pevCourbe([
          { name: "2026", data: cidAnnee(S.somme, 2026), color: PAL.serie1, style: "solid" },
          { name: "2025", data: cidAnnee(S.somme, 2025), color: PAL.serie3, style: "dashed" }
        ]) + dsrExclusTexte(S.exclus, "unités"), "")}
      </div>
    </div>` };
};
