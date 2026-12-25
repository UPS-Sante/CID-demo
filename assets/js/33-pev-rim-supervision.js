"use strict";
/* ==============================================================
   PEV : releve RIM (pev_rim.json), supervision des zones de
   responsabilite et reunions de monitorage de district.
============================================================== */
let PEVRIM = null;
cidJSON("pev_rim.json")
  .then(j => { PEVRIM = j || false; if (String(state.sub).indexOf("vacc") === 0) renderMain(); });

/* Cumul d'une serie mensuelle : le taux se recalcule sur le total des
   zones attendues et visitees, il ne se moyenne pas. */
function rimCumul(bloc, cle) {
  const out = {};
  const src = bloc[cle];
  Object.keys(src).forEach(function (k) {
    let t = 0, f = 0, prov = null;
    Object.keys(src[k]).forEach(function (p) {
      const v = src[k][p];
      t += v.t || 0; f += v.f || 0;
      if (v.prov) prov = v.prov;
    });
    out[k] = { t: t, f: f, p: t ? Math.round(f / t * 1000) / 10 : null, prov: prov };
  });
  return out;
}
function rimSerieNat(bloc) {
  const m = Object.keys(bloc.national).sort();
  return { mois: m, val: m.map(function (p) { return bloc.national[p].p; }) };
}
/* Coefficient de correlation lineaire et effectif de paires. */
function rimCorr(paires) {
  const n = paires.length;
  if (n < 3) return { r: null, n: n };
  const mx = paires.reduce(function (a, p) { return a + p[0]; }, 0) / n;
  const my = paires.reduce(function (a, p) { return a + p[1]; }, 0) / n;
  let num = 0, dx = 0, dy = 0;
  paires.forEach(function (p) { num += (p[0] - mx) * (p[1] - my); dx += (p[0] - mx) * (p[0] - mx); dy += (p[1] - my) * (p[1] - my); });
  const d = Math.sqrt(dx * dy);
  return { r: d ? Math.round(num / d * 1000) / 1000 : null, n: n };
}
/* Lecteur pour le referentiel de fonctionnalite (37-fonctionnalite.js) :
   taux de supervision d'une province a un mois donne, ou du pays. */
function foncLireRimSup() {
  return function (pid, per) {
    if (!PEVRIM) return null;
    const b = pid ? (PEVRIM.supervision.provinces[pid] || {}) : PEVRIM.supervision.national;
    const v = b[per];
    return v && v.p != null ? v.p : null;
  };
}
/* Abandon Penta1 a Penta3 recalcule depuis les couvertures (meme
   denominateur) : (P1 - P3) / P1. */
function rimAbandon(d) {
  return d && d.penta1 && d.penta3 != null ? (d.penta1 - d.penta3) / d.penta1 * 100 : null;
}
/* Tri croissant, valeurs ND en fin de liste. */
function rimTriND(a, b) {
  if (a == null) return b == null ? 0 : 1;
  if (b == null) return -1;
  return a - b;
}

/* Classes descriptives de la carte (aucune cible sourcee). */
const RIM_SUP_CLASSES = [35, 50, 65, 80];
function rimCoulSup(p) {
  const teintes = [PAL.accentPale, PAL.accentClair, PAL.serie2, PAL.accentMoyen, PAL.accent];
  if (p == null) return PAL.ndPale;
  let i = 0; while (i < RIM_SUP_CLASSES.length && p >= RIM_SUP_CLASSES[i]) i++;
  return teintes[i];
}
function rimLegendeSup() {
  const b = RIM_SUP_CLASSES;
  const lib = ["moins de " + b[0] + " %"].concat(b.slice(1).map((x, i) => b[i] + " à " + x + " %"), [b[b.length - 1] + " % et plus"]);
  const rep = [0].concat(b);
  return '<div class="pd-leg">' + lib.map((l, i) => pevSw(rimCoulSup(rep[i]), l)).join("") + pevSw(PAL.ndPale, "ND") + '</div>';
}
function rimCarteSup(parProv) {
  const paths = Object.keys(PROVINCE_PATHS).map(function (id) {
    const v = parProv[id];
    const t = v == null ? cidProvNom(id) + " : ND"
      : cidProvNom(id) + " : " + cidPctTexte(v.p, 1) + ", " + pevAccord(v.f, "visite", "visites") + " sur " + cidNb(v.t) + (v.t >= 2 ? " attendues" : " attendue");
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + rimCoulSup(v ? v.p : null) + '" stroke="' + PAL.surface + '" stroke-width="1.4"><title>' + t + '</title></path>';
  }).join("");
  const lab = Object.keys(PROVINCE_PATHS).map(function (id) {
    const ctr = CID_CENTROIDES[id]; if (!ctr) return "";
    const v = parProv[id];
    const nom = (PROVINCES.find(function (x) { return x.id === id; }) || {}).short || cidProvNom(id);
    return '<g class="cid-map-lbl" pointer-events="none">'
      + '<text x="' + ctr[0] + '" y="' + (ctr[1] - 5) + '" text-anchor="middle">' + nom + '</text>'
      + '<text x="' + ctr[0] + '" y="' + (ctr[1] + 10) + '" text-anchor="middle" class="v">'
      + (v == null || v.p == null ? "ND" : cidNb(v.p) + " %") + '</text></g>';
  }).join("");
  return '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte" role="img" aria-label="Zones de responsabilité supervisées par province">' + paths + lab + '</svg>';
}

VIEWS["vacc-super"] = function () {
  const crumbs = ["Vaccination · PEV", "Supervision et monitorage"];
  const et = '<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div>'
    + '<div class="ph-title">Supervision et monitorage du programme</div>';
  if (!PEVRIM) return { crumbs: crumbs, html: et + '<div class="ph-sub">' + pevEtatChargement(PEVRIM, "pev_rim.json") + '</div></div>' };

  const M = PEVRIM.meta;
  const cs = rimCumul(PEVRIM.supervision, "districts");
  const cm = rimCumul(PEVRIM.monitorage, "districts");
  const sSup = rimSerieNat(PEVRIM.supervision), sMon = rimSerieNat(PEVRIM.monitorage);
  const cumP = rimCumul(PEVRIM.supervision, "provinces");
  const cumPm = rimCumul(PEVRIM.monitorage, "provinces");
  const nMois = sSup.mois.length;
  const fenetre = nMois ? pevMoisPhrase(sSup.mois[0]) + " à " + pevMoisPhrase(sSup.mois[nMois - 1]) : "ND";

  const somme = (o, ch) => Object.keys(o).reduce(function (a, k) { return a + o[k][ch]; }, 0);
  const totT = somme(cs, "t"), totF = somme(cs, "f");
  const natSup = totT ? totF / totT * 100 : null;
  const monT = somme(cm, "t"), monF = somme(cm, "f");
  const natMon = monT ? monF / monT * 100 : null;
  const zeroSup = Object.keys(cs).filter(function (k) { return cs[k].t > 0 && cs[k].f === 0; });
  const zeroMon = Object.keys(cm).filter(function (k) { return cm[k].t > 0 && cm[k].f === 0; });
  const hb = Object.keys(cs).filter(function (k) { return cs[k].p != null && cs[k].p > 100; });
  const hbMon = Object.keys(cm).filter(function (k) { return cm[k].p != null && cm[k].p > 100; });

  /* Intensite de supervision et resultats du district. */
  const idx = {};
  PEVRIM.districts.forEach(function (x) { idx[x.nom] = x; });
  const pc = [], pa = [];
  Object.keys(cs).forEach(function (k) {
    const d = idx[k]; if (!d || cs[k].p == null) return;
    if (d.penta3 != null) pc.push([cs[k].p, d.penta3]);
    const ab = rimAbandon(d);
    if (ab != null) pa.push([cs[k].p, ab]);
  });
  const rC = rimCorr(pc), rA = rimCorr(pa);
  const ecartsAbandon = PEVRIM.districts.filter(function (d) {
    const ab = rimAbandon(d); return ab != null && d.abandon_p1p3 != null && Math.abs(ab - d.abandon_p1p3) > 1;
  });
  const abandonNeg = PEVRIM.districts.filter(function (d) { const ab = rimAbandon(d); return ab != null && ab < 0; });
  /* Penta3 median des deux moities du classement de supervision. */
  const tri = Object.keys(cs).filter(function (k) { return cs[k].p != null && idx[k] && idx[k].penta3 != null; })
    .sort(function (a, b) { return cs[a].p - cs[b].p; });
  const med = function (v) { const s = v.slice().sort(function (a, b) { return a - b; });
    return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
  const h = Math.floor(tri.length / 2);
  const medBas = med(tri.slice(0, h).map(function (k) { return idx[k].penta3; }));
  const medHaut = med(tri.slice(tri.length - h).map(function (k) { return idx[k].penta3; }));

  const serie = foncSerieSVG([
    { lib: "Zones de responsabilité supervisées (%)", coul: PAL.serie1, v: sSup.val },
    { lib: "Réunions de monitorage tenues (%)", coul: PAL.serie2, v: sMon.val }
  ], sSup.mois, 100);

  /* Filtres : province retenue et nombre de districts affiches. */
  const fProv = PROV_CANON[window.__supvProv] ? window.__supvProv : null;
  const nDist = [10, 18, 30].indexOf(Number(window.__supvN)) >= 0 ? Number(window.__supvN) : 18;
  const dansProv = function (k) { return !fProv || cs[k].prov === fProv; };
  const pires = Object.keys(cs).filter(dansProv)
    .sort(function (a, b) { return rimTriND(cs[a].p, cs[b].p) || a.localeCompare(b); }).slice(0, nDist);
  const barreSup = '<div class="fn-f">'
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(
        Object.keys(PROV_CANON).sort(function (a, b) { return cidProvNom(a).localeCompare(cidProvNom(b)); })
          .map(function (id) { return { v: id, l: cidProvNom(id) }; })), "__supvProv", fProv || "*")
    + foncGroupeFiltre("Districts affichés", [{ v: "10", l: "10" }, { v: "18", l: "18" }, { v: "30", l: "30" }], "__supvN", String(nDist))
    + '</div>';
  const cellTaux = function (s) {
    return '<td class="num">' + cidPct(s.p, 1) + '<div class="dsr-o">' + cidNb(s.f) + ' sur ' + cidNb(s.t) + (s.t >= 2 ? ' attendues' : ' attendue') + '</div></td>';
  };
  const tblD = '<table class="dt"><thead><tr><th>District</th><th>Province</th>'
    + '<th class="pev-num">Zones supervisées</th><th class="pev-num">Réunions tenues</th>'
    + '<th class="pev-num">Penta3</th><th class="pev-num">Abandon Penta1 à Penta3</th></tr></thead><tbody>'
    + pires.map(function (k) {
        const d = idx[k], s = cs[k], m = cm[k];
        const ab = rimAbandon(d);
        return '<tr><td class="l"><strong>' + k + '</strong></td><td>' + (s.prov ? cidProvNom(s.prov) : "ND") + '</td>'
          + cellTaux(s)
          + (m ? cellTaux(m) : '<td class="num">ND</td>')
          + '<td class="num">' + cidPct(d ? d.penta3 : null, 1) + '</td>'
          + '<td class="num">' + pevPct(ab, 1) + (ab != null && ab < 0 ? ' <span class="pev-signal">négatif</span>' : "") + '</td></tr>';
      }).join("") + '</tbody></table>';

  const tblP = '<table class="dt"><thead><tr><th>Province</th>'
    + '<th class="pev-num">Zones supervisées</th><th class="pev-num">Réunions de monitorage</th>'
    + '<th class="pev-num">Districts sans aucune visite</th></tr></thead><tbody>'
    + Object.keys(cumP).sort(function (a, b) { return rimTriND(cumP[a].p, cumP[b].p); }).map(function (id) {
        const s = cumP[id], m = cumPm[id];
        const z = zeroSup.filter(function (k) { return cs[k].prov === id; }).length;
        return '<tr><td class="l"><strong>' + cidProvNom(id) + '</strong></td>'
          + cellTaux(s) + (m ? cellTaux(m) : '<td class="num">ND</td>')
          + '<td class="num">' + z + '</td></tr>';
      }).join("") + '</tbody></table>';

  const noteHb = hb.length || hbMon.length
    ? '<p class="pev-note">' + (hb.length ? hb.length + " district" + (hb.length > 1 ? "s déclarent" : " déclare") + " plus de visites que de zones attendues (" + hb.join(", ") + ")" : "")
      + (hb.length && hbMon.length ? " ; " : "")
      + (hbMon.length ? hbMon.length + " district" + (hbMon.length > 1 ? "s déclarent" : " déclare") + " plus de réunions que prévu" : "")
      + " : taux hors bornes, dénominateur local à revoir.</p>" : "";
  const noteAbandon = '<p class="pev-note">Abandon recalculé par (Penta1 − Penta3) / Penta1 sur les couvertures du relevé.'
    + (ecartsAbandon.length ? " " + ecartsAbandon.length + " districts portent dans la source un abandon qui s'écarte de plus d'un point de ce calcul." : "")
    + (abandonNeg.length ? " " + abandonNeg.length + " districts ont plus de Penta3 que de Penta1 (abandon négatif, signalé)." : "")
    + " Couvertures : " + M.periode + " ; supervision : " + fenetre + ".</p>";

  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">Visites de supervision des zones de responsabilité et réunions de monitorage des '
    + M.n_districts + ' districts, relevé RIM de ' + fenetre + ' (' + nMois + ' mois).</div></div>'
    + '<div class="content">'
    + barreSup
    + '<div class="kpi-grid">'
    + kpi("Zones de responsabilité supervisées", cidNb(natSup, 1), "%", cidNb(totF) + " visites sur " + cidNb(totT) + " attendues", "", "flat", "na")
    + kpi("Districts sans aucune visite", zeroSup.length, " sur " + Object.keys(cs).length,
        "Aucune zone supervisée sur " + nMois + " mois", "", "flat", zeroSup.length ? "red" : "green")
    + kpi("Réunions de monitorage tenues", cidNb(natMon, 1), "%", cidNb(monF) + " réunions sur " + cidNb(monT) + " prévues", "", "flat", "na")
    + kpi("Districts sans aucune réunion", zeroMon.length, " sur " + Object.keys(cm).length,
        "Aucune réunion de monitorage sur " + nMois + " mois", "", "flat", zeroMon.length ? "red" : "green")
    + '</div>'
    + card("Zones de responsabilité supervisées par province", "Cumul " + fenetre + ", visites rapportées aux zones attendues",
        rimCarteSup(cumP) + rimLegendeSup() + noteHb, "Source : " + M.source + ".")
    + card("Régularité mensuelle", "Taux nationaux mensuels, " + fenetre, serie, "")
    + card("Supervision et résultats par district", "Districts, supervision cumulée " + fenetre + " et couvertures " + M.periode, `
        <div class="ddx-stats">
          <div class="ddx-st"><div class="ddx-st-l">Corrélation avec la couverture Penta3</div>
            <div class="ddx-st-v">${rC.r == null ? "ND" : pevNb(rC.r, 3)}</div>
            <div class="ddx-st-d">sur ${rC.n} districts</div></div>
          <div class="ddx-st"><div class="ddx-st-l">Corrélation avec l'abandon Penta1 à Penta3</div>
            <div class="ddx-st-v">${rA.r == null ? "ND" : pevNb(rA.r, 3)}</div>
            <div class="ddx-st-d">sur ${rA.n} districts</div></div>
          <div class="ddx-st"><div class="ddx-st-l">Penta3 médian, moitié la moins supervisée</div>
            <div class="ddx-st-v">${cidPct(medBas, 1)}</div><div class="ddx-st-d">${h} districts</div></div>
          <div class="ddx-st"><div class="ddx-st-l">Penta3 médian, moitié la mieux supervisée</div>
            <div class="ddx-st-v">${cidPct(medHaut, 1)}</div><div class="ddx-st-d">${h} districts</div></div>
        </div>${noteAbandon}`,
        "")
    + card("Provinces", "De la moins supervisée à la mieux supervisée", tblP, "")
    + card("Grille de supervision des centres de santé", "Page voisine : jeu simulé, calé sur le relevé réel des visites",
        '<div class="mini-liens"><button class="lien-btn" onclick="selectSub(\'vacc\',\'vacc-sup-effet\')">Ouvrir le tableau de bord de la grille de supervision</button></div>', "")
    + card("Districts les moins couverts par le dispositif",
        (fProv ? cidProvNom(fProv) + ", " : "") + pires.length + " premiers du classement (ND en fin de liste)", tblD, "")
    + '</div>' };
};

/* ==============================================================
   PEV : tableau de bord de la grille de supervision (pev_sup_sim.json)
   Jeu SIMULE cale sur le releve reel ; ses hypotheses sont affichees
   dans la vue (meta.note, meta.cale_sur, table de calage).
============================================================== */
let SUPSIM = null;
cidJSON("pev_sup_sim.json")
  .then(j => { SUPSIM = j || false; if (String(state.sub).indexOf("vacc") === 0) renderMain(); });

const SUP_RES = {
  cov: { lib: "Penta3 local", unite: " % de la cible annuelle", sens: 1, dec: 2, det: "Penta3 du mois rapporté à la cible annuelle de la zone" },
  ab: { lib: "Abandon Penta1 à Penta3", unite: " %", sens: -1, dec: 1, det: "Écart entre première et troisième dose" },
  sc: { lib: "Score de conformité", unite: " %", sens: 1, dec: 1, det: "Part des onze exigences tenues" }
};
/* Valeur d'un indicateur de resultat avec ses decimales : deux pour le
   Penta3 local (valeurs proches de 8, ecarts de quelques dixiemes), une
   pour les taux en %. */
function supVal(v, k) { return k === "cov" ? cidNb(v, 2) : pevPct(v, 1); }
/* Ecart signe en points ; le Penta3 local rappelle son unite. */
function supEcartUnite(v, k) {
  return (v != null && Math.abs(v) >= 2 ? " points" : " point") + (k === "cov" ? " (% de la cible annuelle)" : "");
}
const SUP_RANGS = { "*": "Toutes les visites", "1": "Première visite", "2": "Deuxième et suivantes" };

/* Selection courante du tableau de bord. */
function supSel() {
  const S = SUPSIM;
  const prov = S && S.provinces.indexOf(window.__supProv) >= 0 ? window.__supProv : "*";
  const an = S && S.annees.indexOf(Number(window.__supAn)) >= 0 ? String(window.__supAn) : "*";
  const rang = SUP_RANGS[window.__supRang] ? window.__supRang : "*";
  const item = S && S.grille.some(g => g.code === window.__supItem) ? window.__supItem : (S ? S.grille[1].code : null);
  const res = SUP_RES[window.__supRes] ? window.__supRes : "cov";
  return { prov: prov, an: an, rang: rang, item: item, res: res };
}
/* Indices des visites retenues par les filtres. */
function supFiltre(sel) {
  const V = SUPSIM.visites, n = V.sc.length, out = [];
  for (let i = 0; i < n; i++) {
    if (sel.prov !== "*" && V.p[i] !== sel.prov) continue;
    if (sel.an !== "*" && V.an[i] !== Number(sel.an)) continue;
    if (sel.rang === "1" && V.r[i] !== 1) continue;
    if (sel.rang === "2" && V.r[i] < 2) continue;
    out.push(i);
  }
  return out;
}
function supMoy(idx, cle) {
  const V = SUPSIM.visites;
  if (!idx.length) return null;
  let s = 0; for (let k = 0; k < idx.length; k++) s += V[cle][idx[k]];
  return s / idx.length;
}
function supMed(idx, cle) {
  const V = SUPSIM.visites;
  if (!idx.length) return null;
  const v = idx.map(i => V[cle][i]).sort((a, b) => a - b);
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
}
function supEcartType(idx, cle) {
  const V = SUPSIM.visites, m = supMoy(idx, cle);
  if (m == null || idx.length < 2) return null;
  let s = 0; for (let k = 0; k < idx.length; k++) { const d = V[cle][idx[k]] - m; s += d * d; }
  return Math.sqrt(s / (idx.length - 1));
}
/* Comparaison de deux groupes : ecart, effectifs et statistique de Welch. */
function supCompare(idxA, idxB, cle) {
  const mA = supMoy(idxA, cle), mB = supMoy(idxB, cle);
  const sA = supEcartType(idxA, cle), sB = supEcartType(idxB, cle);
  let t = null;
  if (mA != null && mB != null && sA != null && sB != null && idxA.length > 1 && idxB.length > 1) {
    const se = Math.sqrt(sA * sA / idxA.length + sB * sB / idxB.length);
    t = se ? (mA - mB) / se : null;
  }
  return { nA: idxA.length, nB: idxB.length, mA: mA, mB: mB,
           ecart: mA == null || mB == null ? null : mA - mB, t: t == null ? null : Math.round(t * 100) / 100 };
}
function supSepare(idx, code) {
  const j = SUPSIM.grille.findIndex(g => g.code === code);
  const V = SUPSIM.visites, oui = [], non = [];
  idx.forEach(function (i) { (V.it[i] & (1 << j) ? oui : non).push(i); });
  return { oui: oui, non: non, j: j };
}
/* Nombre avec les decimales portees par la source. */
function supNbSource(v) {
  if (v == null) return "ND";
  const dec = (String(v).split(".")[1] || "").length;
  return cidNb(v, dec);
}

/* Nuage : conformite en abscisse, indicateur en ordonnee. */
function supNuage(idx, cle) {
  const V = SUPSIM.visites, W = 860, H = 270, ml = 48, mr = 14, mt = 12, mb = 36;
  const iw = W - ml - mr, ih = H - mt - mb;
  const ys = idx.map(i => V[cle][i]);
  const ech = cidGraduations(Math.min.apply(null, ys.concat([0])), Math.max.apply(null, ys.concat([1])));
  const ymin = ech.min, ymax = ech.max;
  const X = s => ml + (s / 100) * iw;
  const Y = v => mt + ih - ((v - ymin) / Math.max(0.001, ymax - ymin)) * ih;
  /* decalage horizontal deterministe pour separer les points superposes,
     borne au cadre du dessin */
  const pts = idx.map(function (i) {
    const j = ((i * 2654435761) % 1000) / 1000 - 0.5;
    const cx = Math.max(ml + 2.5, Math.min(ml + iw - 2.5, X(V.sc[i]) + j * (iw / 26)));
    return '<circle cx="' + cx.toFixed(1) + '" cy="' + Y(V[cle][i]).toFixed(1)
      + '" r="2.1" fill="' + PAL.accent + '" fill-opacity="0.22"/>';
  }).join("");
  /* moyenne par tranche de dix points de conformite (tranches de 5 visites au moins) */
  const tr = [];
  for (let b = 0; b < 10; b++) {
    const s = idx.filter(i => V.sc[i] >= b * 10 && V.sc[i] < (b + 1) * 10 + (b === 9 ? 1 : 0));
    if (s.length >= 5) tr.push({ x: b * 10 + 5, y: supMoy(s, cle), n: s.length });
  }
  let d = "";
  tr.forEach(function (p, k) { d += (k ? "L" : "M") + X(p.x).toFixed(1) + "," + Y(p.y).toFixed(1) + " "; });
  const marq = tr.map(p => '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1)
    + '" r="3.6" fill="' + PAL.vigilance + '"><title>Conformité ' + (p.x - 5) + ' à ' + (p.x + 5) + ' % : moyenne ' + supVal(p.y, cle)
    + ', ' + p.n + ' visites</title></circle>').join("");
  const gr = ech.ticks.map(function (v) {
    const y = Y(v).toFixed(1);
    return '<line x1="' + ml + '" y1="' + y + '" x2="' + (W - mr) + '" y2="' + y + '" stroke="' + PAL.traitLeger + '"/>'
      + '<text x="' + (ml - 6) + '" y="' + (Number(y) + 4) + '" text-anchor="end" font-size="11" fill="' + PAL.discret + '">'
      + pevNb(v, ech.dec) + '</text>';
  }).join("");
  const ax = [0, 25, 50, 75, 100].map(function (v) {
    return '<text x="' + X(v).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="11" fill="' + PAL.discret + '">'
      + v + '\u00a0%</text>';
  }).join("");
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="pev-svg" role="img" aria-label="Conformité et indicateur, une visite par point">' + gr + pts
    + '<path d="' + d.trim() + '" fill="none" stroke="' + PAL.vigilance + '" stroke-width="2"/>' + marq + ax + '</svg>'
    + '<div class="pd-leg">' + pevSw(PAL.accentClair, "une visite (décalage horizontal pour la lisibilité)")
    + pevSw(PAL.vigilance, "moyenne par tranche de dix points de conformité") + '<span>Abscisse : score de conformité</span></div>';
}

VIEWS["vacc-sup-effet"] = function () {
  const crumbs = ["Vaccination · PEV", "Grille de supervision"];
  const et = '<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · grille de supervision</div>'
    + '<div class="ph-title">Supervision des centres de santé</div>';
  if (!SUPSIM) return { crumbs: crumbs, html: et + '<div class="ph-sub">' + pevEtatChargement(SUPSIM, "pev_sup_sim.json") + '</div></div>' };

  const S = SUPSIM, sel = supSel(), M = S.meta;
  const idx = supFiltre(sel);
  const RES = SUP_RES[sel.res];
  const itemLib = (S.grille.filter(g => g.code === sel.item)[0] || {}).lib;
  const anMin = Math.min(...S.annees), anMax = Math.max(...S.annees);
  const mention = '<div class="ph-fenetre">Données simulées, calées sur les ' + M.cale_sur
    + '. Les mesures réelles figurent sur la page Supervision et monitorage.</div>';

  /* ---- filtres ---- */
  const chipsProv = [{ v: "*", l: "Toutes" }].concat(S.provinces.map(p => ({ v: p, l: cidProvNom(p) })));
  const chipsAn = [{ v: "*", l: "Toutes" }].concat(S.annees.map(a => ({ v: String(a), l: String(a) })));
  const chipsRang = Object.keys(SUP_RANGS).map(k => ({ v: k, l: SUP_RANGS[k] }));
  const chipsItem = S.grille.map(g => ({ v: g.code, l: g.lib }));
  const chipsRes = Object.keys(SUP_RES).map(k => ({ v: k, l: SUP_RES[k].lib }));
  const barre = '<div class="fn-f">'
    + cidListeFiltre("Province", chipsProv, "__supProv", sel.prov)
    + foncGroupeFiltre("Année", chipsAn, "__supAn", sel.an)
    + foncGroupeFiltre("Rang de la visite", chipsRang, "__supRang", sel.rang)
    + '</div><div class="fn-f">'
    + cidListeFiltre("Constat croisé", chipsItem, "__supItem", sel.item)
    + foncGroupeFiltre("Indicateur", chipsRes, "__supRes", sel.res)
    + '</div>';

  if (!idx.length) {
    return { crumbs: crumbs, html: et + '<div class="ph-sub">Aucune visite ne répond à ces filtres.</div>' + mention + '</div>'
      + '<div class="content">' + barre + '</div>' };
  }

  /* ---- croisement principal ---- */
  const sep = supSepare(idx, sel.item);
  const cmp = supCompare(sep.oui, sep.non, sel.res);
  const vmax = Math.max(cmp.mA || 0, cmp.mB || 0, 0.001);
  const duo = '<div class="sup-duo">'
    + [["Exigence tenue", cmp.mA, cmp.nA, PAL.accent], ["Exigence non tenue", cmp.mB, cmp.nB, PAL.serie3]]
      .map(function (x) {
        return '<div class="sup-duo-l"><span class="l">' + x[0] + '</span>'
          + '<div class="sup-av-g"><i style="width:' + (x[1] == null ? 0 : x[1] / vmax * 100) + '%;background:' + x[3] + '"></i></div>'
          + '<span class="v"><strong>' + cidNb(x[1], RES.dec) + '</strong>' + RES.unite + '</span>'
          + '<span class="n">' + cidNb(x[2]) + ' visites</span></div>';
      }).join("") + '</div>';

  /* ---- matrice des croisements ---- */
  const cles = ["cov", "ab", "sc"];
  const lignes = S.grille.map(function (g) {
    const s = supSepare(idx, g.code);
    const c = cles.map(k => supCompare(s.oui, s.non, k));
    return { g: g, part: s.oui.length / idx.length * 100, c: c };
  }).sort(function (a, b) { return a.part - b.part; });
  const ampl = cles.map(function (k, ci) {
    return Math.max.apply(null, lignes.map(l => Math.abs(l.c[ci].ecart || 0)).concat([0.01]));
  });
  /* teinte de l'ecart : favorable ou defavorable selon le sens de l'indicateur, deux intensites */
  const clsEcart = function (e, sens, a) {
    if (e == null) return "";
    const f = Math.abs(e) / a;
    if (f < 0.15) return "";
    const bon = sens > 0 ? e > 0 : e < 0;
    return "pev-mx-" + (bon ? "ok" : "cr") + (f < 0.6 ? "1" : "2");
  };
  const matrice = '<table class="fn-mx sup-mx"><thead><tr><th>Exigence</th><th class="c">Tenue</th>'
    + cles.map(k => '<th class="c">' + SUP_RES[k].lib + '</th>').join("")
    + '</tr></thead><tbody>'
    + lignes.map(function (l) {
        return '<tr><td>' + l.g.lib + '<div class="dsr-o">' + l.g.pilier + '</div></td>'
          + '<td class="c">' + cidPct(l.part, 1) + '</td>'
          + l.c.map(function (c, ci) {
              const k = cles[ci];
              return '<td class="c ' + clsEcart(c.ecart, SUP_RES[k].sens, ampl[ci]) + '"'
                + ' title="tenue ' + supVal(c.mA, k) + ' sur ' + c.nA + ' visites, non tenue ' + supVal(c.mB, k) + ' sur ' + c.nB
                + ' visites, t de Welch ' + pevNb(c.t, 2) + '">'
                + pevSigne(c.ecart, SUP_RES[k].dec) + '</td>';
            }).join("") + '</tr>';
      }).join("") + '</tbody></table>'
    + '<div class="pd-leg">' + pevSw(PAL.okPale, "Écart favorable") + pevSw(PAL.critiquePale, "Écart défavorable")
    + '<span>Teinte foncée : au moins 60 % de l\'écart maximal de la colonne ; sans teinte : moins de 15 %</span></div>';

  /* ---- progression par rang de visite (rangs de 5 visites au moins) ---- */
  const parRang = [1, 2, 3, 4, 5, 6].map(function (r) {
    const s = idx.filter(i => S.visites.r[i] === r);
    return { r: r, n: s.length, sc: supMoy(s, "sc"), cov: supMoy(s, "cov"), ab: supMoy(s, "ab") };
  }).filter(x => x.n >= 5);
  const libRang = r => r === 1 ? "1re visite" : r + "e visite";
  const serieRang = parRang.length ? foncSerieSVG([
    { lib: "Score de conformité (%)", coul: PAL.serie1, v: parRang.map(x => x.sc) }
  ], parRang.map(x => x.r), 100, libRang) : "";
  const tblRang = '<table class="dt"><thead><tr><th>Rang de la visite</th><th class="pev-num">Visites</th>'
    + '<th class="pev-num">Conformité</th><th class="pev-num">Penta3 local (% de la cible annuelle)</th>'
    + '<th class="pev-num">Abandon</th></tr></thead><tbody>'
    + parRang.map(function (x) {
        return '<tr><td class="l"><strong>' + (x.r === 1 ? "Première visite" : libRang(x.r)) + '</strong></td>'
          + '<td class="num">' + cidNb(x.n) + '</td><td class="num">' + cidPct(x.sc, 1) + '</td>'
          + '<td class="num">' + cidNb(x.cov, 2) + '</td><td class="num">' + cidPct(x.ab, 1) + '</td></tr>';
      }).join("") + '</tbody></table>';

  /* ---- classement provincial ---- */
  const parProv = S.provinces.map(function (p) {
    const s = idx.filter(i => S.visites.p[i] === p);
    if (!s.length) return null;
    const sp = supSepare(s, sel.item);
    return { p: p, n: s.length, sc: supMoy(s, "sc"), res: supMoy(s, sel.res), part: sp.oui.length / s.length * 100 };
  }).filter(Boolean).sort(function (a, b) { return a.sc - b.sc; });
  const tblProv = '<table class="dt"><thead><tr><th>Province</th><th class="pev-num">Visites</th>'
    + '<th class="pev-num">Conformité moyenne</th><th class="pev-num">' + itemLib + ', tenue</th>'
    + '<th class="pev-num">' + RES.lib + ' moyen</th></tr></thead><tbody>'
    + parProv.map(function (x) {
        return '<tr><td class="l"><strong>' + cidProvNom(x.p) + '</strong></td>'
          + '<td class="num">' + cidNb(x.n) + '</td>'
          + '<td class="num">' + cidPct(x.sc, 1) + '</td>'
          + '<td class="num">' + cidPct(x.part, 1) + '</td>'
          + '<td class="num">' + supVal(x.res, sel.res) + '</td></tr>';
      }).join("") + '</tbody></table>';

  const C = S.controle;
  const tblC = '<table class="dt"><thead><tr><th>Propriété reproduite</th>'
    + '<th class="pev-num">Relevé réel</th><th class="pev-num">Jeu simulé</th></tr></thead><tbody>'
    + [["Score de conformité médian (%)", C.score_med_reel, C.score_med_sim],
       ["Corrélation conformité et couverture locale", C.corr_sc_cov_reel, C.corr_sc_cov_sim],
       ["Gain de conformité entre première et dernière visite (points)", C.ecart_reel, C.ecart_sim],
       ["Corrélation score de départ et gain", C.corr_init_gain_reel, C.corr_init_gain_sim],
       ["Penta3 local médian (% de la cible annuelle)", C.cov_med_reel, C.cov_med_sim]]
      .map(function (x) {
        return '<tr><td class="l">' + x[0] + '</td><td class="num">' + supNbSource(x[1])
          + '</td><td class="num"><strong>' + supNbSource(x[2]) + '</strong></td></tr>';
      }).join("") + '</tbody></table>'
    + '<p class="pev-note">' + M.note + ' Jeu de ' + cidNb(M.n_visites) + ' visites dans ' + cidNb(M.n_centres) + ' centres, '
    + cidNb(M.n_apparies) + ' centres revus au moins deux fois. Écart maximal toléré sur les marges des exigences : ' + supNbSource(C.ecart_marge_max) + (Math.abs(C.ecart_marge_max) >= 2 ? ' points.' : ' point.') + '</p>';

  const nProv = sel.prov === "*" ? S.provinces.length : 1;
  const cadre = sel.prov === "*" ? S.provinces.length + " provinces" : cidProvNom(sel.prov);
  const pTenue = sep.oui.length / idx.length * 100;

  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">Onze exigences relevées à chaque visite, croisées avec trois indicateurs de résultat. ' + cadre + ' · '
    + (sel.an === "*" ? anMin + " à " + anMax : sel.an) + ' · ' + SUP_RANGS[sel.rang].toLowerCase() + ' · '
    + cidNb(idx.length) + ' visites retenues sur ' + cidNb(M.n_visites) + '.</div>'
    + mention + '</div>'
    + '<div class="content">'
    + barre
    + '<div class="kpi-grid">'
    + kpi("Visites retenues", cidNb(idx.length), "", nProv + (nProv > 1 ? " provinces" : " province") + ", " + cidNb(M.n_centres) + " centres au total, données simulées", "", "flat", "na")
    + kpi("Conformité médiane", cidNb(supMed(idx, "sc"), 1), "%", "Onze exigences relevées à chaque visite, données simulées", "", "flat", "na")
    + kpi(itemLib + ", tenue", cidNb(pTenue, 1), "%", cidNb(sep.oui.length) + " visites sur " + cidNb(idx.length) + ", données simulées", "", "flat", "na")
    + kpi("Écart sur " + RES.lib, pevSigne(cmp.ecart, RES.dec), supEcartUnite(cmp.ecart, sel.res),
        "Exigence tenue moins exigence non tenue, données simulées", "", "flat", "na")
    + '</div>'
    + card(itemLib + " croisé avec " + RES.lib, RES.det + " · " + cadre + " · données simulées", duo, "")
    + card("Matrice des croisements", "Écart en points entre visites conformes et non conformes, sur les " + cidNb(idx.length) + " visites retenues (simulées)", matrice, "")
    + card("Conformité et " + RES.lib, "Une visite par point, moyenne par tranche de dix points (données simulées)", supNuage(idx, sel.res), "")
    + card("Progression au fil des visites", "Le même centre, visite après visite (données simulées)", serieRang + tblRang, "")
    + card("Provinces", "De la moins conforme à la plus conforme, filtres appliqués (données simulées)", tblProv, "")
    + card("Calage du jeu simulé", "Propriétés du relevé réel reproduites par la simulation", tblC, "")
    + '</div>' };
};
