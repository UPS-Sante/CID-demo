"use strict";
/* ==============================================================
   CHOLERA : referentiel commun aux cartes, tableaux et courbes.
   Statut d'un district : confirme par culture, TDR positif, cas
   suspect, ou foyer eteint apres dix jours sans notification.
   Letalite : deces rapportes aux cas notifies, methode du rapport
   de situation (n° 026 : 9 deces pour 218 cas, 4,1 %).
============================================================== */
const CHOL_STATUT = {
  culture: { c: PAL.critique,  lib: "Confirmé par culture", court: "culture", rang: 4 },
  tdr:     { c: PAL.vigilance, lib: "TDR positif",          court: "TDR",     rang: 3 },
  suspect: { c: PAL.attention, lib: "Cas suspect",          court: "suspect", rang: 2 },
  eteint:  { c: PAL.ok,        lib: "Foyer éteint",         court: "éteint",  rang: 1 }
};
const CHOL_JOURS_EXTINCTION = 10;

/* Niveau de preuve d'un district actif, lu dans chol_complement.json (conf).
   Il n'est connu qu'a la date du dernier releve. */
function cholStatutDe(nom, actif) {
  if (!actif) return "eteint";
  const c = CHOL_CONF && CHOL_CONF[nom];
  return c && c !== "eteint" && CHOL_STATUT[c] ? c : "suspect";
}
function cholPastille(st) {
  return `<span class="chol-st-pastille vc-st-${CHOL_STATUT[st] ? st : "suspect"}" aria-hidden="true"></span>`;
}
function cholLegendeStatut(complement) {
  const items = Object.keys(CHOL_STATUT).sort((a, b) => CHOL_STATUT[b].rang - CHOL_STATUT[a].rang)
    .map(k => `<span class="chol-st-lib">${cholPastille(k)}${CHOL_STATUT[k].lib}</span>`).join("");
  return `<div class="chol-st-legende">${items}${complement || ""}</div>`;
}
/* Libelle de statut en minuscule initiale, sigles conserves. */
function cholLibStatut(st) { const l = CHOL_STATUT[st].lib; return /^[A-Z]{2}/.test(l) ? l : l.charAt(0).toLowerCase() + l.slice(1); }
const CHOL_DEF_LETALITE = '<div class="vc-note">Létalité : décès rapportés aux cas notifiés. Foyer éteint : aucun cas notifié depuis dix jours.</div>';
/* Note affichee quand la periode precede la fin de la serie. */
function cholNotePreuve(p) {
  return CHOL_P && p && p.fin < CHOL_P.meta.fin
    ? `<div class="vc-note">Le niveau de confirmation (culture, TDR) est celui connu au ${dateChol(CHOL_P.meta.fin)} ; seule l'activité des foyers est recalculée au ${dateChol(p.fin)}.</div>` : "";
}
const CHOL_LEG_AUCUN = '<span class="chol-st-lib"><span class="chol-st-pastille vc-st-aucun" aria-hidden="true"></span>Aucun cas notifié</span>';

/* Couleur d'un indicateur chiffre : seuils du referentiel pour la letalite et
   le taux d'attaque, rampe monochrome pour le nombre de cas (sans seuil). */
const CHOL_RAMPE_VOL = [PAL.accentPale, PAL.accentClair, PAL.accentMoyen, PAL.accent];
function cholCouleurValeur(mode, v, vmax) {
  if (v == null) return null;
  if (mode === "letalite") return palStatut(ragChol(v));
  if (mode === "attaque") return palStatut(ragCholAttaque(v));
  const q = vmax ? Math.max(0, Math.min(0.999, v / vmax)) : 0;
  return CHOL_RAMPE_VOL[Math.floor(q * CHOL_RAMPE_VOL.length)];
}
/* Paliers lus dans le referentiel des seuils (modifiable par le bouton Seuils). */
function cholPaliers(metrique, unite) {
  const s = (SEUILS.par_metrique && SEUILS.par_metrique[metrique]) || SEUILS_COUSP[metrique];
  const n = x => cidNb(x, Number.isInteger(x) ? 0 : 1);
  return [["green", `jusqu'à ${n(s.vert)}${unite}`], ["yellow", `${n(s.vert)} à ${n(s.jaune)}${unite}`],
    ["orange", `${n(s.jaune)} à ${n(s.orange)}${unite}`], ["red", `plus de ${n(s.orange)}${unite}`]];
}

/* ---- Noms et traces ---- */
/* Nom de district de la liste lineaire vers le nom du trace (carte_focus.json). */
const CHOL_TRACE = { "KARAL": "Karal", "N'Djamena Nord": "Ndjamena-Nord", "N'Djamena Centre": "Ndjamena-Centre", "N'Djamena Est": "Ndjamena-Est" };
function cholNomAffiche(nom) {
  if (!nom) return "ND";
  if (/^Ndjamena-/.test(nom)) return nom.replace(/^Ndjamena-/, "N'Djamena ");
  if (/[a-z]/.test(nom)) return nom;
  return nom.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}
/* Centroide du plus grand sous-trace (formule de l'aire signee). */
const CHOL_CENTRES = new Map();
function cholCentroide(trace) {
  if (CHOL_CENTRES.has(trace.nom)) return CHOL_CENTRES.get(trace.nom);
  let best = null;
  String(trace.d).split(/(?=M)/).forEach(sub => {
    const pts = [], re = /(-?[\d.]+),(-?[\d.]+)/g; let m;
    while ((m = re.exec(sub))) pts.push([+m[1], +m[2]]);
    if (pts.length < 3) return;
    let a = 0, cx = 0, cy = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], k = p[0] * q[1] - q[0] * p[1];
      a += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k; });
    if (!a) return;
    if (!best || Math.abs(a) > best.a) best = { a: Math.abs(a), x: cx / (3 * a), y: cy / (3 * a) };
  });
  const r = best ? [best.x, best.y] : null;
  CHOL_CENTRES.set(trace.nom, r);
  return r;
}

/* ---- Dates et periodes ---- */
const CHOL_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function dateChol(iso) {
  if (!iso) return "ND";
  const p = String(iso).slice(0, 10).split("-");
  if (p.length === 2) return `${CHOL_MOIS[parseInt(p[1], 10) - 1]} ${p[0]}`;
  if (p.length < 3) return String(iso);
  return `${parseInt(p[2], 10)} ${CHOL_MOIS[parseInt(p[1], 10) - 1]} ${p[0]}`;
}
/* "2026-08-24 03:53 UTC" vers "24 août 2026 à 03 h 53 UTC". */
function dateHeureChol(s) {
  const m = String(s || "").match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/);
  return m ? `${dateChol(m[1])} à ${m[2]} h ${m[3]} UTC` : (s ? String(s) : "ND");
}
function periodeChol() {
  if (!CHOL_P || !CHOL_P.meta) return "période ND";
  return `du ${dateChol(CHOL_P.meta.debut)} au ${dateChol(CHOL_P.meta.fin)}`;
}
/* La veille cholera echappe au plafond de juin 2026 (CID_SANS_PLAFOND) : la
   mention le dit sur chaque vue de la section. */
function cholMentionPeriode() {
  if (!CHOL_P || !CHOL_P.meta) return "Période couverte ND.";
  return `Période couverte ${periodeChol()}. Cette veille n'est pas arrêtée à juin 2026 comme les autres séries du tableau de bord ; le sélecteur de période général ne s'y applique pas.`;
}
const CHOL_JOUR_MS = 864e5;
function cholISO(ms) { return new Date(ms).toISOString().slice(0, 10); }
function cholMs(iso) { const [a, m, j] = iso.split("-").map(Number); return Date.UTC(a, m - 1, j); }
function cholEcartJours(a, b) { return Math.round((cholMs(b) - cholMs(a)) / CHOL_JOUR_MS); }
/* Semaine epidemiologique ISO (lundi a dimanche), cle "AAAA-Sss". */
function cholSemaineISO(iso) {
  const d = new Date(cholMs(iso));
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7 + 3);
  const an = d.getUTCFullYear(), j4 = new Date(Date.UTC(an, 0, 4));
  const s = 1 + Math.round(((d - j4) / CHOL_JOUR_MS - 3 + (j4.getUTCDay() + 6) % 7) / 7);
  return `${an}-S${String(s).padStart(2, "0")}`;
}
/* Dernier jour couvert par une periode, borne a la fin de la serie. */
function cholFinPeriode(typ, cle) {
  const fin = CHOL_P.meta.fin;
  let f;
  if (typ === "jour") f = cle;
  else if (typ === "semaine") {
    const [a, s] = cle.split("-S").map(Number), j4 = Date.UTC(a, 0, 4);
    const lundi = j4 - ((new Date(j4).getUTCDay() + 6) % 7) * CHOL_JOUR_MS + (s - 1) * 7 * CHOL_JOUR_MS;
    f = cholISO(lundi + 6 * CHOL_JOUR_MS);
  } else { const [a, m] = cle.split("-").map(Number); f = cholISO(Date.UTC(a, m, 0)); }
  return f < fin ? f : fin;
}
function libellePeriode(typ, cle) {
  if (typ === "jour") return dateChol(cle);
  if (typ === "semaine") { const [a, s] = cle.split("-S"); return `semaine épidémiologique ${parseInt(s, 10)} de ${a}`; }
  return dateChol(cle);
}
/* Periode la plus recente, independante de la selection : pour les vues
   qui portent sur l'ensemble de l'episode. */
function cholPeriodeDerniere() {
  if (!CHOL_P) return null;
  const cles = CHOL_P.cles.semaine, cle = cles[cles.length - 1];
  return { typ: "semaine", cle, cles, bloc: CHOL_P.semaine[cle], fin: CHOL_P.meta.fin };
}

/* ---- Calculs ---- */
function cholLetalite(deces, cas) {
  return Number.isFinite(cas) && cas > 0 && Number.isFinite(deces) ? deces / cas * 100 : null;
}
function cholTxAttaque(cas, pop) {
  return Number.isFinite(pop) && pop > 0 && Number.isFinite(cas) ? cas / pop * 1e5 : null;
}
function cholPart(n, tot) { return Number.isFinite(tot) && tot > 0 && Number.isFinite(n) ? n / tot * 100 : null; }
/* Etat de chaque district a la fin de la periode : cumul de cas et de deces,
   date du dernier cas, cas des deux dernieres semaines epidemiologiques,
   activite (moins de dix jours sans notification) et statut. */
function cholEtatDistricts(p) {
  if (!CHOL_P || !p) return [];
  const fin = p.fin, sFin = cholSemaineISO(fin), sPrec = cholSemaineISO(cholISO(cholMs(fin) - 7 * CHOL_JOUR_MS));
  const der = {}, rec = {};
  CHOL_P.cles.jour.forEach(j => {
    if (j > fin) return;
    const s = cholSemaineISO(j);
    (CHOL_P.jour[j].periode.districts || []).forEach(d => {
      if (!d.cas) return;
      der[d.nom] = j;
      if (s === sFin || s === sPrec) rec[d.nom] = (rec[d.nom] || 0) + d.cas;
    });
  });
  const provDe = {};
  if (CHOL_A) CHOL_A.districts.forEach(d => { provDe[d.nom] = d.prov; });
  return (p.bloc.cumul.districts || []).map(d => {
    const dernier = der[d.nom] || null;
    const actif = dernier != null && cholEcartJours(dernier, fin) < CHOL_JOURS_EXTINCTION;
    return { nom: d.nom, prov: provDe[d.nom] || null, cas: d.cas, deces: d.deces,
      cfr: cholLetalite(d.deces, d.cas), dernier, actif, recents: rec[d.nom] || 0,
      statut: cholStatutDe(d.nom, actif) };
  });
}
/* Libelle des deux semaines retenues pour les cas recents. */
function cholLibRecents(p) {
  const s = parseInt(cholSemaineISO(p.fin).split("-S")[1], 10);
  return `S${s - 1} et S${s}`;
}

/* ---- Carte de la zone epidemique : un indicateur a la fois, une vignette
   par grappe (cadres lus dans chol_cadres.json). ---- */
function carteCholeraChoix(p) {
  p = p || cholPeriodeCourante();
  if (!CHOL_P || !CARTE_FOCUS || !p) return "";
  const mode = state.cholCarte || "cas";
  const ech = state.cholEchelle || "foyer";
  const ongEch = (e, l) => `<button class="chc-tab ${ech === e ? "on" : ""}" aria-pressed="${ech === e}" onclick="setCholEchelle('${e}')">${l}</button>`;
  const barreEch = `<div class="chc-tabs chc-ech">${ongEch("foyer", "Zone épidémique")}${ongEch("nation", "Situation nationale")}</div>`;
  /* La vue nationale ne porte que le statut : un taux d'attaque calcule sur
     toute une province dont un seul district est atteint serait trompeur. */
  if (ech === "nation") return `<div class="chol-choix">${barreEch}${cholCarteNationale(p)}</div>`;

  const POP = (CHOL_P.sitrep && CHOL_P.sitrep.populations) || {};
  const etat = cholEtatDistricts(p);
  const parTrace = {};
  etat.forEach(d => { if (CHOL_TRACE[d.nom]) parTrace[CHOL_TRACE[d.nom]] = d; });
  const valeur = d => !d ? null : mode === "cas" ? d.cas : mode === "attaque" ? cholTxAttaque(d.cas, POP[d.nom])
    : mode === "letalite" ? d.cfr : null;
  const vals = etat.map(valeur).filter(v => v != null);
  const vmax = vals.length ? Math.max(...vals) : null;
  const texteVal = (info, v) => mode === "letalite" ? cidPctTexte(v) : cidNb(v);
  const forme = d => {
    const info = parTrace[d.nom], nomA = cholNomAffiche(d.nom);
    if (!info) return `<path class="cf-hors" d="${d.d}"><title>${nomA} : aucun cas notifié</title></path>`;
    const v = valeur(info);
    const fill = mode === "statut" ? CHOL_STATUT[info.statut].c : (cholCouleurValeur(mode, v, vmax) || PAL.ndPale);
    const lib = mode === "statut" ? cholLibStatut(info.statut)
      : mode === "cas" ? cidNb(info.cas) + " cas" : mode === "attaque" ? (v == null ? "population ND" : cidNb(v, 1) + " pour 100 000")
      : cidPctTexte(info.cfr) + " de létalité";
    return `<path class="cf-choix" fill="${fill}" d="${d.d}"><title>${nomA} : ${lib}</title></path>`;
  };
  /* Etiquettes a corps fixe a l'ecran, placees sans chevauchement par
     cidEtiqCarte ; un nom sans place reste dans l'infobulle du district. */
  const etiquettes = (dedans, vb) => cidEtiqCarte(dedans.map(d => {
    const ctr = cholCentroide(d); if (!ctr) return null;
    const info = parTrace[d.nom];
    const v = info ? valeur(info) : null;
    return { x: ctr[0], y: ctr[1], nom: cholNomAffiche(d.nom).replace("N'Djamena ", "N'Dj. "),
      val: !info ? (mode === "letalite" ? "ND" : "0") : mode === "statut" ? CHOL_STATUT[info.statut].court : v == null ? "ND" : texteVal(info, v) };
  }).filter(Boolean), { cadre: vb, classe: "chol-map-lbl", largeur: 300 });
  const cadres = CHOL_CADRES || {};
  const grappes = Object.entries(cadres).map(([nom, cd]) => {
    const dedans = CARTE_FOCUS.districts.filter(d => cd.noms.includes(d.nom));
    const nCas = dedans.reduce((a, d) => a + (parTrace[d.nom] ? parTrace[d.nom].cas : 0), 0);
    return `<div class="chol-grappe">
      <div class="chol-grappe-t">${nom}<span>${cidNb(nCas)} cas</span></div>
      <svg class="chol-carte" viewBox="${cd.vb.join(" ")}" data-etq="1" preserveAspectRatio="xMidYMid meet" role="img"
        aria-label="Grappe de ${nom}, ${cidNb(nCas)} cas"><g>${dedans.map(forme).join("")}</g><g>${etiquettes(dedans, cd.vb)}</g></svg></div>`;
  }).join("");
  const onglet = (m, l) => `<button class="chc-tab ${mode === m ? "on" : ""}" aria-pressed="${mode === m}" onclick="setCholCarte('${m}')">${l}</button>`;
  const barre = `<div class="chc-tabs">${onglet("cas", "Nombre de cas")}${onglet("attaque", "Taux d'attaque")}${onglet("letalite", "Taux de létalité")}${onglet("statut", "Statut épidémiologique")}</div>`;
  const paliers = (lib, vide) => `<div class="chol-legende chc-grad">
      ${lib.map(([r, t]) => `<span class="cl-item"><span class="cl-pastille vc-p-${r}"></span> ${t}</span>`).join("")}
      <span class="cl-item"><span class="cl-pastille cl-hors"></span> ${vide}</span></div>`;
  const legende = mode === "statut" ? cholLegendeStatut(CHOL_LEG_AUCUN)
    : mode === "letalite" ? paliers(cholPaliers("chol-letalite", " %"), "aucun cas")
    : mode === "attaque" ? paliers(cholPaliers("chol-attaque", " pour 100 000"), "population ND ou aucun cas")
    : `<div class="chol-legende chc-grad">
        <span class="chc-min">1 cas</span>${CHOL_RAMPE_VOL.map(c => `<span class="cl-pastille" style="background:${c}"></span>`).join("")}
        <span class="chc-max">${cidNb(vmax)} cas</span>
        <span class="cl-item"><span class="cl-pastille cl-hors"></span> aucun cas</span>
        <span class="chol-st-lib">Échelle neutre : le volume ne dit rien du niveau de confirmation.</span></div>`;
  const noteAttaque = mode === "attaque" ? `<div class="vc-note">Populations connues pour ${Object.keys(POP).length} districts (rapport de situation n° ${CHOL_P.sitrep.numero}) ; les autres restent en ND.</div>` : "";
  return `<div class="chol-choix">
    ${barreEch}${barre}
    <div class="chol-grappes">${grappes || '<div class="vc-note">Cadres de la carte non chargés.</div>'}</div>
    ${legende}${noteAttaque}
    <div class="vc-note">Situation au ${dateChol(p.fin)}.</div>${mode === "statut" ? cholNotePreuve(p) : ""}
  </div>`;
}

function decalerCholPeriode(pas) {
  const p = cholPeriodeCourante(); if (!p) return;
  const i = p.cles.indexOf(p.cle) + pas;
  if (i >= 0 && i < p.cles.length) { state.cholPeriode = p.cles[i]; renderMain(); }
}
function barreControleChol() {
  const p = cholPeriodeCourante(); if (!p) return "";
  const i = p.cles.indexOf(p.cle);
  const opts = p.cles.map(c => { const l = libellePeriode(p.typ, c);
    return `<option value="${c}"${c === p.cle ? " selected" : ""}>${l.charAt(0).toUpperCase() + l.slice(1)}</option>`; }).join("");
  const onglet = (t, lib) => `<button class="bc-typ ${p.typ === t ? "on" : ""}" aria-pressed="${p.typ === t}" onclick="setCholTypePeriode('${t}')">${lib}</button>`;
  return `<div class="bc-barre">
    <div class="bc-groupe">${onglet("jour", "Jour")}${onglet("semaine", "Semaine épi.")}${onglet("mois", "Mois")}</div>
    <div class="bc-nav">
      <button class="bc-fleche" onclick="decalerCholPeriode(-1)" ${i === 0 ? "disabled" : ""} aria-label="Période précédente">‹</button>
      <select class="bc-select" aria-label="Période affichée" onchange="setCholPeriode(this.value)">${opts}</select>
      <button class="bc-fleche" onclick="decalerCholPeriode(1)" ${i === p.cles.length - 1 ? "disabled" : ""} aria-label="Période suivante">›</button>
    </div>
    <div class="bc-info">${cidNb(p.bloc.periode.cas)} cas sur la période · ${cidNb(p.bloc.cumul.cas)} en cumul au ${dateChol(p.fin)}</div>
  </div>`;
}

/* ---- Texte d'analyse redige a partir des donnees, modifiable avant export ---- */
function champEditable(id, valeur, classe) {
  return `<span class="ch-edit ${classe || ""}" contenteditable="true" spellcheck="false" data-ed="${id}">${valeur}</span>`;
}
function blocEditable(id, titre, texte) {
  return `<div class="ed-bloc">
    <div class="ed-titre">${titre}</div>
    <div class="ed-zone" contenteditable="true" spellcheck="false" data-ed="${id}">${texte}</div>
  </div>`;
}
const cholPluriel = (n, un, plusieurs) => `${cidNb(n)} ${n > 1 ? plusieurs : un}`;
function cholListe(noms) {
  return noms.length < 2 ? noms.join("") : noms.slice(0, -1).join(", ") + " et " + noms[noms.length - 1];
}
function analyseSituation(p) {
  const P = p.bloc.periode, C = p.bloc.cumul;
  const tendance = P.cas === 0 ? `Aucun cas notifié sur la période (${libellePeriode(p.typ, p.cle)}).`
    : `${cholPluriel(P.cas, "cas notifié", "cas notifiés")} sur la période (${libellePeriode(p.typ, p.cle)}), dont ${cholPluriel(P.deces, "décès", "décès")}.`;
  const dist = C.districts.map(d => `${cholNomAffiche(d.nom)} (${cidNb(d.cas)} cas, ${cidNb(d.deces)} décès)`);
  const cfr = cholLetalite(C.deces, C.cas);
  const desh = cholPart(C.desh.moderee + C.desh.severe, C.desh.legere + C.desh.moderee + C.desh.severe);
  return `${tendance} Au ${dateChol(p.fin)}, le cumul atteint ${cidNb(C.cas)} cas et ${cidNb(C.deces)} décès depuis le ${dateChol(CHOL_P.meta.debut)}, dans ${cholPluriel(C.districts.length, "district sanitaire", "districts sanitaires")} : ${cholListe(dist)}. La létalité cumulée est de ${cidPctTexte(cfr)}, pour une cible inférieure à 1 %. ${cidPctTexte(desh, 0)} des cas dont l'état est renseigné présentaient une déshydratation modérée ou sévère à l'admission.`;
}
function analyseRisque(p) {
  const C = p.bloc.cumul;
  const parCfr = C.districts.filter(d => d.cas >= 5).map(d => ({ ...d, cfr: cholLetalite(d.deces, d.cas) }))
    .filter(d => d.cfr != null).sort((a, b) => b.cfr - a.cfr);
  const pire = parCfr[0];
  return `${cholPluriel(C.villages, "village ou quartier a", "villages ou quartiers ont")} notifié au moins un cas. ${pire ? `Parmi les districts d'au moins cinq cas, ${cholNomAffiche(pire.nom)} a la létalité la plus élevée : ${cidPctTexte(pire.cfr)} (${cidNb(pire.deces)} décès pour ${cidNb(pire.cas)} cas).` : ""} L'âge médian des cas est de ${cidNb(C.age_median)} ans (de ${cidNb(C.age_min)} à ${cidNb(C.age_max)} ans) et le rapport femmes sur hommes de ${cidNb(C.ratio_fh, 1)}.`;
}
/* Synthese de chol_analyse.json, qui porte sur l'ensemble de l'episode. */
function analyseApprofondie() {
  if (!CHOL_A) return "Analyse de la liste linéaire non chargée.";
  const A = CHOL_A, etat = cholEtatDistricts(cholPeriodeDerniere());
  const eteints = etat.filter(d => !d.actif), actifs = etat.filter(d => d.actif);
  const phr = [];
  eteints.forEach(d => phr.push(`${cholNomAffiche(d.nom)} (${cidNb(d.cas)} cas) n'a plus notifié de cas depuis le ${dateChol(d.dernier)}.`));
  if (actifs.length) phr.push(`La transmission se poursuit à ${cholListe(actifs.map(d => cholNomAffiche(d.nom)))}, avec ${cidNb(actifs.reduce((s, d) => s + d.recents, 0))} cas en ${cholLibRecents(cholPeriodeDerniere())}.`);
  const grad = A.tests.find(t => t.type === "gradient");
  if (grad) phr.push(`Létalité selon la déshydratation à l'admission : ${grad.groupes.map(g => `${g.niveau.toLowerCase()} ${cidPctTexte(g.cfr)} (${cidNb(g.deces)} sur ${cidNb(g.n)})`).join(", ")}.`);
  const sev = k => { const n = A.strat.reduce((a, s) => a + s[k].n, 0), sv = (A.strat.find(s => /sév/i.test(s.niveau)) || {})[k];
    return sv ? cholPart(sv.n, n) : null; };
  const sHL = sev("hl"), sND = sev("nd");
  if (sHL != null && sND != null) phr.push(`Part des formes sévères : ${cidPctTexte(sHL)} à Hadjer-Lamis, ${cidPctTexte(sND)} à N'Djamena.`);
  const mod = A.modele.find(m => /N'Djamena/.test(m.var));
  if (mod) phr.push(`Après ajustement sur les autres variables du modèle, la cote de décès est ${cidNb(mod.OR, 1)} fois plus élevée pour une prise en charge à N'Djamena (intervalle de confiance à 95 % de ${cidNb(mod.ic[0], 1)} à ${cidNb(mod.ic[1], 1)}, p = ${cidNb(mod.p, 3)}).`);
  if (PLUIE_A && PLUIE_A.falsification) phr.push(`En cumul de pluie sur ${PLUIE_A.periode}, les provinces atteintes occupent les rangs ${cholListe(PLUIE_A.falsification.rangs.map(String))} sur ${PLUIE_A.falsification.total} (p = ${cidNb(PLUIE_A.falsification.p, 3)}).`);
  return phr.join(" ");
}

VIEWS["cousp-sitrep"] = () => {
  const crumbs = ["Surveillance · COUSP", "Rapport de situation"];
  if (!CHOL_P) return { crumbs, html: `<div class="ph"><div class="ph-title">Rapport de situation</div><div class="ph-sub">Liste linéaire en cours de chargement.</div></div>` };
  const p = cholPeriodeCourante();
  const P = p.bloc.periode, C = p.bloc.cumul;
  const REF = CHOL_P.sitrep || {}, LB = REF.labo || {};
  const etat = cholEtatDistricts(p);
  const cfr = cholLetalite(C.deces, C.cas);
  const cfrIssue = cholLetalite(C.deces, C.cas_issue);
  const ePer = libellePeriode(p.typ, p.cle);
  const refSitrep = `rapport de situation n° ${REF.numero || "ND"} arrêté au ${dateChol(REF.arrete)}`;

  const txAttaque = cholTxAttaque(C.cas, REF.population_totale);
  const dcCom = C.deces_communautaires == null ? null : C.deces_communautaires;
  const cles = `<div class="kpi-grid">
    ${kpi("Cas cumulés", C.cas, "", `Au ${dateChol(p.fin)}`, P.cas ? "+" + cidNb(P.cas) + " sur la période" : "aucun nouveau cas", P.cas ? "up" : "flat", "", true)}
    ${kpi("Décès cumulés", C.deces, "", `Au ${dateChol(p.fin)}`, P.deces ? "+" + cidNb(P.deces) + " sur la période" : "aucun nouveau décès", P.deces ? "up" : "flat", "", true)}
    ${kpi("Létalité", cfr == null ? null : cidNb(cfr, 1), "%", "Décès / cas notifiés · cible : moins de 1 %", ragLabel(ragChol(cfr)), "flat", ragChol(cfr), true)}
    ${kpi("Décès communautaires", dcCom, "", "Décès survenus hors structure de santé", "", "flat", "", true)}
    ${kpi("Taux d'attaque", txAttaque == null ? null : cidNb(txAttaque, 1), "pour 100 000", "Population du rapport n° " + (REF.numero || "ND") + ", à confirmer", ragLabel(ragCholAttaque(txAttaque)), "flat", ragCholAttaque(txAttaque), true)}
    ${kpi("Districts touchés", C.districts.length, "", cholPluriel(C.provinces.length, "province", "provinces"), "", "flat", "")}
    ${kpi("Positivité en culture", LB.culture_total ? cidNb(cholPart(LB.culture_pos, LB.culture_total), 1) : null, "%",
          `${cidNb(LB.culture_pos)} sur ${cidNb(LB.culture_total)} échantillons · ${refSitrep}`, "", "flat", "")}
  </div>
  <div class="chol-note">${cfrIssue != null ? `Rapportée aux ${cidNb(C.cas_issue)} cas d'issue connue, la létalité serait de ${cidPctTexte(cfrIssue)}. ` : ""}${dcCom == null ? "Le lieu de décès n'est pas codé dans la liste linéaire : les décès communautaires restent en ND. " : ""}La population de référence du taux d'attaque (${cidNb(REF.population_totale)} habitants) comprend N'Djamena Centre et N'Djamena Est, dont les populations ne sont pas confirmées.</div>`;

  const nouvDe = nom => (P.districts.find(x => x.nom === nom) || {}).cas || 0;
  const lignes = etat.map(d => `<tr><td><strong>${cholNomAffiche(d.nom)}</strong></td><td class="num">${cidNb(nouvDe(d.nom))}</td>
      <td class="num">${cidNb(d.cas)}</td><td class="num">${cidNb(d.deces)}</td>
      <td class="num"><span class="pill ${ragChol(d.cfr)}">${cidPct(d.cfr)}</span></td>
      <td>${cholPastille(d.statut)}<span class="chol-st-lib">${CHOL_STATUT[d.statut].lib}</span></td></tr>`).join("");
  const tot = `<tr class="sr-total"><td><strong>Ensemble</strong></td><td class="num">${cidNb(P.cas)}</td><td class="num">${cidNb(C.cas)}</td><td class="num">${cidNb(C.deces)}</td><td class="num">${cidPct(cfr)}</td><td></td></tr>`;

  const confirmes = etat.filter(d => d.statut === "culture");
  const bandeauAlerte = confirmes.length
    ? `<div class="chol-alerte" role="status"><span class="chol-alerte-ic" aria-hidden="true">▲</span>
        <span><strong>Confirmation par culture</strong> : ${cholListe(confirmes.map(d => cholNomAffiche(d.nom)))}, district${confirmes.length > 1 ? "s" : ""} encore actif${confirmes.length > 1 ? "s" : ""} au ${dateChol(p.fin)}.
        Vibrio cholerae isolé sur ${cidNb(LB.culture_pos)} des ${cidNb(LB.culture_total)} échantillons analysés (${refSitrep}).</span>
      </div>`
    : "";

  const barreRep = (items, tot) => `<div class="sr-rep">${items.map(([l, v, r]) => {
      const pc = cholPart(v, tot);
      return `<div class="sr-rep-l"><span class="sr-rep-lib">${l}</span><div class="sr-rep-barre"><div class="sr-rep-fill rag-${r}-bg" style="width:${pc == null ? 0 : pc.toFixed(1)}%"></div></div><span class="sr-rep-val">${cidNb(v)} <span class="sr-rep-pct">(${cidPct(pc, 0)})</span></span></div>`; }).join("")}</div>`;
  const dTot = C.desh.legere + C.desh.moderee + C.desh.severe;
  const desh = barreRep([["Légère", C.desh.legere, "green"], ["Modérée", C.desh.moderee, "orange"], ["Sévère", C.desh.severe, "red"]], dTot);
  const eTot = C.gueris + C.malades + C.deces;
  const evol = barreRep([["Guéris", C.gueris, "green"], ["En cours de traitement", C.malades, "yellow"], ["Décès", C.deces, "red"]], eTot);

  const semCourante = p.typ === "semaine" ? p.cle : null;
  const hebdo = CHOL_P.cles.semaine.map(c => ({ cle: c, sem: parseInt(c.split("-S")[1], 10), bloc: CHOL_P.semaine[c].periode }));
  const maxH = Math.max(...hebdo.map(x => x.bloc.cas), 1);
  const courbe = `<div class="sr-epi">${hebdo.map(x => `<button type="button" class="sr-epi-col ${x.cle === semCourante ? "sr-epi-on" : ""}" onclick="setCholTypePeriode('semaine');setCholPeriode('${x.cle}')"
      title="S${x.sem} : ${cidNb(x.bloc.cas)} cas, ${cidNb(x.bloc.deces)} décès" aria-label="Semaine ${x.sem} : ${cidNb(x.bloc.cas)} cas, ${cidNb(x.bloc.deces)} décès">
      <span class="sr-epi-wrap"><span class="sr-epi-bar" style="height:${(x.bloc.cas / maxH * 100).toFixed(1)}%"><span class="sr-epi-v">${cidNb(x.bloc.cas)}</span></span>${x.bloc.deces ? `<span class="sr-epi-dc" style="height:${(x.bloc.deces / maxH * 100).toFixed(1)}%"></span>` : ""}</span>
      <span class="sr-epi-lab">S${x.sem}</span></button>`).join("")}</div>
  <div class="sr-epi-leg"><span class="pl-lg"><span class="pl-pt vc-pt-cas"></span>Cas notifiés</span><span class="pl-lg"><span class="pl-pt vc-pt-deces"></span>Décès</span><span class="sr-epi-aide">Cliquer une semaine pour l'afficher</span></div>`;

  const POP = REF.populations || {};
  const attaque = `<table class="tbl-s"><tr><th>District</th><th class="num">Population</th><th class="num">Cas</th><th class="num">Taux pour 100 000</th></tr>
    ${C.districts.map(d => { const tx = cholTxAttaque(d.cas, POP[d.nom]);
      return `<tr><td>${cholNomAffiche(d.nom)}</td><td class="num">${POP[d.nom] ? cidNb(POP[d.nom]) : "ND (à confirmer)"}</td><td class="num">${cidNb(d.cas)}</td><td class="num">${tx == null ? "ND" : "<strong>" + cidNb(tx, 1) + "</strong>"}</td></tr>`; }).join("")}
    <tr class="sr-total"><td><strong>Ensemble</strong></td><td class="num">${cidNb(REF.population_totale)}</td><td class="num">${cidNb(C.cas)}</td><td class="num"><strong>${cidNb(txAttaque, 1)}</strong></td></tr>
  </table>`;
  const episode = " · ensemble de l'épisode";

  return {
    crumbs,
    html: `
      <div class="ph">
        <div class="ph-tag">Rapport de situation · COUSP</div>
        <div class="ph-title">Épidémie de choléra : rapport de situation</div>
        <div class="ph-sub">Situation au ${dateChol(p.fin)} (${ePer}). ${cholMentionPeriode()}</div>
      </div>
      ${barreControleChol()}
      <div class="content">
        ${bandeauAlerte}
        <section class="sr-page sr-garde">
          <div class="sr-garde-haut">
            <div class="sr-garde-armes">République du Tchad</div>
            <div class="sr-garde-min">Ministère de la Santé Publique et de la Prévention</div>
            <div class="sr-garde-org">Centre des Opérations d'Urgence de Santé Publique</div>
          </div>
          <div class="sr-garde-corps">
            <div class="sr-garde-sur">Rapport de situation n° ${champEditable("num", REF.numero || "ND", "ch-inline")}</div>
            <h1 class="sr-garde-titre">Épidémie de choléra</h1>
            <div class="sr-garde-zone">${cholListe(C.provinces.map(x => cidNomProvince(x.nom)))}</div>
            <div class="sr-garde-periode">Situation au ${dateChol(p.fin)}</div>
            <div class="sr-garde-resume">
              <div class="sr-gr"><span class="sr-gr-v">${cidNb(C.cas)}</span><span class="sr-gr-l">cas notifiés</span></div>
              <div class="sr-gr"><span class="sr-gr-v">${cidNb(C.deces)}</span><span class="sr-gr-l">décès</span></div>
              <div class="sr-gr"><span class="sr-gr-v">${cidPct(cfr)}</span><span class="sr-gr-l">létalité</span></div>
              <div class="sr-gr"><span class="sr-gr-v">${cidNb(C.districts.length)}</span><span class="sr-gr-l">districts touchés</span></div>
            </div>
          </div>
          <div class="sr-garde-milieu">
            <div class="sr-gm-col">
              <div class="sr-gm-t">Chronologie de l'alerte</div>
              <ul class="sr-gm-liste">${(REF.jalons || []).map(j => `<li><span class="sr-gm-d">${/^\d{2}\/\d{2}\/\d{4}$/.test(j.date) ? dateChol(j.date.split("/").reverse().join("-")) : cidEsc(j.date)}</span>${champEditable("jalon-" + j.date, j.fait)}</li>`).join("")}</ul>
            </div>
            <div class="sr-gm-col">
              <div class="sr-gm-t">Sites de prise en charge</div>
              <ul class="sr-gm-liste sr-gm-puces">${(REF.sites_prise_en_charge || []).map((s, k) => `<li>${champEditable("site-" + k, s)}</li>`).join("")}</ul>
            </div>
            <div class="sr-gm-col">
              <div class="sr-gm-t">Défis identifiés</div>
              <ul class="sr-gm-liste sr-gm-puces">${(REF.defis || []).map((s, k) => `<li>${champEditable("defi-" + k, s)}</li>`).join("")}</ul>
              <div class="sr-gm-t vc-mt">Partenaires mobilisés</div>
              <div class="sr-gm-part">${champEditable("partenaires", (REF.partenaires || []).join(" · "))}</div>
            </div>
          </div>
          <div class="sr-garde-bas">
            <div class="sr-garde-src">
              <strong>Source des cas :</strong> liste linéaire de surveillance du COUSP.<br>
              <strong>Confirmations biologiques, jalons et populations :</strong> ${refSitrep}.<br>
              <strong>Contact :</strong> ${champEditable("contact", "Coordination du COUSP, Ministère de la Santé Publique et de la Prévention")}
            </div>
            <div class="sr-garde-maj">Données au ${dateChol(CHOL_P.meta.fin)}${CHOL_P.meta.actualise ? "<br>Extraction du " + dateHeureChol(CHOL_P.meta.actualise) : ""}</div>
          </div>
        </section>
        ${cles}
        <div class="grid-2 sr-large">
          ${card("Répartition par district sanitaire", `Cumul au ${dateChol(p.fin)} et nouveaux cas de la période`,
            `<table class="tbl-s tbl-dist"><tr><th>District</th><th class="num">Nouveaux</th><th class="num">Cumul</th><th class="num">Décès</th><th class="num">Létalité</th><th>Statut</th></tr>${lignes}${tot}</table>${cholLegendeStatut()}${CHOL_DEF_LETALITE}${cholNotePreuve(p)}`,
            "Source : liste linéaire de surveillance du COUSP.")}
          ${card("Profil des cas et confirmation biologique", `Cumul au ${dateChol(p.fin)}`,
            `<table class="tbl-s">
              <tr><td>Âge médian</td><td class="num"><strong>${cidNb(C.age_median)} ans</strong></td><td class="num">de ${cidNb(C.age_min)} à ${cidNb(C.age_max)} ans</td></tr>
              <tr><td>Rapport femmes sur hommes</td><td class="num"><strong>${cidNb(C.ratio_fh, 1)}</strong></td><td class="num">${cidNb(C.sexe.F)} F · ${cidNb(C.sexe.M)} H</td></tr>
              <tr><td>Tests de diagnostic rapide</td><td class="num"><strong>${cidNb(LB.tdr_total)}</strong></td><td class="num">${cidNb(LB.tdr_pos)} positifs (${cidPct(cholPart(LB.tdr_pos, LB.tdr_total), 0)})</td></tr>
              <tr><td>Cultures</td><td class="num"><strong>${cidNb(LB.culture_total)}</strong></td><td class="num">${cidNb(LB.culture_pos)} positives (${cidPct(cholPart(LB.culture_pos, LB.culture_total), 0)})</td></tr>
            </table>`,
            `Source : liste linéaire du COUSP ; examens de laboratoire : ${refSitrep}.`)}
        </div>
        <div class="grid-2">
          ${card("Évolution hebdomadaire des cas et décès", "Semaines épidémiologiques " + hebdo[0].sem + " à " + hebdo[hebdo.length - 1].sem, courbe, "")}
          ${card("Courbe journalière par province", "Cas et décès notifiés chaque jour" + episode, cholCourbeProv("jour"), "")}
          ${card("Courbe hebdomadaire par province", "Même série par semaine épidémiologique" + episode, cholCourbeProv("semaine"), "")}
          ${card("Cartographie de la zone épidémique", "Un indicateur à la fois, recadré sur le foyer", carteCholeraChoix(p),
            "Choisir l'indicateur à cartographier dans la barre.")}
        </div>
        <div class="grid-2 sr-page-3">
          ${card("Déshydratation par semaine et par province", "Cas dont l'état est renseigné" + episode, cholDeshydratation(), "")}
          ${card("État de déshydratation à l'admission", `${cidNb(dTot)} cas renseignés au ${dateChol(p.fin)}`, desh,
            "Source : liste linéaire de surveillance du COUSP.")}
          ${card("Issue des cas", `${cidNb(eTot)} cas d'issue renseignée sur ${cidNb(C.cas)}`, evol, "")}
        </div>
        <div class="grid-2">
          ${card("Âge des cas rapporté à la structure du pays", "Part des cas divisée par la part de la tranche dans la population" + episode, cholPyramideNationale(), "")}
          ${card("Répartition par tranche d'âge et par sexe", CHOL_S ? "Ensemble de l'épisode" : "Série non chargée", CHOL_S ? pyramideAges(CHOL_S.pyramide) : "",
            "Source : liste linéaire de surveillance du COUSP.")}
          ${card("Taux d'attaque pour 100 000 habitants", `Cumul au ${dateChol(p.fin)}, populations du rapport n° ${REF.numero || "ND"}`, attaque, "")}
        </div>
        ${card("Analyse de la situation", "Projet de texte à relire et à compléter avant diffusion",
          blocEditable("situation", "Situation épidémiologique", analyseSituation(p)) +
          blocEditable("risque", "Districts et profil des cas", analyseRisque(p)) +
          blocEditable("appro", "Analyse de la liste linéaire (ensemble de l'épisode)", analyseApprofondie()), "")}
      </div>
    `
  };
};

VIEWS["cousp-deepdive"] = () => {
  const crumbs = ["Surveillance · COUSP", "Analyse approfondie"];
  if (!CHOL_A) return { crumbs, html: `<div class="ph"><div class="ph-title">Analyse approfondie</div><div class="ph-sub">Analyse de la liste linéaire en cours de chargement.</div></div>` };
  const A = CHOL_A, M = A.meta;
  const pFmt = p => p < 0.001 ? "p < 0,001" : "p = " + cidNb(p, 3);
  const sig = p => p < 0.001 ? "***" : p < 0.01 ? "**" : p < 0.05 ? "*" : "ns";
  const pDer = cholPeriodeDerniere();
  const etatDe = {};
  cholEtatDistricts(pDer).forEach(d => { etatDe[d.nom] = d; });
  const stDe = d => (etatDe[d.nom] || {}).statut || cholStatutDe(d.nom, d.actif);

  const maxC = Math.max(1, ...A.districts.map(d => Math.max(...d.courbe)));
  const courbesHtml = A.districts.filter(d => d.cas > 1).map(d => {
    const st = stDe(d);
    const barres = d.courbe.map((v, i) => `<div class="mig-col" title="S${M.sems[i]} : ${cidNb(v)} cas"><div class="mig-bar vc-st-bg-${st}" style="height:${(v / maxC * 100).toFixed(1)}%"></div></div>`).join("");
    return `<div class="mig-ligne">
      <div class="mig-nom">${cholPastille(st)}${cholNomAffiche(d.nom)}<span class="mig-etat">${cholLibStatut(st)}</span></div>
      <div class="mig-graph">${barres}</div>
      <div class="mig-tot">${cidNb(d.cas)}</div>
    </div>`;
  }).join("");
  const axeSem = M.sems.map(s => `<span>S${s}</span>`).join("");
  /* La serie par district de l'analyse et la serie de notification du
     rapport de situation ne repartissent pas les cas de la meme facon. */
  const serieNotif = CHOL_P ? CHOL_P.cles.semaine.map(c => CHOL_P.semaine[c].periode.cas) : null;
  const ecarts = serieNotif && Array.isArray(A.courbe_globale)
    ? A.courbe_globale.map((v, i) => ({ s: M.sems[i], a: v, n: serieNotif[i] })).filter(x => x.n != null && x.a !== x.n) : [];
  const noteSeries = ecarts.length ? `<div class="vc-note">Cette série diffère de la série de notification du rapport de situation pour ${ecarts.length} semaines (${ecarts.map(x => `S${x.s} : ${x.a} contre ${x.n}`).join(", ")}), le total restant de ${cidNb(M.n)} cas.</div>` : "";

  const grad = A.tests.find(t => t.type === "gradient");
  const gradRows = grad ? grad.groupes.map(g => `<tr><td>${g.niveau}</td><td class="num">${cidNb(g.n)}</td><td class="num">${cidNb(g.deces)}</td><td class="num"><span class="pill ${ragChol(g.cfr)}">${cidPct(g.cfr)}</span></td></tr>`).join("") : "";
  const autresTests = A.tests.filter(t => t.type === "binaire").map(t => `<tr class="${t.p < 0.05 ? "" : "test-ns"}">
      <td><strong>${t.nom}</strong></td>
      <td class="num">${cidPct(t.cfr1)}<span class="tst-n">n = ${cidNb(t.n1)}</span></td>
      <td class="num">${cidPct(t.cfr0)}<span class="tst-n">n = ${cidNb(t.n0)}</span></td>
      <td class="num">${t.OR >= 1 ? cidNb(t.OR, 2) : "1/" + cidNb(1 / t.OR, 1)}</td>
      <td class="num">${pFmt(t.p)} <span class="tst-sig">${sig(t.p)}</span></td>
    </tr>`).join("");
  const cellStrat = o => o.cfr == null ? "ND" : `${cidNb(o.deces)}/${cidNb(o.n)} (${cidPct(o.cfr)})`;
  const stratRows = A.strat.map(s => `<tr><td>${s.niveau}</td><td class="num">${cellStrat(s.hl)}</td><td class="num">${cellStrat(s.nd)}</td></tr>`).join("");
  const modRows = A.modele.map(m => `<tr>
      <td>${m.var}</td>
      <td class="num"><strong>${cidNb(m.OR, 1)}</strong></td>
      <td class="num">${cidNb(m.ic[0], 1)} à ${cidNb(m.ic[1], 1)}</td>
      <td class="num">${pFmt(m.p)} <span class="tst-sig">${sig(m.p)}</span></td>
    </tr>`).join("");
  const locRows = A.localites.slice(0, 8).map(l => `<tr>
      <td><strong>${l.nom}</strong><span class="loc-dist">${cholNomAffiche(l.dist)}</span></td>
      <td class="num">${cidNb(l.cas)}</td>
      <td class="num">${cidNb(l.recents)}</td>
      <td class="num">${cidPct(l.cfr_lisse)}</td>
      <td><span class="chol-badge niv-${l.niveau}">${cidNb(l.score)}</span></td>
    </tr>`).join("");
  const maxP = Math.max(1, ...A.profil.map(p => p.cas));
  const profilHtml = A.profil.map(p => `<div class="demo-row"><span class="demo-lab">${p.tranche}</span><div class="demo-barre"><div class="demo-fill" style="width:${(p.cas / maxP * 100).toFixed(1)}%"></div></div><span class="demo-val">${cidNb(p.cas)}</span></div>`).join("");
  const symptHtml = A.symptomes.map(s => `<div class="demo-row"><span class="demo-lab">${s.nom}</span><div class="demo-barre"><div class="demo-fill sympt-fill" style="width:${Math.min(100, s.pct)}%"></div></div><span class="demo-val">${cidPct(s.pct)}</span></div>`).join("");

  return {
    crumbs,
    html: `
      <div class="ph ph-exec">
        <div class="ph-tag">Analyse approfondie · COUSP</div>
        <div class="ph-title">Analyse approfondie de l'épisode</div>
        <div class="ph-sub">Liste linéaire individuelle · ${String(M.zone || "ND").split(" et ").map(cidNomProvince).join(" et ")} · semaines ${M.sems[0]} à ${M.sem_max} · ${cidNb(M.n)} cas, dont ${cidNb(M.n_analyse)} d'issue connue, ${cidNb(M.deces)} décès, ${cidNb(M.localites)} localités. ${cholMentionPeriode()}</div>
      </div>
      <div class="content">
      ${cholChiffresCles(pDer)}
      <div class="grid-2">
        ${card("Indicateurs de riposte par grappe du foyer", "Situation à la fin de la série", carteCholeraChoix(pDer), "")}
        ${card("Déplacement du foyer épidémique", "Cas par semaine et par district, série de l'analyse",
          `<div class="mig-bloc">${courbesHtml}<div class="mig-axe">${axeSem}</div></div>${cholLegendeStatut()}${noteSeries}`, "")}
      </div>
      <div class="grid-2">
        ${card("Létalité selon l'état de déshydratation", grad ? "Test de tendance, " + pFmt(grad.p) : "",
          `<table class="tbl-s"><tr><th>Déshydratation</th><th class="num">Cas</th><th class="num">Décès</th><th class="num">Létalité</th></tr>${gradRows}</table>`, "")}
        ${card("Facteurs testés sur le risque de décès", "Létalité selon la présence du facteur et rapport de cotes (RC)",
          `<table class="tbl-s"><tr><th>Facteur</th><th class="num">Présent</th><th class="num">Absent</th><th class="num">RC</th><th class="num">Signification</th></tr>${autresTests}</table>`, "")}
      </div>
      <div class="grid-2">
        ${card("Létalité par province à sévérité égale", "Décès / cas d'issue connue, par degré de déshydratation",
          `<table class="tbl-s"><tr><th>Déshydratation</th><th class="num">Hadjer-Lamis</th><th class="num">N'Djamena</th></tr>${stratRows}</table>`, "")}
        ${card("Modèle multivarié du risque de décès", `Régression logistique, ${cidNb(M.n_analyse)} cas et ${cidNb(M.deces)} décès`,
          `<table class="tbl-s"><tr><th>Variable</th><th class="num">RC ajusté</th><th class="num">IC à 95 %</th><th class="num">p</th></tr>${modRows}</table>`, "")}
      </div>
      <div class="grid-2">
        ${card("Localités à surveiller en priorité", "Score composite de risque calculé sur la liste linéaire",
          `<table class="tbl-s"><tr><th>Localité</th><th class="num">Cas</th><th class="num">Cas récents</th><th class="num">Létalité lissée</th><th>Score</th></tr>${locRows}</table>`, "")}
        ${card("Profil des malades", "Âge des cas et part des cas présentant chaque signe",
          `<div class="dd-sous-titre">Âge des cas</div><div class="demo-liste">${profilHtml}</div>
           <div class="dd-sous-titre vc-mt">Signes cliniques relevés</div><div class="demo-liste">${symptHtml}</div>`, "")}
      </div>
      ${card("Pluviométrie et incidence", PLUIE_A ? "Réanalyse ERA5, " + PLUIE_A.periode : "Analyse non chargée",
        renderAnalysePluie(), "Source : réanalyse ERA5, cumuls journaliers agrégés par semaine épidémiologique.")}
      </div>
    `
  };
};

/* ==============================================================
   VACCINATION, PDA, DSR, PROGRAMMES, RH
============================================================== */
/* Mention des valeurs de demonstration (demoValue), tant que le jeu
   consolide n'est pas charge. */
function vcMentionSimulee() {
  return DR.actif ? "" : `<div class="ph-fenetre">Valeurs simulées par la couche de démonstration : aucune source n'est branchée pour ces indicateurs.</div>`;
}
/* Moyenne d'une liste de valeurs, ND exclus. */
function vcMoyenne(vals) { const v = vals.filter(x => x != null && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }

VIEWS["vacc-overview"] = () => {
  const crumbs = ["Vaccination · PEV", "Vue d'ensemble"];
  if (!pevDispo()) return { crumbs, html: `<div class="ph"><div class="ph-title">Vaccination</div><div class="ph-sub">Données PEV en cours de chargement.</div></div>` };
  if (!pevPeriodeCouverte()) return pevVueNonDisponible(crumbs, "Programme Élargi de Vaccination · DLMVSE", "Vaccination · Vue d'ensemble");
  const CIBLE = PEV.meta.cible_couverture;
  const rag90 = v => vcRagCouv(v, x => ragPour("couv-penta3", x, CIBLE));
  const nat = c => pevNatCouv(c);
  const ab = PEV.national.abandon.specifique, comp = PEV.national.qualite.completude, prom = PEV.national.qualite.promptitude;
  const p3 = nat("Penta3"), var1 = nat("VAR1"), rota3 = nat("ROTA3");

  /* Lecture mensuelle (mois choisi) ou trimestrielle (somme des doses du
     trimestre rapportee a trois fois la cible mensuelle du premier mois
     renseigne) quand le releve mensuel couvre la periode. */
  let lecture = null;
  if (PEVP && state.periodMode === "month") {
    const m = vcMoisPeriode();
    if (m >= PEVP.meta.mois_min && m <= PEVP.meta.mois_max)
      lecture = { lib: " · " + vcMoisLib(m), sous: "doses du mois / cible mensuelle", couv: a => { const K = PEVP.national.couv[a] || {}; return K[m] ?? null; } };
  } else if (PEVP && state.periodMode === "quarter") {
    const mois = [1, 2, 3].map(i => `${state.periodYear}-${String((state.periodQuarter - 1) * 3 + i).padStart(2, "0")}`);
    if (mois.every(m => m >= PEVP.meta.mois_min && m <= PEVP.meta.mois_max))
      lecture = { lib: " · T" + state.periodQuarter + " " + state.periodYear, sous: "doses du trimestre / trois fois la cible mensuelle", couv: a => {
        const D = PEVP.national.doses[a] || {}, K = PEVP.national.couv[a] || {};
        const m0 = mois.find(m => D[m] != null && K[m]);
        if (!m0 || mois.some(m => D[m] == null)) return null;
        const cibleMens = D[m0] / (K[m0] / 100);
        return mois.reduce((t, m) => t + D[m], 0) / (cibleMens * 3) * 100;
      } };
  }
  const ecart = a => a && a.v2025 != null && a.v2026 != null ? a.v2026 - a.v2025 : null;
  const deltaTxt = a => { const d = ecart(a); return d == null ? "" : cidPts(d); };
  const deltaDir = a => { const d = ecart(a); return d == null ? "flat" : d > 0.2 ? "up" : d < -0.2 ? "down" : "flat"; };
  const kCouv = (titre, code, a) => {
    const v = lecture ? lecture.couv(code) : (a ? a.v2026 : null);
    return kpi(titre + (lecture ? lecture.lib : ""), v == null ? null : cidNb(v, 1), v == null ? "" : "%", `Cible ${CIBLE} %` + (lecture ? " · " + lecture.sous : " · " + String(PEV.meta.periode || "période ND").toLowerCase()),
      lecture ? "" : deltaTxt(a), lecture ? "flat" : deltaDir(a), rag90(v));
  };

  const lignes = PEV.meta.antigenes.map(a => {
    const c = nat(a.code), v = c ? c.v2026 : null, w = c ? c.v2025 : null;
    if (v == null) return `<tr><td>${a.label}</td><td class="num">ND</td><td class="num">${cidPct(w)}</td><td class="num">ND</td><td><span class="pill na">ND</span></td></tr>`;
    const d = w != null ? v - w : null;
    const etat = v > 100 ? `<span class="pill na">hors bornes</span>` : v >= CIBLE ? `<span class="pill green">atteinte</span>` : `<span class="pill ${rag90(v)}">${cidPts(v - CIBLE)}</span>`;
    return `<tr>
      <td><strong>${a.label}</strong></td>
      <td class="num"><span class="pill ${rag90(v)}">${cidPct(v)}</span></td>
      <td class="num">${cidPct(w)}</td>
      <td class="num ${d == null ? "" : d >= 0 ? "trend-up" : "trend-down"}">${d == null ? "ND" : cidPts(d)}</td>
      <td>${etat}</td>
    </tr>`;
  }).join("");
  const scP3 = pevSousCible("Penta3", CIBLE);
  const bas = pevProvCV("Penta3").slice(0, 5).map(x =>
    `<tr><td>${pevNomAffiche(x.nom)}</td><td class="num"><span class="pill ${rag90(x.val)}">${cidPct(x.val)}</span></td></tr>`).join("");

  return {
    crumbs,
    html: `
      <div class="ph">
        <div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div>
        <div class="ph-title">Vaccination · Vue d'ensemble</div>
        <div class="ph-sub">Couvertures des antigènes de routine sur le relevé mensuel. ${PEV.meta.periode}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">
          ${kCouv("Penta 3", "Penta3", p3)}
          ${kCouv("Rougeole (VAR1)", "VAR1", var1)}
          ${kpi("Rotavirus (Rota3)", rota3 && rota3.v2026 != null ? cidNb(rota3.v2026, 1) : null, "%", `Cible ${CIBLE} %`, deltaTxt(rota3), deltaDir(rota3), rag90(rota3 ? rota3.v2026 : null))}
          ${kpi("Abandon Penta1-3", ab && ab.v2026 != null ? cidNb(ab.v2026, 1) : null, "%", `Seuil ≤ ${PEV.meta.seuil_abandon || 10} %`, deltaTxt(ab), deltaDir(ab) === "up" ? "down" : deltaDir(ab) === "down" ? "up" : "flat", ab ? ragPour("abandon", ab.v2026, PEV.meta.seuil_abandon || 10, true) : "na", true)}
        </div>
        <div class="kpi-grid">
          ${kpi("Complétude du rapportage", comp && comp.v2026 != null ? cidNb(comp.v2026, 1) : null, "%", "Cible 100 %", deltaTxt(comp), deltaDir(comp), vcRagCouv(comp ? comp.v2026 : null, x => rag(x, 100)))}
          ${kpi("Promptitude", prom && prom.v2026 != null ? cidNb(prom.v2026, 1) : null, "%", "Cible 80 %", deltaTxt(prom), deltaDir(prom), vcRagCouv(prom ? prom.v2026 : null, x => rag(x, 80)))}
          ${kpi("Provinces sous la cible", scP3.prov, "", "sur " + scP3.provTot + " provinces renseignées · Penta3", "", "flat", "", true)}
          ${kpi("Districts sous la cible", scP3.dist, "", "sur " + scP3.distTot + " districts renseignés · Penta3", "", "flat", "", true)}
        </div>
        <div class="grid-2">
          ${card("Couverture par antigène", `National · 2026 comparé à 2025 · cible ${CIBLE} %`,
            `<table class="tbl-s"><tr><th>Antigène</th><th class="num">2026</th><th class="num">2025</th><th class="num">Évolution</th><th>Écart à la cible</th></tr>${lignes}</table>`,
            "Source : RIM PEV.")}
          ${card("Provinces les plus basses sur le calendrier complet", cholPluriel(scP3.prov, "province", "provinces") + " sous la cible sur Penta3, les cinq plus basses",
            `<table class="tbl-s"><tr><th>Province</th><th class="num">Penta3</th></tr>${bas}</table>
             <div class="mini-liens"><button class="lien-btn" onclick="selectSub('vacc','vacc-couv')">Voir la carte par antigène →</button>
             <button class="lien-btn" onclick="selectSub('sao','sao-league')">Classement des provinces →</button></div>`,
            "")}
        </div>
      </div>
    `
  };
};

/* Serie mensuelle d'une province, en barres, echelle calee sur 100 % ou sur
   le maximum de la serie s'il le depasse. */
function vcSerieMensuelle(serie, mois, couleur, unite) {
  const vus = mois.map(m => serie[m]).filter(v => v != null);
  const hMax = Math.max(unite === "%" ? 100 : 1, ...vus.map(Math.abs));
  const barres = mois.map(m => {
    const v = serie[m], h = v == null ? 4 : Math.max(3, Math.abs(v) / hMax * 126);
    return `<div class="vc-serie-col"><div class="vc-serie-zone">${unite === "%" ? `<div class="vc-serie-ref" style="bottom:${(100 / hMax * 126).toFixed(1)}px"></div>` : ""}<div class="vc-serie-barre" style="height:${h.toFixed(1)}px;background:${v == null ? PAL.nd : couleur(v)}"></div></div>
      <div class="vc-serie-mois">${MOIS_NOMS[Number(m.slice(5)) - 1].slice(0, 3)}</div><div class="vc-serie-val">${unite === "fcfa" ? cidNbTypo(v == null ? null : v / 1e6, 1) : cidNbTypo(v, unite === "%" ? 1 : 0)}</div></div>`;
  }).join("");
  return `<div class="vc-serie">${barres}</div>${unite === "%" ? `<div class="vc-note">Trait discontinu : 100 %. Échelle calée sur ${hMax > 100 ? "le maximum de la série, " + cidNb(hMax, 1) + " %" : "100 %"}.</div>`
    : unite === "fcfa" ? `<div class="vc-note">Montants en millions de FCFA ; solde négatif en rouge.</div>` : ""}`;
}
/* Couleur d'une couverture : plus de 100 % en teinte hors bornes, ND en
   gris clair (pose par vcCarteProv) */
const vcCouleurCouv = v => v != null && Number(v) > 100 ? PAL.hb : palStatut(vcRagCouv(v, x => x >= 90 ? "green" : x >= 80 ? "yellow" : x >= 60 ? "orange" : "red"));
/* Deux classes de legende distinctes pour toute carte de taux */
const VC_LEG_HB = [PAL.hb, "plus de 100 % : hors bornes, dénominateur à revoir"];
const VC_LEG_ND = [PAL.ndPale, "ND : donnée absente"];

/* Carte provinciale cliquable avec etiquettes (nom court et valeur), pour
   la couverture vaccinale et les cartes de programme. */
function vcCarteProv(val, couleur, etiq, titre, clic, sel, aria) {
  const ids = Object.keys(PROVINCE_PATHS);
  const paths = ids.map(c => {
    const v = val(c), act = sel === c;
    return `<path d="${PROVINCE_PATHS[c].d}" fill="${v == null ? PAL.ndPale : couleur(v)}" stroke="${act ? PAL.encre : PAL.surface}" stroke-width="${act ? 3 : 1.4}" onclick="${clic(c, act)}"><title>${cidEsc(cidProvNom(c) + " : " + titre(v))}</title></path>`;
  }).join("");
  const lab = cidEtiqCarte(ids.filter(c => CID_CENTROIDES[c]).map(c => ({
    x: CID_CENTROIDES[c][0], y: CID_CENTROIDES[c][1], nom: cidProvCourt(c), val: val(c) == null ? "ND" : etiq(val(c)) })));
  return `<svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte vc-carte-prov" data-etq="1" role="img" aria-label="${cidEsc(aria)}">${paths}${lab}</svg>`;
}
/* Legende en pastilles : [couleur, libelle]. */
function vcLegende(items) {
  return `<div class="fn-lg">${items.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join("")}</div>`;
}
/* Classement des provinces affiche tant qu'aucune n'est retenue : valeurs
   decroissantes ; une valeur au-dessus de la borne (taux > 100 %) n'est pas
   classee, elle est listee a part comme hors bornes ; ND en fin de liste. */
function vcClassementProv(val, texte, aide, borne = null) {
  const ids = Object.keys(PROVINCE_PATHS);
  const hb = v => borne != null && v > borne;
  const avec = ids.filter(c => val(c) != null && !hb(val(c))).sort((a, b) => val(b) - val(a));
  const hors = ids.filter(c => val(c) != null && hb(val(c))).sort((a, b) => val(b) - val(a));
  const sans = ids.filter(c => val(c) == null).sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b)));
  const noteHb = hors.length ? `<div class="vc-texte">${hors.length} province${hors.length > 1 ? "s" : ""} au-dessus de ${cidNb(borne)} % ${hors.length > 1 ? "ne sont pas classées" : "n'est pas classée"} : taux hors bornes, dénominateur à revoir.</div>` : "";
  return `<div class="vc-texte">${aide}</div>${noteHb}
    <div class="cid-table-defile"><table class="dt"><thead><tr><th>Rang</th><th>Province</th><th class="tv-num">Valeur</th></tr></thead><tbody>
    ${avec.map((c, i) => `<tr><td>${i + 1}</td><td class="l">${cidProvNom(c)}</td><td class="num">${texte(val(c))}</td></tr>`).join("")}
    ${hors.map(c => `<tr><td>non classée</td><td class="l">${cidProvNom(c)}</td><td class="num">${texte(val(c))}</td></tr>`).join("")}
    ${sans.map(c => `<tr><td>ND</td><td class="l">${cidProvNom(c)}</td><td class="num">ND</td></tr>`).join("")}
    </tbody></table></div>`;
}

VIEWS["vacc-couv"] = () => {
  const crumbs = ["Vaccination · PEV", "Couverture vaccinale"];
  const et = `<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div><div class="ph-title">Couverture vaccinale · carte provinciale</div>`;
  if (!PEVP) return { crumbs, html: et + `<div class="ph-sub">Données mensuelles en cours de chargement.</div></div>` };
  if (!window.__antSel || !PEVP.meta.antigenes.includes(window.__antSel)) window.__antSel = "Penta3";
  const ant = window.__antSel;
  const per = `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`;
  const mmin = PEVP.meta.mois_min, mmax = PEVP.meta.mois_max;
  const horsPer = state.periodMode !== "month" || per < mmin || per > mmax;
  const val = c => horsPer ? null : ((PEVP.provinces[c] || {}).couv?.[ant]?.[per] ?? null);
  const provChips = [{ v: "*", l: "Aucune" }].concat(
    Object.keys(PROVINCE_PATHS).sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(id => ({ v: id, l: cidProvNom(id) })));
  const selA = '<div class="fn-f">'
    + foncGroupeFiltre("Antigène", PEVP.meta.antigenes.map(a => ({ v: a, l: a })), "__antSel", ant)
    + cidListeFiltre("Province détaillée", provChips, "__provSel", window.__provSel || "*")
    + '</div>';
  const sel = PROVINCE_PATHS[window.__provSel] ? window.__provSel : null;
  const carte = vcCarteProv(val, vcCouleurCouv, v => cidNb(v, 1), v => cidPctTexte(v), (c, act) => `window.__provSel='${act ? "*" : c}';renderMain()`, sel, "Couverture " + ant + " par province")
    + vcLegende([[PAL.ok, "90 % et plus"], [PAL.attention, "80 à moins de 90 %"], [PAL.vigilance, "60 à moins de 80 %"], [PAL.critique, "moins de 60 %"], VC_LEG_HB, VC_LEG_ND]);
  let panneau = "";
  if (sel) {
    const P = PEVP.provinces[sel] || {};
    const serie = (P.couv || {})[ant] || {};
    const doses = (P.doses || {})[ant] || null;
    const avecDoses = Object.keys(P.doses || {});
    const dosesTxt = doses ? Object.entries(doses).map(([m, v]) => `${MOIS_NOMS[Number(m.slice(5)) - 1].slice(0, 3)} ${cidNb(v)}`).join(" · ")
      : "non disponibles pour cet antigène" + (avecDoses.length ? ` (séries de doses : ${avecDoses.join(", ")})` : "");
    const popSerie = (PEVP.population_0_11 || {})[sel] || {};
    const moisPop = !horsPer && popSerie[per] != null ? per : mmax;
    const pop = popSerie[moisPop];
    panneau = card(cidProvNom(sel) + " · " + ant, "Série mensuelle 2026 · couverture publiée",
      vcSerieMensuelle(serie, cidMoisDeLAnnee(2026), vcCouleurCouv, "%")
      + `<div class="vc-texte">Doses RIM : ${dosesTxt}.<br>Population de 0 à 11 mois (dénominateur officiel${pop != null ? ", " + vcMoisLib(moisPop) : ""}) : ${cidNb(pop)}.</div>`,
      `Source : ${cidSourceLisible(PEVP.meta.source)}.`);
  }
  return { crumbs, html: et + `<div class="ph-sub">${horsPer ? `Aucun relevé pour ${periodLabel()}. Série disponible de ${vcMoisLib(mmin)} à ${vcMoisLib(mmax)} : la carte s'affiche en ND.` : `Couverture ${ant} · ${periodLabel()} · cliquer une province pour le détail, un second clic l'annule.`}</div></div>
  <div class="content">
    ${selA}
    <div class="g-2-1">
      ${card("Carte des provinces · " + ant + " · " + periodLabel(), "Couverture du mois en pourcentage, étiquette : valeur de la province", carte, "")}
      ${panneau || card("Classement des provinces · " + ant, periodLabel() + " · aucune province retenue",
        vcClassementProv(val, v => cidPct(v, 1), "Cliquer une province sur la carte, ou la choisir dans le filtre, affiche sa série mensuelle, ses doses RIM et son dénominateur de population.", 100), "")}
    </div>
  </div>` };
};

VIEWS["vacc-zd"] = () => {
  const crumbs = ["Vaccination · PEV", "Zéro-dose"];
  if (!pevDispo()) return { crumbs, html: `<div class="ph"><div class="ph-title">Zéro-dose</div><div class="ph-sub">Données PEV en cours de chargement.</div></div>` };
  if (!pevPeriodeCouverte()) return pevVueNonDisponible(crumbs, "Programme Élargi de Vaccination · DLMVSE", "Zéro-dose");
  const CIBLE = 90;
  const sc = pevSousCible("Penta1", CIBLE);
  const provBas = pevProvCV("Penta1").filter(x => x.val < CIBLE).slice(0, 8);
  const rg = v => vcRagCouv(v, x => ragPour("couv-penta1", x, CIBLE));
  const rows = provBas.map(x => `<tr><td>${pevNomAffiche(x.nom)}</td><td class="num"><span class="pill ${rg(x.val)}">${cidPct(x.val)}</span></td><td class="num">${cidPts(x.val - CIBLE)}</td></tr>`).join("");
  return {
    crumbs,
    html: `
      <div class="ph">
        <div class="ph-tag">Équité vaccinale · enfants non atteints</div>
        <div class="ph-title">Enfants zéro-dose</div>
        <div class="ph-sub">Un enfant zéro-dose n'a reçu aucune dose de Penta. Le déficit se lit sur la première dose de Penta, qui mesure l'entrée dans le système. ${PEV.meta.periode}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid vc-kpi-2">
          ${kpi("Provinces sous la cible", sc.prov, "", `sur ${sc.provTot} provinces renseignées · Penta1 < ${CIBLE} %`, "", "flat", "", true)}
          ${kpi("Districts sous la cible", sc.dist, "", `sur ${sc.distTot} districts renseignés · Penta1 < ${CIBLE} %`, "", "flat", "", true)}
        </div>
        <div class="grid-2">
          ${card("Concentration géographique", "Première dose de Penta par province et district", renderMap("couv-penta1"), "Source : RIM PEV.")}
          ${card("Provinces à surveiller", !provBas.length ? "Aucune province sous la cible d'accès" : sc.prov > provBas.length ? `Les ${provBas.length} plus basses des ${sc.prov} provinces sous la cible d'accès` : cholPluriel(provBas.length, "province sous la cible d'accès", "provinces sous la cible d'accès"),
            provBas.length ? `<table class="tbl-s"><tr><th>Province</th><th class="num">Penta1</th><th class="num">Écart à la cible de ${CIBLE} %</th></tr>${rows}</table>` : `<div class="attente-txt">Toutes les provinces atteignent la cible de première dose.</div>`,
            "")}
        </div>
      </div>
    `
  };
};

/* ---- PDA : valeurs de genValue, restreintes aux provinces PDA ---- */
function vcPdaVal(metric, pId, dec) { const v = genValue(metric, pId, dec || 0); return v == null || !Number.isFinite(v) ? null : v; }
/* Score d'un domaine pour une province : moyenne non ponderee de ses
   indicateurs renseignes. Seul calcul du score de domaine : compteurs,
   barres, cartes et cartes de province le reprennent. */
function vcPdaDomScore(domId, pId, dec) {
  const inds = PDA_IND[domId] || [];
  if (!inds.length) return vcPdaVal("pda-" + domId, pId, dec);
  return vcMoyenne(inds.map(ind => vcPdaVal("pda-" + ind.id, pId, dec)));
}
function vcPdaFocus() { return state.provinceFilter && PDA_PROVINCES.includes(state.provinceFilter) ? state.provinceFilter : null; }

VIEWS["vacc-pda"] = (s) => {
  const nomDom = s.pdaDomain === "overview" ? "Vue d'ensemble" : (PDA_DOMAINS.find(d => d.id === s.pdaDomain) || {}).label || s.pdaDomain;
  const focus = vcPdaFocus();
  return {
    crumbs: ["Vaccination · PEV", "PDA · Protocole d'Accord", nomDom],
    html: `
      <div class="ph">
        <div class="ph-tag">${t("pda_ph_tag")}</div>
        <div class="ph-title">${t("pda_ph_title")}</div>
        <div class="ph-sub">${t("pda_ph_sub")}</div>
        ${vcMentionSimulee()}
      </div>
      <div class="filter-bar">
        <div class="fb-left">
          <div class="fb-label">${t("pda_fb_label")}</div>
          <div class="fb-text">${focus
            ? `${t("pda_scope_focus")} : <strong>${cidProvNom(focus)}</strong> · ${t("pda_one_of_thirteen")}`
            : `${t("pda_scope_default")} · ${PDA_PROVINCES.map(cidProvNom).join(", ")}`}</div>
        </div>
        <div class="fb-badge"><div>
          <div class="fb-badge-tag">${t("pda_pilot")}</div>
          <div class="fb-badge-val">${focus ? "1 province sur " + PDA_PROVINCES.length : PDA_PROVINCES.length + " provinces"}</div>
        </div></div>
      </div>
      <div class="content">
        <div class="fn-f"><div class="fn-f-g"><label class="fn-f-l" for="vc-pda-dom">Domaine</label>
          <select id="vc-pda-dom" class="fn-sel" onchange="setPdaDomain(this.value)">
            <option value="overview"${state.pdaDomain === "overview" ? " selected" : ""}>${t("pda_tabs_overview")}</option>
            ${PDA_DOMAINS.map(d => `<option value="${d.id}"${state.pdaDomain === d.id ? " selected" : ""}>${d.code} · ${d.label}</option>`).join("")}
          </select></div></div>
        ${state.pdaDomain === "overview" ? renderPdaOverview() : renderPdaDomain(state.pdaDomain)}
      </div>
    `
  };
};

function renderPdaOverview() {
  const focus = vcPdaFocus(), nP = PDA_PROVINCES.length;
  const domScores = PDA_DOMAINS.map(d => ({ ...d,
    score: focus ? vcPdaDomScore(d.id, focus) : vcMoyenne(PDA_PROVINCES.map(p => vcPdaDomScore(d.id, p))) }));
  const provCards = PDA_PROVINCES.map(pId => {
    const score = vcMoyenne(PDA_DOMAINS.map(d => vcPdaDomScore(d.id, pId)));
    return { id: pId, score, rag: rag(score, 80), isFocused: focus === pId };
  });
  const avgPda = focus ? provCards.find(p => p.id === focus).score : vcMoyenne(provCards.map(p => p.score));
  const indicCount = Object.values(PDA_IND).reduce((a, arr) => a + arr.length, 0);
  const portee = focus ? cidProvNom(focus) : `moyenne non pondérée de ${nP} provinces PDA`;
  /* serie mensuelle de la base reelle seulement : sans elle, pas de figure */
  const serieD1 = yoySeriesData("pda-D1", "pda");
  return `
    <div class="kpi-grid">
      ${kpi(focus ? `${t("pda_kpi_score_focus")} · ${cidProvNom(focus)}` : t("pda_kpi_score"), avgPda == null ? null : cidNb(avgPda, 1), "%", "Cible : 80 %", "", "flat", rag(avgPda, 80))}
      ${kpi(t("pda_kpi_provinces"), focus ? 1 : nP, "", "sur " + nP + " provinces pilotes", "", "flat", "", true)}
      ${kpi(t("pda_kpi_domains"), PDA_DOMAINS.length, "", "domaines thématiques", "", "flat", "", true)}
      ${kpi(t("pda_kpi_indicators"), indicCount, "", "indicateurs traceurs", "", "flat", "", true)}
    </div>
    <div class="pda-prov-grid">
      ${provCards.map(pc => `
        <div class="pda-prov-card ${pc.isFocused ? 'focused' : ''} ${focus && !pc.isFocused ? 'dimmed' : ''}" data-prov="${pc.id}" role="button" tabindex="0" onclick="setProvinceFilter('${pc.id}')">
          <div class="pda-prov-head">
            <div class="pda-prov-name">${cidProvNom(pc.id)}${pc.isFocused ? ' <span class="pda-prov-focus-tag">sélection</span>' : ''}</div>
            <div class="pda-prov-id">${pc.id}</div>
          </div>
          <div class="pda-prov-score">${cidNb(pc.score, 1)}<span class="pda-prov-score-unit">\u00a0%</span></div>
          <div class="pda-prov-bar"><div class="pda-prov-bar-fill rag-${pc.rag}-bg" style="width:${pc.score == null ? 0 : Math.min(100, pc.score).toFixed(0)}%"></div></div>
          <div class="pda-prov-meta">
            <span>${t("pda_score_composite")}</span>
            <span class="pda-prov-status pill ${pc.rag}">${ragLabel(pc.rag)}</span>
          </div>
        </div>`).join("")}
    </div>
    <div class="g-2-1">
      ${card(t("pda_card_perf"), portee, renderBars(domScores.map(d => ({ label: d.code + " · " + d.label, val: d.score, target: 80, rag: rag(d.score, 80), showVal: cidPctTexte(d.score, 1) }))), "Cible : 80 % par domaine.")}
      ${card(t("pda_card_map") + " · score " + PDA_DOMAINS[0].code, "Score du domaine " + PDA_DOMAINS[0].code + " (" + PDA_DOMAINS[0].label + ") par province, même calcul que la barre " + PDA_DOMAINS[0].code + (focus ? " · " + cidProvNom(focus) : " · " + t("pda_card_map_sub")),
        renderMap("pda-" + PDA_DOMAINS[0].id, { pdaFocus: true, valeur: (id, dec) => vcPdaDomScore(PDA_DOMAINS[0].id, id, dec) }), "")}
    </div>
    ${serieD1.some(s => s.data.some(v => v != null)) ? card("Domaine D1 · " + PDA_DOMAINS[0].label, "Score mensuel, année choisie et années précédentes · " + nP + " provinces PDA", renderLineChart(serieD1), "") : ""}
  `;
}

function renderPdaDomain(domId) {
  const dom = PDA_DOMAINS.find(d => d.id === domId);
  if (!dom) return `<div class="vc-note">Domaine inconnu : ${domId}.</div>`;
  const indicators = PDA_IND[domId] || [];
  const focus = vcPdaFocus(), nP = PDA_PROVINCES.length;
  const valDe = (ind, pId) => vcPdaVal("pda-" + ind.id, pId);
  const indAverages = indicators.map(ind => ({ ...ind, val: focus ? valDe(ind, focus) : vcMoyenne(PDA_PROVINCES.map(p => valDe(ind, p))) }));
  /* score du domaine : moyenne des scores de province (vcPdaDomScore), le
     meme calcul que la carte et que la vue d'ensemble */
  const domAvg = focus ? vcPdaDomScore(domId, focus) : vcMoyenne(PDA_PROVINCES.map(p => vcPdaDomScore(domId, p)));
  const atteint = i => i.obj && i.val != null ? (i.dir === "gte" ? i.val >= i.obj : i.val <= i.obj) : false;
  const nCible = indAverages.filter(atteint).length;
  const portee = focus ? cidProvNom(focus) : `moyenne non pondérée de ${nP} provinces PDA`;
  return `
    <div class="kpi-grid">
      ${kpi(`Score ${domId}${focus ? " · " + cidProvNom(focus) : ""}`, domAvg == null ? null : cidNb(domAvg, 1), "%", "Cible : 80 %", "", "flat", rag(domAvg, 80))}
      ${kpi("Indicateurs suivis", indicators.length, "", "dans le domaine", "", "flat", "", true)}
      ${kpi("Provinces couvertes", focus ? 1 : nP, "", "sur " + nP + " provinces PDA", "", "flat", "", true)}
      ${kpi("Indicateurs à la cible", nCible + " / " + indicators.length, "", "valeur comparée à la cible de chaque indicateur", "", "flat", "", true)}
    </div>
    ${card(`Domaine ${dom.code} · ${dom.label}`, "Performance par indicateur · " + portee,
      renderBars(indAverages.map(ind => ({ label: ind.l, val: ind.val, target: ind.obj,
        rag: ind.obj ? rag(ind.val, ind.obj, ind.dir === "lte") : "na", showVal: cidPctTexte(ind.val, 1), max: 100 }))),
      "Cible : variable selon l'indicateur.")}
    <div class="g-2-1">
      ${card(`Comparaison des ${nP} provinces PDA · ${domId}`, focus ? `${cidProvNom(focus)} mise en évidence` : "Valeur par province",
        `<table class="dt"><thead><tr><th>Indicateur</th>${PDA_PROVINCES.map(p => `<th class="num${focus === p ? " vc-focus" : ""}" title="${cidEsc(cidProvNom(p))}">${cidEsc(cidProvCourt(p))}</th>`).join("")}<th class="num">Moyenne</th></tr></thead><tbody>
          ${indicators.map(ind => {
            const vals = PDA_PROVINCES.map(p => valDe(ind, p));
            return `<tr><td class="l">${ind.l}</td>${vals.map((v, i) => {
              const r = ind.obj ? rag(v, ind.obj, ind.dir === "lte") : "na";
              return `<td class="num${focus === PDA_PROVINCES[i] ? " vc-focus" : ""}"><span class="pill ${r} vc-pill-large">${cidPctTexte(v, 0)}</span></td>`;
            }).join("")}<td class="num"><strong>${cidPctTexte(vcMoyenne(vals), 1)}</strong></td></tr>`;
          }).join("")}
        </tbody></table>`, "")}
      ${card("Cartographie · score " + dom.code, "Score du domaine " + dom.code + " par province, moyenne de ses " + indicators.length + " indicateurs, même calcul que le compteur Score " + dom.code + (focus ? ` · ${cidProvNom(focus)} sélectionnée` : " · " + nP + " provinces pilotes PDA"),
        renderMap("pda-" + domId, { pdaFocus: true, valeur: (id, dec) => vcPdaDomScore(domId, id, dec) }), "")}
    </div>
  `;
}

/* Libelles d'affichage des indicateurs des exports de programmes, tires des
   libelles DHIS2 de l'export (tronques a la source). */
const PROG_LIBELLES = {
  "VIH_ARV_Pourcentage de PVV perdues de vue au": "Personnes vivant avec le VIH perdues de vue (%)",
  "VIH_ARV_Pourcentage de cas des décès liés au": "Décès liés au VIH parmi les décès déclarés (%)",
  "VIH_ARV_Pourcentage de personnes vivant avec": "Personnes vivant avec le VIH sous TARV (%, libellé tronqué à la source)",
  "Nutrition_Pourcentage d'enfants de 6 a 59 mo": "Enfants de 6 à 59 mois déparasités (%)",
  "Nutrition_Pourcentage de femmes enceintes ay": "Femmes enceintes ayant reçu au moins 90 suppl. (%, libellé tronqué à la source)",
  "Nutrition_Pourcentage de nouveau-nés de faib": "Nouveau-nés de faible poids à la naissance (%)",
  "Proportion de nouveau cas chez les enfants d": "Nouveaux cas chez les enfants de moins de 5 ans (%)",
  "Proportion de nouveau cas chez les femmes en": "Nouveaux cas chez les femmes enceintes (%)"
};

/* Carte provinciale d'un domaine de prog_mensuel.json. Les indicateurs n'ont
   pas de seuil commun : la teinte suit la valeur rapportee au maximum. */
function carteDomaine(dom, crumbs, tag, titre) {
  const et = `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">${titre}</div>`;
  if (!PROGM || !PROGM.domaines[dom]) return { crumbs, html: et + `<div class="ph-sub">Données en cours de chargement.</div></div>` };
  const D = PROGM.domaines[dom];
  const selKey = "__ind_" + dom, provKey = "__prov_" + dom;
  if (!window[selKey] || !D.indicateurs.includes(window[selKey])) window[selKey] = D.indicateurs[0];
  const ind = window[selKey];
  const per = `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`;
  const hors = state.periodMode !== "month" || per < D.mois_min || per > D.mois_max;
  const val = c => hors ? null : ((D.provinces[c] || {})[ind]?.[per] ?? null);
  const fcfa = D.unite === "fcfa";
  const vals = Object.keys(PROVINCE_PATHS).map(val).filter(v => v != null);
  /* taux au-dela de 100 % : teinte hors bornes, hors de l'echelle */
  const horsBornes = v => !fcfa && v > 100;
  const vmax = Math.max(1, ...vals.filter(v => !horsBornes(v)).map(Math.abs));
  const couleur = v => fcfa && v < 0 ? PAL.critique : horsBornes(v) ? PAL.hb : CHOL_RAMPE_VOL[Math.min(CHOL_RAMPE_VOL.length - 1, Math.floor(Math.abs(v) / vmax * CHOL_RAMPE_VOL.length))];
  const texte = v => v == null ? "ND" : fcfa ? cidNbTypo(v) + "\u00a0FCFA" : cidPctTexte(v);
  const lib = a => PROG_LIBELLES[a] || cidLibCode(a);
  const selI = D.indicateurs.map((a, i) => `<button class="vc-filtre" aria-pressed="${a === ind}" onclick="window['${selKey}']=PROGM.domaines['${dom}'].indicateurs[${i}];renderMain()">${cidEsc(lib(a))}</button>`).join("");
  const sel = PROVINCE_PATHS[window[provKey]] ? window[provKey] : null;
  const etiq = v => fcfa ? cidNbTypo(v / 1e6, 1) + "\u00a0M" : cidNb(v, 1);
  const q = k => fcfa ? cidNb(vmax * k / 4 / 1e6, 1) + " M FCFA" : cidNb(vmax * k / 4, 1) + " %";
  const legende = !vals.length ? vcLegende([VC_LEG_ND]) : vcLegende(CHOL_RAMPE_VOL.map((c, k) => [c, k === 0 ? "jusqu'à " + q(1) : k === 3 ? "plus de " + q(3) : q(k) + " à " + q(k + 1)])
    .concat(fcfa ? [[PAL.critique, "solde négatif"]] : []).concat(vals.some(horsBornes) ? [VC_LEG_HB] : []).concat([VC_LEG_ND]));
  const carte = vcCarteProv(val, couleur, etiq, texte, (c, act) => `window['${provKey}']='${act ? "" : c}';renderMain()`, sel, lib(ind) + " par province") + legende;
  const libSource = D.libelles[ind] && D.libelles[ind] !== ind ? `<div class="vc-note">Libellé de l'export DHIS2 : ${cidEsc(D.libelles[ind])}.</div>` : "";
  let pan = "";
  if (sel) {
    const serie = (D.provinces[sel] || {})[ind] || {};
    pan = card(cidProvNom(sel) + " · " + lib(ind), "Série mensuelle 2026",
      vcSerieMensuelle(serie, cidMoisDeLAnnee(2026), v => couleur(v), fcfa ? "fcfa" : "%") + libSource, `Source : ${cidSourceLisible(PROGM.meta.source)}.`);
  }
  return { crumbs, html: et + `<div class="ph-sub">${hors ? `Aucun relevé pour ${periodLabel()}. Série disponible de ${vcMoisLib(D.mois_min)} à ${vcMoisLib(D.mois_max)} : la carte s'affiche en ND.` : `${cidEsc(lib(ind))} · ${periodLabel()} · cliquer une province pour le détail, un second clic l'annule.`}</div></div>
  <div class="content">
    <div class="vc-filtres" role="group" aria-label="Indicateur">${selI}</div>
    <div class="g-2-1">
      ${card("Carte des provinces · " + periodLabel(), (fcfa ? "Teinte proportionnelle au montant, étiquette en millions de FCFA" : "Teinte proportionnelle à la valeur, étiquette en pourcentage") + " · " + cidEsc(lib(ind)), carte, "")}
      ${pan || card("Classement des provinces", periodLabel() + " · aucune province retenue",
        vcClassementProv(val, texte, "Cliquer une province sur la carte affiche sa série mensuelle.", fcfa ? null : 100) + libSource, "")}
    </div>
  </div>` };
}
VIEWS["prog-palu"] = () => carteDomaine("palu", ["Programmes", "Paludisme"], "Programme National de Lutte contre le Paludisme", "Paludisme · carte provinciale");
VIEWS["prog-vih"] = () => carteDomaine("vih", ["Programmes", "VIH · Sida"], "Programme Sectoriel de Lutte contre le Sida", "VIH · carte provinciale");
VIEWS["prog-ptme"] = () => carteDomaine("ptme", ["Programmes", "PTME"], "PSLS · PTME", "PTME · carte provinciale");
VIEWS["prog-nut"] = () => carteDomaine("nutrition", ["Programmes", "Nutrition"], "Direction de la Nutrition", "Nutrition · carte provinciale");
VIEWS["prog-soins"] = () => carteDomaine("soins", ["Programmes", "Soins curatifs"], "Soins curatifs · DHIS2", "Soins curatifs · carte provinciale");
VIEWS["prog-recouv"] = () => carteDomaine("recouvrement", ["Programmes", "Recouvrement des coûts"], "Recouvrement des coûts · DHIS2", "Recouvrement · carte provinciale");

/* Vue par defaut d'un identifiant sans vue declaree. */
function placeholderView(subId) {
  return {
    crumbs: ["Section", subId],
    html: `
      <div class="ph">
        <div class="ph-tag">Vue en attente de source</div>
        <div class="ph-title">${subId}</div>
        <div class="ph-sub">Aucune source de données n'est encore branchée pour cette vue.</div>
      </div>
    `
  };
}
