"use strict";
/* ==============================================================
   DUMMY DATA GENERATOR · Seeded, coherent
============================================================== */
// Seeded random per (province, indicator, month) · gives stable but realistic numbers

// Generate value for a metric × province
function genValue(metric, provId, monthOffset = 0) {
  const reel = valeurReelle(metric, provId, monthOffset);
  if (reel !== null && reel !== undefined) return reel;
  return demoValue(metric, provId, monthOffset);
}

/* ==============================================================
   COUCHE DEMONSTRATION · valeurs simulees, deterministes
   Environnement de demonstration uniquement. Aucune de ces valeurs
   ne provient d'une source officielle. Le calcul est reproductible :
   une meme metrique, province et periode rend toujours le meme
   nombre, ce qui permet de rejouer une simulation a l'identique.
============================================================== */
const DEMO_PROFILS = [
  /* metriques ou une valeur basse est la performance attendue */
  [/(perdus|abandon|rupture|maintenance|perim-taux|letalite|exclu|deces)/,
                       { min: 1, max:14, cible: 5, saison:1.5,derive:-3 }],
  [/(perim-6mois|-6mois)/, { min: 5, max:26, cible:15, saison:2, derive:-4 }],
  [/^pda-/,            { min:38, max:92, cible:80, saison:4,  derive:9  }],
  [/^rh-vac/,          { min: 9, max:52, cible:12, saison:2,  derive:-6 }],
  [/^rh-as$/,          { min: 4, max:14, cible:23, saison:0.4,derive:1.2}],
  [/^rh-medecins$/,    { min:0.2,max:1.4,cible:1.5,saison:0.1,derive:0.2}],
  [/^rh-sf$/,          { min: 1, max: 6, cible: 5, saison:0.3,derive:0.6}],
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
function demoValue(metric, provId, monthOffset = 0) {
  if (!metric) return null;
  const p = demoProfil(metric);
  const per = drMoisPrecedent(state.periodValue || "2026-06", monthOffset || 0);
  const [an, mo] = per.split("-").map(Number);
  const prov = provId || "NAT";
  /* quelques couples restent volontairement non renseignes pour que le
     traitement ND reste visible en demonstration */
  if (demoBruit("nd|" + metric + "|" + prov + "|" + per) > 0.955) return null;

  const base   = p.min + (p.max - p.min) * demoBruit("b|" + metric + "|" + prov);
  const t      = (an * 12 + mo) - (2024 * 12 + 7);          // mois ecoules depuis juil. 2024
  const tend   = p.derive * (t / 23);                        // derive sur 24 mois
  const saison = p.saison * Math.sin((mo - 1) / 12 * 2 * Math.PI);
  const alea   = (demoBruit("a|" + metric + "|" + prov + "|" + per) - 0.5) * p.saison * 1.4;
  let v = base + tend + saison + alea;
  v = Math.max(p.min * 0.6, Math.min(p.max * 1.08, v));
  return p.max <= 30 ? Math.round(v * 10) / 10 : Math.round(v);
}

/* ==============================================================
   COUCHE DONNEES REELLES
============================================================== */
/*DR-DEBUT*/
/* Charge data/consolide.json (produit par la synchronisation Drive)
   et intercepte genValue : toute valeur presente dans la base reelle
   remplace la valeur de demonstration ; le reste garde le mode demo.
   La table correspondance_indicateurs.json relie les metriques du
   tableau de bord aux libelles reels, sans modification de code.   */

/* --------------------------------------------------------------
   Plafond de periode. Les series de rapportage de routine ne sont pas
   exploitees au-dela de ce mois. Juillet 2026 est ecarte tant que la
   saisie n'est pas consolidee : series, selecteurs, cartes et libelles
   de derniere periode s'arretent a juin 2026. Une seule constante a
   changer pour ouvrir un mois supplementaire.

   Exception : la veille epidemiologique du COUSP et les series
   climatiques ne sont pas plafonnees. Tronquer une flambee en cours
   reviendrait a masquer la situation sanitaire du moment, ce que le
   plafond ne vise pas. Le registre des decisions du comite de pilotage
   echappe aussi au plafond, ses echeances etant par nature a venir.
-------------------------------------------------------------- */
const CID_PLAFOND = "2026-06";
const CID_SANS_PLAFOND = ["chol_", "cholera_", "meteo.json", "pluie_", "carte_focus.json", "copil_decisions.json"];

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

/* Mois d'une annee civile, bornes au plafond. Sert aux histogrammes
   de detail provincial, qui affichaient une colonne de trop. */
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
   laisse une trace dans la console, sans interrompre le chargement. */
const CID_CACHE_JSON = new Map();
function cidJSON(u) {
  const nom = String(u).replace(/^data\//, "");
  const exempt = CID_SANS_PLAFOND.some(f => nom.indexOf(f) !== -1);
  if (!CID_CACHE_JSON.has(nom)) {
    CID_CACHE_JSON.set(nom, fetch("data/" + nom, { cache: "no-cache" })
      .then(r => {
        if (!r.ok) { console.warn("Jeu de donnees absent : " + nom + " (" + r.status + ")"); return null; }
        return r.text();
      })
      .catch(e => { console.warn("Lecture impossible : " + nom, e); return null; }));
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

/* liste des mois couverts par l'etat courant (mois, trimestre ou annee) */
function drMoisCibles(monthOffset) {
  const v = String(state.periodValue);
  if (state.periodMode === "quarter" && v.includes("-Q")) {
    const [a, q] = v.split("-Q").map(Number);
    return [1, 2, 3].map(i => `${a}-${String((q - 1) * 3 + i).padStart(2, "0")}`);
  }
  return [drMoisPrecedent(/^\d{4}-\d{2}$/.test(v) ? v : (DR.periodes[DR.periodes.length-1] || "2026-01"), monthOffset)];
}

/* valeur reelle pour (metrique, province, decalage) ; null si absente */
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

/* construction des tables a partir des trois fichiers publies */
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

async function chargerDonneesReelles(essai) {
  try {
    /* Couche historique optionnelle : son absence ne doit pas interrompre
       le chargement des jeux de donnees mensuels qui suivent. */
    const [consolide, catalogue, correspondance, referentiel] = await Promise.all(
      ["data/consolide.json", "data/catalogue.json",
       "correspondance_indicateurs.json", "referentiel.json"]
      .map(u => cidJSON(u)));
    if (consolide && catalogue && correspondance && referentiel) {
      try {
        if (drConstruire(consolide, catalogue, correspondance, referentiel)) drActualiserPeriodes();
      } catch (e) {}
    }
    try {
      const sj = await cidJSON("seuils_rag.json");
      if (sj) { SEUILS.normal = sj.normal || SEUILS.normal; SEUILS.inverse = sj.inverse || SEUILS.inverse; SEUILS.par_metrique = sj.par_metrique || {}; }
    } catch (e) {}
    completerSeuilsCousp();
    SEUILS_DEPOT = JSON.parse(JSON.stringify(SEUILS));
    chargerSeuilsLocaux();
    try {
      const sl = await cidJSON("sao_league.json");
      if (sl) { SAO.indicateurs = sl.indicateurs || []; SAO.en_attente = sl.indicateurs_en_attente || []; SAO.paliers = sl.paliers || SAO.paliers; }
    } catch (e) {}
    try {
      const dj = await cidJSON("districts.json");
      if (dj) DISTRICTS = dj.districts || [];
    } catch (e) {}
    try {
      const pj = await cidJSON("pev_data.json");
      if (pj) PEV = pj;
    } catch (e) {}
    try {
      const dsj = await cidJSON("dsr_national.json");
      if (dsj) DSRN = dsj;
    } catch (e) {}
    try {
      const pm = await cidJSON("pev_mensuel.json");
      if (pm) PEVM = pm;
    } catch (e) {}
    try {
      const pp = await cidJSON("pev_mensuel_prov.json");
      if (pp) PEVP = pp;
    } catch (e) {}
    try {
      const pg2 = await cidJSON("prog_mensuel.json");
      if (pg2) PROGM = pg2;
    } catch (e) {}
    try {
      const cj = await cidJSON("cholera_data.json");
      if (cj) CHOLERA = cj;
    } catch (e) {}
    try {
      const ca = await cidJSON("chol_analyse.json");
      if (ca) CHOL_A = ca;
    } catch (e) {}
    try {
      const cs = await cidJSON("chol_series.json");
      if (cs) CHOL_S = cs;
    } catch (e) {}
    try {
      const mt = await cidJSON("meteo.json");
      if (mt) METEO = mt;
    } catch (e) {}
    try {
      const cf = await cidJSON("carte_focus.json");
      if (cf) CARTE_FOCUS = cf;
    } catch (e) {}
    try {
      const pa = await cidJSON("pluie_analyse.json");
      if (pa) PLUIE_A = pa;
    } catch (e) {}
    try {
      const cp = await cidJSON("chol_periodes.json");
      if (cp) CHOL_P = cp;
    } catch (e) {}
    try {
      const cpil = await cidJSON("copil_decisions.json");
      if (cpil) COPIL = cpil;
    } catch (e) {}
    try {
      const dq = await cidJSON("dpsis_qualite.json");
      if (dq) DPSISQ = dq;
    } catch (e) {}
    try {
      const sv = await cidJSON("surveillance.json");
      if (sv) SURV = sv;
    } catch (e) {}
    try {
      const sd = await cidJSON("standards.json");
      if (sd) STDS = sd;
    } catch (e) {}
    try {
      const dp = await cidJSON("dsr_prov.json");
      if (dp) DSRP = dp;
    } catch (e) {}
    try {
      const dm = await cidJSON("dpml_stocks.json");
      if (dm) DPML = dm;
    } catch (e) {}
    try {
      const fr = await cidJSON("carte_fosa.json");
      if (fr) FOSAR = fr;
    } catch (e) {}
    window.__cidCat = null;
    window.__donneesPretes = true;
    if (state.sub === "min-overview") ckAnim = true;
    renderMain();
    // rafraichissement des donnees toutes les six heures pour les onglets laisses ouverts
    if (!window._cidRafraichissement) {
      window._cidRafraichissement = setInterval(() => chargerDonneesReelles(1), 6 * 3600 * 1000);
    }
  } catch (e) {
    // panne reseau transitoire : un nouvel essai unique apres cinq secondes
    if (!essai) setTimeout(() => chargerDonneesReelles(1), 5000);
  }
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
function valeurNatPeriode(metric, periode) {
  const direct = valeurPeriodeExplicite(metric, null, periode);
  if (direct !== null) return direct;
  const vals = PROVINCES.map(p => valeurPeriodeExplicite(metric, p.id, periode)).filter(v => v != null);
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
}
/*DR-FIN*/

// Map of values for a metric across all 23 provinces
function provincesValueMap(metric) {
  const m = {};
  const pev = estMetriquePEV(metric);
  PROVINCES.forEach(p => {
    if (pev) { const v = valeurPEVprov(metric, p.name || p.id); m[p.id] = (v === undefined ? null : v); }
    else m[p.id] = genValue(metric, p.id);
  });
  return m;
}

// 12-month sparkline for an indicator (national or PDA aggregate, or single province)
function sparklineData(metric, scope = "national") {
  // Single province filter takes priority
  if (state.provinceFilter) {
    const series = [];
    for (let m = 11; m >= 0; m--) {
      series.push(genValue(metric, state.provinceFilter, m));
    }
    return series;
  }
  const provs = scope === "pda" ? PDA_PROVINCES : PROVINCES.map(p => p.id);
  const series = [];
  for (let m = 11; m >= 0; m--) {
    const vals = provs.map(pId => genValue(metric, pId, m)).filter(v => v != null);
    series.push(moyenneProvinces(vals));
  }
  return series;
}

// Agregat national : moyenne simple des provinces renseignees, non ponderee
// par la population. La precision suit celle des valeurs provinciales.
function nationalAggregate(metric, scope = "national") {
  // Individual province filter takes priority
  if (state.provinceFilter) {
    return genValue(metric, state.provinceFilter);
  }
  // Ligne National de la base reelle, prioritaire sur la moyenne des provinces
  if (DR.actif && scope === "national") {
    const reel = valeurReelle(metric, null, 0);
    if (reel !== null) return reel;
  }
  const provs = scope === "pda" ? PDA_PROVINCES : PROVINCES.map(p => p.id);
  const vals = provs.map(pId => genValue(metric, pId)).filter(v => v != null);
  return moyenneProvinces(vals);
}
function moyenneProvinces(vals) {
  if (!vals.length) return null;
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  return vals.some(v => !Number.isInteger(v)) ? Math.round(m * 10) / 10 : Math.round(m);
}
