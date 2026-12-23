"use strict";
/* ==============================================================
   DATA · Provinces, Programs, Indicators
============================================================== */

// 23 PROVINCES TCHAD · Grille 5 colonnes × 6 rangées (W→E, N→S)
const PROVINCES = [
  // Row 1 · Sahara (nord)
  { id:"TIB", name:"Tibesti",            short:"Tibesti",    gR:1, gC:1 },
  { id:"BRK", name:"Borkou",             short:"Borkou",     gR:1, gC:2 },
  { id:"EOU", name:"Ennedi-Ouest",       short:"Ennedi-O.",  gR:1, gC:3 },
  { id:"EES", name:"Ennedi-Est",         short:"Ennedi-E.",  gR:1, gC:4 },
  // Row 2 · Sahel
  { id:"KAN", name:"Kanem",              short:"Kanem",      gR:2, gC:1 },
  { id:"BAR", name:"Bahr-el-Gazel",      short:"BeG",        gR:2, gC:2 },
  { id:"BAT", name:"Batha",              short:"Batha",      gR:2, gC:3 },
  { id:"WAD", name:"Wadi-Fira",          short:"Wadi-Fira",  gR:2, gC:4 },
  // Row 3 · Centre-Nord
  { id:"LAC", name:"Lac",                short:"Lac",        gR:3, gC:1 },
  { id:"HDL", name:"Hadjer-Lamis",       short:"Hadjer-L.",  gR:3, gC:2 },
  { id:"GUE", name:"Guéra",              short:"Guéra",      gR:3, gC:3 },
  { id:"OUA", name:"Ouaddaï",            short:"Ouaddaï",    gR:3, gC:4 },
  // Row 4 · Centre
  { id:"NDJ", name:"N'Djamena",          short:"N'Djamena",  gR:4, gC:1 },
  { id:"CBG", name:"Chari-Baguirmi",     short:"Chari-B.",   gR:4, gC:2 },
  { id:"SAL", name:"Salamat",            short:"Salamat",    gR:4, gC:3 },
  { id:"SIL", name:"Sila",               short:"Sila",       gR:4, gC:4 },
  // Row 5 · Sud-Centre
  { id:"MKO", name:"Mayo-Kebbi-Ouest",   short:"M-Kebbi-O",  gR:5, gC:1 },
  { id:"MKE", name:"Mayo-Kebbi-Est",     short:"M-Kebbi-E",  gR:5, gC:2 },
  { id:"TAN", name:"Tandjilé",           short:"Tandjilé",   gR:5, gC:3 },
  { id:"MAN", name:"Mandoul",            short:"Mandoul",    gR:5, gC:4 },
  { id:"MCH", name:"Moyen-Chari",        short:"Moyen-C.",   gR:5, gC:5 },
  // Row 6 · Extrême Sud
  { id:"LOO", name:"Logone-Occidental",  short:"Logone-O",   gR:6, gC:2 },
  { id:"LOE", name:"Logone-Oriental",    short:"Logone-Or",  gR:6, gC:3 },
];

// 3 PROVINCES PDA · Protocole d'Accord (Gates/GAVI immunisation)
// 16 PROVINCES PDA · Protocole d'Accord (Gates Foundation × MSPP)
// Batha, Chari-Baguirmi, Guéra, Hadjer-Lamis, Kanem, Lac, Logone-Occidental,
// Logone-Oriental, Mayo-Kebbi-Est, N'Djamena, Ouaddaï, Sila, Wadi-Fira, Salamat, Mandoul, Tandjilé
const PDA_PROVINCES = [
  "BAT", "CBG", "GUE", "HDL", "KAN", "LAC",
  "LOO", "LOE", "MKE", "NDJ", "OUA", "SIL", "WAD",
  "SAL", "MAN", "TAN"
];

// ==============================================================
// ZONES AGROCLIMATIQUES · Classification écologique du Tchad
// ==============================================================
const ZONES = {
  SAH: {
    id:"SAH",
    name:"Saharienne",
    desc:"Zone désertique nord · pluviométrie < 200 mm/an",
    color:"#E8D9B5",
    textDark:true,
    count:4,
  },
  SHL: {
    id:"SHL",
    name:"Sahélienne",
    desc:"Zone semi-aride centre · 200 à 800 mm/an",
    color:"#A36A2D",
    textDark:false,
    count:12,
  },
  SDN: {
    id:"SDN",
    name:"Soudanienne",
    desc:"Zone humide sud · 800 à 1 200 mm/an",
    color:"#1E3A5F",
    textDark:false,
    count:7,
  },
};

// Mapping province → zone (référence : classification agroclimatique nationale)
const PROV_ZONE = {
  // Saharienne (4) · extrême nord
  TIB:"SAH", BRK:"SAH", EOU:"SAH", EES:"SAH",
  // Sahélienne (12) · bande centrale
  KAN:"SHL", BAR:"SHL", BAT:"SHL", WAD:"SHL",
  LAC:"SHL", HDL:"SHL", GUE:"SHL", OUA:"SHL",
  NDJ:"SHL", CBG:"SHL", SAL:"SHL", SIL:"SHL",
  // Soudanienne (7) · sud
  MKO:"SDN", MKE:"SDN", TAN:"SDN", MAN:"SDN",
  MCH:"SDN", LOO:"SDN", LOE:"SDN",
};

// 7 DOMAINES PDA (du Dashboard PDA Pro existant)
const PDA_DOMAINS = [
  { id:"D1", code:"D1", label:"Gestion & Financement",     icon:"", color:"#0E3048" },
  { id:"D2", code:"D2", label:"Offres de Services",         icon:"", color:"#33518C" },
  { id:"D3", code:"D3", label:"Surveillance Épidémio.",     icon:"", color:"#8C4A5E" },
  { id:"D4", code:"D4", label:"Communication",              icon:"", color:"#5F5286" },
  { id:"D5", code:"D5", label:"Logistique & CdF",           icon:"", color:"#8C4038" },
  { id:"D6", code:"D6", label:"Gestion de Données",         icon:"", color:"#2E6B3F" },
  { id:"D7", code:"D7", label:"Renforcement Capacités",     icon:"", color:"#1F3864" },
];

// PDA Indicators per domain (extraits du Dashboard PDA Pro)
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
    { id:"d2_06", l:"Districts Penta3 ≥ 80%",           obj:100, dir:"gte" },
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

/* ==============================================================
   PROGRAMS structure
============================================================== */
const PROGRAMS = [
  // ===== PILOTAGE =====
  {
    id:"min", c:"min", icon:"MIN", label:"Aperçu ministériel",
    dir:"CABINET", priority:true, groupe:"Pilotage",
    sub:[
      { id:"min-overview", i18n_key:"sub_min_overview", label:"Tableau de bord 10 KPI", status:"yellow" },
    ]
  },
  // ===== VEILLE ET RIPOSTE =====
  {
    id:"cousp", c:"cousp", icon:"CHO", label:"Surveillance · COUSP",
    dir:"COUSP", groupe:"Veille et riposte",
    sub:[
      { id:"cousp-sitrep",  i18n_key:"sub_cousp_sitrep", label:"Rapport de situation", status:"red" },
      { id:"cousp-alert",   i18n_key:"sub_cousp_alerts", label:"Foyers actifs",       status:"orange" },
      { id:"cousp-surv",    i18n_key:"sub_cousp_surv",   label:"Riposte au choléra",  status:"red" },
      { id:"cousp-deepdive", i18n_key:"sub_cousp_dd",    label:"Analyse approfondie", status:"red" },
    ]
  },
  // ===== PROGRAMMES PRIORITAIRES =====
  {
    id:"vacc", c:"vacc", icon:"PEV", label:"Vaccination · PEV",
    dir:"DLMVSE", groupe:"Programmes prioritaires",
    sub:[
      /* Quatre familles, dans l'ordre où la question se pose : ce que le
         programme produit, ce qui le rend possible, la façon dont il est
         conduit, puis les dispositifs qui ont leur propre cadre. Les deux
         vues de synthèse ouvrent la liste parce qu'elles s'appuient sur
         toutes les autres. */
      { id:"vacc-apercu",    i18n_key:"sub_vacc_apercu",   label:"Aperçu du programme", status:"orange", g:"Synthèses" },
      { id:"vacc-deepdive",  i18n_key:"sub_vacc_deepdive", label:"Analyse approfondie", status:"orange", g:"Synthèses" },
      { id:"vacc-couv",      i18n_key:"sub_vacc_couv",     label:"Couverture vaccinale",status:"green",  g:"Résultats" },
      { id:"vacc-zd",        i18n_key:"sub_vacc_zd",       label:"Zéro-dose",           status:"orange", g:"Résultats" },
      { id:"vacc-surv",      i18n_key:"sub_vacc_surv",     label:"Surveillance épidémio.", status:"green", g:"Résultats" },
      { id:"vacc-intrants",  i18n_key:"sub_vacc_intrants", label:"Vaccins & intrants",  status:"ok",     g:"Moyens" },
      { id:"vacc-cold",      i18n_key:"sub_vacc_cold",     label:"Chaîne du froid",     status:"green",  g:"Moyens" },
      { id:"vacc-super",     label:"Supervision et monitorage", status:"orange",        g:"Conduite du programme" },
      { id:"vacc-sup-effet", label:"Grille de supervision",     status:"orange",        g:"Conduite du programme" },
      { id:"vacc-coord",     i18n_key:"sub_vacc_coord",    label:"Coordination",        status:"yellow", g:"Conduite du programme" },
      { id:"vacc-palu",      i18n_key:"sub_vacc_palu",     label:"Vaccin antipaludique",status:"yellow", g:"Dispositifs dédiés" },
      { id:"vacc-pda",       i18n_key:"sub_vacc_pda",      label:"PDA · Protocole d'Accord", status:"yellow", pda:true, g:"Dispositifs dédiés" },
    ]
  },
  {
    id:"dsr", c:"dsr", icon:"DSR", label:"Santé Reproductive",
    dir:"DSR", groupe:"Programmes prioritaires",
    sub:[
      /* Quatre familles : la synthese, le continuum de soins suivi femme par
         femme, la planification familiale avec les produits qu'elle suppose,
         et le relais communautaire. */
      { id:"dsr-apercu",   label:"Aperçu du programme",  status:"orange", g:"Synthèses" },
      { id:"dsr-explo",    label:"Explorateur des indicateurs", status:"orange", g:"Synthèses" },
      { id:"dsr-deepdive", label:"Analyse approfondie",  status:"orange", g:"Synthèses" },
      { id:"dsr-mat",      i18n_key:"sub_dsr_mat",     label:"Santé maternelle",      status:"red",    g:"Continuum de soins" },
      { id:"dsr-neonat",   label:"Santé néonatale",       status:"red",    g:"Continuum de soins" },
      { id:"dsr-sraj",     label:"Santé des adolescents", status:"orange", g:"Continuum de soins" },
      { id:"dsr-pf",       i18n_key:"sub_dsr_pf",      label:"Planification familiale", status:"orange", g:"Planification familiale" },
      { id:"dsr-stock",    i18n_key:"sub_dsr_stocks",  label:"Stocks produits SR",    status:"orange", g:"Planification familiale" },
      { id:"dsr-com",      i18n_key:"sub_dsr_com",     label:"Santé communautaire",   status:"yellow", g:"Relais communautaire" },
    ]
  },
  {
    id:"prog", c:"prog", icon:"PRG", label:"Programmes verticaux",
    dir:"DLMVSE", groupe:"Programmes prioritaires",
    sub:[
      { id:"prog-palu",     i18n_key:"sub_prg_palu", label:"PNLP · Paludisme",     status:"orange" },
      { id:"prog-nut",      label:"Nutrition",              status:"ok" },
      { id:"prog-vih",      i18n_key:"sub_prg_vih",  label:"PSLS · VIH/Sida",      status:"yellow" },
      { id:"prog-soins",    label:"Soins curatifs",         status:"ok" },
      { id:"prog-recouv",   label:"Recouvrement des coûts", status:"ok" },
      { id:"prog-tb",       i18n_key:"sub_prg_tb",   label:"PNLT · Tuberculose",   status:"yellow" },
    ]
  },
  // ===== FONCTIONS D'APPUI =====
  {
    id:"rh", c:"min", icon:"RH", label:"Ressources humaines",
    dir:"DRH", groupe:"Fonctions d'appui",
    sub:[
      { id:"rh-apercu",  label:"Aperçu du capital humain", status:"orange", g:"Synthèses" },
      { id:"rh-repart",  label:"Allocation et écarts",     status:"red",    g:"Répartition" },
      { id:"rh-statut",  label:"Statuts et continuité",    status:"red",    g:"Répartition" },
      { id:"rh-qualif",  label:"Qualifications",       status:"green",  g:"Compétences" },
      { id:"rh-form",    label:"Agents en formation",      status:"orange", g:"Compétences" },
      { id:"rh-metier",  label:"Personnel par service",    status:"red",    g:"Effet sur le service" },
      { id:"rh-service", label:"Effectifs et service",     status:"orange", g:"Effet sur le service" },
      { id:"c10-moyens", label:"Intégrations à la fonction publique", status:"green", g:"Chantier 10" },
    ]
  },
  {
    id:"diem", c:"min", icon:"INF", label:"Infrastructures sanitaires",
    dir:"DIEM", groupe:"Fonctions d'appui",
    sub:[
      { id:"diem-apercu", label:"État du parc",         status:"orange", g:"Synthèses" },
      { id:"diem-dd",     label:"Analyse approfondie",  status:"green",  g:"Synthèses" },
      { id:"diem-prov",   label:"Lecture provinciale",  status:"orange", g:"Parc bâti" },
      { id:"diem-fonct",  label:"Fonctionnalité des HD", status:"red",   g:"Parc bâti" },
      { id:"diem-equip",  label:"Équipements et mobilité", status:"red", g:"Équipements" },
      { id:"diem-cdf",    label:"État du parc froid",   status:"green",  g:"Chaîne du froid" },
      { id:"diem-cdf-renouv", label:"Vieillissement et renouvellement", status:"green", g:"Chaîne du froid" },
      { id:"c10-traj",   label:"Ouvrages livrés de 2022 à 2026",       status:"green", g:"Chantier 10" },
      { id:"c10-compo",  label:"Composition et financement", status:"green", g:"Chantier 10" },
    ]
  },
  {
    id:"dpml", c:"dpml", icon:"LOG", label:"Logistique · Intrants",
    dir:"DGPML", groupe:"Fonctions d'appui",
    sub:[
      { id:"dpml-dispo",    i18n_key:"sub_log_dispo", label:"Stocks de fin de mois",status:"green" },
      { id:"dpml-rupt",     i18n_key:"sub_log_rupt",  label:"Ruptures de stock",    status:"red" },
      { id:"dpml-perim",    i18n_key:"sub_log_perim", label:"Péremption",           status:"yellow" },
    ]
  },
  {
    id:"dpsis", c:"dpsis", icon:"SI", label:"Système d'Information",
    dir:"DPSIS", groupe:"Fonctions d'appui",
    sub:[
      /* Trois familles : ce qui remonte, ce que valent les series remontees,
         et le referentiel sur lequel les deux se calculent. */
      { id:"dpsis-comp",     i18n_key:"sub_dpsis_comp", label:"Complétude & promptitude", status:"yellow", g:"Transmission" },
      { id:"dpsis-explo",    label:"Explorateur du rapportage",   status:"orange", g:"Transmission" },
      { id:"dpsis-qual",     i18n_key:"sub_dpsis_qual", label:"Signalements qualité",     status:"green",  g:"Qualité des séries" },
      { id:"dpsis-pev-qual", label:"Séries PEV",                  status:"yellow", g:"Qualité des séries" },
      { id:"dpsis-dsr-qual", label:"Séries DSR",                  status:"orange", g:"Qualité des séries" },
      { id:"dpsis-carte",    label:"Carte sanitaire · Répertoire", status:"green", g:"Référentiel" },
    ]
  },
  {
    id:"drh", c:"drh", masque:true, icon:"RH", label:"Ressources Humaines",
    dir:"DRH", groupe:"Fonctions d'appui",
    sub:[
      { id:"drh-vacance",   i18n_key:"sub_rh_vac",  label:"Postes vacants",       status:"red" },
      { id:"drh-effectifs", i18n_key:"sub_rh_eff",  label:"Effectifs personnel",  status:"orange" },
      { id:"drh-formation", i18n_key:"sub_rh_form", label:"Formations",           status:"yellow" },
    ]
  },
  // ===== OUTILS TRANSVERSAUX =====
  {
    id:"explor", c:"min", icon:"EXP", label:"Explorateur & alertes",
    dir:"UPS-SANTÉ", groupe:"Outils transversaux",
    sub:[
      { id:"explor-comp",  label:"Comparateur de provinces", status:"green" },
      { id:"explor-alert", label:"Alertes actives",          status:"green" },
      { id:"explor-rech",  label:"Recherche & export",       status:"green" },
      { id:"explor-dd",    label:"Analyse approfondie",      status:"green" },
      { id:"explor-mdo",   label:"Carte des maladies sous surveillance", status:"green" },
    ]
  },
  {
    id:"fonc", c:"min", icon:"FON", label:"Fonctionnalité des programmes",
    dir:"UPS-SANTÉ", groupe:"Outils transversaux",
    sub:[
      { id:"fonc-vue",   label:"État de fonctionnalité", status:"orange" },
      { id:"fonc-carte", label:"Lecture provinciale",    status:"orange" },
      { id:"fonc-suivi", label:"Suivi mensuel",          status:"orange" },
      { id:"fonc-dd",    label:"Analyse approfondie",    status:"green" },
    ]
  },
  {
    id:"cadre", c:"min", icon:"IND", label:"Cadre d'indicateurs",
    dir:"UPS-SANTÉ", groupe:"Outils transversaux",
    sub:[
      { id:"cadre-suivi", label:"Indicateurs retenus par direction", status:"orange" },
    ]
  },
  {
    id:"simu", c:"min", icon:"SIM", label:"Simulation de scénarios",
    dir:"UPS-SANTÉ", groupe:"Outils transversaux",
    sub:[
      { id:"vacc-scenario", i18n_key:"sub_vacc_scenario", label:"Simulateur d'indicateurs", status:"yellow" },
      { id:"inference",   label:"Tests d'inférence",     status:"green" },
      { id:"econometrie", label:"Tests économétriques", status:"green" },
      { id:"simu-dd",     label:"Analyse approfondie",   status:"green" },
    ]
  },
  {
    id:"sao", c:"vacc", icon:"SAO", label:"Sao Health Challenge",
    dir:"UPS-SANTÉ", groupe:"Outils transversaux",
    sub:[
      { id:"sao-league", i18n_key:"sub_sao_league", label:"Classement des provinces", status:"green" },
    ]
  },
];
