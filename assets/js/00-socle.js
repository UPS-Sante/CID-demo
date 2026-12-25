"use strict";
/* Socle partage par tous les modules : palette lue sur les jetons CSS
   (assets/css/tokens.css) et ecriture francaise des nombres. */

const PAL = (() => {
  const noms = ["encre", "texte", "discret", "trait", "trait-leger", "fond", "surface", "surface-2",
    "accent", "accent-moyen", "accent-clair", "accent-pale",
    "ok", "ok-pale", "attention", "attention-pale", "vigilance", "vigilance-pale",
    "critique", "critique-pale", "nd", "nd-pale", "hb", "hb-pale", "serie-1", "serie-2", "serie-3", "serie-4"];
  const css = getComputedStyle(document.documentElement);
  const p = {};
  for (const n of noms) p[n.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())] = css.getPropertyValue("--c-" + n).trim() || "#8A8F96";
  return Object.freeze(p);
})();

/* Couleur d'un statut RAG ("green", "yellow", "orange", "red", autre = ND). */
function palStatut(s, pale) {
  const k = { green: "ok", yellow: "attention", orange: "vigilance", red: "critique" }[s] || "nd";
  return PAL[pale ? k + "Pale" : k];
}

/* Nombre en ecriture francaise : virgule decimale, espace fine insecable
   pour les milliers, "ND" pour toute valeur absente ou non finie. */
function cidNb(x, dec = 0) {
  if (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) return "ND";
  return Number(x).toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec })
    .replace(/\u202f|\u00a0/g, "\u202f").replace(/^-(?=\d)/, "\u2212");
}

/* Taux en pourcentage. Au-dela de 100 % la valeur reste affichee telle quelle
   et porte la mention "hors bornes" : le denominateur est a revoir. */
function cidPct(x, dec = 1, opts) {
  const s = cidNb(x, dec);
  if (s === "ND") return "ND";
  const borne = !(opts && opts.sansBorne);
  if (borne && Number(x) > 100) return `${s}\u00a0% <span class="hors-bornes" title="Taux supérieur à 100 % : dénominateur à revoir">hors bornes</span>`;
  return s + "\u00a0%";
}
function cidPctTexte(x, dec = 1) {
  const s = cidNb(x, dec);
  if (s === "ND") return "ND";
  return Number(x) > 100 ? s + "\u00a0% (hors bornes)" : s + "\u00a0%";
}

/* Echappement HTML de tout texte saisi ou lu dans un fichier. */
function cidEsc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* Nom de province a l'affichage : toute graphie lue dans un fichier
   (sans accents, sans traits d'union, variantes) est ramenee au nom du
   referentiel PROVINCES. Un nom non reconnu est rendu tel quel. */
const CID_ALIAS_PROVINCE = {
  "barh el gazal": "bahr el gazel", "barh el gazel": "bahr el gazel", "bahr el gazal": "bahr el gazel",
  "bahr el ghazal": "bahr el gazel", "barh el ghazal": "bahr el gazel", "beg": "bahr el gazel",
  "n djamena": "n djamena", "ndjamena": "n djamena", "ville de n djamena": "n djamena",
  "guerra": "guera", "wadifira": "wadi fira"
};
function cidCleNom(t) {
  return String(t == null ? "" : t).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function cidNomProvince(nom) {
  if (nom == null) return "ND";
  let k = cidCleNom(nom);
  k = CID_ALIAS_PROVINCE[k] || k;
  const p = (typeof PROVINCES !== "undefined" ? PROVINCES : []).find(x => cidCleNom(x.name) === k || x.id.toLowerCase() === k);
  return p ? p.name : String(nom);
}

/* Cibles nationales retenues le 25 decembre 2026 : valeur de l'annee 2026
   quand le plan la donne, sinon dernier jalon publie. Une meme cible pour
   toutes les vues. CPN 1 : aucune cible nationale, indicateur sans couleur. */
const CID_SRC_GFF = "dossier d'investissement GFF SRMNIAN 2023-2027, cible 2026";
const CID_SRC_PNDS = "PNDS 4 2022-2030, jalon 2025 (pas de jalon 2026)";
const CID_CIBLES_NAT = {
  acc_qualifie: { v: 66.2, src: CID_SRC_GFF },
  cpn4: { v: 40.78, src: CID_SRC_GFF },
  cpn1: { v: null, src: "aucune cible nationale : le dossier GFF ne cible que la CPN 1 au premier trimestre" },
  comp_rma: { v: 88.89, src: CID_SRC_PNDS },
  prompt_rma: { v: 88.89, src: CID_SRC_PNDS }
};
/* Valeur d'une cible avec ses decimales utiles (66,2 ; 40,8 ; 88,9). */
function cidCibleTexte(v) { return v == null ? "ND" : cidNb(v, Number.isInteger(v) ? 0 : 1) + "\u00a0%"; }
