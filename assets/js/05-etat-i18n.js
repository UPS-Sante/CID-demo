"use strict";
/* Etat de l'interface : section affichee, periode, perimetre, carte. */
const state = {
  program: "min",
  sub: "min-overview",
  scope: "national",
  pdaDomain: "overview",
  periodMode: "month",
  /* periode initiale : dernier mois consolide (CID_PLAFOND) */
  periodYear: Number(CID_PLAFOND.slice(0, 4)),
  periodMonth: Number(CID_PLAFOND.slice(5, 7)),
  periodQuarter: Math.ceil(Number(CID_PLAFOND.slice(5, 7)) / 3),
  periodValue: CID_PLAFOND,
  provinceFilter: null,
  mapMode: "performance",
  cholCarte: "cas",
  cholEchelle: "foyer",
  cadreDir: null,
  mdo: "rougeole",
  infraNiv: "cs",
  infraEq: "ambulance",
  infraRegle: null,
  minSection: "A",
  /* carte : taille S, M, L ou XL ; zoom de 1 a 8 ; decalage en unites viewBox */
  mapSize: "M",
  mapZoom: 1,
  mapPanX: 0,
  mapPanY: 0,
};

/* Libelles d'interface partages. Le site est en francais seulement : une
   traduction limitee aux en-tetes laissait le contenu des vues en francais.
   t(cle) rend le libelle, ou la cle elle-meme si elle est inconnue. */
const NB_PDA = PDA_PROVINCES.length;
const I18N_FR = {
  all_activated: "Tous activés",
  mode_month: "Mois",
  mode_quarter: "Trimestre",
  monthly_update: "Mise à jour mensuelle",
  national_view: `National · ${PROVINCES.length} provinces`,
  pda_actives_13: `${NB_PDA}/${NB_PDA} actives`,
  pda_actives_1_13: `1/${NB_PDA} actives`,
  pda_aggregate: `${NB_PDA} provinces PDA (agrégat)`,
  pda_alerts_sub: `Anomalies sur les ${NB_PDA} provinces PDA`,
  pda_alerts_title: "Alertes PDA",
  pda_card_map: "Cartographie d'intervention PDA",
  pda_card_map_sub: `${NB_PDA} provinces pilotes en surbrillance`,
  pda_card_perf: "Performance par domaine PDA",
  pda_card_perf_sub: `Score moyen non pondéré · ${NB_PDA} provinces pilotes PDA`,
  pda_card_perf_sub_focus: "Score moyen · Focus",
  pda_fb_label: "Périmètre d'analyse PDA",
  pda_kpi_domains: "Domaines suivis",
  pda_kpi_indicators: "Indicateurs PDA",
  pda_kpi_provinces: "Provinces pilotes PDA",
  pda_kpi_score: "Score global PDA",
  pda_kpi_score_focus: "Score PDA",
  pda_one_of_thirteen: `1 des ${NB_PDA} provinces pilotes PDA`,
  pda_ph_sub: `Cadre d'engagement Gates Foundation × MSPP · ${NB_PDA} provinces pilotes · ${PDA_DOMAINS.length} domaines thématiques · ${Object.values(PDA_IND).reduce((n, l) => n + l.length, 0)} indicateurs traceurs.`,
  pda_ph_tag: "Sous-composante Immunisation · PDA",
  pda_ph_title: "PDA · Protocole d'Accord (Immunisation)",
  pda_pilot: "Provinces pilotes",
  pda_scope_default: `Le PDA s'applique exclusivement aux <strong>${NB_PDA} provinces pilotes</strong>`,
  pda_scope_focus: "Focus province",
  pda_score_composite: `Score composite (${PDA_DOMAINS.length} domaines)`,
  pda_tabs_overview: "Vue d'ensemble",
  pda_trend_sub: `Année sélectionnée et deux années précédentes · ${NB_PDA} provinces PDA · janvier à décembre`,
  pda_trend_title: "Tendance score global PDA · Année courante vs N-1",
  prov_banner_clear: "Retour vue nationale",
  prov_banner_default: "Vue provinciale",
  prov_banner_pda: "Province pilote PDA",
  prov_banner_pda_suffix: "cadre PDA actif",
  rag_green: "Bon",
  rag_orange: "Attention",
  rag_red: "Critique",
  rag_yellow: "À surveiller",
  search_indicator: "Filtrer le menu",
  source: "Source",
  stable: "Stable",
  target: "Cible",
  trend_vs: "vs N-1",
  twelve_months: "janvier à décembre",
  view_label: "Vue",
  wave_1: "Vague 1 · Cadre Gates",
};

function t(key) {
  return I18N_FR[key] !== undefined ? I18N_FR[key] : key;
}

/* Pied de barre laterale : dernier mois consolide, tire de CID_PLAFOND. */
function majTextesFixes() {
  const el = document.getElementById("lbl-cycle-desc");
  const [a, m] = CID_PLAFOND.split("-").map(Number);
  if (el) el.textContent = `Dernier mois consolidé : ${MOIS_NOMS[m - 1].toLowerCase()} ${a}. Valeurs en partie simulées (démonstration).`;
}

/* Le selecteur de periode commence en janvier 2023, debut des series. */
const ANNEES = (() => { const a = []; for (let x = Number(CID_PLAFOND.slice(0, 4)); x >= 2023; x--) a.push(x); return a; })();
/* Dernier mois presentable, tire de CID_PLAFOND ; trim : dernier trimestre complet */
const DERNIER_MOIS = (() => {
  const [a, m] = CID_PLAFOND.split("-").map(Number);
  return { annee: a, mois: m, trim: Math.max(1, Math.floor(m / 3)) };
})();
const PREMIER_MOIS = { annee: 2023, mois: 1, trim: 1 };
function bornerPeriode() {
  if (state.periodYear < PREMIER_MOIS.annee) { state.periodYear = PREMIER_MOIS.annee; }
  if (state.periodYear > DERNIER_MOIS.annee) { state.periodYear = DERNIER_MOIS.annee; }
  if (state.periodYear === DERNIER_MOIS.annee) {
    if (state.periodMonth > DERNIER_MOIS.mois) state.periodMonth = DERNIER_MOIS.mois;
    if (state.periodQuarter > DERNIER_MOIS.trim) state.periodQuarter = DERNIER_MOIS.trim;
  }
}
const MOIS_NOMS = ["Janvier","Février","Mars","Avril","Mai","Juin",
                   "Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const TRIMESTRES = [
  {v:1, l:"T1 (janvier à mars)"}, {v:2, l:"T2 (avril à juin)"},
  {v:3, l:"T3 (juillet à septembre)"}, {v:4, l:"T4 (octobre à décembre)"},
];
function majPeriodValue() {
  bornerPeriode();
  state.periodValue = state.periodMode === "quarter"
    ? `${state.periodYear}-Q${state.periodQuarter}`
    : `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`;
}

function periodLabel() {
  if (state.periodMode === "quarter") return `${TRIMESTRES[state.periodQuarter - 1].l} ${state.periodYear}`;
  return `${MOIS_NOMS[state.periodMonth - 1]} ${state.periodYear}`;
}
