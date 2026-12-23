"use strict";
/* ==============================================================
   EXTENSION CID : DPSIS, surveillance MEV, DSR provincial,
   logistique DGPML, repertoire FOSA, explorateur et alertes.
   Mode strict : ND pour toute valeur absente, aucune valeur
   corrigee ni reconduite, anomalies signalees a la source.
============================================================== */

/* ---- correspondance identifiants carte, noms canoniques ---- */
const PROV_CANON = {
  TIB:"Tibesti", BRK:"Borkou", EOU:"Ennedi Ouest", EES:"Ennedi Est",
  KAN:"Kanem", BAR:"Barh El Gazal", BAT:"Batha", WAD:"Wadi Fira",
  LAC:"Lac", HDL:"Hadjer Lamis", GUE:"Guera", OUA:"Ouaddai",
  NDJ:"N'Djamena", CBG:"Chari Baguirmi", SAL:"Salamat", SIL:"Sila",
  MKO:"Mayo Kebbi Ouest", MKE:"Mayo Kebbi Est", TAN:"Tandjile",
  MAN:"Mandoul", MCH:"Moyen Chari", LOO:"Logone Occidental", LOE:"Logone Oriental"
};
const CANON_PROV = {};
Object.keys(PROV_CANON).forEach(k => { CANON_PROV[PROV_CANON[k]] = k; });

function cidProvNom(id) { const p = PROVINCES.find(x => x.id === id); return p ? p.name : id; }

/* ---- temps ---- */
const CID_MOIS_C = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Août","Sep","Oct","Nov","Déc"];
function cidMois(p) { if (!p) return "ND"; const [a, m] = p.split("-").map(Number); return MOIS_NOMS[m - 1] + " " + a; }
function cidMoisC(p) { if (!p) return "ND"; const [a, m] = p.split("-").map(Number); return CID_MOIS_C[m - 1] + " " + String(a).slice(2); }
function cidPerCourante() { return `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`; }
function cidPrec(p) { const [a, m] = p.split("-").map(Number); return m > 1 ? `${a}-${String(m - 1).padStart(2, "0")}` : `${a - 1}-12`; }
function cidDerniere(serie, plafond) {
  if (!serie) return { p: null, v: null };
  const cles = Object.keys(serie).filter(p => serie[p] != null && (!plafond || p <= plafond)).sort();
  if (!cles.length) return { p: null, v: null };
  const p = cles[cles.length - 1];
  return { p, v: serie[p] };
}
function cidSerieN(serie, fin, n) {
  const out = [];
  let p = fin;
  for (let i = 0; i < (n || 12); i++) { out.unshift(serie && serie[p] != null ? serie[p] : null); p = cidPrec(p); }
  return out;
}
function cidAnnee(serie, annee) {
  const d = [];
  for (let m = 1; m <= 12; m++) { const p = `${annee}-${String(m).padStart(2, "0")}`; d.push(serie && serie[p] != null ? serie[p] : null); }
  return d;
}
function cidFmtNb(v) { return v == null ? "ND" : Number(v).toLocaleString("fr-FR"); }

/* ---- choroplethe generique (valeurs indexees par identifiant province) ---- */
function cidCarte(valeurs, opts) {
  opts = opts || {};
  const couleur = opts.couleur || (v => v == null ? "#C5C7CA" : v >= 90 ? "#2E7D32" : v >= 80 ? "#C9A227" : v >= 60 ? "#D97B29" : "#B3372F");
  const format = opts.format || (v => v == null ? "ND" : v + "%");
  const clic = opts.clic || "";
  const paths = Object.keys(PROVINCE_PATHS).map(c => {
    const v = valeurs[c] === undefined ? null : valeurs[c];
    const action = clic ? ` style="cursor:pointer" onclick="${clic}('${c}')"` : "";
    return `<path d="${PROVINCE_PATHS[c].d}" fill="${couleur(v)}" stroke="#EDEFF2" stroke-width="1.4"${action}><title>${cidProvNom(c)} · ${format(v)}</title></path>`;
  }).join("");
  /* Etiquettes portees sur la carte : nom court et valeur, pour que la lecture
     ne depende pas du survol. Masquees si la province est trop petite. */
  const etiq = Object.keys(PROVINCE_PATHS).map(c => {
    const ctr = CID_CENTROIDES[c]; if (!ctr) return "";
    const v = valeurs[c] === undefined ? null : valeurs[c];
    /* Sur la carte on ne porte que la valeur ; l'unite figure dans le sous-titre
       de la carte, la repeter 23 fois rendrait la lecture illisible. */
    let txt = format(v);
    if (txt.length > 7) { const m = txt.match(/^[-\d\s.,]+%?/); if (m) txt = m[0].trim(); }
    const nom = cidProvNom(c).replace(/^(Mayo[- ]Kebbi|Logone|Ennedi)[- ](.)\S*/, "$1-$2.");
    return `<g class="cid-map-lbl" pointer-events="none">
      <text x="${ctr[0]}" y="${ctr[1] - 5}" text-anchor="middle">${nom}</text>
      <text x="${ctr[0]}" y="${ctr[1] + 10}" text-anchor="middle" class="v">${txt}</text></g>`;
  }).join("");
  return `<div class="cid-carte-wrap"><svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte">${paths}${etiq}</svg></div>`;
}
const CID_CENTROIDES = {"TIB": [206.1, 194.4], "BRK": [272.1, 287.6], "EOU": [446.3, 302.6], "EES": [510.3, 329.2], "KAN": [103.2, 499.1], "BAR": [194.8, 520.3], "BAT": [295.9, 550.1], "WAD": [456.9, 502.4], "LAC": [67.9, 571.2], "HDL": [154.6, 647.6], "GUE": [302.1, 704.2], "OUA": [434.0, 584.4], "NDJ": [95.3, 666.0], "CBG": [165.2, 723.1], "SAL": [406.4, 753.1], "SIL": [448.7, 673.0], "MKO": [78.2, 836.2], "MKE": [121.2, 776.3], "TAN": [177.1, 809.0], "MAN": [239.0, 862.4], "MCH": [296.9, 828.7], "LOO": [145.2, 860.3], "LOE": [164.1, 887.0]};
function cidEchelleVolume(valeurs) {
  const vs = Object.values(valeurs).filter(v => v != null && v > 0);
  const max = vs.length ? Math.max(...vs) : 1;
  return v => v == null ? "#C5C7CA" : v < 0 ? "#B3372F" : v === 0 ? "#E0E2E5" :
    ["#DBE3F0", "#AFC0DB", "#7E97BF", "#4E6FA0", "#1F3864"][Math.min(4, Math.floor((v / max) * 4.999))];
}

/* ---- chips de selection ---- */
function cidChips(items, cle, actif) {
  return `<div class="cid-chips">` + items.map(it =>
    `<button class="cid-chip ${it.v === actif ? "on" : ""}" onclick="window['${cle}']=${JSON.stringify(String(it.v)).replace(/"/g, "&quot;")};renderMain()">${it.l}</button>`
  ).join("") + `</div>`;
}

/* ---- export CSV ---- */
function cidExportCSV(nom, entetes, lignes) {
  const esc = c => { c = c == null ? "" : String(c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; };
  const contenu = [entetes.map(esc).join(";")].concat(lignes.map(l => l.map(esc).join(";"))).join("\n");
  const blob = new Blob(["\uFEFF" + contenu], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
window.__cidCSV = {};
function cidBoutonCSV(id, nom) {
  return `<button class="cid-btn-csv" onclick="(function(){const d=window.__cidCSV['${id}'];if(d)cidExportCSV('${nom}',d.entetes,d.lignes);})()">Exporter CSV</button>`;
}

/* ==============================================================
   CATALOGUE TRANSVERSAL DES INDICATEURS
   Chaque entree expose une serie mensuelle par province (identifiant
   carte) ou nationale (null). Construit sur les seuls jeux charges.
============================================================== */
function cidCatalogue() {
  const cat = [];
  if (DSRP) {
    Object.keys(DSRP.indicateurs).forEach(code => {
      const d = DSRP.indicateurs[code];
      cat.push({
        id: "dsr:" + code, dom: "Santé reproductive · DSR", libelle: d.libelle, unite: d.unite,
        src: "DHIS2 provincial DSR", natDispo: false,
        serie: id => {
          if (id == null) return null;
          const pv = DSRP.provinces[PROV_CANON[id]];
          return pv ? (pv[code] || null) : null;
        }
      });
    });
  }
  if (DSRN) {
    Object.keys(DSRN.indicateurs).forEach(code => {
      const d = DSRN.indicateurs[code];
      cat.push({
        id: "dsrn:" + code, dom: "Santé reproductive · national", libelle: d.libelle + " (national)", unite: d.unite,
        src: "DHIS2 national DSR", natDispo: true,
        serie: id => id == null ? d.serie : null
      });
    });
  }
  if (DPSISQ) {
    [["rma_global", "comp", "Complétude RMA globale"], ["rma_global", "promp", "Promptitude RMA globale"],
     ["rma_cs", "comp", "Complétude RMA centres de santé"], ["rma_hdhp", "comp", "Complétude RMA hôpitaux HD et HP"],
     ["ids", "comp", "Complétude surveillance IDS"]].forEach(([sys, ch, lib]) => {
      cat.push({
        id: "dpsis:" + sys + ":" + ch, dom: "Système d'information · DPSIS", libelle: lib, unite: "%",
        src: "Relevé DPSIS", natDispo: true,
        serie: id => {
          const cible = id == null ? "National" : PROV_CANON[id];
          const out = {};
          Object.keys(DPSISQ.valeurs).forEach(per => {
            const u = DPSISQ.valeurs[per][cible];
            if (u && u[sys] && u[sys][ch] != null) out[per] = u[sys][ch];
          });
          return out;
        }
      });
    });
  }
  if (SURV) {
    SURV.maladies.forEach(m => {
      cat.push({
        id: "surv:" + m.code, dom: "Surveillance des maladies · IDS",
        libelle: m.libelle + (m.incidence === "incidence" ? " · taux d'incidence" : " · taux d'attaque"), unite: "/100 000",
        src: "DHIS2 surveillance intégrée", natDispo: true,
        serie: id => {
          const cible = id == null ? "National" : PROV_CANON[id];
          const out = {};
          Object.keys(SURV.valeurs).forEach(per => {
            const u = SURV.valeurs[per][cible];
            const x = u && u[m.code];
            if (x && (x.att != null || x.inc != null)) out[per] = x.att != null ? x.att : x.inc;
          });
          return out;
        }
      });
    });
  }
  if (DPML) {
    DPML.produits.forEach(pr => {
      cat.push({
        id: "dpml:" + pr.code, dom: "Logistique · DGPML", libelle: "Stock fin de mois · " + pr.libelle, unite: "unités",
        src: "DHIS2 DGPML", natDispo: true,
        serie: id => {
          const cible = id == null ? "National" : PROV_CANON[id];
          return (DPML.stocks[pr.code] || {})[cible] || null;
        }
      });
    });
  }
  if (PEVP && PEVP.meta && PEVP.meta.antigenes) {
    PEVP.meta.antigenes.forEach(ag => {
      cat.push({
        id: "pev:" + ag, dom: "Vaccination · PEV", libelle: "Couverture mensuelle " + ag, unite: "%",
        src: PEVP.meta.source, natDispo: true,
        serie: id => {
          if (id == null) return (PEVP.national.couv || {})[ag] || null;
          const pv = PEVP.provinces[id];
          const s = pv && pv.couv ? pv.couv[ag] : null;
          return s && Object.keys(s).length ? s : null;
        }
      });
    });
  }
  return cat;
}
function cidCat() { if (!window.__cidCat) window.__cidCat = cidCatalogue(); return window.__cidCat; }

/* ==============================================================
   MOTEUR D'ALERTES
   Regles calculees sur les seules valeurs presentes, chaque alerte
   porte sa periode de reference et un lien vers la vue de detail.
============================================================== */
function cidAlertes() {
  const A = [];
  /* Chaque regle declare la nature de ce qu'elle mesure et le niveau ou
     la reponse se decide. Deduire ces deux champs du libelle apres coup
     conduisait a classer en defaut de donnee toute alerte dont le detail
     mentionnait un releve, c'est-a-dire presque toutes. */
  const pousse = (niv, dom, txt, det, prog, sub, periode, nature, reponse) =>
    A.push({ niv, dom, txt, det, prog, sub, periode, nature, reponse });

  /* vaccination : provinces sous la cible Penta3, cumul RIM */
  if (typeof pevDispo === "function" && pevDispo()) {
    const sc = pevSousCible("Penta3", PEV.meta.cible_couverture);
    if (sc && sc.prov > 0) {
      const bas = pevProvCV("Penta3")[0];
      pousse(sc.prov >= 8 ? "rouge" : "orange", "Vaccination",
        sc.prov + " provinces sous la cible Penta3",
        "Cible " + PEV.meta.cible_couverture + "% en cumul" + (bas ? ", plancher à " + bas.val + "% (" + bas.nom.charAt(0) + bas.nom.slice(1).toLowerCase() + ")" : "") + ".",
        "vacc", "vacc-couv", PEV.meta.mois_max, "performance", "province");
    }
  }
  /* cholera : letalite au dessus du seuil OMS */
  if (CHOL_P && CHOL_P.global) {
    const g = CHOL_P.global;
    if (g.letalite != null && g.letalite > 1) {
      pousse("rouge", "Choléra", "Létalité à " + g.letalite + "%, seuil de 1% dépassé",
        g.cas + " cas et " + g.deces + " décès cumulés, foyers Hadjer Lamis et N'Djamena.",
        "cousp", "cousp-sitrep", (CHOL_P.meta && CHOL_P.meta.fin) || null, "performance", "cabinet");
    }
  }
  /* DSR national : niveau et decrochage mensuel */
  if (DSRN) {
    const cp = cidDerniere(DSRN.indicateurs.cpn1.serie, DSRN.meta.mois_max);
    if (cp.v != null && cp.v < 80)
      pousse("orange", "Santé maternelle", "Couverture CPN1 à " + Math.round(cp.v) + "%", "Relevé national de " + cidMois(cp.p) + ", cible 95%.", "dsr", "dsr-overview", cp.p, "performance", "direction");
    let chutes = 0, exemple = null;
    Object.keys(DSRN.indicateurs).forEach(k => {
      const ind = DSRN.indicateurs[k];
      if (ind.unite !== "%") return;
      const d = cidDerniere(ind.serie, DSRN.meta.mois_max);
      const prec = d.p ? ind.serie[cidPrec(d.p)] : null;
      if (d.v != null && prec != null && prec - d.v >= 15) { chutes++; if (!exemple) exemple = ind.libelle; }
    });
    if (chutes >= 3)
      pousse("orange", "Santé maternelle", chutes + " indicateurs DSR en repli de 15 points ou plus sur un mois",
        "Dont " + exemple + ". Un décrochage simultané oriente vers un défaut de rapportage à vérifier avec la DSR.", "dsr", "dsr-overview", DSRN.meta.mois_max, "qualite", "direction");
  }
  /* DSR provincial : mortalite maternelle hospitaliere elevee */
  if (DSRP) {
    const eleves = [];
    Object.keys(PROV_CANON).forEach(id => {
      const s = (DSRP.provinces[PROV_CANON[id]] || {}).mort_mat_hosp;
      const d = cidDerniere(s, DSRP.meta.mois_max);
      if (d.v != null && d.v >= 700) eleves.push({ id, v: Math.round(d.v), p: d.p });
    });
    if (eleves.length) {
      eleves.sort((a, b) => b.v - a.v);
      pousse(eleves[0].v >= 1500 ? "rouge" : "orange", "Santé maternelle",
        eleves.length + " province" + (eleves.length > 1 ? "s" : "") + " au dessus de 700 décès maternels pour 100 000 en milieu hospitalier",
        "Maximum " + cidFmtNb(eleves[0].v) + " (" + cidProvNom(eleves[0].id) + ", " + cidMois(eleves[0].p) + ").",
        "dsr", "dsr-mat", eleves[0].p, "performance", "province");
    }
  }
  /* DPSIS : completude et promptitude nationales */
  if (DPSISQ) {
    const derP = DPSISQ.meta.derniere_periode_couverte;
    const nat = (DPSISQ.valeurs[derP] || {})["National"] || {};
    const comp = nat.rma_global ? nat.rma_global.comp : null;
    const promp = nat.rma_global ? nat.rma_global.promp : null;
    if (comp != null && comp < 90)
      pousse("orange", "Rapportage", "Complétude RMA nationale à " + Math.round(comp) + "%", "Relevé de " + cidMois(derP) + ", cible 95%.", "dpsis", "dpsis-comp", derP, "qualite", "direction");
    if (promp != null && promp < 80)
      pousse("orange", "Rapportage", "Promptitude RMA nationale à " + Math.round(promp) + "%", "Relevé de " + cidMois(derP) + ", cible 90%.", "dpsis", "dpsis-comp", derP, "qualite", "direction");
    const faibles = Object.keys(PROV_CANON).filter(id => {
      const u = (DPSISQ.valeurs[derP] || {})[PROV_CANON[id]];
      return u && u.rma_global && u.rma_global.comp != null && u.rma_global.comp < 80;
    });
    if (faibles.length)
      pousse("jaune", "Rapportage", faibles.length + " province" + (faibles.length > 1 ? "s" : "") + " sous 80% de complétude RMA",
        faibles.map(cidProvNom).slice(0, 4).join(", ") + (faibles.length > 4 ? "…" : "") + " · " + cidMois(derP) + ".", "dpsis", "dpsis-comp", derP, "qualite", "province");
  }
  /* surveillance MEV : letalite non nulle sur maladies a potentiel epidemique */
  if (SURV) {
    const derS = SURV.meta.derniere_periode_partielle ? cidPrec(SURV.meta.derniere_periode_couverte) : SURV.meta.derniere_periode_couverte;
    ["tnn", "diphterie", "meningite", "rougeole"].forEach(code => {
      const m = SURV.maladies.find(x => x.code === code);
      if (!m) return;
      const nat = ((SURV.valeurs[derS] || {})["National"] || {})[code];
      if (nat && nat.let != null && nat.let > 0)
        pousse("orange", "Surveillance", "Létalité " + m.libelle + " à " + nat.let + "%", "Relevé national de " + cidMois(derS) + ".", "vacc", "vacc-surv", derS, "performance", "direction");
    });
  }
  /* logistique : indicateur de rupture eteint et stocks negatifs */
  if (DPML) {
    if (DPML.meta.ruptures_mois_max && DPML.meta.ruptures_mois_max < DPML.meta.stocks_mois_max)
      pousse("jaune", "Logistique", "Indicateur de rupture par FOSA sans relevé en 2026",
        "Dernier relevé " + cidMois(DPML.meta.ruptures_mois_max) + ". La saisie DHIS2 est à réactiver avec la DGPML.", "dpml", "dpml-rupt", DPML.meta.ruptures_mois_max, "qualite", "direction");
    if (DPML.anomalies && DPML.anomalies.length)
      pousse("jaune", "Logistique", DPML.anomalies.length + " stocks de fin de mois négatifs en 2026",
        "Valeurs affichées telles que transmises, correction attendue à la source.", "dpsis", "dpsis-qual", DPML.meta.stocks_mois_max, "qualite", "direction");
    const amox = (DPML.stocks.trac_amox_ad || {})["National"];
    const d = cidDerniere(amox, DPML.meta.stocks_mois_max);
    const prec = d.p ? amox[cidPrec(d.p)] : null;
    if (d.v != null && prec != null && prec > 0 && (prec - d.v) / prec >= 0.2)
      pousse("orange", "Logistique", "Stock national d'amoxicilline adulte en repli de " + Math.round((prec - d.v) / prec * 100) + "% sur un mois",
        cidFmtNb(d.v) + " unités en " + cidMois(d.p) + " contre " + cidFmtNb(prec) + " le mois précédent.", "dpml", "dpml-dispo", d.p, "performance", "direction");
  }
  const poids = { rouge: 0, orange: 1, jaune: 2 };
  A.sort((a, b) => poids[a.niv] - poids[b.niv]);
  return A;
}

/* ==============================================================
   EXPLORATEUR · ANALYSE DU REGISTRE D'ALERTES
   Une alerte prise seule dit qu'un seuil est franchi. Prises
   ensemble, elles disent autre chose : de quoi le systeme se
   plaint, a quel niveau la reponse se decide, et sur quelles
   donnees le jugement repose.
============================================================== */

/* Nature de l'alerte, telle que la regle qui l'a produite la declare.
   Un ecart a une cible se traite par une decision de programme ; un
   defaut de rapportage ou une valeur aberrante se reprend avec la
   source. Confondre les deux revient a demander a une direction de
   corriger une performance que personne ne mesure. */
function cidAlNature(a) {
  if (a.nature) return a.nature;
  return a.dom === "Rapportage" ? "qualite" : "performance";
}
/* Niveau ou la reponse se decide, declare par la regle. Une alerte
   nationale sur un stock central ne se traite pas dans une province,
   et l'inverse est vrai. */
function cidAlNiveauReponse(a) {
  if (a.reponse) return a.reponse;
  return a.niv === "rouge" ? "cabinet" : "direction";
}
/* Age de la donnee sur laquelle repose l'alerte, en mois pleins. Une
   alerte fondee sur un releve de plus de trois mois informe sur le
   passe : elle est signalee comme telle plutot que retiree. */
function cidAlAge(a) {
  if (!a.periode) return null;
  const p = String(a.periode).slice(0, 7).split("-");
  if (p.length < 2) return null;
  const d = new Date(Number(p[0]), Number(p[1]) - 1, 1);
  const n = new Date();
  return (n.getFullYear() - d.getFullYear()) * 12 + (n.getMonth() - d.getMonth());
}
function cidAlAnalyse() {
  const A = cidAlertes().map(a => Object.assign({}, a, {
    nature: cidAlNature(a), reponse: cidAlNiveauReponse(a), age: cidAlAge(a)
  }));
  const par = (cle) => {
    const o = {};
    A.forEach(a => { const k = a[cle] == null ? "sans période" : a[cle]; (o[k] = o[k] || []).push(a); });
    return o;
  };
  return { A, parDom: par("dom"), parNat: par("nature"), parRep: par("reponse"), parNiv: par("niv") };
}

/* ==============================================================
   EXPLORATEUR · DISPERSION INTER-PROVINCIALE
   Le comparateur superpose quatre provinces choisies a la main.
   L'analyse porte sur les vingt-trois, et sur ce que leur ecart
   dit du pilotage : concentration, provinces atypiques, sens de
   l'evolution.
============================================================== */
function cidStat(v) {
  const x = v.filter(k => k != null && isFinite(k)).sort((a, b) => a - b);
  if (!x.length) return null;
  const n = x.length;
  const q = (p) => { const i = (n - 1) * p, b = Math.floor(i), r = i - b;
    return b + 1 < n ? x[b] + r * (x[b + 1] - x[b]) : x[b]; };
  const moy = x.reduce((a, k) => a + k, 0) / n;
  const sd = n > 1 ? Math.sqrt(x.reduce((a, k) => a + (k - moy) * (k - moy), 0) / (n - 1)) : 0;
  const q1 = q(0.25), q3 = q(0.75), ei = q3 - q1;
  return { n, min: x[0], max: x[n - 1], med: q(0.5), q1, q3, ei, moy, sd,
    cv: moy ? sd / moy * 100 : null,
    borneBasse: q1 - 1.5 * ei, borneHaute: q3 + 1.5 * ei };
}
/* Coupe de l'indicateur sur les 23 provinces, a la derniere periode ou
   au moins la moitie d'entre elles est renseignee : une coupe faite sur
   trois provinces ne mesure pas une dispersion nationale. */
function cidCoupeProv(ind, annee) {
  const series = {}, periodes = new Set();
  PROVINCES.forEach(p => {
    const s = ind.serie(p.id) || {};
    series[p.id] = s;
    Object.keys(s).forEach(k => { if (!annee || k.slice(0, 4) === String(annee)) periodes.add(k); });
  });
  const tri = Array.from(periodes).sort();
  if (!tri.length) return null;
  let retenue = null;
  for (let i = tri.length - 1; i >= 0; i--) {
    const n = PROVINCES.filter(p => series[p.id][tri[i]] != null).length;
    if (n >= Math.ceil(PROVINCES.length / 2)) { retenue = tri[i]; break; }
  }
  if (!retenue) retenue = tri[tri.length - 1];
  const vals = PROVINCES.map(p => ({ id: p.id, nom: cidProvNom(p.id), v: series[p.id][retenue] }))
    .filter(x => x.v != null).sort((a, b) => b.v - a.v);
  const st = cidStat(vals.map(x => x.v));
  /* Sens de l'evolution de l'ecart : la dispersion se resserre-t-elle
     ou se creuse-t-elle sur la periode couverte ? */
  const debut = tri.find(p => PROVINCES.filter(x => series[x.id][p] != null).length >= Math.ceil(PROVINCES.length / 2));
  const stDebut = debut && debut !== retenue
    ? cidStat(PROVINCES.map(p => series[p.id][debut])) : null;
  return { periode: retenue, debut: debut, vals, st, stDebut,
    manquantes: PROVINCES.length - vals.length };
}

/* ---- pastille et fil d'alertes ---- */
function cidPastille(niv) { return `<span class="cid-dot ${niv}"></span>`; }
function cidFilAlertes(max) {
  const A = cidAlertes();
  if (!A.length) return "";
  const items = A.slice(0, max || 4).map(a =>
    `<button class="cid-al" onclick="selectSub('${a.prog}','${a.sub}')">${cidPastille(a.niv)}<span class="cid-al-txt"><strong>${a.dom}</strong> · ${a.txt}</span><span class="cid-al-fleche">→</span></button>`
  ).join("");
  return `<div class="cid-alertes">
    <div class="cid-alertes-tete">
      <span class="cid-alertes-titre">Alertes actives</span>
      <button class="cid-alertes-tout" onclick="selectSub('explor','explor-alert')">${A.length} au total · tout voir →</button>
    </div>
    <div class="cid-alertes-liste">${items}</div>
  </div>`;
}
