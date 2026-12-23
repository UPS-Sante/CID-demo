"use strict";
/* Valeur d'une metrique pour une province (provId null : ligne nationale)
   et un decalage en mois : la base reelle si elle la porte, sinon la
   valeur de demonstration. */
function genValue(metric, provId, monthOffset = 0) {
  const reel = valeurReelle(metric, provId, monthOffset);
  if (reel !== null && reel !== undefined) return reel;
  return demoValue(metric, provId, monthOffset);
}

/* Couche de demonstration : valeurs simulees et deterministes (une meme
   metrique, province et periode rend toujours le meme nombre). Aucune ne
   provient d'une source officielle ; les vues qui les affichent portent la
   mention "valeurs simulees". */
const DEMO_PROFILS = [
  /* metriques ou une valeur basse est la performance attendue */
  [/(perdus|abandon|rupture|maintenance|perim-taux|letalite|exclu|deces)/,
                       { min: 1, max:14, cible: 5, saison:1.5,derive:-3 }],
  [/(perim-6mois|-6mois)/, { min: 5, max:26, cible:15, saison:2, derive:-4 }],
  [/^pda-/,            { min:38, max:92, cible:80, saison:4,  derive:9  }],
  [/^rh-vac/,          { min: 9, max:52, cible:12, saison:2,  derive:-6 }],
  /* ratios pour 10 000 habitants : pas de borne a 100 */
  [/^rh-as$/,          { min: 4, max:14, cible:23, saison:0.4,derive:1.2, ratio:true }],
  [/^rh-medecins$/,    { min:0.2,max:1.4,cible:1.5,saison:0.1,derive:0.2, ratio:true }],
  [/^rh-sf$/,          { min: 1, max: 6, cible: 5, saison:0.3,derive:0.6, ratio:true }],
  [/^rh-formepev$/,    { min:44, max:89, cible:90, saison:5,  derive:11 }],
  [/^rh-/,             { min:20, max:80, cible:70, saison:4,  derive:5  }],
  [/(couv|comp|prompt|taux|pct|score)/, { min:35, max:95, cible:90, saison:6, derive:8 }],
];
const DEMO_DEFAUT = { min:30, max:88, cible:80, saison:5, derive:6 };

function demoProfil(metric) {
  for (const [re, p] of DEMO_PROFILS) if (re.test(metric)) return p;
  return DEMO_DEFAUT;
}
/* Bruit deterministe dans [0,1) a partir d'une chaine */
function demoBruit(cle) {
  let h = 2166136261;
  for (let i = 0; i < cle.length; i++) { h ^= cle.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return ((h >>> 0) % 100000) / 100000;
}
/* Valeur simulee pour un mois AAAA-MM. Les profils en pourcentage sont
   bornes a 100 : la simulation ne fabrique pas de taux hors bornes, qui
   se confondraient avec une anomalie de denominateur. */
function demoValeurMois(metric, prov, per) {
  const p = demoProfil(metric);
  const [an, mo] = per.split("-").map(Number);
  /* environ 4,5 % des couples restent non renseignes : le traitement ND
     reste visible en demonstration */
  if (demoBruit("nd|" + metric + "|" + prov + "|" + per) > 0.955) return null;
  const base   = p.min + (p.max - p.min) * demoBruit("b|" + metric + "|" + prov);
  const t      = (an * 12 + mo) - (2024 * 12 + 7);          // mois ecoules depuis juillet 2024
  const tend   = p.derive * (t / 23);
  const saison = p.saison * Math.sin((mo - 1) / 12 * 2 * Math.PI);
  const alea   = (demoBruit("a|" + metric + "|" + prov + "|" + per) - 0.5) * p.saison * 1.4;
  const haut   = p.ratio ? p.max * 1.08 : Math.min(100, p.max * 1.08);
  const v = Math.max(p.min * 0.6, Math.min(haut, base + tend + saison + alea));
  return p.max <= 30 ? Math.round(v * 10) / 10 : Math.round(v);
}
/* Sur un trimestre : moyenne simple des mois renseignes, comme la couche reelle */
function demoValue(metric, provId, monthOffset = 0) {
  if (!metric) return null;
  const prov = provId || "NAT";
  const vals = drMoisCibles(monthOffset || 0).map(per => demoValeurMois(metric, prov, per)).filter(v => v != null);
  if (!vals.length) return null;
  if (vals.length === 1) return vals[0];
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  return demoProfil(metric).max <= 30 ? Math.round(m * 10) / 10 : Math.round(m);
}

/* Couche de donnees reelles, utilisee en production : data/consolide.json
   et data/catalogue.json (absents du depot de demonstration) alimentent
   genValue ; correspondance_indicateurs.json relie chaque metrique a son
   libelle reel. Sans ces fichiers, toutes les valeurs restent simulees. */
/*DR-DEBUT*/

/* Plafond de periode : les series de routine s'arretent au dernier mois
   consolide. Exemptes : veille du COUSP, series climatiques et registre
   des decisions du comite de pilotage (echeances a venir). */
const CID_PLAFOND = "2026-06";
const CID_SANS_PLAFOND = ["chol_", "cholera_", "pluie_", "carte_focus.json", "copil_decisions.json"];

/* cles portant une borne haute de serie : leur valeur est ramenee au plafond */
const CID_CLES_BORNE = /(mois_max|periode_max|derniere_periode_couverte|dernier_mois)/i;

function cidHorsPlafond(v) {
  if (typeof v !== "string") return false;
  const m = v.match(/^(\d{4})-(\d{2})/);
  return !!m && (m[1] + "-" + m[2]) > CID_PLAFOND;
}

/* Retire de toute structure chargee les cles AAAA-MM, les elements de
   liste et les enregistrements dates au-dela du plafond, puis ramene au
   plafond les metadonnees qui annoncent la derniere periode couverte. */
function cidElaguer(o, cleParente) {
  if (o === null || typeof o !== "object") return o;
  if (Array.isArray(o)) {
    const garde = [];
    for (const el of o) {
      if (typeof el === "string" && cidHorsPlafond(el)) continue;
      if (el && typeof el === "object" && !Array.isArray(el)) {
        const d = el.periode || el.mois || el.month || el.date;
        if (cidHorsPlafond(d)) continue;
      }
      cidElaguer(el, cleParente);
      garde.push(el);
    }
    if (garde.length !== o.length) { o.length = 0; Array.prototype.push.apply(o, garde); }
    return o;
  }
  let borneRamenee = false;
  for (const k of Object.keys(o)) {
    if (/^\d{4}-\d{2}$/.test(k) && k > CID_PLAFOND) { delete o[k]; continue; }
    const v = o[k];
    if (typeof v === "string") {
      const borne = CID_CLES_BORNE.test(k) || CID_CLES_BORNE.test(String(cleParente || ""));
      if (borne && /^\d{4}-\d{2}$/.test(v) && v > CID_PLAFOND) {
        o[k] = CID_PLAFOND;
        if (k === "derniere_periode_couverte") borneRamenee = true;
      }
      continue;
    }
    cidElaguer(v, k);
  }
  /* juin est un mois complet : le drapeau de periode partielle tombe */
  if (borneRamenee && "derniere_periode_partielle" in o) o.derniere_periode_partielle = false;
  return o;
}

/* Mois d'une annee civile, bornes au plafond */
function cidMoisDeLAnnee(annee) {
  const [pa, pm] = CID_PLAFOND.split("-").map(Number);
  const fin = (annee > pa) ? 0 : (annee === pa ? pm : 12);
  const l = [];
  for (let m = 1; m <= fin; m++) l.push(annee + "-" + String(m).padStart(2, "0"));
  return l;
}

/* Lecture d'un jeu de donnees du dossier data/. Chaque fichier n'est
   telecharge qu'une fois ; chaque appelant recoit sa propre copie, elaguee
   au plafond sauf pour les sources exemptees. Une absence rend null et
   laisse une trace dans la console (sauf option silencieux, pour les
   fichiers dont l'absence est attendue). */
const CID_CACHE_JSON = new Map();
function cidJSON(u, opts) {
  const nom = String(u).replace(/^data\//, "");
  const exempt = CID_SANS_PLAFOND.some(f => nom.indexOf(f) !== -1);
  const silencieux = !!(opts && opts.silencieux);
  if (!CID_CACHE_JSON.has(nom)) {
    CID_CACHE_JSON.set(nom, fetch("data/" + nom, { cache: "no-cache" })
      .then(r => {
        if (!r.ok) { if (!silencieux) console.warn("Jeu de donnees absent : " + nom + " (" + r.status + ")"); return null; }
        return r.text();
      })
      .catch(e => { if (!silencieux) console.warn("Lecture impossible : " + nom, e); return null; }));
  }
  return CID_CACHE_JSON.get(nom).then(t => {
    if (t == null) return null;
    try { const j = JSON.parse(t); return exempt ? j : cidElaguer(j); }
    catch (e) { console.warn("JSON invalide : " + nom, e); return null; }
  });
}

const DR = { actif:false, index:new Map(), metriques:{}, provinces:{}, periodes:[], genere:null };

function drSimplifier(t) {
  return String(t == null ? "" : t)
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, " ").trim().toLowerCase();
}

/* periode AAAA-MM decalee de n mois en arriere */
function drMoisPrecedent(periode, n) {
  const [a, m] = periode.split("-").map(Number);
  const total = a * 12 + (m - 1) - n;
  return `${Math.floor(total / 12)}-${String(total % 12 + 1).padStart(2, "0")}`;
}

/* Dernier mois de la periode selectionnee (mois, ou fin de trimestre) */
function drMoisReference() {
  const v = String(state.periodValue);
  if (/^\d{4}-\d{2}$/.test(v)) return v;
  if (v.includes("-Q")) {
    const [a, q] = v.split("-Q").map(Number);
    return `${a}-${String(q * 3).padStart(2, "0")}`;
  }
  return DR.periodes[DR.periodes.length - 1] || CID_PLAFOND;
}
/* Mois couverts par la periode selectionnee, recules de n mois : un mois,
   ou en mode trimestre une fenetre de trois mois finissant a la fin du
   trimestre moins n mois. */
function drMoisCibles(monthOffset) {
  const fin = drMoisPrecedent(drMoisReference(), monthOffset || 0);
  if (state.periodMode === "quarter") return [2, 1, 0].map(i => drMoisPrecedent(fin, i));
  return [fin];
}

/* Valeur reelle pour (metrique, province, decalage) ; null si absente.
   Sur un trimestre : moyenne simple des mois presents (non ponderee). */
function valeurReelle(metric, provId, monthOffset) {
  const indicateur = DR.metriques[metric];
  if (!indicateur) return null;
  const province = provId === null ? "National" : DR.provinces[provId];
  if (!province) return null;
  const mois = drMoisCibles(monthOffset || 0);
  const valeurs = mois
    .map(p => DR.index.get(indicateur + "|" + province + "|" + p))
    .filter(x => x !== undefined);
  if (!valeurs.length) return null;
  return Math.round(valeurs.reduce((s, x) => s + x, 0) / valeurs.length * 10) / 10;
}

/* Construction des tables a partir des quatre fichiers publies */
function drConstruire(consolide, catalogue, correspondance, referentiel) {
  DR.index.clear(); DR.metriques = {}; DR.provinces = {};

  /* provinces du tableau de bord -> noms canoniques du referentiel */
  const canon = {};
  (referentiel.provinces || []).forEach(p => { canon[drSimplifier(p)] = p; });
  Object.entries(referentiel.variantes || {}).forEach(([k, v]) => { canon[drSimplifier(k)] = v; });
  PROVINCES.forEach(p => {
    const c = canon[drSimplifier(p.name)] || canon[drSimplifier(p.short)];
    if (c) DR.provinces[p.id] = c;
  });

  /* metriques -> libelle reel le plus frequent qui satisfait la regle */
  const libelles = {};
  consolide.enregistrements.forEach(e => {
    const cle = e.indicateur + "\u0000" + e.source;
    libelles[cle] = (libelles[cle] || 0) + 1;
  });
  Object.entries(correspondance).forEach(([metric, regle]) => {
    if (metric.startsWith("_") || !regle.contient) return;
    const mots = regle.contient.map(drSimplifier);
    let meilleur = null, poids = -1;
    Object.entries(libelles).forEach(([cle, n]) => {
      const [libelle, source] = cle.split("\u0000");
      if (regle.source && source !== regle.source) return;
      const s = drSimplifier(libelle);
      if (mots.every(m => s.includes(m)) && n > poids) { meilleur = libelle; poids = n; }
    });
    if (meilleur) DR.metriques[metric] = meilleur;
  });

  /* index (indicateur|province|periode) -> valeur */
  consolide.enregistrements.forEach(e => {
    DR.index.set(e.indicateur + "|" + e.province + "|" + e.periode, e.valeur);
  });
  DR.periodes = (catalogue.periodes || []).slice().sort();
  DR.genere = consolide.genere || null;
  DR.actif = DR.index.size > 0 && Object.keys(DR.metriques).length > 0;
  return DR.actif;
}

/* selecteur de mois aligne sur les periodes reellement disponibles */
function drActualiserPeriodes() {
  DR.periodes = DR.periodes.filter(p => !cidHorsPlafond(p));
  if (!DR.periodes.length) return;
  const [a, m] = DR.periodes[DR.periodes.length - 1].split("-").map(Number);
  while (a > ANNEES[0]) ANNEES.unshift(ANNEES[0] + 1);
  state.periodYear = a;
  state.periodMonth = m;
  state.periodQuarter = Math.ceil(m / 3);
  majPeriodValue();
  const lbl = document.getElementById("h-period");
  if (lbl) lbl.textContent = periodLabel();
}

/* Jeux de donnees mensuels et variable globale qui recoit chacun */
const CID_JEUX = [
  ["sao_league.json",       j => { SAO.indicateurs = j.indicateurs || []; SAO.en_attente = j.indicateurs_en_attente || []; SAO.paliers = j.paliers || SAO.paliers; }],
  ["districts.json",        j => { DISTRICTS = j.districts || []; }],
  ["pev_data.json",         j => { PEV = j; }],
  ["dsr_national.json",     j => { DSRN = j; }],
  ["pev_mensuel.json",      j => { PEVM = j; }],
  ["pev_mensuel_prov.json", j => { PEVP = j; }],
  ["prog_mensuel.json",     j => { PROGM = j; }],
  ["cholera_data.json",     j => { CHOLERA = j; }],
  ["chol_analyse.json",     j => { CHOL_A = j; }],
  ["chol_series.json",      j => { CHOL_S = j; }],
  ["carte_focus.json",      j => { CARTE_FOCUS = j; }],
  ["pluie_analyse.json",    j => { PLUIE_A = j; }],
  ["chol_periodes.json",    j => { CHOL_P = j; }],
  ["copil_decisions.json",  j => { COPIL = j; }],
  ["dpsis_qualite.json",    j => { DPSISQ = j; }],
  ["surveillance.json",     j => { SURV = j; }],
  ["standards.json",        j => { STDS = j; }],
  ["dsr_prov.json",         j => { DSRP = j; }],
  ["dpml_stocks.json",      j => { DPML = j; }],
  ["carte_fosa.json",       j => { FOSAR = j; }],
];

/* Chargement unique au demarrage, tous les fichiers en parallele. */
async function chargerDonneesReelles() {
  const [base, seuils, jeux] = await Promise.all([
    Promise.all([
      cidJSON("data/consolide.json", { silencieux: true }), cidJSON("data/catalogue.json", { silencieux: true }),
      cidJSON("correspondance_indicateurs.json"), cidJSON("referentiel.json")]),
    cidJSON("seuils_rag.json"),
    Promise.all(CID_JEUX.map(([nom]) => cidJSON(nom))),
  ]);

  const [consolide, catalogue, correspondance, referentiel] = base;
  if (consolide && catalogue && correspondance && referentiel) {
    try {
      if (drConstruire(consolide, catalogue, correspondance, referentiel)) drActualiserPeriodes();
    } catch (e) { console.warn("Base reelle illisible, valeurs simulees conservees :", e); }
  } else {
    console.info("Base reelle absente (consolide.json, catalogue.json) : valeurs simulees.");
  }

  if (seuils) {
    SEUILS.normal = seuils.normal || SEUILS.normal;
    SEUILS.inverse = seuils.inverse || SEUILS.inverse;
    SEUILS.par_metrique = seuils.par_metrique || {};
  }
  completerSeuilsCousp();
  SEUILS_DEPOT = JSON.parse(JSON.stringify(SEUILS));
  chargerSeuilsLocaux();

  CID_JEUX.forEach(([nom, affecter], i) => { if (jeux[i]) affecter(jeux[i]); });

  window.__cidCat = null;
  window.__donneesPretes = true;
  renderMain();
}
/* valeur pour une periode explicite AAAA-MM, sans dependre du selecteur */
function valeurPeriodeExplicite(metric, provId, periode) {
  const indicateur = DR.metriques[metric];
  if (!indicateur) return null;
  const province = provId === null ? "National" : DR.provinces[provId];
  if (!province) return null;
  const v = DR.index.get(indicateur + "|" + province + "|" + periode);
  return v === undefined ? null : v;
}
/* Valeur nationale d'une periode : ligne National de la base reelle, sinon
   moyenne simple des provinces renseignees (non ponderee : la base ne porte
   pas les denominateurs). */
function valeurNatPeriodeInfo(metric, periode) {
  const direct = valeurPeriodeExplicite(metric, null, periode);
  if (direct !== null) return { val: direct, methode: "nationale" };
  const vals = PROVINCES.map(p => valeurPeriodeExplicite(metric, p.id, periode)).filter(v => v != null);
  return { val: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null,
           methode: vals.length ? "moyenne" : null, n: vals.length };
}
function valeurNatPeriode(metric, periode) { return valeurNatPeriodeInfo(metric, periode).val; }
/*DR-FIN*/

/* Valeur de chaque province pour une metrique. Metriques PEV : couverture
   du releve RIM (sans dimension temporelle). */
function provincesValueMap(metric) {
  const m = {};
  const pev = estMetriquePEV(metric);
  PROVINCES.forEach(p => {
    if (pev) { const v = valeurPEVprov(metric, p.name || p.id); m[p.id] = (v === undefined ? null : v); }
    else m[p.id] = genValue(metric, p.id);
  });
  return m;
}

/* Agregat national ou PDA. Ordre : province filtree, ligne National de la
   base reelle, sinon moyenne simple des provinces renseignees, non ponderee
   par la population. nationalAggregateInfo dit laquelle a servi, pour que
   la vue puisse l'ecrire ("moyenne non ponderee de n provinces"). */
function nationalAggregateInfo(metric, scope = "national") {
  if (state.provinceFilter) return { val: genValue(metric, state.provinceFilter), methode: "province", n: 1 };
  if (DR.actif && scope === "national") {
    const reel = valeurReelle(metric, null, 0);
    if (reel !== null) return { val: reel, methode: "nationale", n: null };
  }
  const provs = scope === "pda" ? PDA_PROVINCES : PROVINCES.map(p => p.id);
  const vals = provs.map(pId => genValue(metric, pId)).filter(v => v != null);
  return { val: moyenneProvinces(vals), methode: vals.length ? "moyenne" : null, n: vals.length, total: provs.length };
}
function nationalAggregate(metric, scope = "national") { return nationalAggregateInfo(metric, scope).val; }
/* Libelle de methode pour une note de vue */
function libelleMethodeAgregat(info) {
  if (!info || info.methode !== "moyenne") return "";
  return `moyenne non pondérée de ${info.n} province${info.n > 1 ? "s" : ""} renseignée${info.n > 1 ? "s" : ""}` + (info.total ? ` sur ${info.total}` : "");
}
function moyenneProvinces(vals) {
  if (!vals.length) return null;
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  return vals.some(v => !Number.isInteger(v)) ? Math.round(m * 10) / 10 : Math.round(m);
}
