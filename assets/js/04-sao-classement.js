"use strict";
/* Defi sante Sao : notation et classement des provinces, et moteur
   de classement immunisation sur le releve PEV. */
let SAO = { indicateurs: [], en_attente: [], paliers: { eleve: 80, modere: 60 } };
/* Le site est en francais seulement ; la signature garde les trois libelles
   lus dans sao_league.json. */
function saoT(fr) { return fr; }
function saoValeurBrute(def, provId) {
  const v = genValue(def.metric, provId, 0);
  if (v == null || Number.isNaN(v)) return null;
  /* zero-dose = 100 - Penta1 ; Penta1 > 100 % rend la mesure impossible :
     ND plutot qu'un zero-dose ramene a 0 en silence */
  if (def.transforme === "zero_dose") return v > 100 ? null : Math.round((100 - v) * 10) / 10;
  return v;
}
function saoScore(def, val) {
  if (val == null || Number.isNaN(val)) return null;
  const s = def.seuils;
  /* bornes incluses, comme dans ragPour : une valeur egale au seuil l'atteint */
  if (def.sens === "decroissant") return val <= s.vert ? 3 : val <= s.jaune ? 2 : 1;
  return val >= s.vert ? 3 : val >= s.jaune ? 2 : 1;
}
function saoRagDeScore(sc) { return sc == null ? "na" : sc === 3 ? "green" : sc === 2 ? "yellow" : "red"; }
/* Part minimale d'indicateurs notes pour calculer un indice (sinon ND) */
const SAO_PART_NOTEE = 0.75;
function saoIndiceCalculable(N, nIndicateurs) { return N > 0 && N >= Math.ceil(nIndicateurs * SAO_PART_NOTEE); }
function saoProvince(provId) {
  const details = SAO.indicateurs.map(def => {
    const val = saoValeurBrute(def, provId);
    return { def, val, score: saoScore(def, val) };
  });
  const notes = details.filter(d => d.score != null);
  const total = notes.reduce((s, d) => s + d.score, 0);
  const N = notes.length;
  /* indice calcule seulement quand au moins les trois quarts des indicateurs sont notes */
  const ipi = saoIndiceCalculable(N, details.length) ? Math.round((total / (N * 3)) * 1000) / 10 : null;
  return { provId, details, total, N, ipi };
}
function saoTier(ipi) {
  if (ipi == null) return "na";
  if (ipi >= SAO.paliers.eleve) return "green";
  if (ipi >= SAO.paliers.modere) return "yellow";
  return "red";
}
function saoTierLabel(t) {
  return t === "green" ? "Élevée" : t === "yellow" ? "Modérée" : t === "red" ? "Faible" : "ND";
}
/* Moteur immunisation sur le releve PEV */
/* Seuils lus sur le referentiel commun (bouton Seuils), valeurs de repli sinon */
function imSeuils(metric, vert, jaune) {
  const s = SEUILS.par_metrique && SEUILS.par_metrique[metric];
  return s && s.vert != null && s.jaune != null ? { vert: s.vert, jaune: s.jaune } : { vert, jaune };
}
function imIndicateurs() {
  return [
    { code: "Penta3", nom: "Calendrier complet", sous: "Couverture Penta3", sens: "croissant", seuils: imSeuils("couv-penta3", 90, 80), unite: "%" },
    { code: "VAR1", nom: "Rougeole", sous: "Couverture VAR1", sens: "croissant", seuils: { vert: 90, jaune: 80 }, unite: "%" },
    { code: "zerodose", nom: "Zéro-dose", sous: "100 − Penta1", sens: "decroissant", seuils: { vert: 5, jaune: 10 }, unite: "%" },
    { code: "abandon", nom: "Abandon", sous: "Perte Penta1 à Penta3", sens: "decroissant", seuils: imSeuils("abandon", 10, 15), unite: "%" },
  ];
}
function imValeur(entite, def) {
  /* Penta1 > 100 % : zero-dose non mesurable, ND (imAnomalie le signale) */
  if (def.code === "zerodose") { const p1 = entite.cv.Penta1; return p1 == null || p1 > 100 ? null : Math.round((100 - p1) * 10) / 10; }
  if (def.code === "abandon") return entite.abandon_p1p3;
  return entite.cv[def.code];
}
/* Controle de vraisemblance. "exclu" : valeur impossible, l'indicateur n'est
   pas note. "signale" : valeur notee mais a lire avec reserve. */
function imAnomalie(entite, def, val) {
  if (def.code === "zerodose" && entite.cv.Penta1 != null && entite.cv.Penta1 > 100)
    return { type: "exclu", motif: "Penta1 supérieur à 100 % : le zéro-dose ne peut pas être mesuré, indicateur non noté" };
  if (val == null) return null;
  if (def.code === "abandon" && val < 0)
    return { type: "exclu", motif: "Abandon négatif : plus de Penta3 que de Penta1, donnée à vérifier, indicateur non noté" };
  if ((def.code === "Penta3" || def.code === "VAR1") && val > 100)
    return { type: "exclu", motif: "Couverture supérieure à 100 % : dénominateur à vérifier, indicateur non noté" };
  return null;
}
function imScore(def, val) {
  if (val == null) return null;
  const s = def.seuils;
  if (def.sens === "croissant") return val >= s.vert ? 3 : val >= s.jaune ? 2 : 1;
  /* bornes incluses, comme dans ragPour : une valeur egale au seuil l'atteint */
  return val <= s.vert ? 3 : val <= s.jaune ? 2 : 1;
}
function imEvalue(entite) {
  const defs = imIndicateurs();
  const details = defs.map(d => {
    const v = imValeur(entite, d);
    const an = imAnomalie(entite, d, v);
    return { def: d, val: v, anomalie: an, score: an && an.type === "exclu" ? null : imScore(d, v) };
  });
  const notes = details.filter(x => x.score != null);
  const total = notes.reduce((s, x) => s + x.score, 0), N = notes.length;
  /* cle de departage : l'abandon, seul indicateur independant du denominateur */
  const ab = details.find(x => x.def.code === "abandon");
  const cle = ab && ab.score != null ? ab.val : null;
  /* indice calcule seulement quand au moins les trois quarts des indicateurs sont notes */
  const assez = saoIndiceCalculable(N, defs.length);
  return { nom: entite.nom, province: entite.province, details, total, N, cle, ipi: assez ? Math.round((total / (N * 3)) * 1000) / 10 : null };
}
function imClassement(niveau) {
  if (!PEV) return [];
  const src = niveau === "district" ? PEV.districts : pevProvinces();
  /* a indice egal : abandon le plus faible d'abord, puis ordre alphabetique */
  const c = l => l.cle == null ? Infinity : l.cle;
  return src.map(imEvalue).sort((a, b) =>
    ((b.ipi == null ? -1 : b.ipi) - (a.ipi == null ? -1 : a.ipi)) || (c(a) - c(b)) || String(a.nom).localeCompare(String(b.nom), "fr"));
}

function saoClassement() {
  const lignes = PROVINCES.map(p => saoProvince(p.id));
  /* renseignees d'abord (IPI decroissant), non renseignees en fin */
  lignes.sort((a, b) => {
    if (a.ipi == null && b.ipi == null) return 0;
    if (a.ipi == null) return 1;
    if (b.ipi == null) return -1;
    return b.ipi - a.ipi;
  });
  return lignes;
}

function ragPour(metric, val, target, inverse = false) {
  const s = SEUILS.par_metrique && SEUILS.par_metrique[metric];
  if (!s || val == null || Number.isNaN(val)) return rag(val, target, inverse);
  const dec = s.sens ? s.sens === "decroissant" : inverse;
  if (dec) return val <= s.vert ? "green" : val <= s.jaune ? "yellow" : val <= s.orange ? "orange" : "red";
  return val >= s.vert ? "green" : val >= s.jaune ? "yellow" : val >= s.orange ? "orange" : "red";
}
/* Veille cholera : les seuils rejoignent le referentiel commun, au meme
   titre que ceux des autres directions. Ils deviennent modifiables depuis
   le bouton Seuils et suivent l'echelle a quatre niveaux du tableau de
   bord, la ou la section n'en lisait que trois. Les valeurs par defaut
   ci-dessous ne s'appliquent qu'a defaut d'entree dans seuils_rag.json. */
const SEUILS_COUSP = {
  "chol-letalite": { vert: 1, jaune: 2, orange: 3, sens: "decroissant" },
  "chol-attaque":  { vert: 10, jaune: 50, orange: 100, sens: "decroissant" }
};
function completerSeuilsCousp() {
  SEUILS.par_metrique = SEUILS.par_metrique || {};
  Object.keys(SEUILS_COUSP).forEach(k => {
    if (!SEUILS.par_metrique[k]) SEUILS.par_metrique[k] = Object.assign({}, SEUILS_COUSP[k]);
  });
}
function ragChol(v) {
  if (v == null || Number.isNaN(Number(v))) return "na";
  return ragPour("chol-letalite", Number(v), 1, true);
}
function ragCholAttaque(v) {
  if (v == null || Number.isNaN(Number(v))) return "na";
  return ragPour("chol-attaque", Number(v), 50, true);
}

function ragLabel(r) {
  return { green:t("rag_green"), yellow:t("rag_yellow"), orange:t("rag_orange"), red:t("rag_red") }[r] || "ND";
}

/* Nombre en ecriture francaise, decimales telles quelles (trois au plus).
   Valeur absente : "ND", jamais 0. Pour une precision fixe, cidNb(x, dec). */
const CID_FMT = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });
const fmt = n => {
  if (n === null || n === undefined || n === "" || !Number.isFinite(Number(n))) return "ND";
  return CID_FMT.format(Number(n)).replace(/\u00a0/g, "\u202f");
};
