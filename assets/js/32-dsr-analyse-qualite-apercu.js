"use strict";
/* DSR : analyse approfondie (dsr_deepdive.json), qualite des series
   (dsr_qualite.json) et apercu du programme. Les deux jeux sont charges
   par 25-dsr-cadre.js (DSRDD, DSRQ). */

function dsrSignif(p) {
  if (p == null) return "p ND";
  return "p = " + cidNb(p, 3) + (p < 0.05 ? " · significatif au seuil de 5 %" : " · non significatif au seuil de 5 %");
}
/* Coefficient de correlation sur une barre centree en zero ; la bande grise
   est la zone non significative (+/- rmin). */
function dsrBarreR(r, rmin, lib, note, couleur) {
  const W = 660, x0 = W / 2, sc = W / 2 - 90;
  if (r == null) return `<div class="dsrv-inf"><div class="dsrv-inf-t"><b>${lib}</b><span>ND</span></div></div>`;
  const bande = rmin == null ? "" : `<rect x="${(x0 - sc * rmin).toFixed(1)}" y="4" width="${(2 * sc * rmin).toFixed(1)}" height="18" fill="${PAL.traitLeger}"/>`;
  return `<div class="dsrv-inf"><div class="dsrv-inf-t"><b>${lib}</b><span>${note}</span></div>
    <svg viewBox="0 0 ${W} 26" role="img" aria-label="${lib}, r = ${pevNb(r, 3)}">
      <line x1="0" y1="13" x2="${W}" y2="13" stroke="${PAL.trait}"/>
      ${bande}
      <line x1="${x0}" y1="2" x2="${x0}" y2="24" stroke="${PAL.discret}" stroke-width="1.2"/>
      <rect x="${(r < 0 ? x0 + sc * r : x0).toFixed(1)}" y="8" width="${Math.abs(sc * r).toFixed(1)}" height="10" fill="${couleur}" rx="2"/>
      <text x="${(x0 + sc * r + (r < 0 ? -6 : 6)).toFixed(1)}" y="17" text-anchor="${r < 0 ? "end" : "start"}" font-size="11" font-weight="700" fill="${couleur}">r = ${pevNb(r, 3)}</text>
    </svg></div>`;
}
/* Ligne d'une barre horizontale de type pd-par. */
function dsrLigneBarre(nom, largeur, classe, valeur) {
  return `<div class="pd-par"><span class="pd-par-n">${nom}</span>
    <span class="pd-par-t"><span class="pd-par-f ${classe}" style="width:${Math.max(0, Math.min(100, largeur)).toFixed(1)}%"></span></span>
    <span class="pd-par-v">${valeur}</span></div>`;
}
/* Barre centree sur zero (ecart ou contribution, en points). */
function dsrLigneEcart(nom, v, vmax, valeur) {
  const w = 46 * Math.abs(v) / vmax, neg = v < 0;
  return `<div class="pd-par dsrv-par-c"><span class="pd-par-n">${nom}</span>
    <span class="pd-par-t dsrv-axe0"><span class="dsrv-axe0-l"></span>
      <span class="pd-par-f ${neg ? "dsrv-f-critique" : "dsrv-f-ok"}" style="left:${(neg ? 50 - w : 50).toFixed(1)}%;width:${w.toFixed(1)}%"></span></span>
    <span class="pd-par-v"><b class="${neg ? "dsrv-t-critique" : "dsrv-t-ok"}">${pevSigne(v, 1)}</b> ${valeur}</span></div>`;
}
function dsrNomRag(rag) { return { green: "ok", yellow: "attention", orange: "vigilance", red: "critique" }[rag] || "nd"; }

VIEWS["dsr-deepdive"] = () => {
  const crumbs = ["Santé reproductive", "Analyse approfondie"];
  const et = dsrEntete("Direction de la Santé de la Reproduction · DSR", "Analyse approfondie de la santé reproductive");
  if (!DSRDD) return { crumbs, html: et + `<div class="ph-sub">${DSR_ETAT.dd === "absent"
    ? "Analyse indisponible : le jeu de l'analyse approfondie DSR n'a pas pu être lu." : "Analyse en cours de chargement."}</div></div>` };

  const D = DSRDD, M = D.meta, I = D.inference || {}, S = D.saison || { mois: [], profil: {} };
  const V = D.variance || {}, MO = D.mortalite || {}, RT = D.retention || { prov: [] };
  const CV = D.convergence || { prov: [] }, CT = D.contribution || { prov: [] }, MX = D.matrice;
  const cible = M.cible_acc;
  const cibleReg = (dsrRepere("acc_qualifie") || {}).cible;
  const pct = x => cidPct(x, 1), pctT = x => cidPctTexte(x, 1);
  const statutCouv = v => dsrHorsBornes(v, "%") ? "nd" : dsrNomRag(pevRag(v, cible));
  const source = `Sources : ${pevSource(M.source_prog)} ; ${pevMinuscule(pevSource(M.source_log))}.`;
  const noteCible = cibleReg != null && cibleReg !== cible
    ? `<div class="dsrv-note">Les déficits de cette analyse sont calculés sur la cible de ${cidPctTexte(cible, 0)} du fichier source. La cible nationale est de ${cidCibleTexte(cibleReg)} (${CID_SRC_GFF}).</div>` : "";

  /* Cascade du continuum : une etape hors bornes ou sous reserve est
     affichee sans barre et n'entre pas dans le calcul des pertes. */
  const codeEtape = { "CPN 1": "cpn1", "CPN 4": "cpn4", "Accouchement assisté": "acc_qualifie", "CPoN 2": "cpon2" };
  let prec = null;
  const cascHtml = (D.cascade || []).map(x => {
    const reserve = dsrReserve(codeEtape[x.etape]);
    const lisible = x.v != null && !dsrHorsBornes(x.v, "%") && !reserve;
    const tete = `<div class="pd-c-lbl">${x.etape}<small>${x.lib}</small></div>`;
    if (!lisible) {
      const motif = x.v == null ? "non disponible" : dsrHorsBornes(x.v, "%") ? "valeur au-dessus de 100 %, dénominateur à reprendre" : reserve;
      return `<div class="pd-c-row pev-casc">${tete}<div class="dsrv-casc-hb">${pct(x.v)} · ${motif}, hors calcul des pertes</div><div></div></div>`;
    }
    const perte = prec != null ? prec - x.v : null;
    prec = x.v;
    return `<div class="pd-c-row pev-casc">${tete}<div class="pd-c-bars">
      <span class="pd-c-b dsrv-casc-b dsrv-f-accent" style="width:${x.v.toFixed(1)}%">${cidNb(x.v, 1)}\u00a0%</span></div>
      <div class="pev-casc-perte">${perte != null && perte > 0 ? `\u2212${pevPoints(perte, 1)} par rapport à l'étape lisible précédente` : ""}
    </div></div>`;
  }).join("");

  /* Nuage couverture x stock d'oxytocine */
  const Q = D.quadrant.filter(q => q.couv != null && q.stock != null);
  const W = 680, H = 400, PL = 78, PR = 20, PT = 24, PB = 48, iw = W - PL - PR, ih = H - PT - PB;
  const xMax = Math.max(100, Math.ceil(Math.max(...Q.map(q => q.couv)) / 25) * 25);
  const ech = cidGraduations(0, Math.max(1, ...Q.map(q => q.stock)));
  const sMax = ech.max;
  const X = v => PL + iw * v / xMax, Y = v => PT + ih - ih * v / sMax;
  const rMax = Math.max(1, ...Q.map(q => q.naiss));
  let g = "";
  ech.ticks.forEach(t => {
    const y = Y(t).toFixed(1);
    g += `<line x1="${PL}" y1="${y}" x2="${PL + iw}" y2="${y}" stroke="${PAL.traitLeger}"/>
      <text x="${PL - 8}" y="${Number(y) + 4}" text-anchor="end" class="pd-ax">${cidNb(t, ech.dec)}</text>`;
  });
  for (let v = 0; v <= xMax; v += 25) {
    g += `<line x1="${X(v)}" y1="${PT}" x2="${X(v)}" y2="${PT + ih}" stroke="${v === 100 ? PAL.discret : PAL.traitLeger}"/>
      <text x="${X(v)}" y="${PT + ih + 17}" text-anchor="middle" class="pd-ax">${v}\u00a0%</text>`;
  }
  g += `<line x1="${X(cible)}" y1="${PT}" x2="${X(cible)}" y2="${PT + ih}" stroke="${PAL.accent}" stroke-width="1.5" stroke-dasharray="5 3"/>
    <text x="${X(cible) + 5}" y="${PT + 12}" class="pd-zone-lbl">Cible ${cidNb(cible, 0)}\u00a0%</text>`;
  /* Etiquettes : les cinq plus gros deficits et les points extremes
     (couverture et stock les plus bas et les plus hauts), placees
     seulement si la place est libre ; les autres noms restent dans
     l'infobulle. Cercles et libelle de cible sont evites. */
  const etq = pevEtiqueteur({ x0: PL, x1: W - 4, y0: PT, y1: PT + ih }, 7.8, 15);
  etq.reserver(X(cible) + 5, PT, X(cible) + 5 + 10 * 7.8, PT + 16);
  const pts = Q.slice().sort((a, b) => b.naiss - a.naiss).map(q => ({ q, r: 5 + 13 * Math.sqrt(q.naiss / rMax), cx: X(q.couv), cy: Y(q.stock), nom: cidNomProvince(q.nom) }));
  pts.forEach(p => {
    const col = PAL[statutCouv(p.q.couv)];
    etq.eviter(p.cx, p.cy, p.r);
    g += `<circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="${p.r.toFixed(1)}" fill="${col}" fill-opacity=".58" stroke="${col}" stroke-width="1.4"><title>${p.nom} · ${pctT(p.q.couv)} assistés · ${cidNb(p.q.stock)} unités d'oxytocine · ${cidNb(p.q.naiss)} naissances attendues</title></circle>`;
  });
  const extreme = (f, sens) => pts.reduce((a, p) => (sens * f(p.q) > sens * f(a.q) ? p : a), pts[0]);
  const aNommer = pts.filter(p => p.q.deficit > 0).sort((a, b) => b.q.deficit - a.q.deficit).slice(0, 5);
  [extreme(q => q.couv, -1), extreme(q => q.couv, 1), extreme(q => q.stock, -1), extreme(q => q.stock, 1)]
    .forEach(p => { if (p && !aNommer.includes(p)) aNommer.push(p); });
  const lbls = [];
  aNommer.forEach(p => {
    const pos = etq.placer(p.cx, p.cy, p.r, p.nom);
    if (pos) lbls.push(`<text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="${pos.anc}" class="pd-pt-lbl">${p.nom}</text>`);
  });
  g += lbls.join("") + `<text x="${PL + iw / 2}" y="${H - 8}" text-anchor="middle" class="pd-axt">Accouchements assistés, moyenne du semestre</text>
    <text transform="translate(15,${PT + ih / 2}) rotate(-90)" text-anchor="middle" class="pd-axt">Stock d'oxytocine, unités</text>`;
  const nHB = Q.filter(q => dsrHorsBornes(q.couv, "%")).length;
  const nuage = `<svg viewBox="0 0 ${W} ${H}" class="dsrv-svg dsrv-nuage" role="img" aria-label="Couverture en accouchements assistés et stock d'oxytocine par province">${g}</svg>
    <div class="pd-leg"><span>${dsrPastille("critique")}moins de 80 % de la cible</span>
      <span>${dsrPastille("attention")}80 % de la cible ou plus</span><span>${dsrPastille("ok")}cible atteinte</span>
      <span>${dsrPastille("nd")}au-dessus de 100 % : hors bornes</span><span>Aire du cercle : naissances attendues. Noms affichés pour les cinq plus gros déficits et les points extrêmes quand la place le permet ; les autres au survol</span></div>
    ${nHB ? `<div class="dsrv-note">${nHB} province${nHB > 1 ? "s" : ""} au-dessus de 100 %, affichée${nHB > 1 ? "s" : ""} telle${nHB > 1 ? "s" : ""} quelle${nHB > 1 ? "s" : ""} : les naissances attendues y sont inférieures aux accouchements assistés déclarés.</div>` : ""}
    ${D.quadrant.length > Q.length ? `<div class="dsrv-note">${pevAccord(D.quadrant.length - Q.length, "province sans couverture ou sans stock, absente", "provinces sans couverture ou sans stock, absentes")} du nuage.</div>` : ""}`;

  /* Concentration du deficit */
  const par = D.quadrant.filter(q => q.deficit > 0).sort((a, b) => b.deficit - a.deficit);
  let cum = 0;
  const pareto = par.slice(0, 10).map(q => {
    cum += q.part;
    return dsrLigneBarre(cidNomProvince(q.nom), 100 * q.deficit / par[0].deficit, cum <= 80 ? "dsrv-f-critique" : "dsrv-f-nd",
      `<b>${cidNb(q.deficit)}</b> · ${cidNb(cum, 1)}\u00a0% cumulés`);
  }).join("") + `<div class="dsrv-note">Déficit d'une province : naissances attendues multipliées par l'écart entre la cible de ${cidNb(cible, 0)} % et sa couverture. Les provinces au-dessus de la cible ne compensent pas les autres.</div>`;

  /* Profil mensuel 2025 et 2026 */
  const sW = 640, sH = 180, sPL = 50, sPB = 30, siw = sW - sPL - 12, sih = sH - sPB - 12;
  const vals = S.mois.map(m => [S.profil[m].a2025, S.profil[m].a2026]).flat().filter(v => v != null);
  const sEch = cidGraduations(0, Math.max(1, ...vals), 3);
  const smx = sEch.max, bw = siw / Math.max(1, S.mois.length);
  let sg = "";
  sEch.ticks.forEach(t => {
    const y = (12 + sih - sih * t / smx).toFixed(1);
    sg += `<line x1="${sPL}" y1="${y}" x2="${sPL + siw}" y2="${y}" stroke="${PAL.traitLeger}"/>
      <text x="${sPL - 6}" y="${Number(y) + 4}" text-anchor="end" class="pd-ax">${cidNb(t, sEch.dec)}\u00a0%</text>`;
  });
  S.mois.forEach((m, i) => {
    [["a2025", PAL.serie2, 0, "2025"], ["a2026", PAL.serie1, 1, "2026"]].forEach(([k, col, o, an]) => {
      const v = S.profil[m][k]; if (v == null) return;
      const h = sih * v / smx;
      sg += `<rect x="${(sPL + i * bw + bw * (0.15 + o * 0.36)).toFixed(1)}" y="${(12 + sih - h).toFixed(1)}" width="${(bw * 0.32).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}" rx="1.5"><title>${CID_MOIS_C[m - 1]} ${an} · ${pctT(v)}</title></rect>`;
    });
    sg += `<text x="${(sPL + i * bw + bw / 2).toFixed(1)}" y="${12 + sih + 16}" text-anchor="middle" class="pd-ax">${CID_MOIS_C[m - 1]}</text>`;
  });
  const saison = `<svg viewBox="0 0 ${sW} ${sH}" class="dsrv-svg" role="img" aria-label="Accouchements assistés par mois, 2025 et 2026">${sg}</svg>
    <div class="pd-leg"><span>${dsrPastille("serie2")}2025</span><span>${dsrPastille("serie1")}2026</span></div>`;

  /* Equite : moyennes non ponderees des provinces de chaque quintile */
  const nHBQ = D.quadrant.filter(q => dsrHorsBornes(q.couv, "%")).length;
  const equite = D.quintiles.map((v, i) => dsrLigneBarre(
    "Quintile " + (i + 1) + (i === 0 ? " · le plus bas" : i === D.quintiles.length - 1 ? " · le plus haut" : ""),
    v, dsrHorsBornes(v, "%") ? "dsrv-f-hb" : "dsrv-f-" + statutCouv(v), `<b>${pct(v)}</b>`)).join("")
    + `<div class="dsrv-note">Moyenne non pondérée des provinces de chaque quintile. Échelle de 0 à 100 %, cible de ${cidNb(cible, 0)} %.${nHBQ ? ` ${nHBQ} province${nHBQ > 1 ? "s" : ""} au-dessus de 100 % entre${nHBQ > 1 ? "nt" : ""} dans le quintile le plus haut.` : ""}</div>`;

  /* Decomposition de la variance */
  const variance = Object.values(V).map(v => dsrLigneBarre(v.lib, v.part, "dsrv-f-accent", `<b>${cidNb(v.part, 1)}\u00a0%</b>`)).join("")
    + `<div class="dsrv-note">Part de la variance totale qui sépare les provinces entre elles. Le complément est la variation d'un mois à l'autre au sein d'une même province.</div>`;

  /* Ecart au niveau attendu d'apres la CPN 1 */
  const rr = (RT.prov || []).slice().sort((a, b) => a.res - b.res);
  const mxr = Math.max(1, ...rr.map(x => Math.abs(x.res)));
  const nCpnHB = rr.filter(x => dsrHorsBornes(x.cpn1, "%")).length;
  const reten = rr.map(x => dsrLigneEcart(cidNomProvince(x.pr), x.res, mxr, `${Math.abs(x.res) >= 2 ? "points" : "point"} · attendu ${cidNb(x.attendu, 1)}`)).join("")
    + `<div class="dsrv-note">Niveau attendu = ${pevNb(RT.const, 1)} + ${pevNb(RT.pente, 3)} × CPN 1 (r = ${pevNb(RT.r, 3)}, ${dsrSignif(RT.p)}).${nCpnHB ? ` ${nCpnHB} provinces ont une CPN 1 moyenne au-dessus de 100 % (hors bornes) : leur niveau attendu repose sur un dénominateur à reprendre.` : ""}</div>`;

  /* Convergence entre provinces */
  const cW = 660, cH = 300, cPL = 64, cPR = 16, cPT = 18, cPB = 44, ciw = cW - cPL - cPR, cih = cH - cPT - cPB;
  const dx = CV.prov.map(x => x.debut), dy = CV.prov.map(x => x.evo);
  const xmin = 0, xmax = Math.max(1, ...dx) * 1.08;
  const cEch = cidGraduations(Math.min(...dy, 0), Math.max(...dy, 0));
  const ymin = cEch.min, ymax = cEch.max;
  const CX = v => cPL + ciw * (v - xmin) / (xmax - xmin), CY = v => cPT + cih - cih * (v - ymin) / (ymax - ymin);
  let cg = "";
  cEch.ticks.forEach(t => {
    const y = CY(t).toFixed(1);
    cg += `<line x1="${cPL}" y1="${y}" x2="${cPL + ciw}" y2="${y}" stroke="${PAL.traitLeger}"/>
      <text x="${cPL - 7}" y="${Number(y) + 4}" text-anchor="end" class="pd-ax">${pevSigne(t, cEch.dec)}</text>`;
  });
  [0, 25, 50, 75, 100].filter(v => v <= xmax).forEach(v => {
    cg += `<line x1="${CX(v)}" y1="${cPT}" x2="${CX(v)}" y2="${cPT + cih}" stroke="${PAL.traitLeger}"/>
      <text x="${CX(v)}" y="${cPT + cih + 16}" text-anchor="middle" class="pd-ax">${v}\u00a0%</text>`;
  });
  cg += `<line x1="${cPL}" y1="${CY(0).toFixed(1)}" x2="${cPL + ciw}" y2="${CY(0).toFixed(1)}" stroke="${PAL.discret}" stroke-width="1.2"/>
    <text x="${cPL + ciw - 4}" y="${(CY(0) - 5).toFixed(1)}" text-anchor="end" class="pd-zone-lbl">Progression</text>
    <text x="${cPL + ciw - 4}" y="${(CY(0) + 14).toFixed(1)}" text-anchor="end" class="pd-zone-lbl">Recul</text>`;
  if (dy.length && CV.pente != null) {
    const my = dy.reduce((a, b) => a + b, 0) / dy.length, mx = dx.reduce((a, b) => a + b, 0) / dx.length;
    cg += `<line x1="${CX(xmin)}" y1="${CY(my + CV.pente * (xmin - mx)).toFixed(1)}" x2="${CX(xmax)}" y2="${CY(my + CV.pente * (xmax - mx)).toFixed(1)}" stroke="${PAL.serie2}" stroke-width="2" stroke-dasharray="6 3"/>`;
  }
  /* la zone des libelles Progression et Recul est soustraite aux etiquettes */
  const cEtq = pevEtiqueteur({ x0: cPL, x1: cW - 4, y0: cPT, y1: cPT + cih }, 6.9, 14);
  cEtq.reserver(cPL + ciw - 90, CY(0) - 18, cPL + ciw, CY(0) + 18);
  const cPts = CV.prov.map(x => ({ x, cx: CX(x.debut), cy: CY(x.evo), nom: cidNomProvince(x.pr) }));
  cPts.forEach(p => {
    const col = p.x.evo >= 0 ? PAL.ok : PAL.critique;
    cEtq.eviter(p.cx, p.cy, 5);
    cg += `<circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="5" fill="${col}" fill-opacity=".7" stroke="${col}" stroke-width="1.3"><title>${p.nom} · départ ${pctT(p.x.debut)} · arrivée ${pctT(p.x.fin)} · ${pevPoints(p.x.evo, 1, true)}</title></circle>`;
  });
  /* Etiquettes : provinces en recul, trois plus fortes progressions,
     niveaux de depart extremes ; seulement si la place est libre. */
  const parEvo = cPts.slice().sort((a, b) => b.x.evo - a.x.evo);
  const parDebut = cPts.slice().sort((a, b) => a.x.debut - b.x.debut);
  const cNommer = [];
  cPts.filter(p => p.x.evo < 0).concat(parEvo.slice(0, 3), parDebut.slice(0, 1), parDebut.slice(-1))
    .forEach(p => { if (!cNommer.includes(p)) cNommer.push(p); });
  const cLbl = [];
  cNommer.forEach(p => {
    const pos = cEtq.placer(p.cx, p.cy, 5, p.nom);
    if (pos) cLbl.push(`<text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="${pos.anc}" class="pd-pt-lbl">${p.nom}</text>`);
  });
  cg += cLbl.join("") + `<text x="${cPL + ciw / 2}" y="${cH - 6}" text-anchor="middle" class="pd-axt">Niveau au départ, premier semestre</text>
    <text transform="translate(14,${cPT + cih / 2}) rotate(-90)" text-anchor="middle" class="pd-axt">Évolution, points</text>`;
  const conv = `<svg viewBox="0 0 ${cW} ${cH}" class="dsrv-svg" role="img" aria-label="Niveau de départ et évolution des accouchements assistés par province">${cg}</svg>
    <div class="dsrv-note">Pente ${pevNb(CV.pente, 3)} (r = ${pevNb(CV.r, 3)}, ${dsrSignif(CV.p)}). Écart type entre provinces : ${pevPoints(CV.sd_debut, 1)} au départ, ${pevPoints(CV.sd_fin, 1)} à l'arrivée. Noms affichés pour les provinces en recul, les trois plus fortes progressions et les niveaux de départ extrêmes quand la place le permet ; les autres au survol.</div>`;

  /* Contribution des provinces a l'evolution nationale */
  const cmax = Math.max(0.1, ...CT.prov.map(x => Math.abs(x.contrib)));
  const contrib = CT.prov.slice().reverse().map(x => dsrLigneEcart(cidNomProvince(x.pr), x.contrib, cmax, `${Math.abs(x.contrib) >= 2 ? "points" : "point"} · poids ${cidNb(x.poids, 1)}\u00a0%`)).join("");

  /* Matrice de correlation : positif en bleu, negatif en orange, sans
     jugement de valeur. */
  const nomR = r => r == null ? "nd" : r >= .8 ? "accent" : r >= .6 ? "accentMoyen" : r >= .4 ? "accentClair"
    : r > -.4 ? "traitLeger" : r > -.6 ? "vigilancePale" : "vigilance";
  const texteR = r => dsrVar(r != null && (r >= .6 || r <= -.6) ? "surface" : "encre");
  const matrice = MX ? `<div class="dsrv-defile"><table class="qc-hm dsrv-mx">
    <thead><tr><th class="l"></th>${MX.lib.map(l => `<th scope="col">${l}</th>`).join("")}</tr></thead>
    <tbody>${MX.m.map((row, i) => `<tr><th scope="row" class="l">${row.lib}</th>${row.r.map((r, j) => `
      <td class="dsrv-mx-c" style="background:${dsrVar(nomR(r))};color:${texteR(r)}" title="${MX.lib[i]} et ${MX.lib[j]} · r = ${pevNb(r, 2)}">${i === j ? "" : pevNb(r, 2)}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div>
    <div class="pd-leg"><span>${dsrPastille("accent")}r ≥ 0,8</span><span>${dsrPastille("accentMoyen")}0,6 à 0,8</span><span>${dsrPastille("accentClair")}0,4 à 0,6</span>
      <span>${dsrPastille("traitLeger")}entre −0,4 et 0,4</span><span>${dsrPastille("vigilancePale")}−0,6 à −0,4</span><span>${dsrPastille("vigilance")}r ≤ −0,6</span></div>` : "";

  return { crumbs, html: et + `<div class="ph-sub">Croisement des variables programmatiques et logistiques sur ${M.periode}, ${M.n_prov} provinces. ${source}</div></div>
    <div class="content">
      <div class="pd-grid2">
        ${card("Couverture et stock d'oxytocine", "Chaque cercle est une province · l'aire vaut les naissances attendues", `<div class="pd-scatter">${nuage}</div>${noteCible}`)}
        ${card("Concentration du déficit", `${cidNb(M.total_deficit)} accouchements assistés manquants pour atteindre la cible de ${cidNb(cible, 0)}\u00a0%`, pareto)}
      </div>
      ${card("Continuum de soins par étape", "Couverture moyenne de la période", `<div class="pd-casc">${cascHtml}</div>`)}
      ${card("Stock et activité du mois suivant", "Activité du mois rapportée au stock du mois précédent", dsrBarreR(I.r_brut, null, "Corrélation brute entre provinces", "confond les écarts de niveau entre provinces", PAL.serie2)
        + dsrBarreR(I.r, I.rmin, "Effet du stock du mois précédent, écarts intra-province", dsrSignif(I.p) + (I.n ? " · " + cidNb(I.n) + " observations" : ""), PAL.accent))}
      ${card("Profil mensuel, 2025 et 2026", "Accouchements assistés, relevé national, mois communs aux deux années", saison)}
      ${card("Décomposition de la variance", "Entre provinces et dans le temps", variance)}
      ${card("Accouchement assisté et mortalité maternelle", "Mortalité maternelle hospitalière, deux niveaux de lecture",
        dsrBarreR(MO.r_brut, null, "Entre provinces, moyennes de la période", dsrSignif(MO.p_brut), PAL.serie2)
        + dsrBarreR(MO.r, MO.rmin, "Dans le temps, écarts de chaque province à sa propre moyenne", dsrSignif(MO.p), PAL.accent))}
      ${card("Écart au niveau attendu d'après la CPN 1", "Accouchements assistés observés moins niveau attendu, en points", reten)}
      ${card("Équité entre provinces", "Accouchements assistés par quintile de provinces", equite + cidTestClassement("dsr:acc_qualifie"))}
      ${card("Convergence entre provinces", "Niveau de départ et évolution sur la période, accouchements assistés", conv)}
      ${card("Contribution des provinces à l'évolution nationale", "Évolution de chaque province pondérée par sa cohorte", contrib)}
      ${card("Corrélations entre indicateurs", "Corrélations entre moyennes provinciales", matrice)}
    </div>` };
};

VIEWS["dpsis-dsr-qual"] = () => {
  const crumbs = ["Système d'information", "Séries DSR"];
  const tag = "Accompagnement des directions · CID";
  if (!DSRQ) return { crumbs, html: dsrEntete(tag, "Qualité des séries DSR") + `<div class="ph-sub">${DSR_ETAT.q === "absent"
    ? "Contrôle indisponible : le jeu de contrôle de qualité DSR n'a pas pu être lu." : "Contrôle en cours de chargement."}</div></div>` };
  const Q = DSRQ, M = Q.meta, T = Q.par_type || {};
  const nNat = DSRN ? Object.keys(DSRN.indicateurs).length : null;
  const titre = nNat ? `${Q.struct.length} indicateurs nationaux DSR sur ${nNat} ne sont pas pilotables en l'état`
    : `${Q.struct.length} indicateurs nationaux DSR ne sont pas pilotables en l'état`;
  const et = dsrEntete(tag, titre);
  const lib = code => DSRP && DSRP.indicateurs[code] ? DSRP.indicateurs[code].libelle
    : DSRN && DSRN.indicateurs[code] ? DSRN.indicateurs[code].libelle
    : (Q.struct.find(x => x.i === code) || {}).lib || "indicateur non référencé";
  const unite = code => DSRP && DSRP.indicateurs[code] ? dsrUnite(DSRP.indicateurs[code].unite) : "";

  const tete =
    kpi("Complétude des séries", cidNb(M.completude, 1), "%", `${cidNb(M.cells)} cellules contrôlées, ${cidNb(M.vides)} vides`, "", "flat", "na") +
    kpi("Observations signalées", cidNb(M.part, 1), "%", `${cidNb(M.n_anom)} écarts relevés, aucun corrigé`, "", "flat", "na") +
    kpi("Indicateurs non pilotables", Q.struct.length, nNat ? "/ " + nNat : "", "Indicateurs nationaux, valeurs incompatibles avec leur définition", "", "flat", Q.struct.length ? "red" : "na") +
    kpi("Périmètre", M.n_ind, "indicateurs", `${M.n_prov} provinces · ${M.n_mois} mois · ${dsrPeriodeTexte(M.periode)}`, "", "flat", "na");

  const struct = `<table class="qc-tbl"><thead><tr><th scope="col">Indicateur</th><th scope="col" class="dsrv-num">Moyenne nationale</th><th scope="col">Lecture</th></tr></thead><tbody>${
    Q.struct.slice().sort((a, b) => b.moy - a.moy).map(x =>
      `<tr><td><b>${x.lib}</b></td><td class="dsrv-num">${cidPct(x.moy, 1)}</td><td>${x.motif.charAt(0).toUpperCase() + x.motif.slice(1)}</td></tr>`).join("")}
    </tbody></table>
    <div class="dsrv-note">Aucune cible chiffrée ne peut être fixée sur ces séries tant que leur définition n'est pas rétablie.</div>`;

  /* Grille province par mois des accouchements assistes */
  const nomCase = v => v == null ? "nd" : dsrHorsBornes(v, "%") ? "vigilance" : v >= 80 ? "accentMoyen" : v >= 50 ? "accentClair" : "accentPale";
  const anProv = Q.par_prov || {};
  const casesAcc = {};
  Q.anomalies.forEach(a => { if (a.i === "acc_qualifie") (casesAcc[a.pr] = casesAcc[a.pr] || new Set()).add(a.p); });
  const jan = p => p.slice(5) === "01" && p !== Q.per[0] ? " dsrv-hm-jan" : "";
  const lignes = Q.prov.map(pr => {
    const g = Q.grille[pr] || [], nom = cidNomProvince(pr);
    const tds = Q.per.map((p, i) => {
      const v = g[i] == null ? null : g[i];
      return `<td class="${jan(p).trim()}" style="background:${dsrVar(nomCase(v))}" title="${nom} · ${cidMois(p)} · ${v == null ? "non disponible" : cidPctTexte(v, 1)}"></td>`;
    }).join("");
    return `<tr><th scope="row" class="l">${nom}</th>${tds}<td class="an">${casesAcc[pr] ? casesAcc[pr].size : 0}</td><td class="an">${anProv[pr] != null ? cidNb(anProv[pr]) : "ND"}</td></tr>`;
  }).join("");
  const annees = [];
  Q.per.forEach(p => { const a = p.slice(0, 4); if (!annees.length || annees[annees.length - 1].a !== a) annees.push({ a, n: 0, p }); annees[annees.length - 1].n++; });
  const entete = annees.map(x => `<th scope="colgroup" colspan="${x.n}" class="dsrv-hm-a${jan(x.p)}">${x.a}</th>`).join("");
  const enteteMois = Q.per.map(p => `<th scope="col" class="dsrv-hm-m${jan(p)}" title="${cidMois(p)}">${CID_MOIS_C[Number(p.slice(5)) - 1].charAt(0)}</th>`).join("");
  const matrice = `<div class="dsrv-defile"><table class="qc-hm dsrv-hm">
    <thead><tr><th class="l" rowspan="2" scope="col">Province</th>${entete}<th class="an" rowspan="2" scope="col">Cases signalées</th><th class="an" rowspan="2" scope="col">Tous indicateurs</th></tr>
      <tr>${enteteMois}</tr></thead>
    <tbody>${lignes}</tbody></table></div>
    <div class="pd-leg"><span>${dsrPastille("accentMoyen")}80 % et plus</span><span>${dsrPastille("accentClair")}50 à 80 %</span>
      <span>${dsrPastille("accentPale")}moins de 50 %</span><span>${dsrPastille("vigilance")}au-dessus de 100 % : hors bornes</span>
      <span>${dsrPastille("nd")}non disponible</span><span>Accouchements assistés, ${Q.per.length} mois. Cases signalées : mois de la ligne portant un écart sur les accouchements assistés ; tous indicateurs : écarts relevés sur les ${M.n_ind} indicateurs de la province.</span></div>`;

  /* Ecarts par direction productrice */
  const manqueInd = Object.entries(Q.manque_ind || {}).sort((a, b) => b[1] - a[1]);
  const manqueProv = Object.entries(Q.manque_prov || {}).sort((a, b) => b[1] - a[1]);
  const pd = Q.par_dir || {};
  const dirs = `<div class="dsrv-dirs">
    <div class="dsrv-dir"><div class="dsrv-dir-h"><span class="dsrv-dir-t">DSR</span><span class="dsrv-dir-n">${cidNb(pd["DSR"])}</span></div>
      <div class="dsrv-dir-c">${cidNb(T.saut)} ruptures de série d'un mois sur l'autre, ${cidNb(T.negatif)} valeurs négatives et
      ${cidNb(T.hors_borne)} valeurs hors de la plage cliniquement plausible, auxquelles s'ajoutent les ${Q.struct.length} indicateurs
      dont la définition est à reprendre.</div></div>
    <div class="dsrv-dir"><div class="dsrv-dir-h"><span class="dsrv-dir-t">DPSIS et INSEED</span><span class="dsrv-dir-n">${cidNb(pd["DPSIS et INSEED"])}</span></div>
      <div class="dsrv-dir-c">${cidNb((T.sup110 || 0) + (T.sup150 || 0))} taux au-dessus de 110 %, dont ${cidNb(T.sup150)} au-dessus de 150 % :
      les dénominateurs de population sont à revoir.</div></div>
    <div class="dsrv-dir"><div class="dsrv-dir-h"><span class="dsrv-dir-t">Complétude</span><span class="dsrv-dir-n">${cidPct(M.completude, 1)}</span></div>
      <div class="dsrv-dir-c">${cidNb(M.vides)} cellules vides sur ${cidNb(M.cells)}${manqueInd.length ? ", dont " + manqueInd.slice(0, 3).map(([k, n]) => `${cidNb(n)} pour ${lib(k)}`).join(", ") : ""}.
      ${manqueProv.length ? `${cidNomProvince(manqueProv[0][0])} porte le plus de manques, avec ${pevAccord(manqueProv[0][1], "cellule", "cellules")}.` : ""}</div></div></div>`;

  const ordre = { negatif: 0, sup150: 1, hors_borne: 2, saut: 3, sup110: 4 };
  const libT = { sup150: "Au-dessus de 150 %", sup110: "Au-dessus de 110 %", saut: "Rupture de série",
    negatif: "Valeur négative", hors_borne: "Hors plage plausible" };
  const tagT = { sup150: "sup150", sup110: "sup110", saut: "rupture", negatif: "negatif", hors_borne: "saut" };
  const rang = t => ordre[t] != null ? ordre[t] : 9;
  const ech = Q.anomalies.slice().sort((a, b) => (rang(a.t) - rang(b.t)) || (Math.abs(b.v) - Math.abs(a.v))).slice(0, 12);
  const anTable = `<table class="qc-tbl"><thead><tr><th scope="col">Type</th><th scope="col">Province</th><th scope="col">Indicateur</th>
    <th scope="col">Période</th><th scope="col" class="dsrv-num">Valeur</th><th scope="col">Lecture</th></tr></thead><tbody>${
    ech.map(a => `<tr><td><span class="qc-tag ${tagT[a.t] || ""}">${libT[a.t] || "Écart non typé"}</span></td>
      <td><b>${cidNomProvince(a.pr)}</b></td><td>${lib(a.i)}</td><td>${cidMois(a.p)}</td><td class="dsrv-num">${dsrFmt(a.v, unite(a.i))}</td><td>${pevTexteSource(a.d)}</td></tr>`).join("")}
    </tbody></table>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Contrôle de ${M.n_ind} indicateurs sur ${M.n_prov} provinces et ${M.n_mois} mois. Le CID ne corrige pas les données des directions : il rend l'écart visible, le qualifie et l'adresse.</div></div>
    <div class="content">
      <div class="kpi-grid">${tete}</div>
      ${card("Indicateurs dont la définition est à reprendre", "Valeurs nationales incompatibles avec l'unité déclarée", struct)}
      ${card("Complétude et cohérence, province par mois", "Chaque case est un relevé mensuel d'accouchements assistés", matrice)}
      ${card("Écarts par direction productrice", "Nombre d'écarts adressés à chaque direction", dirs)}
      ${card("Écarts les plus marqués", "Relevés tels qu'ils figurent dans les systèmes sources", anTable)}
    </div>` };
};

/* Tuile du cockpit DSR, sur le gabarit du cockpit du Ministre. */
function dsrTuile(o) {
  const rouge = o.rag === "red" && !o.horsBornes;
  const verdict = o.horsBornes ? "Hors bornes" : o.value == null ? "ND" : o.rag === "na" ? "Suivi" : ragLabel(o.rag);
  const nom = o.horsBornes ? "vigilance" : o.rag === "na" ? "discret" : dsrNomRag(o.rag);
  const val = o.value == null ? "ND" : cidNb(o.value, o.dec);
  const lien = o.lien ? ` role="button" tabindex="0" onclick="selectSub('${o.lien[0]}','${o.lien[1]}')" onkeydown="if(event.key==='Enter')this.click()"` : "";
  return `<div class="ck2-tile${rouge ? " ck2-red" : ""}${o.lien ? " cid-cliquable" : ""}"${lien}>
    <div class="ck2-top"><span></span>
      <span class="ck2-stat" style="color:${dsrVar(nom)}">${rouge ? '<span class="ck2-dot"></span>' : ""}${verdict}</span></div>
    <div class="ck2-label">${o.label}</div>
    <div class="ck2-cat"${o.reserve ? ` title="Lecture réservée : ${o.reserve}"` : ""}>${o.category}${o.reserve ? " · lecture réservée" : ""}</div>
    <div class="ck2-mid">
      <div class="ck2-val">${val}${o.value == null ? "" : `<span class="ck2-unit">${o.unit}</span>`}</div>
      <div class="ck2-spark">${miniSpark(o.sparkData, rouge ? PAL.critique : PAL.accent)}</div>
    </div>
    <div class="ck2-foot"><span class="ck2-target">${o.target}</span><span class="ck2-delta ${o.trendDir}">${o.trend}</span></div>
  </div>`;
}

/* Tuiles construites depuis le registre : un indicateur DSR y entre quand
   la direction l'a retenu, qu'une variable l'alimente et qu'il porte une
   tuile. */
function dsrTuilesCockpit() {
  const lien = { cpn1: "dsr-mat", cpn4: "dsr-mat", acc_qualifie: "dsr-mat", mort_mat_hosp: "dsr-mat", cesarienne: "dsr-mat",
    cpon: "dsr-mat", deces_neonat: "dsr-neonat", faible_poids: "dsr-neonat", prev_contra: "dsr-pf", accept_pp: "dsr-pf" };
  const court = { mort_mat_hosp: "Mortalité maternelle hospitalière", cpn1: "Couverture CPN 1", cpn4: "Couverture CPN 4",
    acc_qualifie: "Accouchements assistés", cesarienne: "Taux de césarienne", cpon: "Couverture CPoN",
    deces_neonat: "Décès néonatals précoces", faible_poids: "Faible poids de naissance",
    prev_contra: "Prévalence contraceptive", accept_pp: "Post-partum immédiat" };
  const cat = { "Santé maternelle": "Santé maternelle", "Santé de l'enfant": "Santé néonatale", "Planification familiale": "Planification familiale" };

  return CID_CADRE.filter(i => i.dir === "DSR" && i.code && i.tuile).map(i => {
    let v = null, per = null, serie = {}, u = i.unite, niveau = "";
    if (i.niv === "provincial") {
      const m = dsrMedianeProv(i.code);
      v = m.v; per = m.p; u = dsrUniteProv(i.code) || u; niveau = "médiane de " + m.n + " provinces";
    } else if (DSRN && DSRN.indicateurs[i.code]) {
      serie = DSRN.indicateurs[i.code].serie || {};
      const d = dsrLireNat(i.code);
      v = d.v; per = d.p; u = d.u; niveau = "national";
    }
    const hb = dsrHorsBornes(v, u), dec = dsrDec(u);
    const prec = per && serie[cidPrec(per)] != null ? serie[cidPrec(per)] : null;
    const delta = !hb && v != null && prec != null && !dsrHorsBornes(prec, u) ? v - prec : null;
    const bon = delta == null ? null : (i.tuile.inverse ? delta <= 0 : delta >= 0);
    return {
      label: court[i.code] || i.lib,
      category: (cat[i.grp] || "DSR") + " · " + niveau + " · " + (per ? cidMois(per).replace(" ", "\u00a0") : "ND"),
      value: v, unit: u === "%" ? "\u00a0%" : "\u00a0" + u, dec,
      target: hb ? "dénominateur à reprendre" : dsrCibleTexte(i.code, u),
      trend: delta == null ? "" : (u === "%" ? dsrPts(delta) : pevSigne(delta, dec)) + " sur un mois",
      trendDir: delta == null ? "flat" : bon ? "up" : "down",
      rag: dsrStatut(i.code, v, u), horsBornes: hb,
      sparkData: hb ? [] : Object.keys(serie).sort().map(p => serie[p]).filter(x => x != null),
      lien: lien[i.code] ? ["dsr", lien[i.code]] : null,
      reserve: dsrReserve(i.code)
    };
  });
}

VIEWS["dsr-apercu"] = () => {
  const crumbs = ["Santé reproductive", "Aperçu du programme"];
  const srcs = [
    { l: "Relevé national", t: DSRN ? cidMois(DSRN.meta.mois_max) : null },
    { l: "Relevé provincial", t: DSRP ? cidMois(DSRP.meta.mois_max) : null },
    { l: "Analyse approfondie", t: DSRDD ? dsrPeriodeTexte(DSRDD.meta.periode) : null },
    { l: "Contrôle de qualité", t: DSRQ ? dsrPeriodeTexte(DSRQ.meta.periode) : null },
    { l: "PNLP", t: null },
    { l: "PNPTME", t: null }
  ];
  const ticker = srcs.map(x => `<span class="cid-src ${x.t ? "ok" : "off"}">${x.l}<em>${x.t || "en attente"}</em></span>`).join("");
  const regD = CID_CADRE.filter(i => i.dir === "DSR");
  const hero = `<div class="ck2-hero">
      <div class="ck2-hero-l">
        <div class="ck2-hero-kicker">Direction de la Santé de la Reproduction · Ministère de la Santé Publique et de la Prévention</div>
        <div class="ck2-hero-titre">Aperçu du programme</div>
        <div class="ck2-srcs">${dateMinistre()} · ${ticker}</div>
      </div>
      <div class="ck2-counts">
        <div class="ck2-count"><div class="ck2-count-val">${dsrNbProv()}</div><div class="ck2-count-lib">provinces</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${regD.length}</div><div class="ck2-count-lib">indicateurs retenus</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${regD.filter(i => i.code).length}</div><div class="ck2-count-lib">alimentés</div></div>
      </div>
    </div>`;
  const tuiles = dsrTuilesCockpit();
  const cibleAcc = (dsrRepere("acc_qualifie") || {}).cible;

  /* Indicateurs traceurs : mois courant contre meme mois de l'annee
     precedente, releve national. */
  let traceurs = "", signalements = "";
  if (DSRN) {
    const per = DSRN.meta.mois_max, n1 = (Number(per.slice(0, 4)) - 1) + per.slice(4);
    const codes = [["cpn1", "CPN 1"], ["acc_qualifie", "Accouchements assistés"], ["partogramme", "Partogramme"],
      ["gatpa", "GATPA"], ["cpon", "CPoN"], ["prev_contra", "Prévalence contraceptive"]];
    const lignes = codes.filter(([c]) => DSRN.indicateurs[c]).map(([c, l]) => {
      const s = DSRN.indicateurs[c].serie, u = dsrUnite(DSRN.indicateurs[c].unite);
      const v = s[per] != null ? s[per] : null, w = s[n1] != null ? s[n1] : null;
      const lisible = v != null && w != null && !dsrHorsBornes(v, u) && !dsrHorsBornes(w, u);
      const ecart = lisible ? dsrPts(v - w) : v == null || w == null ? "ND" : "non interprétable";
      const rag = dsrStatut(c, v, u);
      return `<tr><td>${l}</td><td class="num">${dsrFmt(v, u)}</td><td class="num">${dsrFmt(w, u)}</td><td class="num">${ecart}</td>
        <td>${dsrHorsBornes(v, u) ? "dénominateur à reprendre" : dsrACible(c) ? (v == null ? "ND" : ragLabel(rag)) : (c === "cpn1" ? "aucune cible nationale" : "sans cible au registre")}</td></tr>`;
    }).join("");
    traceurs = card("Indicateurs traceurs · " + cidMois(per), "Relevé national, comparaison au même mois de " + n1.slice(0, 4),
      `<table class="tbl-s"><thead><tr><th scope="col">Indicateur</th><th scope="col" class="num">${per.slice(0, 4)}</th><th scope="col" class="num">${n1.slice(0, 4)}</th>
        <th scope="col" class="num">Évolution</th><th scope="col">Statut</th></tr></thead><tbody>${lignes}</tbody></table>`, "Source : " + pevSource(DSRN.meta.source));
    const typeLib = { superieur_100: "valeur supérieure à 100 %, dénominateur à vérifier avec la DSR",
      cascade_cpn_incoherente: "incohérence entre CPN 1 et CPN 4, définition à vérifier",
      valeur_negative: "valeur négative" };
    const an = (DSRN.anomalies || []).filter(a => a.periode === per && DSRN.indicateurs[a.indicateur]);
    const pl = an.length > 1 ? "s" : "";
    if (an.length) signalements = card("Signalements de qualité · " + cidMois(per), `${an.length} valeur${pl} signalée${pl} dans le relevé national, affichée${pl} sans correction`,
      `<ul class="dsrv-anom">${an.map(a => `<li><strong>${DSRN.indicateurs[a.indicateur].libelle}</strong> : ${dsrFmt(a.valeur, dsrUnite(DSRN.indicateurs[a.indicateur].unite))}, ${typeLib[a.type] || "type de signalement non décrit"}</li>`).join("")}</ul>`, "");
  }

  return { crumbs, html:
    `<div class="content">
      <div class="dsr-ck dsrv-ck">
        ${hero}
        <div class="ck2-grid">${tuiles.map(dsrTuile).join("")}</div>
      </div>
      ${cibleAcc != null ? cidTestCible("dsrn:acc_qualifie", cibleAcc) : ""}
      ${traceurs}
      ${signalements}
      ${card("Indicateurs retenus par la direction", "Cadre de suivi SMNI et indicateurs adossés à la consultation prénatale",
        `<div class="cid-res-note">L'état d'alimentation des ${DSR_RETENUS.length} indicateurs retenus par la direction est tenu dans le registre
          transversal du CID, à côté de celui des autres directions et programmes.</div>
         <button class="chc-tab" onclick="selectSub('cadre','cadre-suivi')">Ouvrir le registre des indicateurs</button>`, "")}
    </div>` };
};
