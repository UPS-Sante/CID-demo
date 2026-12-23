"use strict";
/* ==============================================================
   PEV · RELEVE RIM : SUPERVISION, MONITORAGE ET TRAJECTOIRE
   Le rapport integre mensuel porte deux series que le tableau de
   bord n'exploitait pas : la supervision des zones de
   responsabilite et la tenue des reunions de monitorage de
   district. Ce sont des conditions de production de la
   couverture, mesurees chaque mois dans les 199 districts. Elles
   se lisent a cote de la couverture, non a sa place.
============================================================== */
let PEVRIM = null;
cidJSON("pev_rim.json")
  .then(j => { PEVRIM = j; if (String(state.sub).indexOf("vacc") === 0) renderMain(); }).catch(() => {});

/* Cumul d'une serie mensuelle sur la fenetre couverte : un taux de
   supervision ne se moyenne pas, il se recalcule sur le total des zones
   attendues et des zones effectivement visitees. */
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
/* Coefficient de correlation lineaire, rendu avec son effectif : sans le
   nombre de paires, un coefficient ne se lit pas. */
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
/* Lecteur destine au referentiel de fonctionnalite : taux de supervision
   d'une province a un mois donne, ou du pays. */
function foncLireRimSup() {
  return function (pid, per) {
    if (!PEVRIM) return null;
    const b = pid ? (PEVRIM.supervision.provinces[pid] || {}) : PEVRIM.supervision.national;
    const v = b[per];
    return v && v.p != null ? v.p : null;
  };
}

const RIM_SUP_PAL = ["#B3372F", "#D97B29", "#C9A227", "#7FA83C", "#2E7D32"];
function rimCoulSup(p) {
  if (p == null) return "#C6C8CB";
  return p >= 80 ? RIM_SUP_PAL[4] : p >= 65 ? RIM_SUP_PAL[3] : p >= 50 ? RIM_SUP_PAL[2]
       : p >= 35 ? RIM_SUP_PAL[1] : RIM_SUP_PAL[0];
}
function rimLegendeSup() {
  return '<div class="fn-lg">' + [["moins de 35%", 0], ["35 à 50%", 1], ["50 à 65%", 2], ["65 à 80%", 3], ["80% et plus", 4]]
    .map(function (x) { return '<span><i style="background:' + RIM_SUP_PAL[x[1]] + '"></i>' + x[0] + '</span>'; }).join("") + '</div>';
}
function rimCarteSup(parProv) {
  const paths = Object.keys(PROVINCE_PATHS).map(function (id) {
    const v = parProv[id];
    const t = v == null ? cidProvNom(id) + " · ND"
      : cidProvNom(id) + " · " + String(v.p).replace(".", ",") + "% · " + v.f + " visites sur " + v.t + " attendues";
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + rimCoulSup(v ? v.p : null) + '" stroke="#EDEFF2" stroke-width="1.4"><title>' + t + '</title></path>';
  }).join("");
  const lab = Object.keys(PROVINCE_PATHS).map(function (id) {
    const ctr = CID_CENTROIDES[id]; if (!ctr) return "";
    const v = parProv[id];
    const nom = cidProvNom(id).replace(/^(Mayo[- ]Kebbi|Logone|Ennedi)[- ](.)\S*/, "$1-$2.");
    return '<g class="cid-map-lbl" pointer-events="none">'
      + '<text x="' + ctr[0] + '" y="' + (ctr[1] - 5) + '" text-anchor="middle">' + nom + '</text>'
      + '<text x="' + ctr[0] + '" y="' + (ctr[1] + 10) + '" text-anchor="middle" class="v">'
      + (v == null || v.p == null ? "ND" : Math.round(v.p) + "%") + '</text></g>';
  }).join("");
  return '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte">' + paths + lab + '</svg>';
}

VIEWS["vacc-super"] = function () {
  const crumbs = ["Vaccination · PEV", "Supervision et monitorage"];
  const et = '<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div>'
    + '<div class="ph-title">Supervision et monitorage du programme</div>';
  if (!PEVRIM) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé RIM en cours de chargement.</div></div>' };

  const M = PEVRIM.meta;
  const d1 = function (x) { return x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ","); };
  const cs = rimCumul(PEVRIM.supervision, "districts");
  const cm = rimCumul(PEVRIM.monitorage, "districts");
  const sSup = rimSerieNat(PEVRIM.supervision), sMon = rimSerieNat(PEVRIM.monitorage);
  const cumP = rimCumul(PEVRIM.supervision, "provinces");
  const cumPm = rimCumul(PEVRIM.monitorage, "provinces");

  const totT = Object.keys(cs).reduce(function (a, k) { return a + cs[k].t; }, 0);
  const totF = Object.keys(cs).reduce(function (a, k) { return a + cs[k].f; }, 0);
  const natSup = totT ? totF / totT * 100 : null;
  const monT = Object.keys(cm).reduce(function (a, k) { return a + cm[k].t; }, 0);
  const monF = Object.keys(cm).reduce(function (a, k) { return a + cm[k].f; }, 0);
  const natMon = monT ? monF / monT * 100 : null;
  const zeroSup = Object.keys(cs).filter(function (k) { return cs[k].f === 0; });
  const zeroMon = Object.keys(cm).filter(function (k) { return cm[k].f === 0; });
  const hb = Object.keys(cs).filter(function (k) { return cs[k].p != null && cs[k].p > 100; });

  /* Relation entre l'intensite de supervision et ce que le district produit.
     Les deux lectures sont donnees ensemble : le niveau de couverture et la
     retention entre doses ne se comportent pas de la meme facon. */
  const idx = {};
  PEVRIM.districts.forEach(function (x) { idx[x.nom] = x; });
  const pc = [], pa = [];
  Object.keys(cs).forEach(function (k) {
    const d = idx[k]; if (!d || cs[k].p == null) return;
    if (d.penta3 != null) pc.push([cs[k].p, d.penta3]);
    if (d.abandon_p1p3 != null) pa.push([cs[k].p, d.abandon_p1p3]);
  });
  const rC = rimCorr(pc), rA = rimCorr(pa);
  /* Comparaison des deux moities du classement de supervision, sur le
     Penta 3 median, pour donner l'ordre de grandeur derriere le coefficient. */
  const tri = Object.keys(cs).filter(function (k) { return cs[k].p != null && idx[k] && idx[k].penta3 != null; })
    .sort(function (a, b) { return cs[a].p - cs[b].p; });
  const med = function (v) { const s = v.slice().sort(function (a, b) { return a - b; });
    return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
  const h = Math.floor(tri.length / 2);
  const medBas = med(tri.slice(0, h).map(function (k) { return idx[k].penta3; }));
  const medHaut = med(tri.slice(tri.length - h).map(function (k) { return idx[k].penta3; }));

  const serie = foncSerieSVG([
    { lib: "Zones de responsabilité supervisées", coul: "#1F3864", v: sSup.val },
    { lib: "Réunions de monitorage tenues", coul: "#B4913C", v: sMon.val }
  ], sSup.mois, 100);

  /* Filtres de la page : une province retenue restreint le classement des
     districts a son territoire, et la profondeur cadre la serie mensuelle. */
  const fProv = PROV_CANON[window.__supvProv] ? window.__supvProv : null;
  const nDist = [10, 18, 30].indexOf(Number(window.__supvN)) >= 0 ? Number(window.__supvN) : 18;
  const dansProv = function (k) { return !fProv || cs[k].prov === fProv; };
  const pires = Object.keys(cs).filter(dansProv)
    .sort(function (a, b) { return (cs[a].p || 0) - (cs[b].p || 0) || a.localeCompare(b); }).slice(0, nDist);
  const barreSup = '<div class="fn-f">'
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(
        Object.keys(PROV_CANON).sort(function (a, b) { return cidProvNom(a).localeCompare(cidProvNom(b)); })
          .map(function (id) { return { v: id, l: cidProvNom(id) }; })), "__supvProv", fProv || "*")
    + foncGroupeFiltre("Districts affichés", [{ v: "10", l: "10" }, { v: "18", l: "18" }, { v: "30", l: "30" }], "__supvN", String(nDist))
    + '</div>';
  const tblD = '<table class="dt"><thead><tr><th>District</th><th>Province</th>'
    + '<th style="text-align:right">Zones supervisées</th><th style="text-align:right">Réunions tenues</th>'
    + '<th style="text-align:right">Penta 3</th><th style="text-align:right">Abandon P1-P3</th></tr></thead><tbody>'
    + pires.map(function (k) {
        const d = idx[k] || {}, s = cs[k], m = cm[k] || {};
        const cls = s.p >= 65 ? "green" : s.p >= 35 ? "orange" : "red";
        return '<tr><td class="l"><strong>' + k + '</strong></td><td>' + (d.prov_nom || "ND") + '</td>'
          + '<td class="num"><span class="pill ' + cls + '">' + d1(s.p) + ' %</span><div class="dsr-o">' + s.f + ' sur ' + s.t + '</div></td>'
          + '<td class="num">' + (m.p == null ? '<span class="dsr-o">ND</span>' : d1(m.p) + " %") + '</td>'
          + '<td class="num">' + (d.penta3 == null ? '<span class="dsr-o">ND</span>' : d1(d.penta3)) + '</td>'
          + '<td class="num">' + (d.abandon_p1p3 == null ? '<span class="dsr-o">ND</span>' : d1(d.abandon_p1p3)) + '</td></tr>';
      }).join("") + '</tbody></table>';

  const tblP = '<table class="dt"><thead><tr><th>Province</th>'
    + '<th style="text-align:right">Zones supervisées</th><th style="text-align:right">Réunions de monitorage</th>'
    + '<th style="text-align:right">Districts sans aucune visite</th></tr></thead><tbody>'
    + Object.keys(cumP).sort(function (a, b) { return (cumP[a].p || 0) - (cumP[b].p || 0); }).map(function (id) {
        const s = cumP[id], m = cumPm[id] || {};
        const z = zeroSup.filter(function (k) { return cs[k].prov === id; }).length;
        const cls = s.p >= 65 ? "green" : s.p >= 35 ? "orange" : "red";
        return '<tr><td class="l"><strong>' + cidProvNom(id) + '</strong></td>'
          + '<td class="num"><span class="pill ' + cls + '">' + d1(s.p) + ' %</span><div class="dsr-o">' + s.f + ' sur ' + s.t + '</div></td>'
          + '<td class="num">' + (m.p == null ? '<span class="dsr-o">ND</span>' : d1(m.p) + " %") + '</td>'
          + '<td class="num">' + (z || "—") + '</td></tr>';
      }).join("") + '</tbody></table>';

  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">La couverture se produit chaque mois dans les zones de responsabilité, et le relevé RIM '
    + 'mesure ce qui les tient : la visite de supervision et la réunion de monitorage du district. Sur '
    + M.n_districts + ' districts et ' + cidMois(M.mois_min) + ' à ' + cidMois(M.mois_max) + ', '
    + 'ces deux gestes sont posés une fois sur deux.</div></div>'
    + '<div class="content">'
    + barreSup
    + '<div class="kpi-grid">'
    + kpi("Zones de responsabilité supervisées", d1(natSup), " %", "Cible 80 % · " + totF.toLocaleString("fr-FR") + " visites sur " + totT.toLocaleString("fr-FR") + " attendues",
        "—", "flat", natSup >= 80 ? "green" : natSup >= 50 ? "orange" : "red", true)
    + kpi("Districts sans aucune visite", zeroSup.length, " /" + Object.keys(cs).length,
        "Aucune zone supervisée sur les sept mois", "—", "flat", zeroSup.length ? "red" : "green", true)
    + kpi("Réunions de monitorage tenues", d1(natMon), " %", monF + " réunions sur " + monT + " prévues",
        "—", "flat", natMon >= 80 ? "green" : natMon >= 50 ? "orange" : "red", true)
    + kpi("Districts sans aucune réunion", zeroMon.length, " /" + Object.keys(cm).length,
        "Le district ne s'est pas réuni sur son propre suivi", "—", "flat", zeroMon.length ? "red" : "green", true)
    + '</div>'
    + card("Zones de responsabilité supervisées", "Zones de responsabilité supervisées, cumul " + cidMois(M.mois_min) + " à " + cidMois(M.mois_max),
        rimCarteSup(cumP) + rimLegendeSup(),
        `${(hb.length ? hb.length + " district" + (hb.length > 1 ? "s déclarent plus de visites que de zones à visiter, ce qui met en cause le dénominateur de la carte sanitaire retenue localement et non la performance." : " déclare plus de visites que de zones à visiter, ce qui met en cause le dénominateur de la carte sanitaire retenue localement.") : "")}`)
    + card("Régularité mensuelle de la supervision", "Taux mensuels, janvier à juillet 2026", serie,
        "")
    + card("Supervision et résultats par district", "Districts, cumul janvier à juillet 2026", `
        <div class="ddx-stats">
          <div class="ddx-st"><div class="ddx-st-l">Corrélation avec la couverture Penta 3</div>
            <div class="ddx-st-v">${rC.r == null ? "ND" : String(rC.r).replace(".", ",")}</div>
            <div class="ddx-st-d">sur ${rC.n} districts</div></div>
          <div class="ddx-st"><div class="ddx-st-l">Corrélation avec l'abandon Penta 1 à Penta 3</div>
            <div class="ddx-st-v">${rA.r == null ? "ND" : String(rA.r).replace(".", ",")}</div>
            <div class="ddx-st-d">sur ${rA.n} districts</div></div>
          <div class="ddx-st"><div class="ddx-st-l">Penta 3 médian, moitié la moins supervisée</div>
            <div class="ddx-st-v">${d1(medBas)}</div><div class="ddx-st-d">${h} districts</div></div>
          <div class="ddx-st"><div class="ddx-st-l">Penta 3 médian, moitié la mieux supervisée</div>
            <div class="ddx-st-v">${d1(medHaut)}</div><div class="ddx-st-d">${h} districts</div></div>
        </div>`,
        "")
    + card("Provinces", "Rangées de la moins supervisée à la mieux supervisée", tblP,
        "")
    + card("Apport du relevé de terrain", "Base des visites de supervision et synthèse trimestrielle 2023", `
        
        <div class="mini-liens"><button class="lien-btn" onclick="selectSub('vacc','vacc-sup-effet')">Tableau de bord de la grille de supervision →</button></div>`,
        "")
    + card("Districts les moins couverts par le dispositif",
        (fProv ? cidProvNom(fProv) + " · " : "") + pires.length + " premiers du classement", tblD,
        "")
    + '</div>' };
};

/* ==============================================================
   PEV · TABLEAU DE BORD DES SUPERVISIONS
   Les onze exigences de la grille se croisent avec trois
   indicateurs de resultat, sous filtre de province, d'annee et de
   rang de visite. Le jeu affiche est simule et cale sur le releve
   reel de 2020 a 2023 : les marges de chaque exigence, le lien
   entre conformite et couverture, l'ampleur du gain entre deux
   visites et sa concentration sur les centres partis bas y sont
   reproduits. Les mesures reelles restent sur la page voisine.
============================================================== */
let SUPSIM = null;
cidJSON("pev_sup_sim.json")
  .then(j => { SUPSIM = j; if (String(state.sub).indexOf("vacc") === 0) renderMain(); }).catch(() => {});

const SUP_RES = {
  cov: { lib: "Penta 3 local", unite: " pts de cible", sens: 1, det: "Penta 3 du mois rapporté à la cible annuelle de la zone" },
  ab: { lib: "Abandon Penta 1 à Penta 3", unite: " %", sens: -1, det: "Écart entre première et troisième dose" },
  sc: { lib: "Score de conformité", unite: " %", sens: 1, det: "Part des onze exigences tenues" }
};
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
/* Comparaison de deux groupes sur un indicateur : ecart, effectifs et
   statistique de Welch, qui ne suppose pas des variances egales. */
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

/* Nuage de points : conformite en abscisse, indicateur en ordonnee. */
function supNuage(idx, cle) {
  const V = SUPSIM.visites, W = 860, H = 260, ml = 40, mr = 14, mt = 12, mb = 32;
  const iw = W - ml - mr, ih = H - mt - mb;
  const ys = idx.map(i => V[cle][i]);
  const ymax = Math.max.apply(null, ys.concat([1])), ymin = Math.min.apply(null, ys.concat([0]));
  const X = s => ml + (s / 100) * iw;
  const Y = v => mt + ih - ((v - ymin) / Math.max(0.001, ymax - ymin)) * ih;
  const pts = idx.map(function (i) {
    const j = ((i * 2654435761) % 1000) / 1000 - 0.5;
    return '<circle cx="' + (X(V.sc[i]) + j * (iw / 26)).toFixed(1) + '" cy="' + Y(V[cle][i]).toFixed(1)
      + '" r="2.1" fill="#1F3864" fill-opacity="0.22"/>';
  }).join("");
  /* Moyenne de l'indicateur par tranche de dix points de conformite : la
     tendance se lit sur les tranches, non sur le nuage. */
  const tr = [];
  for (let b = 0; b < 10; b++) {
    const s = idx.filter(i => V.sc[i] >= b * 10 && V.sc[i] < (b + 1) * 10 + (b === 9 ? 1 : 0));
    if (s.length >= 5) tr.push({ x: b * 10 + 5, y: supMoy(s, cle), n: s.length });
  }
  let d = "";
  tr.forEach(function (p, k) { d += (k ? "L" : "M") + X(p.x).toFixed(1) + "," + Y(p.y).toFixed(1) + " "; });
  const marq = tr.map(p => '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1)
    + '" r="3.6" fill="#B4913C"><title>Conformité ' + p.x + ' % · moyenne ' + (Math.round(p.y * 100) / 100)
    + ' · ' + p.n + ' visites</title></circle>').join("");
  const gr = [0, 0.5, 1].map(function (f) {
    const y = mt + ih - f * ih, v = ymin + f * (ymax - ymin);
    return '<line x1="' + ml + '" y1="' + y + '" x2="' + (W - mr) + '" y2="' + y + '" stroke="#DEE0E3"/>'
      + '<text x="' + (ml - 6) + '" y="' + (y + 3.5) + '" text-anchor="end" font-size="9.5" fill="#6E7073">'
      + (Math.round(v * 10) / 10) + '</text>';
  }).join("");
  const ax = [0, 25, 50, 75, 100].map(function (v) {
    return '<text x="' + X(v).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="9.5" fill="#6E7073">'
      + v + ' %</text>';
  }).join("");
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">' + gr + pts
    + '<path d="' + d.trim() + '" fill="none" stroke="#B4913C" stroke-width="2"/>' + marq + ax + '</svg>'
    + '<div class="fn-lg"><span><i style="background:#1F3864;opacity:.35"></i>une visite</span>'
    + '<span><i style="background:#B4913C"></i>moyenne par tranche de dix points de conformité</span></div>';
}

VIEWS["vacc-sup-effet"] = function () {
  const crumbs = ["Vaccination · PEV", "Tableau de bord des supervisions"];
  const et = '<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · grille de supervision</div>'
    + '<div class="ph-title">Supervision des centres de santé</div>';
  if (!SUPSIM) return { crumbs: crumbs, html: et + '<div class="ph-sub">Jeu de supervisions en cours de chargement.</div></div>' };

  const S = SUPSIM, sel = supSel(), M = S.meta;
  const idx = supFiltre(sel);
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const d2 = x => x == null ? "ND" : String(Math.round(x * 100) / 100).replace(".", ",");
  const RES = SUP_RES[sel.res];
  const itemLib = (S.grille.filter(g => g.code === sel.item)[0] || {}).lib;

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
    return { crumbs: crumbs, html: et + '<div class="ph-sub">Aucune visite ne répond à ces filtres.</div></div>'
      + '<div class="content">' + barre + '</div>' };
  }

  /* ---- croisement principal ---- */
  const sep = supSepare(idx, sel.item);
  const cmp = supCompare(sep.oui, sep.non, sel.res);
  const vmax = Math.max(cmp.mA || 0, cmp.mB || 0, 0.001);
  const duo = '<div class="sup-duo">'
    + [["Exigence tenue", cmp.mA, cmp.nA, "#1F3864"], ["Exigence non tenue", cmp.mB, cmp.nB, "#B3372F"]]
      .map(function (x) {
        return '<div class="sup-duo-l"><span class="l">' + x[0] + '</span>'
          + '<div class="sup-av-g"><i style="width:' + (x[1] == null ? 0 : x[1] / vmax * 100) + '%;background:' + x[3] + '"></i></div>'
          + '<span class="v"><strong>' + d2(x[1]) + '</strong>' + RES.unite + '</span>'
          + '<span class="n">' + x[2] + ' visites</span></div>';
      }).join("") + '</div>';

  /* ---- matrice complete des croisements ---- */
  const cles = ["cov", "ab", "sc"];
  const lignes = S.grille.map(function (g) {
    const s = supSepare(idx, g.code);
    const c = cles.map(k => supCompare(s.oui, s.non, k));
    return { g: g, part: idx.length ? s.oui.length / idx.length * 100 : null, c: c };
  }).sort(function (a, b) { return (a.part || 0) - (b.part || 0); });
  const coulEcart = function (e, sens, ampl) {
    if (e == null) return "transparent";
    const bon = sens > 0 ? e > 0 : e < 0;
    const f = Math.min(1, Math.abs(e) / ampl);
    return (bon ? "rgba(46,125,50," : "rgba(179,55,47,") + (0.10 + 0.65 * f) + ")";
  };
  const ampl = cles.map(function (k, ci) {
    return Math.max.apply(null, lignes.map(l => Math.abs(l.c[ci].ecart || 0)).concat([0.01]));
  });
  const matrice = '<table class="fn-mx sup-mx"><thead><tr><th>Exigence</th><th class="c">Tenue</th>'
    + cles.map(k => '<th class="c">' + SUP_RES[k].lib + '</th>').join("")
    + '</tr></thead><tbody>'
    + lignes.map(function (l) {
        return '<tr><td>' + l.g.lib + '<div class="dsr-o">' + l.g.pilier + '</div></td>'
          + '<td class="c">' + d1(l.part) + ' %</td>'
          + l.c.map(function (c, ci) {
              const k = cles[ci];
              return '<td class="c" style="background:' + coulEcart(c.ecart, SUP_RES[k].sens, ampl[ci]) + '"'
                + ' title="tenue ' + d2(c.mA) + ' sur ' + c.nA + ' visites · non tenue ' + d2(c.mB) + ' sur ' + c.nB
                + ' visites · t de Welch ' + (c.t == null ? "ND" : d2(c.t)) + '">'
                + (c.ecart == null ? "ND" : (c.ecart >= 0 ? "+" : "") + d2(c.ecart)) + '</td>';
            }).join("") + '</tr>';
      }).join("") + '</tbody></table>';

  /* ---- progression par rang de visite ---- */
  const rangs = [1, 2, 3, 4, 5, 6];
  const parRang = rangs.map(function (r) {
    const s = idx.filter(i => S.visites.r[i] === r);
    return { r: r, n: s.length, sc: supMoy(s, "sc"), cov: supMoy(s, "cov"), ab: supMoy(s, "ab") };
  }).filter(x => x.n >= 5);
  const serieRang = foncSerieSVG([
    { lib: "Score de conformité", coul: "#1F3864", v: parRang.map(x => x.sc) },
    { lib: "Penta 3 local, mis à l'échelle", coul: "#2E7D32", v: parRang.map(x => x.cov * 8) },
    { lib: "Abandon Penta 1 à Penta 3, mis à l'échelle", coul: "#B3372F", v: parRang.map(x => x.ab * 4) }
  ], parRang.map(x => x.r), 100, function (r) { return r === 1 ? "1re visite" : r + "e visite"; });
  const tblRang = '<table class="dt"><thead><tr><th>Rang de la visite</th><th style="text-align:right">Visites</th>'
    + '<th style="text-align:right">Conformité</th><th style="text-align:right">Penta 3 local</th>'
    + '<th style="text-align:right">Abandon</th></tr></thead><tbody>'
    + parRang.map(function (x) {
        return '<tr><td class="l"><strong>' + (x.r === 1 ? "Première visite" : x.r + "e visite") + '</strong></td>'
          + '<td class="num">' + x.n + '</td><td class="num">' + d1(x.sc) + ' %</td>'
          + '<td class="num">' + d2(x.cov) + '</td><td class="num">' + d1(x.ab) + ' %</td></tr>';
      }).join("") + '</tbody></table>';

  /* ---- classement provincial ---- */
  const parProv = S.provinces.map(function (p) {
    const s = idx.filter(i => S.visites.p[i] === p);
    if (!s.length) return null;
    const sp = supSepare(s, sel.item);
    return { p: p, n: s.length, sc: supMoy(s, "sc"), res: supMoy(s, RES === SUP_RES.sc ? "sc" : sel.res),
             part: s.length ? sp.oui.length / s.length * 100 : null };
  }).filter(Boolean).sort(function (a, b) { return a.sc - b.sc; });
  const tblProv = '<table class="dt"><thead><tr><th>Province</th><th style="text-align:right">Visites</th>'
    + '<th style="text-align:right">Conformité</th><th style="text-align:right">' + itemLib + ' tenue</th>'
    + '<th style="text-align:right">' + RES.lib + '</th></tr></thead><tbody>'
    + parProv.map(function (x) {
        const cls = x.sc >= 85 ? "green" : x.sc >= 70 ? "orange" : "red";
        return '<tr><td class="l"><strong>' + cidProvNom(x.p) + '</strong></td>'
          + '<td class="num">' + x.n + '</td>'
          + '<td class="num"><span class="pill ' + cls + '">' + d1(x.sc) + ' %</span></td>'
          + '<td class="num">' + d1(x.part) + ' %</td>'
          + '<td class="num">' + d2(x.res) + '</td></tr>';
      }).join("") + '</tbody></table>';

  const C = S.controle;
  const tblC = '<table class="dt"><thead><tr><th>Propriété reproduite</th>'
    + '<th style="text-align:right">Relevé réel</th><th style="text-align:right">Jeu simulé</th></tr></thead><tbody>'
    + [["Score de conformité médian", C.score_med_reel, C.score_med_sim],
       ["Lien conformité et couverture locale", C.corr_sc_cov_reel, C.corr_sc_cov_sim],
       ["Gain entre première et dernière visite", C.ecart_reel, C.ecart_sim],
       ["Lien score de départ et gain", C.corr_init_gain_reel, C.corr_init_gain_sim],
       ["Penta 3 local médian", C.cov_med_reel, C.cov_med_sim]]
      .map(function (x) {
        return '<tr><td class="l">' + x[0] + '</td><td class="num">' + String(x[1]).replace(".", ",")
          + '</td><td class="num"><strong>' + String(x[2]).replace(".", ",") + '</strong></td></tr>';
      }).join("") + '</tbody></table>';

  const nProv = sel.prov === "*" ? S.provinces.length : 1;
  const cadre = sel.prov === "*" ? "23 provinces" : cidProvNom(sel.prov);

  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">Onze exigences relevées à chaque visite, croisées avec trois indicateurs de résultat, '
    + 'sous filtre de province, d\'année et de rang de visite. ' + cadre + ' · '
    + (sel.an === "*" ? "2023 à 2026" : sel.an) + ' · ' + SUP_RANGS[sel.rang].toLowerCase() + ' · '
    + idx.length.toLocaleString("fr-FR") + ' visites retenues sur ' + M.n_visites.toLocaleString("fr-FR") + '.</div>'
    + '<div class="ph-fenetre">Jeu simulé, calé sur le relevé réel de 2020 à 2023. Les mesures réelles figurent sur la page Supervision et monitorage.</div></div>'
    + '<div class="content">'
    + barre
    + '<div class="kpi-grid">'
    + kpi("Visites retenues", idx.length.toLocaleString("fr-FR"), "", nProv + (nProv > 1 ? " provinces" : " province") + " · " + M.n_centres.toLocaleString("fr-FR") + " centres au total",
        "—", "flat", "", true)
    + kpi("Conformité médiane", d1(supMed(idx, "sc")), " %", "Onze exigences relevées à chaque visite",
        "—", "flat", supMed(idx, "sc") >= 85 ? "green" : supMed(idx, "sc") >= 70 ? "orange" : "red", true)
    + kpi(itemLib + ", tenue", d1(idx.length ? sep.oui.length / idx.length * 100 : null), " %",
        sep.oui.length + " visites sur " + idx.length, "—", "flat",
        sep.oui.length / idx.length >= 0.85 ? "green" : sep.oui.length / idx.length >= 0.7 ? "orange" : "red", true)
    + kpi("Écart sur " + RES.lib.toLowerCase(), (cmp.ecart >= 0 ? "+" : "") + d2(cmp.ecart), RES.unite,
        "Exigence tenue moins exigence non tenue", "—", "flat",
        (RES.sens > 0 ? cmp.ecart > 0 : cmp.ecart < 0) ? "green" : "orange", true)
    + '</div>'
    + card(itemLib + " croisé avec " + RES.lib.toLowerCase(), RES.det + " · " + cadre, duo,
        "")
    + card("Matrice des croisements", "Écart entre visites conformes et non conformes, sur les " + idx.length.toLocaleString("fr-FR") + " visites retenues", matrice,
        "")
    + card("Conformité et " + RES.lib.toLowerCase(), "Une visite par point · moyenne par tranche de dix points", supNuage(idx, sel.res),
        "")
    + card("Progression au fil des visites", "Le même centre, visite après visite", serieRang + tblRang,
        "")
    + card("Provinces", "Rangées de la moins conforme à la plus conforme · filtres appliqués", tblProv,
        "")
    + card("Calage du jeu simulé", "Données reprises du relevé réel et données simulées", tblC,
        M.note)
    + '</div>' };
};
