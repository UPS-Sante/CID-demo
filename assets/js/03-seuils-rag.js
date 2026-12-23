"use strict";
/* Seuils RAG, jeux de donnees charges, aides PEV et utilitaires de carte.
   SEUILS.normal et .inverse : proportions de la cible ; par_metrique :
   valeurs absolues lues sur seuils_rag.json, modifiables par l'utilisateur. */
let SEUILS = {
  normal:  { vert: 1.0, jaune: 0.85, orange: 0.65 },
  inverse: { vert: 1.0, jaune: 1.25, orange: 1.5 },
  par_metrique: {}
};
/* Reglages propres au navigateur. localStorage peut etre refuse (navigation
   privee, politique du poste) : les seuils du depot s'appliquent alors. */
function chargerSeuilsLocaux() {
  let s = null;
  try { s = localStorage.getItem("cid_seuils"); }
  catch (e) { console.warn("Seuils locaux inaccessibles :", e); return; }
  if (!s) return;
  try {
    const o = JSON.parse(s);
    SEUILS.normal = o.normal || SEUILS.normal;
    SEUILS.inverse = o.inverse || SEUILS.inverse;
    if (o.par_metrique) Object.assign(SEUILS.par_metrique, o.par_metrique);
  } catch (e) { console.warn("Seuils locaux illisibles, ignores :", e); }
}
function sauverSeuilsLocaux() {
  try { localStorage.setItem("cid_seuils", JSON.stringify({ normal: SEUILS.normal, inverse: SEUILS.inverse, par_metrique: SEUILS.par_metrique })); }
  catch (e) { console.warn("Seuils non enregistres dans ce navigateur :", e); }
}
function rag(val, target, inverse = false) {
  if (val == null || Number.isNaN(val)) return "na";
  if (inverse) {
    if (val <= target * SEUILS.inverse.vert) return "green";
    if (val <= target * SEUILS.inverse.jaune) return "yellow";
    if (val <= target * SEUILS.inverse.orange) return "orange";
    return "red";
  }
  if (val >= target * SEUILS.normal.vert) return "green";
  if (val >= target * SEUILS.normal.jaune) return "yellow";
  if (val >= target * SEUILS.normal.orange) return "orange";
  return "red";
}
let SEUILS_DEPOT = null;
let DISTRICTS = [];
let PEV = null;
let DSRN = null;
let PEVM = null;
let PEVP = null;
let PROGM = null;
let CHOLERA = null;
let CHOL_A = null;
let CHOL_S = null;
let CARTE_FOCUS = null;
let PLUIE_A = null;
let COPIL = null;   /* copil_decisions.json : registre des decisions du comite de pilotage */
let CHOL_P = null;
let DPSISQ = null;   /* dpsis_qualite.json : completude, promptitude, volumes, carte sanitaire */
let SURV = null;     /* surveillance.json : taux d'attaque et letalite par maladie */
let STDS = null;     /* standards.json : referentiel des zones de responsabilite */
let DSRP = null;     /* dsr_prov.json : releve DSR par province */
let DPML = null;     /* dpml_stocks.json : stocks et ruptures DGPML */
let FOSAR = null;    /* carte_fosa.json : repertoire des formations sanitaires */
function cholDispo() { return CHOLERA && CHOLERA.global; }
function pevDispo() { return PEV && PEV.provinces && PEV.provinces.length; }

/* Couverture temporelle du releve PEV (cumul mensuel) : hors de cette
   plage, les vues PEV affichent ND et non la derniere valeur connue. */
function pevMoisMax() {
  if (PEV && PEV.meta && PEV.meta.mois_max) return PEV.meta.mois_max;
  const p = (PEV && PEV.meta ? String(PEV.meta.periode || "") : "").toLowerCase();
  const an = (p.match(/(\d{4})/) || [])[1];
  let mi = -1;
  MOIS_NOMS.forEach((nm, idx) => { if (p.includes(nm.toLowerCase())) mi = idx; });
  if (an && mi >= 0) return `${an}-${String(mi + 1).padStart(2, "0")}`;
  return CID_PLAFOND;
}
function pevMoisMin() {
  if (PEV && PEV.meta && PEV.meta.mois_min) return PEV.meta.mois_min;
  return pevMoisMax().split("-")[0] + "-01";
}
function pevPeriodeCle() {
  if (state.periodMode === "quarter") {
    return `${state.periodYear}-${String(state.periodQuarter * 3).padStart(2, "0")}`;
  }
  return `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`;
}
function pevPeriodeCouverte() {
  const cle = pevPeriodeCle();
  return cle >= pevMoisMin() && cle <= pevMoisMax();
}
function pevLibelleDispo() {
  const [a, m] = pevMoisMax().split("-").map(Number);
  return `${(MOIS_NOMS[m - 1] || "").toLowerCase()} ${a}`;
}
/* Vue ND generique pour une sous-vue PEV hors periode couverte */
function pevVueNonDisponible(crumbs, tag, titre) {
  const per = periodLabel();
  const dispo = pevLibelleDispo();
  const carte = (l, t) => kpi(l, null, "", t, "ND", "flat", "na");
  const nbDistricts = PEV && PEV.districts ? PEV.districts.length : null;
  const ligne1 = [
    ["Penta 3", "Cible 90 % · calendrier complet"],
    ["Rougeole (VAR1)", "Cible 90 %"],
    ["Rotavirus (Rota3)", "Antigène récent"],
    ["Abandon Penta1-3", "Seuil ≤ 10 %"],
  ].map(([l, t]) => carte(l, t)).join("");
  const ligne2 = [
    ["Complétude du rapportage", "Cible 100 %"],
    ["Promptitude", "Cible 80 %"],
    ["Provinces sous la cible", "sur " + PROVINCES.length + " · Penta3"],
    ["Districts sous la cible", (nbDistricts ? "sur " + nbDistricts + " · " : "") + "Penta3"],
  ].map(([l, t]) => carte(l, t)).join("");
  return {
    crumbs,
    html: `
      <div class="ph">
        <div class="ph-tag">${tag}</div>
        <div class="ph-title">${titre}</div>
        <div class="ph-sub">Aucun relevé consolidé pour ${per}. La dernière période couverte par les données PEV est ${dispo}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">${ligne1}</div>
        <div class="kpi-grid">${ligne2}</div>
        ${card("Période sélectionnée hors couverture des données",
          `${per} · relevé non disponible`,
          `<p class="soc-texte">
            Les couvertures de ce module proviennent du relevé PEV consolidé, disponible jusqu'à ${dispo}.
            La période <strong>${per}</strong> n'a pas de relevé transmis et validé.
            Aucune valeur n'est reconduite d'une période antérieure : les indicateurs restent en ND jusqu'à réception du relevé correspondant.
          </p>`,
          "Source : RIM PEV, DLMVSE.")}
      </div>`,
  };
}
/* Le releve PEV porte une ligne nationale (TCHAD) au milieu des provinces.
   Elle sert de reference et n'entre ni dans les decomptes ni dans les rangs. */
const PEV_LIBELLES_TOTAL = ["TCHAD", "TOTAL", "NATIONAL", "ENSEMBLE", "PAYS"];
function pevEstTotal(p) { return PEV_LIBELLES_TOTAL.includes(String(p.nom || "").trim().toUpperCase()); }
function pevProvinces() { return PEV && PEV.provinces ? PEV.provinces.filter(p => !pevEstTotal(p)) : []; }
function pevLigneNationale() { return PEV && PEV.provinces ? (PEV.provinces.find(pevEstTotal) || null) : null; }
function pevNomAffiche(nom) {
  const k = pevNorm(nom);
  const p = PROVINCES.find(x => pevNorm(x.name) === k);
  return p ? p.name : String(nom).charAt(0) + String(nom).slice(1).toLowerCase();
}
function pevIdProvince(nom) {
  const k = pevNorm(nom);
  const p = PROVINCES.find(x => pevNorm(x.name) === k);
  return p ? p.id : null;
}
function pevNatCouv(code) { return (PEV && PEV.national.couvertures[code]) || null; }
function pevProvCV(code) {
  if (!PEV) return [];
  return pevProvinces().map(p => ({ nom: p.nom, val: p.cv[code] })).filter(x => x.val != null).sort((a, b) => a.val - b.val);
}
function pevSousCible(code, cible) {
  if (!PEV) return { prov: 0, provTot: 0, dist: 0, distTot: 0 };
  const pv = pevProvinces().filter(p => p.cv[code] != null);
  const ds = PEV.districts.filter(d => d.cv[code] != null);
  return { prov: pv.filter(p => p.cv[code] < cible).length, provTot: pv.length,
           dist: ds.filter(d => d.cv[code] < cible).length, distTot: ds.length };
}
function pevRag(val, cible, inverse) {
  if (val == null) return "na";
  if (inverse) return val <= cible ? "green" : val <= cible * 1.5 ? "yellow" : "red";
  const r = val / cible;
  return r >= 1 ? "green" : r >= 0.8 ? "yellow" : "red";
}
/* Metriques du tableau de bord servies par le releve RIM PEV (code antigene) */
const PEV_MAP = {
  "couv-penta3": "Penta3", "couv-penta1": "Penta1",
  "pev-BCG": "BCG", "pev-Penta1": "Penta1", "pev-Penta3": "Penta3", "pev-VPO3": "VPO3",
  "pev-VPI1": "VPI1", "pev-VPI2": "VPI2", "pev-VAR1": "VAR1", "pev-VAR2": "VAR2", "pev-VAA": "VAA",
  "pev-MenA": "MenA", "pev-Td2": "Td2", "pev-PCV1": "PCV1", "pev-PCV3": "PCV3", "pev-ROTA1": "ROTA1", "pev-ROTA3": "ROTA3"
};
const PEV_ALIAS_DIST = {
  "Bebedja": "BEBIDJA", "Baktchoro": "BAHTCHORO", "Kirdimi": "KIRDJIMI", "Michemire": "MICHEMERE",
  "Chaddra": "CHADRA", "Noukou": "NOKOU", "Ounianga kebir": "OUNIANGA KEBBIR", "Djoddo Gassa": "DJODO GASSA",
  "Bilam Oursi": "BILIAM OURSI", "Derssia": "DERESSIA", "Dibinitchi": "DIBININTCHI", "N'Djamena Bilala": "NDJAMMENA BILALA"
};
function pevNorm(s) {
  s = String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  s = s.replace(/GH/g, "G").replace(/BAHR/g, "BARH").replace(/GAZEL/g, "GAZAL").replace(/OU/g, "U");
  s = s.replace(/[-'\u2019.]/g, " ").replace(/\b(DISTRICT|SANITAIRE|DE|DU|DES|LA|LE|DS|D)\b/g, " ");
  s = s.replace(/ARRONDISSEMENT/g, "ARR").replace(/EME/g, "E").replace(/ER/g, "");
  return s.replace(/\s+/g, "");
}
let _pevIdxProv = null, _pevIdxDist = null;
function pevIndexer() {
  if (!PEV) return;
  if (!_pevIdxProv) { _pevIdxProv = {}; PEV.provinces.forEach(p => { _pevIdxProv[pevNorm(p.nom)] = p; }); }
  if (!_pevIdxDist) { _pevIdxDist = {}; PEV.districts.forEach(d => { _pevIdxDist[pevNorm(d.nom)] = d; }); }
}
function pevProvParNom(nom) { pevIndexer(); return _pevIdxProv ? (_pevIdxProv[pevNorm(nom)] || null) : null; }
function pevDistParNom(nom) {
  pevIndexer(); if (!_pevIdxDist) return null;
  let d = _pevIdxDist[pevNorm(nom)];
  if (!d && PEV_ALIAS_DIST[nom]) d = _pevIdxDist[pevNorm(PEV_ALIAS_DIST[nom])];
  return d || null;
}
function estMetriquePEV(metric) { return !!(PEV_MAP[metric] && PEV); }
function valeurPEVprov(metric, provNom) { const a = PEV_MAP[metric]; if (!a) return undefined; const p = pevProvParNom(provNom); return p ? (p.cv[a] == null ? null : p.cv[a]) : null; }
function valeurPEVdist(metric, distNom) { const a = PEV_MAP[metric]; if (!a) return undefined; const d = pevDistParNom(distNom); return d ? (d.cv[a] == null ? null : d.cv[a]) : null; }

/* Date du jour en toutes lettres (ex. "mercredi 23 décembre 2026") */
function dateMinistre() {
  return new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
function districtsDe(prov) { return DISTRICTS.filter(d => d.prov === prov); }
function bboxDistricts(prov) {
  const ds = districtsDe(prov);
  if (!ds.length) return null;
  let xs = [], ys = [];
  ds.forEach(d => {
    const nums = d.d.match(/[\d.]+/g).map(Number);
    for (let i = 0; i < nums.length; i += 2) { xs.push(nums[i]); ys.push(nums[i + 1]); }
  });
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  const mx = (x1 - x0) * 0.08 + 6, my = (y1 - y0) * 0.08 + 6;
  return `${(x0 - mx).toFixed(1)} ${(y0 - my).toFixed(1)} ${(x1 - x0 + 2 * mx).toFixed(1)} ${(y1 - y0 + 2 * my).toFixed(1)}`;
}
function setMapZoomProv(prov) { state.mapZoomProv = prov; state.provinceFilter = prov; renderMain(); }
function setMapGrain(g) { state.mapGrain = g; if (g === "province") state.mapZoomProv = null; renderMain(); }
function clearMapZoomProv() { state.mapZoomProv = null; renderMain(); }
