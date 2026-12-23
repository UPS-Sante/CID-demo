"use strict";
/* ==============================================================
   DSR · EXPLORATEUR DES INDICATEURS
   Vingt-quatre indicateurs provinciaux vivaient repartis sur six
   pages, chacune n'en montrant qu'une poignee et sur un seul mois.
   L'explorateur les rassemble derriere une selection unique, avec
   cinq facons de la regarder et un croisement entre deux
   indicateurs, ce qu'aucune page ne permettait.
============================================================== */
const DSR_VUES = { carte: "Carte", matrice: "Matrice", serie: "Séries", nuage: "Croisement", tableau: "Tableau" };
/* Sens de lecture : un indicateur ou la valeur haute est bonne, un autre ou
   elle est mauvaise. Sans cette table, une carte colore a l'envers la
   mortalite et les deces neonatals. */
const DSR_SENS = { mort_mat_hosp: -1, deces_neonat: -1, mortinat: -1, faible_poids: -1 };

function dsrIndicateurs() {
  if (!DSRP) return [];
  return Object.keys(DSRP.indicateurs).map(function (c) {
    return { code: c, lib: DSRP.indicateurs[c].libelle, unite: DSRP.indicateurs[c].unite,
             sens: DSR_SENS[c] || 1 };
  });
}
function dsrSel() {
  const I = dsrIndicateurs();
  const ind = I.some(x => x.code === window.__dsrInd) ? window.__dsrInd : "acc_qualifie";
  const ind2 = I.some(x => x.code === window.__dsrInd2) ? window.__dsrInd2 : "cpn4";
  const vue = DSR_VUES[window.__dsrVue] ? window.__dsrVue : "carte";
  const prov = PROV_CANON[window.__dsrProv] ? window.__dsrProv : null;
  const prof = [12, 24, 36].indexOf(Number(window.__dsrProf)) >= 0 ? Number(window.__dsrProf) : 24;
  return { ind: ind, ind2: ind2, vue: vue, prov: prov, prof: prof, indicateurs: I };
}
function dsrValeur(cid, code, per) {
  const s = (DSRP.provinces[PROV_CANON[cid]] || {})[code];
  return s && s[per] != null ? s[per] : null;
}
/* Dernier mois ou l'indicateur porte au moins une valeur provinciale : une
   carte vide parce que le mois choisi n'a pas encore ete saisi n'apprend
   rien, et le mois affiche est annonce. */
function dsrDernierMois(code) {
  const der = DSRP.meta.mois_max;
  let p = cidPerCourante();
  if (state.periodMode !== "month" || p > der) p = der;
  for (let i = 0; i < 24; i++) {
    if (Object.keys(PROV_CANON).some(id => dsrValeur(id, code, p) != null)) return p;
    p = cidPrec(p);
  }
  return der;
}
function dsrFenetre(fin, n) {
  const out = []; let p = fin;
  for (let i = 0; i < n; i++) { out.unshift(p); p = cidPrec(p); }
  return out;
}
/* Classes de quintile sur la distribution observee de l'indicateur : les
   vingt-quatre indicateurs n'ont ni la meme unite ni la meme echelle, et
   aucune cible commune ne pourrait les colorer tous. */
function dsrBornes(code, per) {
  const v = Object.keys(PROV_CANON).map(id => dsrValeur(id, code, per)).filter(x => x != null).sort((a, b) => a - b);
  if (v.length < 5) return [];
  return [0.2, 0.4, 0.6, 0.8].map(f => v[Math.floor(v.length * f)]);
}
function dsrCoul(val, bornes, sens) {
  if (val == null || !bornes.length) return "#C6C8CB";
  let k = 0;
  while (k < bornes.length && val >= bornes[k]) k++;
  return ["#B3372F", "#D97B29", "#C9A227", "#7FA83C", "#2E7D32"][sens > 0 ? k : 4 - k];
}

VIEWS["dsr-explo"] = function () {
  const crumbs = ["Santé Reproductive", "Explorateur des indicateurs"];
  const et = '<div class="ph"><div class="ph-tag">Santé de la reproduction · DSR</div>'
    + '<div class="ph-title">Explorateur des indicateurs</div>';
  if (!DSRP) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé provincial en cours de chargement.</div></div>' };

  const S = dsrSel(), I = S.indicateurs;
  const def = I.filter(x => x.code === S.ind)[0], def2 = I.filter(x => x.code === S.ind2)[0];
  const per = dsrDernierMois(S.ind);
  const mois = dsrFenetre(per, S.prof);
  const ids = Object.keys(PROV_CANON);
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const uni = u => u === "%" ? " %" : " " + u;

  const bornes = dsrBornes(S.ind, per);
  const vals = {}; ids.forEach(id => { vals[id] = dsrValeur(id, S.ind, per); });
  const dispo = ids.filter(id => vals[id] != null);
  const med = dispo.length ? dispo.map(id => vals[id]).sort((a, b) => a - b)[Math.floor(dispo.length / 2)] : null;
  const etendue = dispo.length ? Math.max.apply(null, dispo.map(id => vals[id])) - Math.min.apply(null, dispo.map(id => vals[id])) : null;

  const barre = '<div class="fn-f">'
    + cidListeFiltre("Indicateur", I.map(x => ({ v: x.code, l: x.lib })), "__dsrInd", S.ind)
    + (S.vue === "nuage"
        ? cidListeFiltre("Croisé avec", I.filter(x => x.code !== S.ind).map(x => ({ v: x.code, l: x.lib })), "__dsrInd2", S.ind2) : "")
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(
        ids.slice().sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(id => ({ v: id, l: cidProvNom(id) }))), "__dsrProv", S.prov || "*")
    + foncGroupeFiltre("Profondeur", [{ v: "12", l: "12 mois" }, { v: "24", l: "24 mois" }, { v: "36", l: "36 mois" }], "__dsrProf", String(S.prof))
    + '</div>' 
    + '<div class="si-bascule">' + Object.keys(DSR_VUES).map(function (k) {
        return '<button class="si-bt' + (k === S.vue ? " on" : "") + '" onclick="window.__dsrVue=\'' + k + '\';renderMain()">'
          + DSR_VUES[k] + '</button>'; }).join("") + '</div>';

  const legende = bornes.length ? '<div class="fn-lg">'
    + ["cinquième le moins favorable", "deuxième cinquième", "cinquième médian", "quatrième cinquième", "cinquième le plus favorable"]
        .map(function (l, k) { return '<span><i style="background:'
          + ["#B3372F", "#D97B29", "#C9A227", "#7FA83C", "#2E7D32"][def.sens > 0 ? k : 4 - k] + '"></i>' + l + '</span>'; }).join("")
    + '<span><i style="background:#C6C8CB"></i>non renseigné</span></div>' : "";

  let corps = "", sousTitre = "", note = "";

  if (S.vue === "carte") {
    const paths = ids.map(function (id) {
      return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + dsrCoul(vals[id], bornes, def.sens)
        + '" stroke="' + (S.prov === id ? "#181A1D" : "#EDEFF2") + '" stroke-width="' + (S.prov === id ? 3 : 1.4) + '"'
        + ' style="cursor:pointer" onclick="window.__dsrProv=\'' + (S.prov === id ? "*" : id) + '\';renderMain()">'
        + '<title>' + cidProvNom(id) + ' · ' + (vals[id] == null ? "non renseigné" : d1(vals[id]) + uni(def.unite)) + '</title></path>';
    }).join("");
    const lab = ids.map(function (id) {
      const c = CID_CENTROIDES[id]; if (!c) return "";
      const nom = cidProvNom(id).replace(/^(Mayo[- ]Kebbi|Logone|Ennedi)[- ](.)\S*/, "$1-$2.");
      return '<g class="cid-map-lbl" pointer-events="none"><text x="' + c[0] + '" y="' + (c[1] - 5) + '" text-anchor="middle">'
        + nom + '</text><text x="' + c[0] + '" y="' + (c[1] + 10) + '" text-anchor="middle" class="v">'
        + (vals[id] == null ? "ND" : d1(vals[id])) + '</text></g>';
    }).join("");
    corps = '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte">' + paths + lab + '</svg>' + legende;
    sousTitre = def.lib + " · " + cidMois(per) + " · unité : " + def.unite;
    note = "Les classes sont des quintiles de la distribution observée, non des cibles : les vingt-quatre indicateurs n'ont ni la même unité ni la même échelle et aucun seuil commun ne les colorerait tous. "
      + "La lecture est donc relative, une province verte étant mieux placée que les autres et non conforme à une norme. Cliquer une province la retient dans les autres vues.";
  }

  if (S.vue === "matrice") {
    corps = '<div class="si-mx-wrap"><table class="fn-mx si-mx"><thead><tr><th>Province</th>'
      + mois.map(m => '<th class="c" title="' + cidMois(m) + '">' + (m.slice(5) === "01" ? m.slice(2, 4) + "·" : "") + m.slice(5) + '</th>').join("")
      + '<th class="c">Moyenne</th></tr></thead><tbody>'
      + ids.slice().map(function (id) {
          const ser = mois.map(m => dsrValeur(id, S.ind, m));
          const ok = ser.filter(x => x != null);
          return { id: id, ser: ser, moy: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null };
        }).sort(function (a, b) {
          if (a.moy == null) return 1; if (b.moy == null) return -1;
          return def.sens > 0 ? a.moy - b.moy : b.moy - a.moy;
        }).map(function (r) {
          const bm = dsrBornes(S.ind, per);
          return '<tr><td>' + cidProvNom(r.id) + '</td>'
            + r.ser.map(function (v, i) {
                return '<td class="c si-cell" style="background:' + dsrCoul(v, bm, def.sens) + '" title="'
                  + cidProvNom(r.id) + ' · ' + cidMois(mois[i]) + ' · ' + (v == null ? "non renseigné" : d1(v) + uni(def.unite)) + '"></td>';
              }).join("")
            + '<td class="c">' + d1(r.moy) + '</td></tr>';
        }).join("") + '</tbody></table></div>' + legende;
    sousTitre = def.lib + " · " + S.prof + " mois jusqu'à " + cidMois(per);
    note = "Les couleurs viennent des classes du mois affiché et servent de repère commun sur toute la série : une ligne qui verdit progresse par rapport à la position qu'occupaient les provinces ce mois-là. "
      + "Les colonnes grises en fin de série ne sont pas des valeurs basses mais des mois non encore saisis, ce que la carte ne pouvait pas montrer.";
  }

  if (S.vue === "serie") {
    const natMois = mois.map(function (m) {
      const v = ids.map(id => dsrValeur(id, S.ind, m)).filter(x => x != null);
      return v.length ? v.sort((a, b) => a - b)[Math.floor(v.length / 2)] : null;
    });
    const series = [{ lib: "Médiane des provinces", coul: "#1F3864", v: natMois }];
    if (S.prov) series.push({ lib: cidProvNom(S.prov), coul: "#B4913C", v: mois.map(m => dsrValeur(S.prov, S.ind, m)) });
    const mx = Math.max.apply(null, natMois.concat(S.prov ? mois.map(m => dsrValeur(S.prov, S.ind, m)) : []).filter(x => x != null).concat([1]));
    corps = foncSerieSVG(series, mois, Math.ceil(mx * 1.15));
    sousTitre = def.lib + " · " + S.prof + " mois jusqu'à " + cidMois(per)
      + (S.prov ? " · " + cidProvNom(S.prov) : " · retenir une province pour la superposer");
    note = "La série de référence est la médiane des provinces et non un total national : additionner des taux n'aurait pas de sens, et la médiane résiste aux provinces qui ne rapportent pas certains mois. "
      + "Une médiane stable peut recouvrir des mouvements opposés entre provinces, ce que la matrice fait voir.";
  }

  if (S.vue === "nuage") {
    const pts = ids.map(function (id) {
      return { id: id, x: dsrValeur(id, S.ind, per), y: dsrValeur(id, S.ind2, dsrDernierMois(S.ind2)) };
    }).filter(x => x.x != null && x.y != null);
    const W = 860, H = 400, ml = 52, mr = 18, mt = 14, mb = 38, iw = W - ml - mr, ih = H - mt - mb;
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x0 = 0, x1 = Math.max.apply(null, xs.concat([1])) * 1.08;
    const y0 = 0, y1 = Math.max.apply(null, ys.concat([1])) * 1.08;
    const X = v => ml + (v - x0) / (x1 - x0) * iw, Y = v => mt + ih - (v - y0) / (y1 - y0) * ih;
    /* Coefficient de rang : les indicateurs de la DSR comportent des valeurs
       extremes que la correlation lineaire suivrait trop docilement. */
    let rho = null;
    if (pts.length >= 4) {
      const rg = function (v) { const o = v.map((x, i) => i).sort((a, b) => v[a] - v[b]); const r = []; o.forEach((i, k) => { r[i] = k + 1; }); return r; };
      const rx = rg(pts.map(p => p.x)), ry = rg(pts.map(p => p.y));
      const mx = (pts.length + 1) / 2;
      const num = rx.reduce((a, v, i) => a + (v - mx) * (ry[i] - mx), 0);
      const den = Math.sqrt(rx.reduce((a, v) => a + (v - mx) * (v - mx), 0) * ry.reduce((a, v) => a + (v - mx) * (v - mx), 0));
      rho = den ? Math.round(num / den * 1000) / 1000 : null;
    }
    corps = pts.length ? '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">'
      + [0, 0.5, 1].map(function (f) {
          const y = mt + ih - f * ih;
          return '<line x1="' + ml + '" y1="' + y + '" x2="' + (W - mr) + '" y2="' + y + '" stroke="#DEE0E3"/>'
            + '<text x="' + (ml - 6) + '" y="' + (y + 3.5) + '" text-anchor="end" font-size="9.5" fill="#6E7073">'
            + d1(y0 + f * (y1 - y0)) + '</text>'; }).join("")
      + pts.map(function (p) {
          const sel = S.prov === p.id;
          return '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (sel ? 6.5 : 4.5)
            + '" fill="' + (sel ? "#B4913C" : "#1F3864") + '" fill-opacity="' + (sel ? 0.95 : 0.5) + '">'
            + '<title>' + cidProvNom(p.id) + ' · ' + def.lib + ' ' + d1(p.x) + ' · ' + def2.lib + ' ' + d1(p.y) + '</title></circle>'
            + '<text x="' + (X(p.x) + 7).toFixed(1) + '" y="' + (Y(p.y) + 3).toFixed(1) + '" font-size="8.5" fill="#6E7073">'
            + cidProvNom(p.id) + '</text>'; }).join("")
      + [0, 0.5, 1].map(function (f) {
          const v = x0 + f * (x1 - x0);
          return '<text x="' + X(v).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="9.5" fill="#6E7073">'
            + d1(v) + '</text>'; }).join("")
      + '<text x="' + (ml + iw / 2) + '" y="' + (H - 1) + '" text-anchor="middle" font-size="10" fill="#6E7073">' + def.lib + '</text>'
      + '</svg><div class="fn-lg"><span><i style="background:#1F3864"></i>' + pts.length + ' provinces renseignées sur les deux indicateurs</span>'
      + '<span>coefficient de rang ' + (rho == null ? "ND" : d1(rho * 10) / 10) + '</span></div>'
      : '<p>Les deux indicateurs ne sont pas renseignés ensemble sur assez de provinces.</p>';
    sousTitre = def.lib + " en abscisse, " + def2.lib.toLowerCase() + " en ordonnée · " + cidMois(per);
    note = "Le coefficient de rang vaut " + (rho == null ? "ND" : String(rho).replace(".", ",")) + " sur " + pts.length + " provinces. "
      + "Un coefficient ne dit rien d'une cause : deux indicateurs peuvent monter ensemble parce qu'ils dépendent du même contact de soins, ou parce qu'ils sont saisis par le même agent au même moment. "
      + "Sur vingt-trois points, une seule province déplace sensiblement la valeur.";
  }

  if (S.vue === "tableau") {
    const cols = I.filter(x => x.unite === "%").slice(0, 10);
    corps = '<div class="si-mx-wrap"><table class="fn-mx"><thead><tr><th>Province</th>'
      + cols.map(c => '<th class="c">' + c.lib + '</th>').join("") + '</tr></thead><tbody>'
      + ids.slice().sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(function (id) {
          return '<tr' + (S.prov === id ? ' style="background:var(--royal-tint)"' : '') + '><td>' + cidProvNom(id) + '</td>'
            + cols.map(function (c) {
                const p2 = dsrDernierMois(c.code), v = dsrValeur(id, c.code, p2);
                const b2 = dsrBornes(c.code, p2);
                return '<td class="c" style="background:' + (v == null ? "transparent" : dsrCoul(v, b2, c.sens) + "38") + '">'
                  + (v == null ? '<span class="dsr-o">ND</span>' : d1(v)) + '</td>';
              }).join("") + '</tr>';
        }).join("") + '</tbody></table></div>';
    sousTitre = "Dix indicateurs exprimés en pourcentage · dernier mois renseigné de chacun";
    note = "Chaque colonne porte son propre dernier mois renseigné : les indicateurs ne sont pas saisis au même rythme et aligner la table sur un mois unique la viderait. "
      + "Une ligne uniformément pâle désigne une province qui rapporte peu, ce qui est une information sur le rapportage avant d'en être une sur les soins.";
  }

  const anom = (DSRP.anomalies || []).filter(a => a.indicateur === S.ind);

  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">Les vingt-quatre indicateurs du relevé provincial derrière une sélection unique, avec cinq '
    + 'représentations et un croisement entre deux indicateurs. ' + def.lib + ' · ' + cidMois(per)
    + (S.prov ? ' · ' + cidProvNom(S.prov) : '') + '.</div></div>'
    + '<div class="content">'
    + barre
    + '<div class="kpi-grid">'
    + kpi("Médiane des provinces", d1(med), uni(def.unite), def.lib + " · " + cidMois(per), "—", "flat", "", true)
    + kpi("Province retenue", S.prov ? d1(vals[S.prov]) : "—", S.prov ? uni(def.unite) : "",
        S.prov ? cidProvNom(S.prov) : "Cliquer une province sur la carte", "—", "flat",
        S.prov && vals[S.prov] != null ? (dsrCoul(vals[S.prov], bornes, def.sens) === "#2E7D32" ? "green"
          : dsrCoul(vals[S.prov], bornes, def.sens) === "#B3372F" ? "red" : "orange") : "na", true)
    + kpi("Étendue entre provinces", d1(etendue), uni(def.unite), "Écart entre la plus haute et la plus basse", "—", "flat",
        "orange", true)
    + kpi("Provinces non renseignées", ids.length - dispo.length, " /" + ids.length,
        "Sur cet indicateur au mois affiché", "—", "flat", ids.length - dispo.length ? "red" : "green", true)
    + '</div>'
    + card(DSR_VUES[S.vue] + " · " + def.lib, sousTitre, corps, note)
    + (anom.length ? card("Signalements sur cet indicateur", anom.length + " valeur(s) hors bornes, affichée(s) sans correction",
        '<div class="cid-anom-liste">' + anom.slice(0, 10).map(a => '<div>· <strong>' + (a.province || a.unite || "") + '</strong> · '
          + (a.periode || "") + ' : ' + (a.valeur != null ? a.valeur : "") + (a.detail ? ", " + a.detail : "") + '</div>').join("")
        + (anom.length > 10 ? '<div>… et ' + (anom.length - 10) + ' autres.</div>' : "") + '</div>',
        "") : "")
    + '</div>' };
};
