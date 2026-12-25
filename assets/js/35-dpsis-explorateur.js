"use strict";
/* ==============================================================
   DPSIS · EXPLORATEUR DU RAPPORTAGE
   Une selection (systeme, mesure, province, profondeur), cinq
   representations des memes donnees.
============================================================== */
const SI_MES = {
  comp: { lib: "Complétude", cle: "compRMA", det: "Part des rapports attendus qui sont parvenus" },
  promp: { lib: "Promptitude", cle: "prompRMA", det: "Part des rapports attendus parvenus dans le délai" },
  ecart: { lib: "Écart complétude moins promptitude", cle: null, det: "Rapports parvenus hors délai, en points de pourcentage" }
};
const SI_VUES = { carte: "Carte", matrice: "Matrice", serie: "Séries", nuage: "Nuage", tableau: "Tableau croisé" };
/* Systemes dont le releve porte les rapports saisis et attendus par province. */
const SI_COMPTES = { rma_cs: "cs", rma_hdhp: "hdhp" };

function siSystemes() {
  if (!DPSISQ) return [];
  /* Seuls les systemes portant au moins une valeur nationale sont proposes. */
  return DPSISQ.systemes.filter(s => Object.keys(DPSISQ.valeurs).some(p => {
    const u = DPSISQ.valeurs[p]["National"];
    return u && u[s.code] && u[s.code].comp != null;
  }));
}
function siSel() {
  const S = siSystemes();
  const sys = S.some(s => s.code === window.__siSys) ? window.__siSys : "rma_global";
  const mes = SI_MES[window.__siMes] ? window.__siMes : "comp";
  const vue = SI_VUES[window.__siVue] ? window.__siVue : "carte";
  const prov = PROV_CANON[window.__siProv] ? window.__siProv : null;
  const prof = [12, 24, 36].indexOf(Number(window.__siProf)) >= 0 ? Number(window.__siProf) : 24;
  return { sys, mes, vue, prov, prof, systemes: S };
}
function siPer() {
  const der = DPSISQ.meta.derniere_periode_couverte;
  const p = cidPerCourante();
  return (state.periodMode !== "month" || p < DPSISQ.meta.debut || p > der) ? der : p;
}
function siVal(unite, sys, mes, per) {
  const u = (DPSISQ.valeurs[per] || {})[unite];
  if (!u || !u[sys]) return null;
  const c = u[sys].comp, p = u[sys].promp;
  if (mes === "comp") return c == null ? null : c;
  if (mes === "promp") return p == null ? null : p;
  return c == null || p == null ? null : c - p;
}
/* Taux sur plusieurs mois : rapport des sommes de rapports quand le releve
   les porte, sinon moyenne non ponderee des taux mensuels. */
function siTauxPeriode(unite, sys, mes, mois) {
  const pref = SI_COMPTES[sys];
  if (pref && mes !== "ecart") {
    let n = 0, d = 0, vu = false;
    mois.forEach(m => {
      const v = (DPSISQ.volumes[m] || {})[unite];
      const num = v ? v[pref + (mes === "comp" ? "_saisis" : "_delai")] : null, den = v ? v[pref + "_attendus"] : null;
      if (num != null && den) { n += num; d += den; vu = true; }
    });
    return { v: vu && d ? n / d * 100 : null, pondere: true };
  }
  const ok = mois.map(m => siVal(unite, sys, mes, m)).filter(x => x != null);
  return { v: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null, pondere: false };
}
function siFenetre(n) {
  const out = []; let p = siPer();
  for (let i = 0; i < n; i++) { out.unshift(p); p = cidPrec(p); }
  return out;
}
/* Statut d'une valeur : referentiel des seuils pour les taux ; l'ecart
   n'a pas de seuil source et reste neutre, un ecart negatif est hors bornes. */
function siStatut(v, mes) {
  if (v == null) return "na";
  if (mes === "ecart") return v < 0 ? "hb" : "na";
  return cidStatut(SI_MES[mes].cle, v);
}
function siCoul(v, mes) {
  if (mes === "ecart" && v != null && v >= 0) {
    const R = [PAL.accentPale, PAL.serie4, PAL.accentClair, PAL.accentMoyen, PAL.accent];
    return R[v <= 3 ? 0 : v <= 8 ? 1 : v <= 15 ? 2 : v <= 25 ? 3 : 4];
  }
  return cidCouleur(siStatut(v, mes));
}
function siLegende(mes) {
  if (mes !== "ecart") return tvLegendeStatut(SI_MES[mes].cle);
  const R = [PAL.accentPale, PAL.serie4, PAL.accentClair, PAL.accentMoyen, PAL.accent];
  const it = [["3 points ou moins", R[0]], ["3 à 8", R[1]], ["8 à 15", R[2]], ["15 à 25", R[3]], ["plus de 25", R[4]],
    ["négatif : promptitude supérieure à la complétude", cidCouleur("hb")], ["ND", PAL.nd]];
  return '<div class="fn-lg">' + it.map(x => '<span><i style="background:' + x[1] + '"></i>' + x[0] + '</span>').join("") + '</div>';
}
/* Ecart en points, accorde ("pt" jusqu'a 2, "pts" au-dela). */
function siPts(v) { return v == null ? "ND" : cidNb(v, 1) + "\u00a0pt" + (Math.abs(v) >= 2 ? "s" : ""); }
function siFmt(v, mes) { return v == null ? "ND" : mes === "ecart" ? siPts(v) : cidPctTexte(v, 1); }

VIEWS["dpsis-explo"] = function () {
  const crumbs = ["Système d'Information", "Explorateur du rapportage"];
  const et = '<div class="ph"><div class="ph-tag">Rapportage de routine · DPSIS</div>'
    + '<div class="ph-title">Explorateur du rapportage</div>';
  if (!DPSISQ) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé DPSIS en cours de chargement.</div></div>' };

  const S = siSel(), per = siPer(), M = SI_MES[S.mes];
  const sysDef = S.systemes.filter(x => x.code === S.sys)[0] || {};
  const ids = Object.keys(PROV_CANON);
  const mois = siFenetre(S.prof);
  const cible = M.cle ? cidCible(M.cle) : null;

  const vals = {};
  ids.forEach(id => { vals[id] = siVal(PROV_CANON[id], S.sys, S.mes, per); });
  const nat = siVal("National", S.sys, S.mes, per);
  const dispo = ids.filter(id => vals[id] != null);
  const atteint = M.cle ? dispo.filter(id => siStatut(vals[id], S.mes) === "green").length : dispo.filter(id => vals[id] >= 0 && vals[id] <= 8).length;
  const etendue = dispo.length ? Math.max.apply(null, dispo.map(id => vals[id])) - Math.min.apply(null, dispo.map(id => vals[id])) : null;

  const barre = '<div class="fn-f">'
    + cidListeFiltre("Système de rapportage", S.systemes.map(s => ({ v: s.code, l: s.libelle })), "__siSys", S.sys)
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(ids.slice().sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(id => ({ v: id, l: cidProvNom(id) }))), "__siProv", S.prov || "*")
    + '</div><div class="fn-f">'
    + foncGroupeFiltre("Mesure", Object.keys(SI_MES).map(k => ({ v: k, l: SI_MES[k].lib })), "__siMes", S.mes)
    + foncGroupeFiltre("Profondeur", [{ v: "12", l: "12 mois" }, { v: "24", l: "24 mois" }, { v: "36", l: "36 mois" }], "__siProf", String(S.prof))
    + '</div>'
    + '<div class="si-bascule">' + Object.keys(SI_VUES).map(k =>
        '<button type="button" class="si-bt' + (k === S.vue ? " on" : "") + '" aria-pressed="' + (k === S.vue) + '" onclick="window.__siVue=\'' + k + '\';renderMain()">'
          + SI_VUES[k] + '</button>').join("") + '</div>';

  let corps = "", sousTitre = "", note = "";

  if (S.vue === "carte") {
    const paths = ids.map(id => '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + siCoul(vals[id], S.mes) + '" stroke="' + PAL.surface + '" stroke-width="1.4"'
        + ' class="tv-cliquable" onclick="window.__siProv=\'' + id + '\';window.__siVue=\'serie\';renderMain()">'
        + '<title>' + cidEsc(cidProvNom(id) + ' · ' + siFmt(vals[id], S.mes)) + '</title></path>').join("");
    const lab = ids.map(id => {
      const c = CID_CENTROIDES[id]; if (!c) return "";
      return '<g class="cid-map-lbl" pointer-events="none"><text x="' + c[0] + '" y="' + (c[1] - 5) + '" text-anchor="middle">'
        + cidEsc(cidProvCourt(id)) + '</text><text x="' + c[0] + '" y="' + (c[1] + 10) + '" text-anchor="middle" class="v">'
        + cidNb(vals[id], 1) + '</text></g>';
    }).join("");
    corps = '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte" role="img" aria-label="Carte du rapportage par province">' + paths + lab + '</svg>' + siLegende(S.mes);
    sousTitre = cidMois(per) + " · " + cidEsc(sysDef.libelle);
    note = "Cliquer une province ouvre sa série mensuelle sur la même sélection.";
  }

  if (S.vue === "matrice") {
    const lignes = ids.map(id => ({ id, ser: mois.map(m => siVal(PROV_CANON[id], S.sys, S.mes, m)), per: siTauxPeriode(PROV_CANON[id], S.sys, S.mes, mois) }))
      .sort((a, b) => (a.per.v == null) - (b.per.v == null) || (S.mes === "ecart" ? b.per.v - a.per.v : a.per.v - b.per.v));
    const pondere = lignes.some(l => l.per.pondere);
    corps = '<div class="si-mx-wrap"><table class="fn-mx si-mx"><thead><tr><th>Province</th>'
      + mois.map(m => '<th class="c" title="' + cidMois(m) + '">' + (m.slice(5) === "01" ? m.slice(2, 4) + "·" : "") + m.slice(5) + '</th>').join("")
      + '<th class="c">' + (pondere ? "Sur la période" : "Moyenne") + '</th></tr></thead><tbody>'
      + lignes.map(l => '<tr><td>' + cidProvNom(l.id) + '</td>'
          + l.ser.map((v, i) => '<td class="c si-cell" style="background:' + siCoul(v, S.mes) + '" title="'
              + cidEsc(cidProvNom(l.id) + ' · ' + cidMois(mois[i]) + ' · ' + siFmt(v, S.mes)) + '"></td>').join("")
          + '<td class="c">' + (l.per.v == null ? "ND" : cidNb(l.per.v, 1)) + '</td></tr>').join("")
      + '</tbody></table></div>' + siLegende(S.mes);
    sousTitre = S.prof + " mois jusqu'à " + cidMois(per) + " · " + cidEsc(sysDef.libelle) + " · dernière colonne : "
      + (pondere ? "rapports saisis sur rapports attendus cumulés sur la période" : "moyenne non pondérée des taux mensuels, le relevé ne portant pas les comptes de ce système");
  }

  if (S.vue === "serie") {
    const series = [{ lib: "National", coul: PAL.serie1, v: mois.map(m => siVal("National", S.sys, S.mes, m)) }];
    if (S.prov) series.push({ lib: cidProvNom(S.prov), coul: PAL.serie2, v: mois.map(m => siVal(PROV_CANON[S.prov], S.sys, S.mes, m)) });
    if (cible != null) series.push({ lib: (S.mes === "comp" ? "Seuil vert " : "Cible ") + cidPctTexte(cible, 0), coul: PAL.serie3, v: mois.map(() => cible) });
    corps = foncSerieSVG(series, mois, S.mes === "ecart" ? 40 : 100);
    sousTitre = S.prof + " mois jusqu'à " + cidMois(per) + " · " + cidEsc(sysDef.libelle)
      + (S.prov ? " · " + cidProvNom(S.prov) : " · choisir une province pour la superposer");
  }

  if (S.vue === "nuage") {
    /* Completude en abscisse, promptitude en ordonnee ; diagonale : tout arrive a temps. */
    const pts = ids.map(id => ({ id, c: siVal(PROV_CANON[id], S.sys, "comp", per), p: siVal(PROV_CANON[id], S.sys, "promp", per) }))
      .filter(x => x.c != null && x.p != null);
    const cC = cidCible("compRMA"), cP = cidCible("prompRMA");
    const ech = cidGraduations(0, Math.max(100, ...pts.map(x => Math.max(x.c, x.p))), 5), vmax = ech.max;
    const W = 860, H = 380, ml = 44, mr = 16, mt = 14, mb = 34, iw = W - ml - mr, ih = H - mt - mb;
    const X = v => ml + v / vmax * iw, Y = v => mt + ih - v / vmax * ih;
    const aux = x => x.c >= cC && x.p >= cP && x.c <= 100 && x.p <= 100;
    corps = pts.length ? '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tv-svg" role="img" aria-label="Complétude et promptitude par province">'
      + ech.ticks.map(g => '<line x1="' + ml + '" y1="' + Y(g) + '" x2="' + (W - mr) + '" y2="' + Y(g) + '" stroke="' + PAL.traitLeger + '"/>'
          + '<text x="' + (ml - 6) + '" y="' + (Y(g) + 4) + '" text-anchor="end" font-size="12" fill="' + PAL.discret + '">' + cidNb(g) + '</text>'
          + '<text x="' + X(g) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" fill="' + PAL.discret + '">' + cidNb(g) + '</text>').join("")
      + '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(vmax) + '" y2="' + Y(vmax) + '" stroke="' + PAL.nd + '" stroke-dasharray="4 3"/>'
      + '<line x1="' + X(cC) + '" y1="' + mt + '" x2="' + X(cC) + '" y2="' + (mt + ih) + '" stroke="' + PAL.critique + '" stroke-dasharray="3 3"/>'
      + '<line x1="' + ml + '" y1="' + Y(cP) + '" x2="' + (W - mr) + '" y2="' + Y(cP) + '" stroke="' + PAL.critique + '" stroke-dasharray="3 3"/>'
      + pts.map(x => {
          const sel = S.prov === x.id, ok = aux(x), hb = x.c > 100 || x.p > 100 || x.p > x.c;
          const gauche = x.c > vmax * 0.78;
          const nom = (!ok || sel)
            ? '<text x="' + (X(x.c) + (gauche ? -7 : 7)).toFixed(1) + '" y="' + (Y(x.p) + 3).toFixed(1)
              + '" text-anchor="' + (gauche ? "end" : "start") + '" font-size="11.5" fill="' + PAL.texte + '">' + cidEsc(cidProvCourt(x.id)) + '</text>' : "";
          return '<circle cx="' + X(x.c).toFixed(1) + '" cy="' + Y(x.p).toFixed(1) + '" r="' + (sel ? 6.5 : 4.5)
            + '" fill="' + (sel ? PAL.encre : hb ? cidCouleur("hb") : ok ? PAL.ok : PAL.accent) + '" fill-opacity="' + (sel ? 0.95 : 0.7) + '">'
            + '<title>' + cidEsc(cidProvNom(x.id) + ' · complétude ' + cidPctTexte(x.c, 1) + ' · promptitude ' + cidPctTexte(x.p, 1)) + '</title></circle>' + nom;
        }).join("")
      + '</svg><div class="fn-lg"><span><i style="background:' + PAL.ok + '"></i>'
      + pts.filter(aux).length + ' provinces au seuil vert de complétude et à la cible de promptitude, nommées au survol</span>'
      + '<span><i style="background:' + PAL.accent + '"></i>autres provinces</span>'
      + '<span><i style="background:' + cidCouleur("hb") + '"></i>hors bornes : taux au-delà de cent pour cent ou promptitude supérieure à la complétude</span>'
      + '<span><i style="background:' + PAL.nd + '"></i>diagonale : tout ce qui arrive arrive à temps</span>'
      + '<span><i style="background:' + PAL.critique + '"></i>seuil vert de complétude ' + cidPctTexte(cC, 0) + ', cible de promptitude ' + cidPctTexte(cP, 0) + '</span></div>'
      : '<p class="cid-res-note">Ce système ne porte pas les deux mesures : le nuage demande la complétude et la promptitude.</p>';
    sousTitre = "Complétude en abscisse, promptitude en ordonnée · " + cidMois(per) + " · " + cidEsc(sysDef.libelle);
  }

  if (S.vue === "tableau") {
    const cols = S.systemes;
    corps = '<div class="si-mx-wrap"><table class="fn-mx"><thead><tr><th>Province</th>'
      + cols.map(c => '<th class="c" title="' + cidEsc(c.perimetre) + '">' + cidEsc(c.libelle) + '</th>').join("")
      + '</tr></thead><tbody>'
      + ids.slice().sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b))).map(id => '<tr><td>' + cidProvNom(id) + '</td>'
          + cols.map(c => {
              const v = siVal(PROV_CANON[id], c.code, S.mes, per);
              return '<td class="c" style="background:' + (v == null ? "transparent" : cidCouleur(siStatut(v, S.mes), true)) + '">'
                + (v == null ? '<span class="dsr-o">ND</span>' : cidNb(v, 1)) + '</td>';
            }).join("") + '</tr>').join("")
      + '<tr><td><strong>National</strong></td>'
      + cols.map(c => '<td class="c"><strong>' + cidNb(siVal("National", c.code, S.mes, per), 1) + '</strong></td>').join("")
      + '</tr></tbody></table></div>';
    sousTitre = cidMois(per) + " · " + M.lib.toLowerCase() + " de chaque système";
  }

  /* Comparaison des systemes au mois retenu. */
  const tblSys = '<table class="dt"><thead><tr><th>Système</th><th>Périmètre</th>'
    + '<th class="tv-num">Complétude</th><th class="tv-num">Promptitude</th>'
    + '<th class="tv-num">Écart</th><th class="tv-num">Provinces sous le seuil vert</th></tr></thead><tbody>'
    + S.systemes.map(s => {
        const c = siVal("National", s.code, "comp", per), p = siVal("National", s.code, "promp", per);
        const v = ids.map(id => siVal(PROV_CANON[id], s.code, "comp", per)).filter(x => x != null);
        const sous = v.filter(x => CID_NIV_DE_STATUT[cidStatut("compRMA", x)]).length;
        const st = cidStatut("compRMA", c);
        return '<tr' + (s.code === S.sys ? ' class="tv-sel"' : '') + '>'
          + '<td class="l"><strong>' + cidEsc(s.libelle) + '</strong></td><td>' + cidEsc(s.perimetre) + '</td>'
          + '<td class="num">' + (c == null ? '<span class="dsr-o">ND</span>' : '<span class="pill ' + cidClasse(st) + '">' + cidPct(c, 1) + '</span>') + '</td>'
          + '<td class="num">' + cidPct(p, 1) + '</td>'
          + '<td class="num">' + (c == null || p == null ? '<span class="dsr-o">ND</span>' : siPts(c - p)) + '</td>'
          + '<td class="num">' + (v.length ? sous + ' sur ' + v.length : "ND") + (ids.length - v.length ? '<div class="dsr-o">' + (ids.length - v.length) + ' non renseignées</div>' : "") + '</td></tr>';
      }).join("") + '</tbody></table>';

  const stNat = siStatut(nat, S.mes);
  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">' + cidEsc(sysDef.libelle) + ' · ' + M.lib.toLowerCase() + ' · ' + cidMois(per) + '. ' + M.det + '.</div></div>'
    + '<div class="content">'
    + barre
    + '<div class="kpi-grid">'
    + kpi("Valeur nationale", nat == null ? null : cidNb(nat, 1), S.mes === "ecart" ? (nat != null && Math.abs(nat) >= 2 ? "pts" : "pt") : "%", cidEsc(sysDef.libelle) + " · " + cidMois(per), "", "flat", cidClasse(stNat))
    + kpi(M.cle ? (S.mes === "comp" ? "Provinces au seuil vert" : "Provinces à la cible") : "Provinces à huit points d'écart ou moins", atteint, "sur " + dispo.length,
        M.cle ? (S.mes === "comp" ? "Seuil vert " : "Cible ") + cidPctTexte(cible, 0) : "Rapports presque tous parvenus dans le délai", "", "flat", "")
    + kpi("Étendue entre provinces", etendue == null ? null : cidNb(etendue, 1), etendue != null && etendue >= 2 ? "pts" : "pt", "Écart entre la province la plus haute et la plus basse", "", "flat", "")
    + kpi("Provinces non renseignées", ids.length - dispo.length, "sur " + ids.length, ids.length - dispo.length ? "Sans valeur pour ce système ce mois" : "Toutes renseignées", "", "flat", "")
    + '</div>'
    + card(SI_VUES[S.vue] + " · " + M.lib, sousTitre, corps, note)
    + card("Tous les systèmes au mois retenu", "Le système retenu est surligné · " + cidMois(per), tblSys, "")
    + '</div>' };
};
