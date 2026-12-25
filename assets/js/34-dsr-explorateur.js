"use strict";
/* DSR : explorateur des indicateurs du releve provincial (dsr_prov.json),
   cinq representations d'une meme selection. Fonctions de lecture et de
   couleur communes dans 25-dsr-cadre.js. */
const DSR_VUES = { carte: "Carte", matrice: "Matrice", serie: "Séries", nuage: "Croisement", tableau: "Tableau" };

function dsrIndicateurs() {
  if (!DSRP) return [];
  return Object.keys(DSRP.indicateurs).map(c => ({
    code: c, lib: DSRP.indicateurs[c].libelle, unite: dsrUnite(DSRP.indicateurs[c].unite), sens: DSR_SENS[c] || 1
  }));
}
function dsrSel() {
  const I = dsrIndicateurs();
  const ind = I.some(x => x.code === window.__dsrInd) ? window.__dsrInd : "acc_qualifie";
  const ind2 = I.some(x => x.code === window.__dsrInd2 && x.code !== ind) ? window.__dsrInd2 : (ind === "cpn4" ? "cpn1" : "cpn4");
  const vue = DSR_VUES[window.__dsrVue] ? window.__dsrVue : "carte";
  const prov = PROV_CANON[window.__dsrProv] ? window.__dsrProv : null;
  const prof = [12, 24, 36].includes(Number(window.__dsrProf)) ? Number(window.__dsrProf) : 24;
  return { ind, ind2, vue, prov, prof, indicateurs: I };
}
/* Dernier mois, a la periode choisie ou avant, ou l'indicateur porte au
   moins une valeur provinciale. */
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
/* Coefficient de correlation de rang de Spearman, rangs moyens en cas
   d'egalite. */
function dsrSpearman(xs, ys) {
  const rangs = v => {
    const o = v.map((x, i) => i).sort((a, b) => v[a] - v[b]), r = new Array(v.length);
    for (let k = 0; k < o.length;) {
      let f = k; while (f + 1 < o.length && v[o[f + 1]] === v[o[k]]) f++;
      for (let j = k; j <= f; j++) r[o[j]] = (k + f) / 2 + 1;
      k = f + 1;
    }
    return r;
  };
  const n = xs.length; if (n < 4) return null;
  const rx = rangs(xs), ry = rangs(ys), m = (n + 1) / 2;
  const num = rx.reduce((a, v, i) => a + (v - m) * (ry[i] - m), 0);
  const den = Math.sqrt(rx.reduce((a, v) => a + (v - m) * (v - m), 0) * ry.reduce((a, v) => a + (v - m) * (v - m), 0));
  return den ? num / den : null;
}

VIEWS["dsr-explo"] = function () {
  const crumbs = ["Santé reproductive", "Explorateur des indicateurs"];
  const et = dsrEntete("Santé de la reproduction · DSR", "Explorateur des indicateurs");
  if (!DSRP) return { crumbs, html: et + '<div class="ph-sub">Relevé provincial en cours de chargement.</div></div>' };

  const S = dsrSel(), I = S.indicateurs;
  const def = I.find(x => x.code === S.ind), def2 = I.find(x => x.code === S.ind2);
  const per = dsrDernierMois(S.ind);
  const mois = dsrFenetre(per, S.prof);
  const ids = Object.keys(PROV_CANON);
  const u = def.unite;
  const fmt = v => dsrFmt(v, u), fmtT = v => dsrFmtTexte(v, u);

  const vals = {}; ids.forEach(id => { vals[id] = dsrValeur(id, S.ind, per); });
  const dispo = ids.filter(id => vals[id] != null);
  const bornes = dsrBornes(dispo.map(id => vals[id]), u);
  const nom = v => dsrNomRelatif(S.ind, u, bornes, v);
  const med = dsrMediane(dispo.map(id => vals[id]));
  const etendue = dispo.length ? Math.max(...dispo.map(id => vals[id])) - Math.min(...dispo.map(id => vals[id])) : null;
  const nHB = dispo.filter(id => dsrHorsBornes(vals[id], u)).length;

  const barre = '<div class="fn-f dsrv-explo-f">'
    + cidListeFiltre("Indicateur", I.map(x => ({ v: x.code, l: x.lib })), "__dsrInd", S.ind)
    + (S.vue === "nuage" ? cidListeFiltre("Croisé avec", I.filter(x => x.code !== S.ind).map(x => ({ v: x.code, l: x.lib })), "__dsrInd2", S.ind2) : "")
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(
        ids.slice().sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(id => ({ v: id, l: cidProvNom(id) }))), "__dsrProv", S.prov || "*")
    + foncGroupeFiltre("Profondeur", [{ v: "12", l: "12 mois" }, { v: "24", l: "24 mois" }, { v: "36", l: "36 mois" }], "__dsrProf", String(S.prof))
    + '</div><div class="si-bascule" role="group" aria-label="Représentation">' + Object.keys(DSR_VUES).map(k =>
        `<button class="si-bt${k === S.vue ? " on" : ""}" aria-pressed="${k === S.vue}" onclick="window.__dsrVue='${k}';renderMain()">${DSR_VUES[k]}</button>`).join("") + '</div>';

  const legende = dsrLegendeRelative(S.ind, u);
  let corps = "", sousTitre = "", note = "";

  if (S.vue === "carte") {
    const paths = ids.map(id => `<path d="${PROVINCE_PATHS[id].d}" fill="${PAL[nom(vals[id])]}" stroke="${S.prov === id ? PAL.encre : PAL.fond}" stroke-width="${S.prov === id ? 3 : 1.4}"
        onclick="window.__dsrProv='${S.prov === id ? "*" : id}';renderMain()"><title>${cidProvNom(id)} · ${vals[id] == null ? "non renseigné" : fmtT(vals[id])}</title></path>`).join("");
    const lab = ids.map(id => {
      const c = CID_CENTROIDES[id]; if (!c) return "";
      return `<g class="cid-map-lbl" pointer-events="none"><text x="${c[0]}" y="${c[1] - 5}" text-anchor="middle">${cidProvCourt(id)}</text>
        <text x="${c[0]}" y="${c[1] + 10}" text-anchor="middle" class="v">${vals[id] == null ? "ND" : cidNb(vals[id], dsrDec(u))}</text></g>`;
    }).join("");
    corps = `<svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte dsrv-carte" role="img" aria-label="${def.lib} par province, ${cidMois(per)}">${paths}${lab}</svg>` + legende;
    sousTitre = def.lib + " · " + cidMois(per) + " · unité : " + u;
    note = "Cliquer une province la retient dans les autres vues ; la liste Province fait de même au clavier.";
  }

  if (S.vue === "matrice") {
    const lignes = ids.map(id => {
      const ser = mois.map(m => dsrValeur(id, S.ind, m));
      const ok = ser.filter(x => x != null);
      return { id, ser, moy: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null };
    }).sort((a, b) => {
      if (a.moy == null) return 1; if (b.moy == null) return -1;
      return def.sens > 0 ? a.moy - b.moy : b.moy - a.moy;
    });
    corps = '<div class="si-mx-wrap"><table class="fn-mx si-mx"><thead><tr><th scope="col">Province</th>'
      + mois.map(m => `<th scope="col" class="c${m.slice(5) === "01" ? " dsrv-mx-jan" : ""}" title="${cidMois(m)}">${m.slice(5) === "01" ? m.slice(0, 4) : CID_MOIS_C[Number(m.slice(5)) - 1].charAt(0)}</th>`).join("")
      + '<th scope="col" class="c">Moyenne</th></tr></thead><tbody>'
      + lignes.map(r => `<tr${S.prov === r.id ? ' class="dsrv-sel"' : ""}><td>${cidProvNom(r.id)}</td>`
          + r.ser.map((v, i) => `<td class="c si-cell${mois[i].slice(5) === "01" ? " dsrv-mx-jan" : ""}" style="background:${dsrVar(nom(v))}" title="${cidProvNom(r.id)} · ${cidMois(mois[i])} · ${v == null ? "non renseigné" : fmtT(v)}"></td>`).join("")
          + `<td class="c">${fmt(r.moy)}</td></tr>`).join("") + '</tbody></table></div>' + legende;
    sousTitre = def.lib + " · " + S.prof + " mois jusqu'à " + cidMois(per) + " · initiale du mois en tête de colonne, année au mois de janvier";
    note = "Couleurs calculées sur les classes du mois affiché ; moyenne simple des mois renseignés de chaque province. Les cases grises en fin de série sont des mois non encore saisis.";
  }

  if (S.vue === "serie") {
    const natMois = mois.map(m => dsrMediane(ids.map(id => dsrValeur(id, S.ind, m))));
    const series = [{ lib: "Médiane non pondérée des provinces", coul: PAL.serie1, v: natMois }];
    const provSer = S.prov ? mois.map(m => dsrValeur(S.prov, S.ind, m)) : [];
    if (S.prov) series.push({ lib: cidProvNom(S.prov), coul: PAL.serie2, v: provSer });
    const mx = Math.max(1, ...natMois.concat(provSer).filter(x => x != null));
    corps = foncSerieSVG(series, mois, Math.ceil(mx * 1.15));
    sousTitre = def.lib + " · " + S.prof + " mois jusqu'à " + cidMois(per) + (S.prov ? " · " + cidProvNom(S.prov) : " · retenir une province pour la superposer");
    note = "La série de référence est la médiane des provinces : les relevés ne donnent pas les dénominateurs, aucun total national pondéré n'est calculable.";
  }

  if (S.vue === "nuage") {
    const per2 = dsrDernierMois(S.ind2);
    const pts = ids.map(id => ({ id, x: dsrValeur(id, S.ind, per), y: dsrValeur(id, S.ind2, per2) })).filter(p => p.x != null && p.y != null);
    const W = 860, H = 420, ml = 58, mr = 18, mt = 26, mb = 44, iw = W - ml - mr, ih = H - mt - mb;
    const ex = cidGraduations(Math.min(0, ...pts.map(p => p.x)), Math.max(1, ...pts.map(p => p.x))),
      ey = cidGraduations(Math.min(0, ...pts.map(p => p.y)), Math.max(1, ...pts.map(p => p.y)));
    const X = v => ml + (v - ex.min) / (ex.max - ex.min) * iw, Y = v => mt + ih - (v - ey.min) / (ey.max - ey.min) * ih;
    const rho = dsrSpearman(pts.map(p => p.x), pts.map(p => p.y));
    const grad = ey.ticks.map(t => `<line x1="${ml}" y1="${Y(t).toFixed(1)}" x2="${W - mr}" y2="${Y(t).toFixed(1)}" stroke="${PAL.traitLeger}"/>
      <text x="${ml - 6}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${PAL.discret}">${pevNb(t, ey.dec)}</text>`).join("")
      + ex.ticks.map(t => `<text x="${X(t).toFixed(1)}" y="${mt + ih + 16}" text-anchor="middle" font-size="11" fill="${PAL.discret}">${pevNb(t, ex.dec)}</text>`).join("");
    const etq = pevEtiqueteur({ x0: ml, x1: W - 4, y0: mt, y1: mt + ih }, 6.6, 14);
    pts.forEach(p => etq.eviter(X(p.x), Y(p.y), S.prov === p.id ? 6.5 : 4.5));
    corps = pts.length ? `<svg viewBox="0 0 ${W} ${H}" class="dsrv-svg" role="img" aria-label="${def.lib} et ${def2.lib} par province">`
      + grad
      + pts.map(p => {
          const sel = S.prov === p.id, cx = X(p.x), cy = Y(p.y), nomP = cidProvNom(p.id);
          const pos = etq.placer(cx, cy, sel ? 6.5 : 4.5, nomP);
          return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${sel ? 6.5 : 4.5}" fill="${sel ? PAL.serie2 : PAL.accent}" fill-opacity="${sel ? 0.95 : 0.5}">
            <title>${nomP} · ${def.lib} ${fmtT(p.x)} · ${def2.lib} ${dsrFmtTexte(p.y, def2.unite)}</title></circle>`
            + (pos ? `<text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="${pos.anc}" font-size="11" fill="${PAL.texte}">${nomP}</text>` : "");
        }).join("")
      + `<text x="${ml}" y="14" font-size="11" font-weight="600" fill="${PAL.texte}">${def2.lib} (${def2.unite || "ND"})</text>`
      + `<text x="${ml + iw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="${PAL.texte}">${def.lib} (${u || "ND"})</text></svg>`
      + `<div class="fn-lg"><span>${dsrPastille("accent")}${pts.length} provinces renseignées sur les deux indicateurs</span><span>coefficient de rang ${rho == null ? "ND" : pevNb(rho, 2)}</span><span>nom de province affiché quand la place le permet, sinon au survol</span></div>`
      : '<p>Les deux indicateurs ne sont pas renseignés ensemble sur assez de provinces.</p>';
    sousTitre = def.lib + " (" + cidMois(per) + ") en abscisse, " + def2.lib.toLowerCase() + " (" + cidMois(per2) + ") en ordonnée";
    note = `Coefficient de rang de Spearman : ${rho == null ? "ND" : pevNb(rho, 2)} sur ${pts.length} provinces. Un coefficient ne dit rien d'une cause.`;
  }

  if (S.vue === "tableau") {
    const cols = I.filter(x => x.unite === "%").slice(0, 10).map(c => ({ c, p: dsrDernierMois(c.code) }));
    corps = '<div class="si-mx-wrap"><table class="fn-mx"><thead><tr><th scope="col">Province</th>'
      + cols.map(({ c, p }) => `<th scope="col" class="c" title="${cidMois(p)}">${c.lib}</th>`).join("") + '</tr></thead><tbody>'
      + ids.slice().sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(id => `<tr${S.prov === id ? ' class="dsrv-sel"' : ""}><td>${cidProvNom(id)}</td>`
          + cols.map(({ c, p }) => { const v = dsrValeur(id, c.code, p); return `<td class="c">${v == null ? '<span class="dsrv-nd">ND</span>' : cidPct(v, 1)}</td>`; }).join("")
          + '</tr>').join("") + '</tbody></table></div>';
    sousTitre = "Indicateurs exprimés en pourcentage · dernier mois renseigné de chacun, indiqué au survol de l'en-tête";
    note = "Chaque colonne porte son propre dernier mois renseigné : les indicateurs ne sont pas saisis au même rythme.";
  }

  /* Signalements du releve, completes des valeurs negatives que la liste
     source omet. */
  const anom = (DSRP.anomalies || []).filter(a => a.indicateur === S.ind);
  ids.forEach(id => {
    const s = (DSRP.provinces[PROV_CANON[id]] || {})[S.ind] || {};
    Object.keys(s).forEach(p => {
      if (s[p] == null || s[p] >= 0 || p > DSRP.meta.mois_max) return;
      if (!anom.some(a => a.province === PROV_CANON[id] && a.periode === p))
        anom.push({ type: "valeur_negative", indicateur: S.ind, province: PROV_CANON[id], periode: p, valeur: s[p], ajout: true });
    });
  });
  anom.sort((a, b) => a.periode < b.periode ? 1 : -1);
  const nAjout = anom.filter(a => a.ajout).length;
  const typeLib = { superieur_100: "au-dessus de 100 %", valeur_negative: "valeur négative" };

  return { crumbs, html: et
    + `<div class="ph-sub">Les ${I.length} indicateurs du relevé provincial derrière une sélection unique. ${def.lib} · ${cidMois(per)}${S.prov ? " · " + cidProvNom(S.prov) : ""}.</div></div>`
    + '<div class="content">' + barre
    + '<div class="kpi-grid">'
    + dsrKpi("Médiane des provinces", med, u, "Non pondérée, " + dispo.length + " provinces · " + cidMois(per))
    + (S.prov ? dsrKpi("Province retenue", vals[S.prov], u, cidProvNom(S.prov))
        : kpi("Province retenue", '<span class="pev-kpi-txt">Aucune</span>', "", "Cliquer une province sur la carte ou la choisir dans la liste", "", "flat", "na"))
    + dsrKpi("Étendue entre provinces", etendue, u === "%" ? "points" : u, "Écart entre la plus haute et la plus basse" + (nHB ? ", valeurs hors bornes comprises" : ""))
    + kpi("Provinces non renseignées", ids.length - dispo.length, "/ " + ids.length, "Sur cet indicateur au mois affiché", "", "flat", "na")
    + '</div>'
    + card(DSR_VUES[S.vue] + " · " + def.lib, sousTitre, corps + (note ? `<div class="dsrv-note">${note}</div>` : ""), "")
    + (anom.length ? card("Signalements sur cet indicateur", anom.length + " valeur" + (anom.length > 1 ? "s" : "") + " signalée" + (anom.length > 1 ? "s" : "") + " dans le relevé, affichée" + (anom.length > 1 ? "s" : "") + " sans correction",
        '<ul class="dsrv-anom">' + anom.slice(0, 10).map(a => `<li><strong>${a.province ? cidNomProvince(a.province) : "Province non précisée"}</strong> · ${cidMois(a.periode)} : ${fmt(a.valeur)}, ${typeLib[a.type] || "type de signalement non décrit"}</li>`).join("")
        + (anom.length > 10 ? `<li>et ${anom.length - 10} autre${anom.length - 10 > 1 ? "s" : ""}.</li>` : "") + '</ul>'
        + (nAjout ? `<div class="dsrv-note">Dont ${nAjout} valeur${nAjout > 1 ? "s" : ""} négative${nAjout > 1 ? "s" : ""} absente${nAjout > 1 ? "s" : ""} de la liste de signalements du relevé, relevée${nAjout > 1 ? "s" : ""} dans les séries.</div>` : ""), "") : "")
    + '</div>' };
};
