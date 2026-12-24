"use strict";
/* Referentiel : provinces, zones agroclimatiques, domaines et indicateurs
   du PDA, arborescence des programmes (barre laterale). */

/* 23 provinces. short : nom abrege unique pour les etiquettes de carte
   et les listes serrees. gR et gC : rang et colonne dans une grille schematique
   (ouest vers est, nord vers sud). */
const PROVINCES = [
  { id:"TIB", name:"Tibesti",            short:"Tibesti",    gR:1, gC:1 },
  { id:"BRK", name:"Borkou",             short:"Borkou",     gR:1, gC:2 },
  { id:"EOU", name:"Ennedi-Ouest",       short:"Ennedi-O.",  gR:1, gC:3 },
  { id:"EES", name:"Ennedi-Est",         short:"Ennedi-E.",  gR:1, gC:4 },
  { id:"KAN", name:"Kanem",              short:"Kanem",      gR:2, gC:1 },
  { id:"BAR", name:"Bahr-el-Gazel",      short:"Bahr-el-G.",        gR:2, gC:2 },
  { id:"BAT", name:"Batha",              short:"Batha",      gR:2, gC:3 },
  { id:"WAD", name:"Wadi-Fira",          short:"Wadi-Fira",  gR:2, gC:4 },
  { id:"LAC", name:"Lac",                short:"Lac",        gR:3, gC:1 },
  { id:"HDL", name:"Hadjer-Lamis",       short:"Hadjer-L.",  gR:3, gC:2 },
  { id:"GUE", name:"Guéra",              short:"Guéra",      gR:3, gC:3 },
  { id:"OUA", name:"Ouaddaï",            short:"Ouaddaï",    gR:3, gC:4 },
  { id:"NDJ", name:"N'Djamena",          short:"N'Djamena",  gR:4, gC:1 },
  { id:"CBG", name:"Chari-Baguirmi",     short:"Chari-B.",   gR:4, gC:2 },
  { id:"SAL", name:"Salamat",            short:"Salamat",    gR:4, gC:3 },
  { id:"SIL", name:"Sila",               short:"Sila",       gR:4, gC:4 },
  { id:"MKO", name:"Mayo-Kebbi-Ouest",   short:"Mayo-Kebbi-O.",  gR:5, gC:1 },
  { id:"MKE", name:"Mayo-Kebbi-Est",     short:"Mayo-Kebbi-E.",  gR:5, gC:2 },
  { id:"TAN", name:"Tandjilé",           short:"Tandjilé",   gR:5, gC:3 },
  { id:"MAN", name:"Mandoul",            short:"Mandoul",    gR:5, gC:4 },
  { id:"MCH", name:"Moyen-Chari",        short:"Moyen-C.",   gR:5, gC:5 },
  { id:"LOO", name:"Logone-Occidental",  short:"Logone-Occ.",   gR:6, gC:2 },
  { id:"LOE", name:"Logone-Oriental",    short:"Logone-Or.",  gR:6, gC:3 },
];

/* Provinces couvertes par le Protocole d'Accord (PDA), volet vaccination.
   Toute mention du nombre de provinces PDA se calcule sur cette liste. */
const PDA_PROVINCES = [
  "BAT", "CBG", "GUE", "HDL", "KAN", "LAC",
  "LOO", "LOE", "MKE", "NDJ", "OUA", "SIL", "WAD",
  "SAL", "MAN", "TAN"
];

/* Zones agroclimatiques. Couleurs : gamme sequentielle de l'accent, du
   plus sec au plus humide. Le nombre de provinces se calcule sur PROV_ZONE. */
const ZONES = {
  SAH: {
    id:"SAH",
    name:"Saharienne",
    desc:"Zone désertique nord · pluviométrie < 200 mm/an",
    color:PAL.serie4,
    textDark:true,
  },
  SHL: {
    id:"SHL",
    name:"Sahélienne",
    desc:"Zone semi-aride centre · 200 à 800 mm/an",
    color:PAL.serie2,
    textDark:true,
  },
  SDN: {
    id:"SDN",
    name:"Soudanienne",
    desc:"Zone humide sud · 800 à 1 200 mm/an",
    color:PAL.serie1,
    textDark:false,
  },
};

/* Province vers zone (source du decoupage non documentee dans le depot) */
const PROV_ZONE = {
  TIB:"SAH", BRK:"SAH", EOU:"SAH", EES:"SAH",
  KAN:"SHL", BAR:"SHL", BAT:"SHL", WAD:"SHL",
  LAC:"SHL", HDL:"SHL", GUE:"SHL", OUA:"SHL",
  NDJ:"SHL", CBG:"SHL", SAL:"SHL", SIL:"SHL",
  MKO:"SDN", MKE:"SDN", TAN:"SDN", MAN:"SDN",
  MCH:"SDN", LOO:"SDN", LOE:"SDN",
};
Object.values(ZONES).forEach(z => { z.count = Object.values(PROV_ZONE).filter(v => v === z.id).length; });

/* Domaines du PDA. */
const PDA_DOMAINS = [
  { id:"D1", code:"D1", label:"Gestion et financement" },
  { id:"D2", code:"D2", label:"Offre de services" },
  { id:"D3", code:"D3", label:"Surveillance épidémiologique" },
  { id:"D4", code:"D4", label:"Communication" },
  { id:"D5", code:"D5", label:"Logistique et chaîne du froid" },
  { id:"D6", code:"D6", label:"Gestion des données" },
  { id:"D7", code:"D7", label:"Renforcement des capacités" },
];

/* Indicateurs du PDA par domaine (obj : cible en %, dir : sens attendu) */
const PDA_IND = {
  D1: [
    { id:"d1_01", l:"Réunions coord. PDA",              obj:80,  dir:"gte" },
    { id:"d1_02", l:"CTA-PEV réalisées",                obj:80,  dir:"gte" },
    { id:"d1_03", l:"CCIA réalisées",                   obj:80,  dir:"gte" },
    { id:"d1_04", l:"Revues semestrielles PDA",         obj:80,  dir:"gte" },
    { id:"d1_05", l:"Revues trimestrielles provinces",  obj:100, dir:"gte" },
    { id:"d1_06", l:"Provinces fonds reçus à temps",    obj:100, dir:"gte" },
    { id:"d1_07", l:"Districts fonds à temps",          obj:100, dir:"gte" },
    { id:"d1_08", l:"Pièces justificatives validées",   obj:100, dir:"gte" },
    { id:"d1_09", l:"Missions supervision financière",  obj:100, dir:"gte" },
  ],
  D2: [
    { id:"d2_01", l:"Couverture Penta 1",               obj:90,  dir:"gte" },
    { id:"d2_02", l:"Couverture Penta 3",               obj:90,  dir:"gte" },
    { id:"d2_03", l:"Couverture VAR 2",                 obj:90,  dir:"gte" },
    { id:"d2_04", l:"Couverture VPI 2",                 obj:90,  dir:"gte" },
    { id:"d2_05", l:"Abandon Penta1 → Penta3",          obj:10,  dir:"lte" },
    { id:"d2_06", l:"Districts Penta3 ≥ 80 %",           obj:100, dir:"gte" },
    { id:"d2_07", l:"Stratégies avancées",              obj:80,  dir:"gte" },
    { id:"d2_08", l:"Stratégies mobiles",               obj:80,  dir:"gte" },
    { id:"d2_09", l:"Enfants complètement vaccinés",    obj:90,  dir:"gte" },
  ],
  D3: [
    { id:"d3_01", l:"PFA notifiés sous 7 jours",        obj:80,  dir:"gte" },
    { id:"d3_02", l:"Taux PFA non polio",               obj:null,dir:"cnt" },
    { id:"d3_03", l:"Prélèvements rougeole DS ≥ 1",     obj:80,  dir:"gte" },
    { id:"d3_04", l:"Prélèvements fièvre jaune DS ≥ 1", obj:80,  dir:"gte" },
    { id:"d3_05", l:"Notification méningite à temps",   obj:80,  dir:"gte" },
    { id:"d3_06", l:"MAPI graves notifiées",            obj:null,dir:"cnt" },
    { id:"d3_07", l:"Zones ayant notifié PFA",          obj:80,  dir:"gte" },
  ],
  D4: [
    { id:"d4_01", l:"Causeries éducatives FOSA",        obj:80,  dir:"gte" },
    { id:"d4_02", l:"Causeries communautaires",         obj:80,  dir:"gte" },
  ],
  D5: [
    { id:"d5_01", l:"CdF fonctionnelle DS",             obj:80,  dir:"gte" },
    { id:"d5_02", l:"CdF fonctionnelle CS",             obj:80,  dir:"gte" },
    { id:"d5_03", l:"Zones avec ruptures antigènes",    obj:0,   dir:"lte" },
    { id:"d5_04", l:"Zones avec moyen roulant",         obj:80,  dir:"gte" },
    { id:"d5_05", l:"Distribution DSN→DS délai",        obj:100, dir:"gte" },
    { id:"d5_06", l:"Distribution DSN→DS quantité",     obj:100, dir:"gte" },
  ],
  D6: [
    { id:"d6_01", l:"Réunions monitorage DS",           obj:80,  dir:"gte" },
    { id:"d6_02", l:"Complétude DHIS2",                 obj:90,  dir:"gte" },
    { id:"d6_03", l:"Promptitude DHIS2",                obj:90,  dir:"gte" },
    { id:"d6_04", l:"DQS réalisé",                      obj:80,  dir:"gte" },
    { id:"d6_05", l:"LQAS réalisé",                     obj:80,  dir:"gte" },
  ],
  D7: [
    { id:"d7_01", l:"Supervisions formatives réalisées",obj:80,  dir:"gte" },
    { id:"d7_02", l:"Agents formés DHIS2",              obj:80,  dir:"gte" },
    { id:"d7_03", l:"Agents formés vaccination",        obj:80,  dir:"gte" },
    { id:"d7_04", l:"Superviseurs formés",              obj:80,  dir:"gte" },
  ],
};

/* Arborescence de la barre laterale. Champs lus : id, icon (code court
   affiche dans la pastille), label, priority, groupe, masque ; pour les
   sous-sections : id, label, g (famille), pda. */
const PROGRAMS = [
  {
    id:"min", icon:"MIN", label:"Aperçu ministériel",
    priority:true, groupe:"Pilotage",
    sub:[
      { id:"min-overview", label:"Aperçu ministériel" },
    ]
  },
  {
    id:"cousp", icon:"CHO", label:"Surveillance · COUSP",
    groupe:"Veille et riposte",
    sub:[
      { id:"cousp-sitrep",  label:"Rapport de situation" },
      { id:"cousp-alert",   label:"Foyers actifs" },
      { id:"cousp-surv",    label:"Riposte au choléra" },
      { id:"cousp-deepdive", label:"Analyse approfondie" },
    ]
  },
  {
    id:"vacc", icon:"PEV", label:"Vaccination · PEV",
    groupe:"Programmes prioritaires",
    sub:[
      { id:"vacc-apercu",    label:"Aperçu du programme", g:"Synthèses" },
      { id:"vacc-deepdive",  label:"Analyse approfondie", g:"Synthèses" },
      { id:"vacc-couv",      label:"Couverture vaccinale",g:"Résultats" },
      { id:"vacc-zd",        label:"Zéro-dose",           g:"Résultats" },
      { id:"vacc-surv",      label:"Surveillance épidémio.", g:"Résultats" },
      { id:"vacc-intrants",  label:"Vaccins & intrants",  g:"Moyens" },
      { id:"vacc-cold",      label:"Chaîne du froid",     g:"Moyens" },
      { id:"vacc-super",     label:"Supervision et monitorage",        g:"Conduite du programme" },
      { id:"vacc-sup-effet", label:"Grille de supervision",     g:"Conduite du programme" },
      { id:"vacc-coord",     label:"Coordination",        g:"Conduite du programme" },
      { id:"vacc-palu",      label:"Vaccin antipaludique",g:"Dispositifs dédiés" },
      { id:"vacc-pda",       label:"PDA · Protocole d'Accord", pda:true, g:"Dispositifs dédiés" },
    ]
  },
  {
    id:"dsr", icon:"DSR", label:"Santé reproductive",
    groupe:"Programmes prioritaires",
    sub:[
      { id:"dsr-apercu",   label:"Aperçu du programme",  g:"Synthèses" },
      { id:"dsr-explo",    label:"Explorateur des indicateurs", g:"Synthèses" },
      { id:"dsr-deepdive", label:"Analyse approfondie",  g:"Synthèses" },
      { id:"dsr-mat",      label:"Santé maternelle",      g:"Continuum de soins" },
      { id:"dsr-neonat",   label:"Santé néonatale",       g:"Continuum de soins" },
      { id:"dsr-sraj",     label:"Santé des adolescents", g:"Continuum de soins" },
      { id:"dsr-pf",       label:"Planification familiale", g:"Planification familiale" },
      { id:"dsr-stock",    label:"Stocks produits SR",    g:"Planification familiale" },
      { id:"dsr-com",      label:"Santé communautaire",   g:"Relais communautaire" },
    ]
  },
  {
    id:"prog", icon:"PRG", label:"Programmes verticaux",
    groupe:"Programmes prioritaires",
    sub:[
      { id:"prog-palu",     label:"PNLP · Paludisme" },
      { id:"prog-nut",      label:"Nutrition" },
      { id:"prog-vih",      label:"PSLS · VIH" },
      { id:"prog-soins",    label:"Soins curatifs" },
      { id:"prog-recouv",   label:"Recouvrement des coûts" },
      { id:"prog-tb",       label:"PNLT · Tuberculose" },
    ]
  },
  {
    id:"rh", icon:"RH", label:"Ressources humaines",
    groupe:"Fonctions d'appui",
    sub:[
      { id:"rh-apercu",  label:"Aperçu du capital humain", g:"Synthèses" },
      { id:"rh-repart",  label:"Allocation et écarts",     g:"Répartition" },
      { id:"rh-statut",  label:"Statuts et continuité",    g:"Répartition" },
      { id:"rh-qualif",  label:"Qualifications",       g:"Compétences" },
      { id:"rh-form",    label:"Agents en formation",      g:"Compétences" },
      { id:"rh-metier",  label:"Personnel par service",    g:"Effet sur le service" },
      { id:"rh-service", label:"Effectifs et service",     g:"Effet sur le service" },
      { id:"c10-moyens", label:"Intégrations à la fonction publique", g:"Chantier 10" },
    ]
  },
  {
    id:"diem", icon:"INF", label:"Infrastructures sanitaires",
    groupe:"Fonctions d'appui",
    sub:[
      { id:"diem-apercu", label:"État du parc",         g:"Synthèses" },
      { id:"diem-dd",     label:"Analyse approfondie",  g:"Synthèses" },
      { id:"diem-prov",   label:"Lecture provinciale",  g:"Parc bâti" },
      { id:"diem-fonct",  label:"Fonctionnalité des HD",   g:"Parc bâti" },
      { id:"diem-equip",  label:"Équipements et mobilité", g:"Équipements" },
      { id:"diem-cdf",    label:"État du parc froid",   g:"Chaîne du froid" },
      { id:"diem-cdf-renouv", label:"Vieillissement et renouvellement", g:"Chaîne du froid" },
      { id:"c10-traj",   label:"Ouvrages livrés de 2022 à 2026",       g:"Chantier 10" },
      { id:"c10-compo",  label:"Composition et financement", g:"Chantier 10" },
    ]
  },
  {
    id:"dpml", icon:"LOG", label:"Logistique · Intrants",
    groupe:"Fonctions d'appui",
    sub:[
      { id:"dpml-dispo",    label:"Stocks de fin de mois" },
      { id:"dpml-rupt",     label:"Ruptures de stock" },
      { id:"dpml-perim",    label:"Péremption" },
    ]
  },
  {
    id:"dpsis", icon:"SI", label:"Système d'information",
    groupe:"Fonctions d'appui",
    sub:[
      { id:"dpsis-comp",     label:"Complétude & promptitude", g:"Transmission" },
      { id:"dpsis-explo",    label:"Explorateur du rapportage",   g:"Transmission" },
      { id:"dpsis-qual",     label:"Qualité des données",     g:"Qualité des séries" },
      { id:"dpsis-pev-qual", label:"Séries PEV",                  g:"Qualité des séries" },
      { id:"dpsis-dsr-qual", label:"Séries DSR",                  g:"Qualité des séries" },
      { id:"dpsis-carte",    label:"Carte sanitaire · Répertoire", g:"Référentiel" },
    ]
  },

  {
    id:"explor", icon:"EXP", label:"Explorateur & alertes",
    groupe:"Outils transversaux",
    sub:[
      { id:"explor-comp",  label:"Comparateur de provinces" },
      { id:"explor-alert", label:"Alertes actives" },
      { id:"explor-rech",  label:"Recherche & export" },
      { id:"explor-dd",    label:"Analyse approfondie" },
      { id:"explor-mdo",   label:"Carte des maladies sous surveillance" },
    ]
  },
  {
    id:"fonc", icon:"FON", label:"Fonctionnalité des programmes",
    groupe:"Outils transversaux",
    sub:[
      { id:"fonc-vue",   label:"État de fonctionnalité" },
      { id:"fonc-carte", label:"Lecture provinciale" },
      { id:"fonc-suivi", label:"Suivi mensuel" },
      { id:"fonc-dd",    label:"Analyse approfondie" },
    ]
  },
  {
    id:"cadre", icon:"IND", label:"Cadre d'indicateurs",
    groupe:"Outils transversaux",
    sub:[
      { id:"cadre-suivi", label:"Indicateurs retenus par direction" },
    ]
  },
  {
    id:"simu", icon:"SIM", label:"Simulation de scénarios",
    groupe:"Outils transversaux",
    sub:[
      { id:"vacc-scenario", label:"Simulation de scénarios" },
      { id:"inference",   label:"Tests d'inférence" },
      { id:"econometrie", label:"Tests économétriques" },
      { id:"simu-dd",     label:"Analyse approfondie" },
    ]
  },
  {
    id:"sao", icon:"SAO", label:"Défi santé Sao",
    groupe:"Outils transversaux",
    sub:[
      { id:"sao-league", label:"Classement des provinces" },
    ]
  },
];
