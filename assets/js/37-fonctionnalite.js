"use strict";
/* ==============================================================
   FONCTIONNALITE DES PROGRAMMES
   Chaque programme est decrit par des conditions : pilier, caractere
   necessaire ou secondaire, cible, source. Bareme du verdict :
   - Non fonctionnel : une condition necessaire mesuree n'atteint pas
     sa cible ;
   - Non etabli : une condition necessaire n'est pas mesuree, ou porte
     une valeur hors de [0, 100] ;
   - Fonctionnel sous reserve : toutes les conditions necessaires sont
     remplies, une condition secondaire est non mesuree, hors bornes ou
     non remplie ;
   - Fonctionnel : toutes les conditions sont mesurees et remplies.
   Une condition non mesuree est ND, jamais zero. Le meme bareme sert
   au national, a la province et au mois (foncStatut).
============================================================== */

const FONC_PILIERS = {
  intrant:   { lib: "Intrants",          det: "Produits sans lesquels l'acte ne peut pas être posé" },
  plateau:   { lib: "Plateau technique", det: "Équipement et infrastructure indispensables" },
  personnel: { lib: "Personnel",         det: "Compétences requises pour poser l'acte" },
  info:      { lib: "Information",       det: "Rapportage de l'activité du programme" },
  presta:    { lib: "Prestation",        det: "Service effectivement délivré à la population" }
};

/* Referentiel. Une condition portant une cle k est mesuree par FONC_FX[k]
   et a une cible en pourcentage (inv : la cible est un plafond). Une
   condition sans k n'a pas encore de source versee : elle reste ND. */
const FONC_REF = [
  { prog: "PEV", lib: "Programme élargi de vaccination", dir: "DLMVSE", conditions: [
    { p: "plateau", l: "Chaîne du froid fonctionnelle au point de vaccination", nec: true,
      src: "eSMT · inventaire et température des réfrigérateurs",
      det: "Un vaccin conservé hors de sa plage de température peut perdre son efficacité : la couverture rapportée ne mesure alors plus une protection." },
    { p: "intrant", l: "Disponibilité des vaccins traceurs", nec: true,
      src: "eSMT · stocks de vaccins",
      det: "Une rupture d'antigène interrompt la séance de vaccination." },
    { p: "plateau", l: "Alimentation électrique des centres de santé", nec: true,
      src: "Inventaire des kits solaires · DIEM",
      det: "Condition de la chaîne du froid dans les structures hors réseau." },
    { p: "presta", k: "pev_penta3", l: "Couverture en Penta 3", nec: false, cible: 90,
      src: "RIM PEV · DLMVSE, couverture mensuelle" },
    { p: "presta", k: "pev_abandon", l: "Abandon Penta 1 à Penta 3 contenu", nec: false, cible: 10, inv: true,
      src: "RIM PEV · DLMVSE, cumul lu au dernier mois du relevé" },
    { p: "personnel", l: "Vaccinateurs formés et affectés", nec: true,
      src: "IHRIS · DRH" },
    { p: "personnel", k: "pev_super", l: "Supervision des zones de responsabilité", nec: false, cible: 80,
      src: "RIM PEV · DLMVSE",
      det: "Part des visites de supervision réalisées parmi les visites attendues." },
    { p: "info", k: "pev_comp_ids", l: "Complétude du rapportage de surveillance", nec: false, cible: 90,
      src: "Relevé DPSIS" }
  ]},
  { prog: "SR", lib: "Santé de la reproduction", dir: "DSR", conditions: [
    { p: "plateau", l: "Bloc opératoire fonctionnel pour la césarienne", nec: true,
      src: "Relevé de fonctionnalité des hôpitaux · DIEM",
      det: "Sans bloc, la complication obstétricale n'a pas de prise en charge chirurgicale au niveau du district." },
    { p: "plateau", l: "Banque de sang approvisionnée", nec: true,
      src: "Relevé de fonctionnalité des hôpitaux · DIEM",
      det: "Une césarienne sans transfusion possible n'est pas sécurisée." },
    { p: "intrant", l: "Oxytocine disponible en maternité", nec: true,
      src: "SIGL · DGPML",
      det: "Produit de la prise en charge de l'hémorragie du post-partum." },
    { p: "personnel", k: "sr_acc_qual", l: "Personnel qualifié à l'accouchement", nec: true, cible: 80,
      src: "DHIS2 · relevé santé maternelle et infantile, DSR" },
    { p: "presta", k: "sr_cpn1", l: "Recrutement prénatal", nec: false, cible: 95,
      src: "DHIS2 · relevé santé maternelle et infantile, DSR" },
    { p: "presta", k: "sr_cpn4", l: "Suivi prénatal complet", nec: false, cible: 65,
      src: "DHIS2 · relevé santé maternelle et infantile, DSR" },
    { p: "plateau", k: "sr_hd", l: "Hôpitaux de district en état de recevoir", nec: false, cible: 80,
      src: "Relevé DIEM, annuel" },
    { p: "info", k: "sr_comp_rma", l: "Complétude du rapportage RMA", nec: false, cible: 95,
      src: "Relevé DPSIS" }
  ]},
  { prog: "PF", lib: "Planification familiale", dir: "DSR", conditions: [
    { p: "intrant", l: "Aucune rupture d'une méthode traceuse dans le mois", nec: true,
      src: "SIGL · DGPML",
      det: "Une rupture de méthode interrompt la continuité contraceptive." },
    { p: "personnel", l: "Prestataires formés à l'insertion des méthodes de longue durée", nec: true,
      src: "IHRIS · DRH et DSR" },
    { p: "presta", k: "pf_prev", l: "Prévalence contraceptive", nec: false, cible: 30,
      src: "DHIS2 · relevé santé maternelle et infantile, DSR" },
    { p: "presta", k: "pf_accept_pp", l: "Acceptation du post-partum immédiat", nec: false, cible: 30,
      src: "Relevé provincial DSR, médiane non pondérée des provinces au national" },
    { p: "info", l: "Ventilation par méthode disponible", nec: false,
      src: "DHIS2, variable à ouvrir" }
  ]},
  { prog: "NUT", lib: "Nutrition", dir: "DLMVSE", conditions: [
    { p: "intrant", l: "Disponibilité des aliments thérapeutiques prêts à l'emploi", nec: true,
      src: "SIGL · DGPML et UNICEF" },
    { p: "plateau", l: "Unités nutritionnelles thérapeutiques fonctionnelles", nec: true,
      src: "Cartographie des UNT et UNA, à établir" },
    { p: "personnel", l: "Personnel formé au dépistage et à la prise en charge", nec: true,
      src: "IHRIS · DRH" },
    { p: "presta", l: "Couverture du dépistage de la malnutrition aiguë", nec: false,
      src: "DHIS2 nutrition, non transmis au CID" },
    { p: "info", l: "Rapportage nutritionnel intégré au RMA", nec: false,
      src: "Relevé DPSIS" }
  ]},
  { prog: "PMA", lib: "Paquet minimum d'activités", dir: "DOSS", conditions: [
    { p: "plateau", k: "pma_cs", l: "Centres de santé en état de fonctionner", nec: true, cible: 80,
      src: "Relevé DIEM, annuel",
      det: "Le paquet minimum se délivre au centre de santé." },
    { p: "intrant", l: "Médicaments essentiels disponibles", nec: true,
      src: "SIGL · DGPML" },
    { p: "plateau", l: "Moyen de déplacement pour la supervision et la stratégie avancée", nec: false,
      src: "Parc de motos · DIEM" },
    { p: "personnel", l: "Effectif minimal par centre de santé", nec: true,
      src: "IHRIS · DRH" },
    { p: "info", k: "pma_comp_cs", l: "Complétude du rapportage des centres de santé", nec: false, cible: 95,
      src: "Relevé DPSIS" }
  ]}
];
function foncReferentiel() { return FONC_REF; }

const FONC_LIB = { ok: "Fonctionnel", reserve: "Fonctionnel sous réserve", ko: "Non fonctionnel", nd: "Non établi" };
const FONC_ETAT_LIB = { ok: "remplie", ko: "non remplie", hb: "hors bornes", nd: "non mesurée" };
function foncCoul(s) { return { ok: PAL.ok, reserve: PAL.attention, ko: PAL.critique }[s] || PAL.nd; }
function foncPl(n, sing, plur) { return n + " " + (n > 1 ? plur : sing); }

/* ---- periode ---- */
/* Mois en clair en debut de phrase (Juin 2026). */
function foncMoisPhrase(p) { const t = cidMois(p); return t.charAt(0).toUpperCase() + t.slice(1); }
function foncPer() { const p = cidPerCourante(); return p > CID_PLAFOND ? CID_PLAFOND : p; }
function foncNomProv(pid) { return PROV_CANON[pid] || null; }

/* ---- lecteurs de sources ----
   Chacun rend la valeur d'une condition pour un couple province et mois
   (pid null : national), ou null si la source ne couvre pas ce couple. */
function foncLireDpsis(sys, ch) {
  return function (pid, per) {
    if (!DPSISQ || !DPSISQ.valeurs) return null;
    const u = (DPSISQ.valeurs[per] || {})[pid ? foncNomProv(pid) : "National"];
    return u && u[sys] && u[sys][ch] != null ? u[sys][ch] : null;
  };
}
function foncLireDsr(code) {
  return function (pid, per) {
    let s = null;
    if (pid) s = DSRP && DSRP.provinces ? (DSRP.provinces[foncNomProv(pid)] || {})[code] : null;
    else s = DSRN && DSRN.indicateurs ? (DSRN.indicateurs[code] || {}).serie : null;
    return s && s[per] != null ? s[per] : null;
  };
}
/* Indicateur provincial seulement : le national est la mediane non
   ponderee des provinces renseignees (pas de numerateurs dans dsr_prov). */
function foncLireDsrMed(code) {
  const lire = foncLireDsr(code);
  return function (pid, per) {
    if (!DSRP || !DSRP.provinces) return null;
    if (pid) return lire(pid, per);
    const v = Object.keys(DSRP.provinces).map(function (pv) {
      const s = DSRP.provinces[pv][code];
      return s && s[per] != null ? s[per] : null;
    }).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
    if (!v.length) return null;
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  };
}
/* Releve d'infrastructures annuel : valeur portee sur les mois de son annee
   seulement, ND avant et apres. */
function foncLireInfra(k) {
  return function (pid, per) {
    if (!INFRA || !INFRA.meta || String(per).slice(0, 4) !== String(INFRA.meta.annee)) return null;
    if (pid) {
      const p = (INFRA.provinces || []).find(function (x) { return x.id === pid; });
      const t = p ? p[k + "_total"] : null;
      return t ? p[k + "_bon"] / t * 100 : null;
    }
    const t = INFRA.meta[k];
    return t && t.total ? t.bon / t.total * 100 : null;
  };
}
function foncLirePev(ag) {
  return function (pid, per) {
    if (!PEVP) return null;
    const b = pid ? (PEVP.provinces || {})[pid] : PEVP.national;
    const s = b && b.couv ? b.couv[ag] : null;
    return s && s[per] != null ? s[per] : null;
  };
}
/* Taux d'abandon du RIM : cumul de janvier au dernier mois couvert, lu a ce
   seul mois. */
function foncLireAbandon() {
  return function (pid, per) {
    if (!pevDispo() || per !== pevMoisMax()) return null;
    const l = pid ? pevProvParNom(cidProvNom(pid)) : pevLigneNationale();
    return l && l.abandon_p1p3 != null ? l.abandon_p1p3 : null;
  };
}

const FONC_FX = {
  pev_penta3:   foncLirePev("Penta3"),
  pev_abandon:  foncLireAbandon(),
  pev_comp_ids: foncLireDpsis("ids", "comp"),
  pev_super:    foncLireRimSup(),
  sr_acc_qual:  foncLireDsr("acc_qualifie"),
  sr_cpn1:      foncLireDsr("cpn1"),
  sr_cpn4:      foncLireDsr("cpn4"),
  sr_hd:        foncLireInfra("hd"),
  sr_comp_rma:  foncLireDpsis("rma_global", "comp"),
  pf_prev:      foncLireDsr("prev_contra"),
  pf_accept_pp: foncLireDsrMed("accept_pp"),
  pma_cs:       foncLireInfra("cs"),
  pma_comp_cs:  foncLireDpsis("rma_cs", "comp")
};
/* Conditions dont la valeur n'est pas mensuelle, signalees sous la courbe
   du suivi. */
const FONC_FIGE = {
  sr_hd: "relevé annuel, porté sur chaque mois de son année",
  pma_cs: "relevé annuel, porté sur chaque mois de son année",
  pev_abandon: "cumul annuel, lu au seul dernier mois du relevé"
};
/* Mesure lue par chaque condition, affichee avec sa periode a cote de la
   valeur (une couverture du mois ne se compare pas a un cumul). */
const FONC_MESURE = {
  pev_penta3: "couverture du mois, doses rapportées à la cohorte mensuelle",
  pev_abandon: "cumul",
  pev_super: "taux du mois",
  pev_comp_ids: "complétude du mois",
  sr_acc_qual: "taux du mois", sr_cpn1: "taux du mois", sr_cpn4: "taux du mois",
  sr_hd: "part en bon état, relevé annuel",
  sr_comp_rma: "complétude du mois",
  pf_prev: "taux du mois",
  pf_accept_pp: "taux du mois, médiane non pondérée des provinces",
  pma_cs: "part en bon état, relevé annuel",
  pma_comp_cs: "complétude du mois"
};
function foncPeriodeMesure(c, per) {
  const m = FONC_MESURE[c.k];
  if (!m) return "";
  if (c.k === "sr_hd" || c.k === "pma_cs") return m + " " + (INFRA && INFRA.meta ? INFRA.meta.annee : "");
  if (c.k === "pev_abandon") return "janvier à " + cidMois(per) + " · " + m;
  return cidMois(per) + " · " + m;
}
FONC_REF.forEach(function (p) {
  p.conditions.forEach(function (c) {
    if (c.k && !FONC_MESURE[c.k]) console.warn("Fonctionnalité : condition " + c.k + " sans mesure décrite.");
    if (c.k && (!FONC_FX[c.k] || typeof c.cible !== "number"))
      console.warn("Fonctionnalité : condition " + c.k + " sans lecteur ou sans cible.");
  });
});

/* ---- etat d'une condition et verdict ---- */
function foncEtatX(c, pid, per) {
  const fx = c.k ? FONC_FX[c.k] : null;
  if (!fx) return { etat: "nd", v: null, mesurable: false };
  const v = fx(pid, per);
  if (v == null || !Number.isFinite(v)) return { etat: "nd", v: null, mesurable: true };
  if (v < 0 || v > 100) return { etat: "hb", v: v, mesurable: true };
  return { etat: (c.inv ? v <= c.cible : v >= c.cible) ? "ok" : "ko", v: v, mesurable: true };
}
function foncStatut(e) {
  const exploitable = function (x) { return x.etat === "ok" || x.etat === "ko"; };
  const nec = e.filter(function (x) { return x.c.nec; });
  const sec = e.filter(function (x) { return !x.c.nec; });
  const necKo = nec.filter(function (x) { return x.etat === "ko"; });
  const necNd = nec.filter(function (x) { return !exploitable(x); });
  const secKo = sec.filter(function (x) { return x.etat === "ko"; });
  const secNd = sec.filter(function (x) { return !exploitable(x); });
  let statut, det;
  if (!e.length) { statut = "nd"; det = "Aucune condition sur ce périmètre."; }
  else if (necKo.length) {
    statut = "ko";
    det = necKo.length > 1 ? necKo.length + " conditions nécessaires ne sont pas remplies." : "1 condition nécessaire n'est pas remplie.";
  } else if (necNd.length) {
    statut = "nd";
    det = (necNd.length > 1 ? necNd.length + " conditions nécessaires sont non mesurées ou hors bornes"
      : "1 condition nécessaire est non mesurée ou hors bornes") + " : la fonctionnalité ne peut pas être établie.";
  } else if (secKo.length || secNd.length) {
    statut = "reserve";
    const r = [];
    if (secKo.length) r.push(foncPl(secKo.length, "condition secondaire non remplie", "conditions secondaires non remplies"));
    if (secNd.length) r.push(foncPl(secNd.length, "condition secondaire non mesurée ou hors bornes", "conditions secondaires non mesurées ou hors bornes"));
    det = "Conditions nécessaires remplies ; " + r.join(", ") + ".";
  } else { statut = "ok"; det = "Toutes les conditions sont mesurées et remplies."; }
  return { statut: statut, lib: FONC_LIB[statut], det: det,
    nMes: e.filter(exploitable).length, nTot: e.length,
    nOk: e.filter(function (x) { return x.etat === "ok"; }).length,
    nNec: nec.length, nNecNd: necNd.length, nNecKo: necKo.length };
}
function foncVerdictX(p, pid, per, pilier) {
  const conds = p.conditions.filter(function (c) { return !pilier || c.p === pilier; });
  const e = conds.map(function (c) { return Object.assign({ c: c }, foncEtatX(c, pid, per)); });
  return Object.assign({ e: e }, foncStatut(e));
}
function foncVerdict(p, pilier) { return foncVerdictX(p, null, foncPer(), pilier); }
function foncProgs() { return FONC_REF.map(function (p) { return { prog: p.prog, lib: p.lib, dir: p.dir }; }); }

/* ---- selection courante ----
   Un filtre de pilier ecarte les programmes sans condition sur ce pilier. */
function foncSel() {
  const prog = FONC_REF.some(function (p) { return p.prog === window.__foncProg; }) ? window.__foncProg : "*";
  const pil = FONC_PILIERS[window.__foncPil] ? window.__foncPil : null;
  const mode = ["verdict", "instr", "remplies"].indexOf(window.__foncMode) >= 0 ? window.__foncMode : "remplies";
  const R = FONC_REF.filter(function (p) {
    return (prog === "*" || p.prog === prog) && (!pil || p.conditions.some(function (c) { return c.p === pil; }));
  });
  return { R: R, prog: prog, pil: pil, mode: mode };
}
function foncAvecPilier(R, pil) {
  return R.filter(function (p) { return !pil || p.conditions.some(function (c) { return c.p === pil; }); });
}

/* Agregation sur une province : le verdict le plus defavorable l'emporte. */
const FONC_RANG = { ko: 0, nd: 1, reserve: 2, ok: 3 };
function foncAggr(R, pid, per, pil) {
  const v = R.map(function (p) { return foncVerdictX(p, pid, per, pil); });
  let nMes = 0, nTot = 0, nOk = 0, nNec = 0, nNecMes = 0;
  const bloq = [];
  v.forEach(function (x, i) {
    nMes += x.nMes; nTot += x.nTot; nOk += x.nOk; nNec += x.nNec;
    x.e.forEach(function (y) {
      if (!y.c.nec) return;
      if (y.etat === "nd" || y.etat === "hb") bloq.push({ prog: R[i].prog, l: y.c.l, etat: y.etat });
      else { nNecMes++; if (y.etat === "ko") bloq.push({ prog: R[i].prog, l: y.c.l, etat: "ko" }); }
    });
  });
  const pire = v.reduce(function (a, x) { return FONC_RANG[x.statut] < FONC_RANG[a.statut] ? x : a; }, v[0] || { statut: "nd" });
  return { par: v, statut: pire.statut, lib: FONC_LIB[pire.statut], nMes: nMes, nTot: nTot, nOk: nOk,
    nNec: nNec, nNecMes: nNecMes, bloq: bloq,
    pInstr: nTot ? nMes / nTot * 100 : null,
    pRemp: nMes ? nOk / nMes * 100 : null };
}

/* ---- elements communs ---- */
const FONC_ETAPES = [
  { id: "fonc-vue",   t: "État de fonctionnalité", q: "Conditions remplies par programme" },
  { id: "fonc-carte", t: "Lecture provinciale",    q: "Fonctionnalité par province" },
  { id: "fonc-suivi", t: "Suivi mensuel",          q: "Historique des verdicts" },
  { id: "fonc-dd",    t: "Analyse approfondie",    q: "Données manquantes par direction" }
];
function foncFil(actif) {
  return '<nav class="fn-fil" aria-label="Lectures de la fonctionnalité">' + FONC_ETAPES.map(function (e) {
    const on = e.id === actif;
    return '<button type="button" class="fn-fil-e' + (on ? " on" : "") + '"' + (on ? ' aria-current="page"' : "")
      + ' onclick="selectSub(\'fonc\',\'' + e.id + '\')">'
      + '<span class="fn-fil-x"><span class="fn-fil-t">' + e.t + '</span>'
      + '<span class="fn-fil-q">' + e.q + '</span></span></button>';
  }).join("") + '</nav>';
}
function foncPastille(statut) { return '<span class="fn-pt vo-s-' + statut + '" aria-hidden="true"></span>'; }
function foncLegendeVerdict() {
  return '<div class="fn-lg">' + ["ok", "reserve", "ko", "nd"].map(function (s) {
    return '<span><i class="vo-s-' + s + '"></i>' + FONC_LIB[s] + '</span>';
  }).join("") + '</div>';
}
function foncRegle() {
  return "Un programme est fonctionnel si chacune de ses conditions de fonctionnement est remplie. "
    + "Une condition nécessaire non mesurée ou hors bornes suspend le verdict ; elle ne compte jamais pour zéro.";
}
function foncNd() { return '<span class="vo-nd">ND</span>'; }
/* Message quand le filtre de pilier ne laisse aucun programme. */
function foncVide(S) {
  return card("Aucun programme sur ce périmètre", "",
    '<div class="dd-test-note">Aucun programme retenu n\'a de condition sur le pilier « ' + FONC_PILIERS[S.pil].lib.toLowerCase()
    + ' ». Choisissez un autre pilier ou un autre programme.</div>', "");
}
function foncPageVide(crumbs, titre, actif, S, opts) {
  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">Fonctionnalité · UPS-Santé</div>'
    + '<div class="ph-title">' + titre + '</div><div class="ph-sub">' + foncMoisPhrase(foncPer()) + ' · ' + foncPortee(S) + '.</div></div>'
    + '<div class="content">' + foncFil(actif) + foncBarre(S, opts) + foncVide(S) + '</div>' };
}

/* ==============================================================
   VUE · ETAT DE FONCTIONNALITE (national)
============================================================== */
VIEWS["fonc-vue"] = () => {
  const crumbs = ["Fonctionnalité des programmes", "État de fonctionnalité"];
  const S = foncSel();
  if (!S.R.length) return foncPageVide(crumbs, "État de fonctionnalité des programmes", "fonc-vue", S, {});
  const R = S.R.map(p => Object.assign({}, p, { v: foncVerdict(p, S.pil) }));
  const nTotC = R.reduce((a, p) => a + p.v.nTot, 0);
  const nMesC = R.reduce((a, p) => a + p.v.nMes, 0);
  const nEtabli = R.filter(p => p.v.statut === "ok" || p.v.statut === "reserve").length;
  const nNecNd = R.reduce((a, p) => a + p.v.nNecNd, 0);

  const valeur = (x) => {
    if (x.etat === "nd") return foncNd();
    const mes = `<span class="vo-mes">${foncPeriodeMesure(x.c, foncPer())}</span>`;
    const v = cidPct(x.v, 1);
    if (x.etat === "hb") return v + mes;
    return v + `<span class="fn-cible vo-cible">cible ${x.c.inv ? "≤ " : "≥ "}${cidPct(x.c.cible, 0)}</span>` + mes;
  };
  const carte = (p) => {
    const V = p.v;
    return `<div class="fn-p">
      <div class="fn-p-h">
        <div><div class="fn-p-t">${p.lib}</div><div class="fn-p-s">${p.prog} · ${p.dir}</div></div>
        <div class="fn-p-v vo-t-${V.statut}">${V.lib}</div>
      </div>
      <div class="fn-p-d">${V.det}</div>
      <div class="fn-jauge" aria-hidden="true">${V.e.map(x => `<span class="vo-e-${x.etat}" title="${x.c.l} : ${FONC_ETAT_LIB[x.etat]}"></span>`).join("")}</div>
      <div class="fn-p-c">${V.nMes} des ${V.nTot} conditions exploitables · ${V.nNec} nécessaires dont ${V.nNecNd} non exploitable${V.nNecNd > 1 ? "s" : ""}</div>
      <table class="fn-tbl"><tbody>
        ${V.e.map(x => `<tr class="e-${x.etat}">
          <td class="fn-e"><span class="vo-e-${x.etat}" title="${FONC_ETAT_LIB[x.etat]}"></span></td>
          <td class="fn-l"><span class="vo-sr">Condition ${FONC_ETAT_LIB[x.etat]} : </span>${x.c.l}${x.c.nec ? '<span class="fn-nec">nécessaire</span>' : ""}
            ${x.c.det ? `<div class="fn-det">${x.c.det}</div>` : ""}</td>
          <td class="fn-v">${valeur(x)}</td>
          <td class="fn-s">${x.c.src}</td></tr>`).join("")}
      </tbody></table>
    </div>`;
  };

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Fonctionnalité · UPS-Santé</div>
      <div class="ph-title">État de fonctionnalité des programmes</div>
      <div class="ph-sub">${foncRegle()} ${foncMoisPhrase(foncPer())} · ${foncPortee(S)}.</div></div>
    <div class="content">
      ${foncFil("fonc-vue")}
      ${foncBarre(S, {})}
      <div class="kpi-grid">
        ${kpi("Programmes examinés", rhiNb(R.length), "", "Programmes du référentiel sur le périmètre retenu", "", "flat", "")}
        ${kpi("Conditions exploitables", rhiNb(nMesC), " / " + nTotC, (nTotC ? cidPct(nMesC / nTotC * 100, 1) : "ND") + " du référentiel",
          foncPl(nTotC - nMesC, "condition non mesurée ou hors bornes", "conditions non mesurées ou hors bornes"), "flat", "")}
        ${kpi("Programmes dont la fonctionnalité est établie", rhiNb(nEtabli), " / " + R.length,
          "Conditions nécessaires toutes mesurées et remplies", "", "flat", "")}
        ${kpi("Conditions nécessaires non exploitables", rhiNb(nNecNd), "",
          "Chacune suspend le verdict de son programme", "", "flat", nNecNd ? "red" : "green")}
      </div>
      <div class="fn-grille">${R.map(carte).join("")}</div>
      ${card("Barème du verdict", "Même règle pour tous les programmes, toutes les provinces et tous les mois", `
        <table class="dt"><thead><tr><th>Verdict</th><th>Condition d'attribution</th></tr></thead><tbody>
          <tr><td class="l">${foncPastille("ok")}<strong>${FONC_LIB.ok}</strong></td>
            <td>Toutes les conditions sont mesurées et atteignent leur cible</td></tr>
          <tr><td class="l">${foncPastille("reserve")}<strong>${FONC_LIB.reserve}</strong></td>
            <td>Toutes les conditions nécessaires atteignent leur cible ; une condition secondaire est non mesurée, hors bornes ou sous sa cible</td></tr>
          <tr><td class="l">${foncPastille("ko")}<strong>${FONC_LIB.ko}</strong></td>
            <td>Une condition nécessaire est mesurée et n'atteint pas sa cible</td></tr>
          <tr><td class="l">${foncPastille("nd")}<strong>${FONC_LIB.nd}</strong></td>
            <td>Une condition nécessaire est non mesurée, ou sa valeur est hors bornes (inférieure à 0 % ou supérieure à 100 %, dénominateur à revoir)</td></tr>
        </tbody></table>
        <div class="dd-test-note">Cible atteinte : valeur supérieure ou égale à la cible, ou inférieure ou égale pour un plafond (signe ≤).
          Les cibles figurent à côté de chaque valeur.</div>`, "")}
    </div>` };
};

/* ==============================================================
   VUE · ANALYSE APPROFONDIE
   Le referentiel lu par pilier, par source et par niveau geographique.
============================================================== */
VIEWS["fonc-dd"] = () => {
  const crumbs = ["Fonctionnalité des programmes", "Analyse approfondie"];
  const S = foncSel(), per = foncPer();
  if (!S.R.length) return foncPageVide(crumbs, "Analyse approfondie de la fonctionnalité", "fonc-dd", S, {});
  const R = S.R.map(p => Object.assign({}, p, { v: foncVerdict(p, S.pil) }));
  const toutes = [];
  R.forEach(p => p.v.e.forEach(x => toutes.push({ prog: p.prog, lib: p.lib, dir: p.dir, x: x })));
  const exploitable = t => t.x.etat === "ok" || t.x.etat === "ko";
  const nd = toutes.filter(t => t.x.etat === "nd");
  const hb = toutes.filter(t => t.x.etat === "hb");

  const pil = Object.keys(FONC_PILIERS).map(k => {
    const l = toutes.filter(t => t.x.c.p === k);
    const n = l.filter(t => t.x.c.nec);
    return { k: k, n: l.length, mes: l.filter(exploitable).length,
      necBloq: n.filter(t => !exploitable(t)).length };
  }).filter(x => x.n > 0).sort((a, b) => a.mes / a.n - b.mes / b.n);

  const parSrc = {};
  nd.forEach(t => { (parSrc[t.x.c.src] = parSrc[t.x.c.src] || []).push(t); });
  const srcTri = Object.keys(parSrc).sort((a, b) => {
    const na = parSrc[a].filter(t => t.x.c.nec).length, nb = parSrc[b].filter(t => t.x.c.nec).length;
    return nb - na || parSrc[b].length - parSrc[a].length;
  });
  /* Programmes dont toutes les conditions necessaires bloquantes relevent
     de cette seule source. */
  const debloque = (src) => R.filter(p => {
    const bloq = p.v.e.filter(x => x.c.nec && (x.etat === "nd" || x.etat === "hb"));
    return bloq.length > 0 && bloq.every(x => x.c.src === src);
  }).map(p => p.prog);

  const nEtabli = R.filter(p => p.v.statut === "ok" || p.v.statut === "reserve").length;
  const nKo = R.filter(p => p.v.statut === "ko").length;
  const nNd = R.filter(p => p.v.statut === "nd").length;
  const totC = toutes.length, mesC = toutes.filter(exploitable).length;
  const necTot = toutes.filter(t => t.x.c.nec).length;
  const necMes = toutes.filter(t => t.x.c.nec && exploitable(t)).length;

  const mesurables = toutes.filter(t => t.x.c.k && FONC_FX[t.x.c.k]);
  const lignes = mesurables.map(t => Object.assign({}, t, { cv: foncCouvertureProv(t.x.c, per) }))
    .sort((a, b) => a.cv.n - b.cv.n);
  const nProv = Object.keys(PROV_CANON).length;
  const pleines = lignes.filter(l => l.cv.n === l.cv.tot).length;
  const blocGeo = mesurables.length ? card("Niveau géographique de la mesure",
    `${mesurables.length} des ${totC} conditions ont une source provinciale ; ${pleines} couvrent les ${nProv} provinces · ${cidMois(per)}`, `
    <table class="dt"><thead><tr><th>Condition</th><th>Programme</th>
      <th class="vo-d">Provinces couvertes</th><th>Provinces manquantes</th></tr></thead>
    <tbody>${lignes.map(l => `<tr>
      <td class="l"><strong>${l.x.c.l}</strong>${l.x.c.nec ? '<span class="fn-nec">nécessaire</span>' : ""}
        <div class="vo-sous">${l.x.c.src}</div></td>
      <td>${l.prog}</td>
      <td class="num">${l.cv.n} / ${l.cv.tot}</td>
      <td>${l.cv.manque.length ? (l.cv.manque.length > 4 ? l.cv.manque.slice(0, 4).join(", ") + " et " + (l.cv.manque.length - 4) + " autres" : l.cv.manque.join(", ")) : "aucune"}</td>
    </tr>`).join("")}</tbody></table>`, "") : "";

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Analyse approfondie · Fonctionnalité</div>
      <div class="ph-title">Analyse approfondie de la fonctionnalité</div>
      <div class="ph-sub">${mesC} des ${totC} conditions sont exploitables, dont ${necMes} des ${necTot} conditions nécessaires.
        ${foncMoisPhrase(per)} · ${foncPortee(S)}.</div></div>
    <div class="content">
      ${foncFil("fonc-dd")}
      ${foncBarre(S, {})}
      ${card("Conditions manquantes par pilier", "Conditions exploitables par pilier, tous programmes du périmètre confondus", `
        <table class="dt"><thead><tr><th>Pilier</th><th>Périmètre</th><th class="vo-d">Conditions</th>
          <th class="vo-d">Exploitables</th><th class="vo-d">Nécessaires bloquées</th></tr></thead>
        <tbody>${pil.map(x => `<tr><td class="l"><strong>${FONC_PILIERS[x.k].lib}</strong></td>
          <td>${FONC_PILIERS[x.k].det}</td><td class="num">${x.n}</td>
          <td class="num">${x.mes} / ${x.n}</td>
          <td class="num">${x.necBloq}</td></tr>`).join("")}</tbody></table>`, "")}

      ${card("Transmissions de données prioritaires", "Conditions non mesurées, rangées par source à verser", `
        <table class="dt"><thead><tr><th>Source</th><th class="vo-d">Conditions</th>
          <th class="vo-d">Dont nécessaires</th><th>Programmes concernés</th><th>Effet du versement</th></tr></thead>
        <tbody>${srcTri.map(sc => {
          const l = parSrc[sc], necN = l.filter(t => t.x.c.nec).length;
          const db = debloque(sc);
          return `<tr><td class="l"><strong>${sc}</strong></td>
            <td class="num">${l.length}</td><td class="num">${necN}</td>
            <td>${[...new Set(l.map(t => t.prog))].join(", ")}</td>
            <td>${db.length ? "lève le blocage de " + db.join(", ") : "réduit les conditions non mesurées"}</td></tr>`;
        }).join("")}</tbody></table>`, "")}

      ${card("Portée de la mesure actuelle", "Verdict par programme et conditions qui le déterminent", `
        <div class="ddx-stats">
          ${[["Programmes dont la fonctionnalité est établie", nEtabli, "conditions nécessaires mesurées et remplies"],
             ["Programmes non fonctionnels", nKo, "une condition nécessaire mesurée et non remplie"],
             ["Programmes non établis", nNd, "une condition nécessaire non mesurée ou hors bornes"],
             ["Conditions hors bornes", hb.length, "valeur hors de 0 à 100 %, dénominateur à reprendre"]
            ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
        </div>
        <table class="dt"><thead><tr><th>Programme</th><th>Verdict</th><th class="vo-d">Conditions exploitables</th>
          <th>Conditions nécessaires en cause</th></tr></thead>
        <tbody>${R.map(p => {
          const bloq = p.v.e.filter(x => x.c.nec && (x.etat === "nd" || x.etat === "hb"));
          const ko = p.v.e.filter(x => x.c.nec && x.etat === "ko");
          return `<tr><td class="l"><strong>${p.lib}</strong><div class="vo-sous">${p.dir}</div></td>
            <td>${foncPastille(p.v.statut)}${p.v.lib}</td>
            <td class="num">${p.v.nMes} / ${p.v.nTot}</td>
            <td>${ko.length ? `<strong>${ko.map(x => x.c.l).join(", ")}</strong> : non remplie${ko.length > 1 ? "s" : ""}` : ""}${ko.length && bloq.length ? " ; " : ""}${bloq.length ? bloq.map(x => x.c.l).join(", ") + " : non mesurée" + (bloq.length > 1 ? "s" : "") + " ou hors bornes" : ""}${!ko.length && !bloq.length ? "aucune" : ""}</td></tr>`;
        }).join("")}</tbody></table>`, "")}

      ${blocGeo}
    </div>` };
};

/* ---- carte ---- */
function foncCoulQuart(p) {
  if (p == null) return PAL.nd;
  return p >= 75 ? PAL.accent : p >= 50 ? PAL.accentMoyen : p >= 25 ? PAL.accentClair : PAL.accentPale;
}
function foncCoulCarte(a, mode) {
  if (!a) return PAL.nd;
  if (mode === "instr") return foncCoulQuart(a.pInstr);
  if (mode === "remplies") return foncCoulQuart(a.pRemp);
  return foncCoul(a.statut);
}
const FONC_ABR = { ok: "Fonct.", reserve: "Réserve", ko: "Non f.", nd: "Non ét." };
function foncCarteSVG(par, mode) {
  const ids = Object.keys(PROVINCE_PATHS);
  const paths = ids.map(function (id) {
    const a = par[id];
    const t = a ? cidProvNom(id) + " · " + a.lib + " · " + a.nMes + " des " + a.nTot + " conditions exploitables"
                : cidProvNom(id) + " · ND";
    return '<path class="vo-prov" d="' + PROVINCE_PATHS[id].d + '" fill="' + foncCoulCarte(a, mode) + '" stroke="' + PAL.surface + '" stroke-width="1.4"'
      + ' tabindex="0" role="link" aria-label="' + t + ', ouvrir le suivi mensuel"'
      + ' onclick="window.__foncProv=\'' + id + '\';selectSub(\'fonc\',\'fonc-suivi\')"'
      + ' onkeydown="if(event.key===\'Enter\'){window.__foncProv=\'' + id + '\';selectSub(\'fonc\',\'fonc-suivi\')}"><title>' + t + '</title></path>';
  }).join("");
  const etiq = ids.map(function (id) {
    const a = par[id];
    return { id: id, nom: cidProvCourt(id),
      val: !a ? "ND" : mode === "instr" ? cidPctTexte(a.pInstr, 0) : mode === "remplies" ? cidPctTexte(a.pRemp, 0) : FONC_ABR[a.statut] };
  });
  return rhiCarte(paths, etiq, "Carte de la fonctionnalité par province", true);
}
function foncLegende(mode) {
  if (mode === "verdict") return foncLegendeVerdict()
    + '<div class="dd-test-note">Verdict le plus défavorable parmi les programmes du périmètre retenu.</div>';
  const it = [["moins de 25 %", "vo-q1"], ["25 à moins de 50 %", "vo-q2"],
    ["50 à moins de 75 %", "vo-q3"], ["75 % et plus", "vo-q4"],
    [mode === "instr" ? "ND, aucune condition au référentiel" : "ND, aucune condition mesurée", "vo-s-nd"]];
  const note = mode === "instr"
    ? "Part des conditions du référentiel disposant d'une mesure dans la province, quel que soit leur résultat. Elle décrit le système d'information, pas le programme."
    : "Part des conditions remplies parmi les conditions mesurées. Les conditions non mesurées n'entrent pas au dénominateur : à lire avec la carte des conditions exploitables.";
  return '<div class="fn-lg">' + it.map(function (x) {
    return '<span><i class="' + x[1] + '"></i>' + x[0] + '</span>';
  }).join("") + '</div><div class="dd-test-note">Paliers de lecture par quart, sans valeur de cible. ' + note + '</div>';
}

/* ---- barre de filtres ---- */
function foncGroupeFiltre(lib, items, cle, actif) {
  return '<div class="fn-f-g" role="group" aria-label="' + lib + '"><div class="fn-f-l">' + lib + '</div>' + cidChips(items, cle, actif) + '</div>';
}
/* Variante en liste deroulante, pour les filtres a longue enumeration. */
function cidListeFiltre(lib, items, cle, actif) {
  const opts = items.map(function (o) {
    return '<option value="' + o.v + '"' + (String(o.v) === String(actif) ? " selected" : "") + '>'
      + o.l + '</option>'; }).join("");
  return '<div class="fn-f-g"><div class="fn-f-l">' + lib + '</div>'
    + '<select class="fn-sel" aria-label="' + lib + '" onchange="window[\'' + cle + '\']=this.value;renderMain()">' + opts + '</select></div>';
}
/* Barre commune aux quatre lectures : programme et pilier valent d'une page
   a l'autre ; les commandes propres a une page s'ajoutent a la suite. */
function foncBarre(S, opts) {
  opts = opts || {};
  const progs = [{ v: "*", l: "Tous les programmes" }].concat(foncProgs().map(function (p) { return { v: p.prog, l: p.prog }; }));
  const pil = [{ v: "*", l: "Tous les piliers" }].concat(Object.keys(FONC_PILIERS).map(function (k) { return { v: k, l: FONC_PILIERS[k].lib }; }));
  const modes = [{ v: "remplies", l: "Conditions remplies" }, { v: "instr", l: "Conditions exploitables" }, { v: "verdict", l: "Verdict" }];
  let h = '<div class="fn-f">'
    + foncGroupeFiltre("Programme", progs, "__foncProg", S.prog)
    + foncGroupeFiltre("Pilier", pil, "__foncPil", S.pil || "*");
  if (opts.mode) h += foncGroupeFiltre("Lecture de la carte", modes, "__foncMode", S.mode);
  if (opts.prof) h += foncGroupeFiltre("Profondeur", [{ v: "12", l: "12 mois" }, { v: "24", l: "24 mois" }], "__foncProf", String(opts.prof));
  if (opts.prov) h += foncGroupeFiltre("Échelle", opts.prov.items, "__foncProv", opts.prov.actif);
  return h + '</div>';
}
function foncPortee(S) {
  const p = S.prog === "*" ? "tous programmes" : (foncProgs().find(function (x) { return x.prog === S.prog; }) || {}).lib;
  return p + " · " + (S.pil ? FONC_PILIERS[S.pil].lib.toLowerCase() : "tous piliers");
}

/* ---- graphique de serie (partage avec les vues PEV, DSR et DPSIS) ---- */
function foncSerieSVG(series, mois, ymax, fmt) {
  fmt = fmt || cidMoisC;
  const W = 860, H = 220, ml = 40, mr = 26, mt = 12, mb = 32;
  const n = mois.length, iw = W - ml - mr, ih = H - mt - mb;
  let toutes = [];
  series.forEach(function (s) { toutes = toutes.concat(s.v.filter(function (x) { return x != null; })); });
  const g = rhiGrad(0, Math.max(1, ymax || 0, toutes.length ? Math.max.apply(null, toutes) : 0), 6);
  const mx = g.haut;
  const X = function (i) { return ml + (n <= 1 ? iw / 2 : i * iw / (n - 1)); };
  const Y = function (v) { return mt + ih - (v / mx) * ih; };
  const grille = g.ticks.map(function (v) {
    const y = Y(v);
    return '<line x1="' + ml + '" y1="' + y.toFixed(1) + '" x2="' + (W - mr) + '" y2="' + y.toFixed(1) + '" stroke="' + PAL.traitLeger + '" stroke-width="1"/>'
      + '<text x="' + (ml - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" fill="' + PAL.discret + '">' + rhiNb(v, g.dec) + '</text>';
  }).join("");
  const traces = series.map(function (s) {
    let d = "", ouvert = false;
    s.v.forEach(function (v, i) {
      if (v == null) { ouvert = false; return; }
      d += (ouvert ? "L" : "M") + X(i).toFixed(1) + "," + Y(v).toFixed(1) + " ";
      ouvert = true;
    });
    const pts = s.v.map(function (v, i) {
      return v == null ? "" : '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="2.4" fill="' + s.coul + '"/>';
    }).join("");
    return '<path d="' + d.trim() + '" fill="none" stroke="' + s.coul + '" stroke-width="2" stroke-linejoin="round"/>' + pts;
  }).join("");
  const axe = mois.map(function (m, i) {
    /* un mois sur trois et le dernier, sans libelle trop proche du dernier */
    if (i !== n - 1 && (i % 3 !== 0 || n - 1 - i < 3)) return "";
    const anc = i === n - 1 ? "end" : "middle";
    return '<text x="' + X(i).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="' + anc + '" font-size="11.5" fill="' + PAL.discret + '">' + fmt(m) + '</text>';
  }).join("");
  const leg = series.map(function (s) { return '<span><i style="background:' + s.coul + '"></i>' + s.lib + '</span>'; }).join("");
  const titre = series.map(function (s) { return s.lib; }).join(", ") + ", " + (n ? fmt(mois[0]) + " à " + fmt(mois[n - 1]) : "");
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="vo-svg" role="img" aria-label="' + titre + '">' + grille + traces + axe + '</svg><div class="fn-lg">' + leg + '</div>';
}

/* ---- fenetre de mois et couverture provinciale ---- */
function foncFenetre(n) {
  const out = []; let p = foncPer();
  for (let i = 0; i < n; i++) { out.unshift(p); p = cidPrec(p); }
  return out;
}
function foncCouvertureProv(c, per) {
  const ids = Object.keys(PROV_CANON);
  if (!c.k || !FONC_FX[c.k]) return { n: 0, tot: ids.length, manque: ids.map(cidProvNom) };
  const manque = ids.filter(function (id) { return foncEtatX(c, id, per).etat === "nd"; }).map(cidProvNom);
  return { n: ids.length - manque.length, tot: ids.length, manque: manque };
}

/* ==============================================================
   VUE · LECTURE PROVINCIALE
============================================================== */
VIEWS["fonc-carte"] = function () {
  const crumbs = ["Fonctionnalité des programmes", "Lecture provinciale"];
  const S = foncSel(), per = foncPer();
  if (!S.R.length) return foncPageVide(crumbs, "Fonctionnalité par province", "fonc-carte", S, { mode: true });
  const ids = Object.keys(PROVINCE_PATHS);
  const par = {};
  ids.forEach(function (id) { par[id] = foncAggr(S.R, id, per, S.pil); });
  const nTotRef = S.R.reduce(function (a, p) { return a + p.conditions.filter(function (c) { return !S.pil || c.p === S.pil; }).length; }, 0);

  const etabli = ids.filter(function (id) { return par[id].statut === "ok" || par[id].statut === "reserve"; }).length;
  const aucune = ids.filter(function (id) { return par[id].nMes === 0; }).length;
  const instrs = ids.map(function (id) { return par[id].pInstr; }).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
  const mi = Math.floor(instrs.length / 2);
  const med = instrs.length ? (instrs.length % 2 ? instrs[mi] : (instrs[mi - 1] + instrs[mi]) / 2) : null;
  const necMesP = ids.reduce(function (a, id) { return a + par[id].nNecMes; }, 0);
  const necTotP = ids.reduce(function (a, id) { return a + par[id].nNec; }, 0);

  /* De la moins instruite a la mieux instruite ; ND en tete. */
  const cle = function (id) { return par[id].pInstr == null ? -1 : par[id].pInstr; };
  const rang = ids.slice().sort(function (a, b) { return cle(a) - cle(b) || cidProvNom(a).localeCompare(cidProvNom(b)); });
  const tblProv = '<table class="dt"><thead><tr><th>Province</th><th>Verdict</th>'
    + '<th class="vo-d">Conditions exploitables</th><th class="vo-d">Remplies parmi les mesurées</th>'
    + '<th>Conditions nécessaires en cause</th></tr></thead><tbody>'
    + rang.map(function (id) {
        const a = par[id];
        const nd = a.bloq.filter(function (b) { return b.etat !== "ko"; });
        const ko = a.bloq.filter(function (b) { return b.etat === "ko"; });
        const bouts = [];
        if (ko.length) bouts.push('<strong>' + ko.map(function (b) { return b.prog + " · " + b.l; }).join(" ; ")
          + '</strong> : ' + (ko.length > 1 ? "mesurées et non remplies" : "mesurée et non remplie"));
        if (nd.length) bouts.push(foncPl(nd.length, "condition nécessaire non mesurée ou hors bornes", "conditions nécessaires non mesurées ou hors bornes"));
        return '<tr><td class="l"><strong>' + cidProvNom(id) + '</strong></td>'
          + '<td>' + foncPastille(a.statut) + a.lib + '</td>'
          + '<td class="num">' + a.nMes + ' / ' + a.nTot + '</td>'
          + '<td class="num">' + (a.pRemp == null ? foncNd() : cidPct(a.pRemp, 1)) + '</td>'
          + '<td>' + (bouts.length ? bouts.join(" · ") : "aucune") + '</td></tr>';
      }).join("")
    + '</tbody></table>';

  /* Matrice province par programme, tous programmes ayant une condition sur
     le pilier retenu. */
  const RP = foncAvecPilier(FONC_REF, S.pil);
  const matrice = '<table class="fn-mx"><thead><tr><th>Province</th>'
    + RP.map(function (p) { return '<th class="c" title="' + p.lib + '">' + p.prog + '</th>'; }).join("")
    + '<th class="c">Exploitables</th></tr></thead><tbody>'
    + ids.slice().sort(function (a, b) { return cidProvNom(a).localeCompare(cidProvNom(b)); }).map(function (id) {
        let nMes = 0, nTot = 0;
        const cells = RP.map(function (p) {
          const v = foncVerdictX(p, id, per, S.pil);
          nMes += v.nMes; nTot += v.nTot;
          return '<td class="c" title="' + cidProvNom(id) + ' · ' + p.lib + ' · ' + v.lib + ' · ' + v.nMes + ' des ' + v.nTot + ' conditions exploitables">'
            + '<span class="pt vo-s-' + v.statut + '"></span><span class="vo-sr">' + v.lib + '</span></td>';
        }).join("");
        return '<tr><td>' + cidProvNom(id) + '</td>' + cells + '<td class="c">' + nMes + ' / ' + nTot + '</td></tr>';
      }).join("")
    + '</tbody></table>';

  const nomP = S.prog === "*" ? "tous programmes" : (foncProgs().find(function (p) { return p.prog === S.prog; }) || {}).lib;

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Fonctionnalité · lecture provinciale</div>'
    + '<div class="ph-title">Fonctionnalité par province</div>'
    + '<div class="ph-sub">Barème national appliqué à chaque province. ' + foncMoisPhrase(per) + ' · ' + foncPortee(S) + '.</div></div>'
    + '<div class="content">'
    + foncFil("fonc-carte")
    + foncBarre(S, { mode: true })
    + '<div class="kpi-grid">'
    + kpi("Provinces où la fonctionnalité est établie", rhiNb(etabli), " / " + ids.length,
        "Conditions nécessaires mesurées et remplies", "", "flat", "")
    + kpi("Conditions exploitables par province", med == null ? null : rhiNb(med, 1), " %",
        "Médiane des " + ids.length + " provinces · " + nTotRef + " conditions au référentiel", "", "flat", "")
    + kpi("Provinces sans aucune mesure", rhiNb(aucune), "",
        "Aucune condition du référentiel mesurée", "", "flat", aucune ? "red" : "")
    + kpi("Conditions nécessaires exploitables", rhiNb(necMesP), " / " + necTotP,
        "Cumul sur les provinces du périmètre retenu", "", "flat", "")
    + '</div>'
    + card("Carte de la fonctionnalité", ids.length + " provinces · " + cidMois(per) + " · " + nomP
        + " · cliquer une province ouvre son suivi mensuel",
        foncCarteSVG(par, S.mode) + foncLegende(S.mode), "")
    + card("Province par province", "De la moins instruite à la mieux instruite", tblProv, "")
    + card("Croisement province et programme", "Même barème, lu dans les deux sens · " + cidMois(per), matrice + foncLegendeVerdict(), "")
    + '</div>' };
};

/* ==============================================================
   VUE · SUIVI MENSUEL
   Le bareme rejoue mois par mois sur la fenetre choisie.
============================================================== */
VIEWS["fonc-suivi"] = function () {
  const crumbs = ["Fonctionnalité des programmes", "Suivi mensuel"];
  const S = foncSel();
  const prof = [12, 24].indexOf(Number(window.__foncProf)) >= 0 ? Number(window.__foncProf) : 12;
  const pid = PROV_CANON[window.__foncProv] ? window.__foncProv : null;
  if (!S.R.length) return foncPageVide(crumbs, "Suivi mensuel de la fonctionnalité", "fonc-suivi", S, { prof: prof });
  const mois = foncFenetre(prof);
  const RP = S.R;

  const sExp = [], sRem = [], sNec = [];
  let totC = 0;
  mois.forEach(function (m) {
    const a = foncAggr(RP, pid, m, S.pil);
    sExp.push(a.nMes); sRem.push(a.nOk); sNec.push(a.nNecMes); totC = a.nTot;
  });

  const F = RP.map(function (p) {
    const v = mois.map(function (m) { return foncVerdictX(p, pid, m, S.pil); });
    let bascules = 0;
    v.forEach(function (x, i) { if (i > 0 && x.statut !== v[i - 1].statut) bascules++; });
    const nEtab = v.filter(function (x) { return x.statut === "ok" || x.statut === "reserve"; }).length;
    const cases = v.map(function (x, i) {
      return '<span class="vo-s-' + x.statut + '" title="' + cidMois(mois[i]) + ' · ' + x.lib + ' · ' + x.nMes + ' des ' + x.nTot + ' conditions exploitables"></span>';
    }).join("");
    return { p: p, v: v, bascules: bascules, nEtab: nEtab,
      html: '<div class="fn-fr"><div class="fn-fr-t"><strong>' + p.lib + '</strong><span>' + p.prog + ' · ' + p.dir + '</span></div>'
        + '<div class="fn-tl" role="img" aria-label="' + p.lib + ', verdict au dernier mois : ' + v[v.length - 1].lib + '">' + cases + '</div>'
        + '<div class="fn-fr-m">' + foncMoisPhrase(mois[0]) + ' à ' + cidMois(mois[mois.length - 1]) + ' · '
        + v[v.length - 1].nMes + ' des ' + v[v.length - 1].nTot + ' conditions exploitables au dernier mois</div></div>' };
  });

  const chg = F.reduce(function (a, f) { return a + f.bascules; }, 0);
  const derMes = sExp[sExp.length - 1], premMes = sExp[0], ecart = derMes - premMes;
  const nEtabDer = F.filter(function (f) { const s = f.v[f.v.length - 1].statut; return s === "ok" || s === "reserve"; }).length;

  const tbl = '<table class="dt"><thead><tr><th>Programme</th><th>Verdict au dernier mois</th>'
    + '<th class="vo-d">Mois où la fonctionnalité était établie</th><th class="vo-d">Changements de verdict</th>'
    + '<th>Évolution sur la fenêtre</th></tr></thead><tbody>'
    + F.map(function (f) {
        const der = f.v[f.v.length - 1], prem = f.v[0];
        const gain = der.nMes - prem.nMes;
        const lecture = gain > 0 ? "mesure en hausse de " + foncPl(gain, "condition", "conditions")
          : gain < 0 ? "mesure en baisse de " + foncPl(-gain, "condition", "conditions")
          : f.bascules ? "verdict modifié à mesure constante"
          : "mesure et verdict inchangés";
        return '<tr><td class="l"><strong>' + f.p.lib + '</strong><div class="vo-sous">' + f.p.dir + '</div></td>'
          + '<td>' + foncPastille(der.statut) + der.lib + '</td>'
          + '<td class="num">' + f.nEtab + ' / ' + mois.length + '</td>'
          + '<td class="num">' + f.bascules + '</td>'
          + '<td>' + lecture + '</td></tr>';
      }).join("")
    + '</tbody></table>';

  const fige = [];
  RP.forEach(function (p) {
    p.conditions.forEach(function (c) {
      if (FONC_FIGE[c.k] && (!S.pil || c.p === S.pil)) fige.push(c.l + " : " + FONC_FIGE[c.k]);
    });
  });

  const provs = [{ v: "*", l: "National" }].concat(
    Object.keys(PROV_CANON).sort(function (a, b) { return cidProvNom(a).localeCompare(cidProvNom(b)); })
      .map(function (id) { return { v: id, l: cidProvNom(id) }; }));
  const barre = foncBarre(S, { prof: prof, prov: { items: provs, actif: pid || "*" } });

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Fonctionnalité · suivi</div>'
    + '<div class="ph-title">Suivi mensuel de la fonctionnalité</div>'
    + '<div class="ph-sub">Barème rejoué sur ' + prof + ' mois. ' + (pid ? cidProvNom(pid) : "National") + ' · ' + foncPortee(S) + ' · '
    + cidMois(mois[0]) + ' à ' + cidMois(mois[mois.length - 1]) + '.</div></div>'
    + '<div class="content">'
    + foncFil("fonc-suivi")
    + barre
    + '<div class="kpi-grid">'
    + kpi("Conditions exploitables au dernier mois", rhiNb(derMes), " / " + totC,
        "Conditions du référentiel sur le périmètre retenu : " + totC, "", "flat", "")
    + kpi("Évolution sur la fenêtre", rhiSigne(ecart), " conditions",
        "Écart entre le premier et le dernier mois", "", "flat", "")
    + kpi("Changements de verdict", rhiNb(chg), "",
        "Tous programmes du périmètre, sur " + prof + " mois", "", "flat", "")
    + kpi("Programmes établis au dernier mois", rhiNb(nEtabDer), " / " + F.length,
        "Conditions nécessaires mesurées et remplies", "", "flat", "")
    + '</div>'
    + card("Frise des verdicts", "Un mois par case, du plus ancien au plus récent",
        F.map(function (f) { return f.html; }).join("") + foncLegendeVerdict(), "")
    + card("Conditions exploitables", "Nombre de conditions, mois par mois",
        foncSerieSVG([
          { lib: "Conditions exploitables", coul: PAL.serie1, v: sExp },
          { lib: "Conditions remplies", coul: PAL.serie2, v: sRem },
          { lib: "Conditions nécessaires exploitables", coul: PAL.serie3, v: sNec }
        ], mois, totC)
        + (fige.length ? '<div class="dd-test-note">Valeurs non mensuelles : ' + fige.join(" ; ") + '.</div>' : ""), "")
    + card("Stabilité du verdict", "Par programme, sur " + prof + " mois", tbl, "")
    + '</div>' };
};
