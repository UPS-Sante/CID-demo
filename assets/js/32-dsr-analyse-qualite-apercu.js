"use strict";
/* ==============================================================
   DSR · ANALYSE APPROFONDIE
   Meme grammaire que l'analyse PEV : croisement programmatique et
   logistique, cascade du continuum, concentration du deficit,
   inference et equite. Sources reelles, aucune valeur corrigee.
============================================================== */
let DSRDD = null;
cidJSON("dsr_deepdive.json")
  .then(j => { DSRDD = j; if (state.sub === "dsr-deepdive") renderMain(); }).catch(() => {});

VIEWS["dsr-deepdive"] = () => {
  const crumbs = ["Santé Reproductive", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Direction de la Santé de la Reproduction · DSR</div>
    <div class="ph-title">Analyse approfondie de la santé reproductive</div>`;
  if (!DSRDD) return { crumbs, html: et + `<div class="ph-sub">Analyse en cours de chargement.</div></div>` };

  const D = DSRDD, M = D.meta, I = D.inference, S = D.saison;
  const Q = D.quadrant.filter(q => q.couv != null && q.stock != null);
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const vg = x => String(x).replace(".", ",");

  const par = D.quadrant.filter(q => q.deficit > 0).sort((a, b) => b.deficit - a.deficit);
  let c = 0, n80 = 0; for (const q of par) { c += q.deficit; n80++; if (c >= 0.8 * M.total_deficit) break; }
  const casc = D.cascade.filter(x => x.v != null && x.v <= 110 && x.v >= 10);
  const susp = D.cascade.filter(x => x.v == null || x.v > 110 || x.v < 10);

  /* ---------- constats ---------- */
  const constats = ``;

  /* ---------- cascade du continuum ---------- */
  const mxc = 100;
  const cascHtml = casc.map((x, i) => {
    const prec = i ? casc[i - 1].v : null;
    const perte = prec != null ? Math.round((prec - x.v) * 10) / 10 : null;
    return `<div class="pd-c-row"><div class="pd-c-lbl">${x.etape}<small>${x.lib}</small></div>
      <div class="pd-c-bars">
        <span class="pd-c-b b1" style="width:${(100 * Math.min(x.v, mxc) / mxc).toFixed(1)}%;top:9px;background:${
          x.v >= 80 ? "#2E6B3F" : x.v >= 60 ? "#B4913C" : "#A02233"}">${d1(x.v)}%</span>
        ${perte != null && perte > 0 ? `<span class="pd-c-perte">− ${d1(perte)} pts</span>` : ""}
      </div></div>`; }).join("");
  const cascNote = ``;

  /* ---------- nuage couverture x stock ---------- */
  const W = 680, H = 400, PL = 58, PR = 112, PT = 24, PB = 46;
  const iw = W - PL - PR, ih = H - PT - PB;
  const sMax = Math.max(...Q.map(q => q.stock)) * 1.1;
  const X = v => PL + iw * Math.min(v, 110) / 110, Y = v => PT + ih - ih * v / sMax;
  const rMax = Math.max(...Q.map(q => q.naiss));
  let g = `<rect x="${PL}" y="${PT}" width="${X(M.cible_acc) - PL}" height="${ih}" fill="#F3D8DA" opacity=".3"/>
           <rect x="${X(M.cible_acc)}" y="${PT}" width="${PL + iw - X(M.cible_acc)}" height="${ih}" fill="#D8EBDD" opacity=".35"/>`;
  for (let k = 0; k <= 4; k++) { const y = PT + ih - ih * k / 4;
    g += `<line x1="${PL}" y1="${y}" x2="${PL + iw}" y2="${y}" stroke="#DEE0E3"/>
          <text x="${PL - 8}" y="${y + 4}" text-anchor="end" class="pd-ax">${nb(sMax * k / 4)}</text>`; }
  [0, 25, 50, 75, 100].forEach(v => {
    g += `<line x1="${X(v)}" y1="${PT}" x2="${X(v)}" y2="${PT + ih}" stroke="#DEE0E3"/>
          <text x="${X(v)}" y="${PT + ih + 16}" text-anchor="middle" class="pd-ax">${v}%</text>`; });
  g += `<line x1="${X(M.cible_acc)}" y1="${PT}" x2="${X(M.cible_acc)}" y2="${PT + ih}" stroke="#1F3864" stroke-width="1.5" stroke-dasharray="5 3"/>
        <text x="${X(M.cible_acc) + 5}" y="${PT + 11}" class="pd-zone-lbl" fill="#1F3864">Cible ${d1(M.cible_acc)}%</text>`;
  const poses = [], lbls = [];
  Q.slice().sort((a, b) => b.naiss - a.naiss).forEach(q => {
    const r = 5 + 13 * Math.sqrt(q.naiss / rMax), cx = X(q.couv), cy = Y(q.stock);
    const col = q.couv >= M.cible_acc ? "#2E6B3F" : q.couv >= 50 ? "#B4913C" : "#A02233";
    g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity=".58"
        stroke="${col}" stroke-width="1.4"><title>${q.nom} · ${d1(q.couv)}% assistés · ${nb(q.stock)} unités d'oxytocine · ${nb(q.naiss)} naissances</title></circle>`;
    if (!(q.deficit > M.total_deficit * 0.04 || q.couv >= M.cible_acc)) return;
    let ly = cy + 3.5, lx = cx + r + 5, anc = "start", k = 0;
    if (lx + q.nom.length * 5.2 > PL + iw + PR - 6) { lx = cx - r - 5; anc = "end"; }
    while (poses.some(o => Math.abs(o.y - ly) < 11 && Math.abs(o.x - lx) < 76) && k < 8) { ly += 11.5; k++; }
    poses.push({ x: lx, y: ly });
    lbls.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anc}" class="pd-pt-lbl">${q.nom}</text>`);
  });
  g += lbls.join("");
  g += `<text x="${PL + iw / 2}" y="${H - 8}" text-anchor="middle" class="pd-axt">Accouchements assistés, moyenne du semestre</text>
        <text transform="translate(15,${PT + ih / 2}) rotate(-90)" text-anchor="middle" class="pd-axt">Stock d'oxytocine, unités</text>`;
  const nuage = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg>
    <div class="pd-leg"><span><i style="background:#A02233"></i>Moins de 50%</span>
      <span><i style="background:#B4913C"></i>50% à la cible</span>
      <span><i style="background:#2E6B3F"></i>À la cible ou au-dessus</span>
      <span>Aire du cercle : naissances attendues</span></div>`;

  /* ---------- concentration ---------- */
  let cum = 0;
  const pareto = par.slice(0, 10).map(q => { cum += q.part;
    return `<div class="pd-par"><span class="pd-par-n">${q.nom}</span>
      <span class="pd-par-t"><span class="pd-par-f" style="width:${(100 * q.deficit / par[0].deficit).toFixed(1)}%;background:${cum <= 80 ? "#A02233" : "#C6C8CB"}"></span></span>
      <span class="pd-par-v"><b>${nb(q.deficit)}</b> · ${d1(cum)}%</span></div>`; }).join("");

  /* ---------- inference ---------- */
  const iW = 660;
  const bar = (r, lbl, col, note) => {
    const x0 = iW / 2, sc = (iW / 2 - 90);
    return `<div style="margin-bottom:13px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
      <span style="font-weight:600;color:var(--ink)">${lbl}</span><span style="color:var(--muted)">${note}</span></div>
      <svg viewBox="0 0 ${iW} 26" style="width:100%;height:26px;display:block">
        <line x1="0" y1="13" x2="${iW}" y2="13" stroke="#DEE0E3"/>
        <line x1="${x0}" y1="2" x2="${x0}" y2="24" stroke="#6E7073" stroke-width="1.2"/>
        <rect x="${(x0 - sc * I.rmin).toFixed(1)}" y="4" width="${(2 * sc * I.rmin).toFixed(1)}" height="18" fill="#E4E6E9"/>
        <rect x="${(r < 0 ? x0 + sc * r : x0).toFixed(1)}" y="8" width="${Math.abs(sc * r).toFixed(1)}" height="10" fill="${col}" rx="2"/>
        <text x="${(x0 + sc * r + (r < 0 ? -6 : 6)).toFixed(1)}" y="17" text-anchor="${r < 0 ? "end" : "start"}"
          style="font-size:11px;font-weight:700;fill:${col}">r = ${vg(r)}</text>
      </svg></div>`; };
  const infer = bar(I.r_brut, "Corrélation brute entre provinces, stock et couverture", "#A02233", "lecture trompeuse")
    + bar(I.r, "Effet du stock du mois précédent, écarts intra-province", "#2E6B3F", `p = ${vg(I.p)} · non significatif`)
    + ``;

  /* ---------- saisonnalite ---------- */
  const mois = ["", "Janv", "Févr", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];
  const sW = 640, sH = 180, sPL = 40, sPB = 30;
  const siw = sW - sPL - 12, sih = sH - sPB - 12;
  const vals = S.mois.map(m => [S.profil[m].a2025, S.profil[m].a2026]).flat().filter(v => v != null);
  const smx = Math.max(...vals) * 1.15, bw = siw / S.mois.length;
  let sg = "";
  for (let k = 0; k <= 3; k++) { const y = 12 + sih - sih * k / 3;
    sg += `<line x1="${sPL}" y1="${y}" x2="${sPL + siw}" y2="${y}" stroke="#DEE0E3"/>
           <text x="${sPL - 6}" y="${y + 4}" text-anchor="end" class="pd-ax">${Math.round(smx * k / 3)}%</text>`; }
  S.mois.forEach((m, i) => {
    [["a2025", "#8C5A2E", 0], ["a2026", "#1F3864", 1]].forEach(([k, col, o]) => {
      const v = S.profil[m][k]; if (v == null) return;
      const h = sih * v / smx;
      sg += `<rect x="${(sPL + i * bw + bw * (0.15 + o * 0.36)).toFixed(1)}" y="${(12 + sih - h).toFixed(1)}"
        width="${(bw * 0.32).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}" rx="1.5"><title>${mois[m]} ${k.slice(1)} · ${d1(v)}%</title></rect>`; });
    sg += `<text x="${(sPL + i * bw + bw / 2).toFixed(1)}" y="${12 + sih + 16}" text-anchor="middle" class="pd-ax">${mois[m]}</text>`;
  });
  const saison = `<svg viewBox="0 0 ${sW} ${sH}" style="width:100%;height:auto;display:block">${sg}</svg>
    <div class="pd-leg"><span><i style="background:#8C5A2E"></i>2025</span><span><i style="background:#1F3864"></i>2026</span></div>
    `;

  /* ---------- equite ---------- */
  const equite = `<div>${D.quintiles.map((v, i) => {
      const col = v >= M.cible_acc ? "#2E6B3F" : v >= 60 ? "#B4913C" : v >= 40 ? "#AF4E10" : "#A02233";
      return `<div class="pd-par"><span class="pd-par-n">Quintile ${i + 1}${i === 0 ? " · le plus bas" : i === 4 ? " · le plus haut" : ""}</span>
        <span class="pd-par-t"><span class="pd-par-f" style="width:${Math.min(100, v).toFixed(1)}%;background:${col}"></span></span>
        <span class="pd-par-v"><b>${d1(v)}%</b></span></div>`; }).join("")}
    <div style="font-size:10.5px;color:var(--muted);margin-top:6px">Échelle commune de 0 à 100%. La cible est de ${d1(M.cible_acc)}%.</div></div>
    `;


  /* ---------- decomposition de la variance ---------- */
  const V = D.variance || {}, MO = D.mortalite || {}, RT = D.retention || {}, SB = D.stabilite || [];
  const variance = `<div>${Object.entries(V).map(([k, v]) => {
      const col = v.part >= 70 ? "#1F3864" : v.part >= 40 ? "#B4913C" : "#8C5A2E";
      return `<div class="pd-par"><span class="pd-par-n">${v.lib}</span>
        <span class="pd-par-t"><span class="pd-par-f" style="width:${v.part.toFixed(1)}%;background:${col}"></span></span>
        <span class="pd-par-v"><b>${d1(v.part)}%</b></span></div>`; }).join("")}
    <div style="font-size:10.5px;color:var(--muted);margin-top:6px">Part de la variance totale qui sépare les provinces entre elles. Le complément est la variation d'un mois à l'autre au sein d'une même province.</div></div>
    `;

  /* ---------- gradient de mortalite ---------- */
  const barM = (r, lbl, col, note) => {
    const iW = 660, x0 = iW / 2, sc = iW / 2 - 90;
    return `<div style="margin-bottom:13px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
      <span style="font-weight:600;color:var(--ink)">${lbl}</span><span style="color:var(--muted)">${note}</span></div>
      <svg viewBox="0 0 ${iW} 26" style="width:100%;height:26px;display:block">
        <line x1="0" y1="13" x2="${iW}" y2="13" stroke="#DEE0E3"/>
        <line x1="${x0}" y1="2" x2="${x0}" y2="24" stroke="#6E7073" stroke-width="1.2"/>
        <rect x="${(x0 - sc * MO.rmin).toFixed(1)}" y="4" width="${(2 * sc * MO.rmin).toFixed(1)}" height="18" fill="#E4E6E9"/>
        <rect x="${(r < 0 ? x0 + sc * r : x0).toFixed(1)}" y="8" width="${Math.abs(sc * r).toFixed(1)}" height="10" fill="${col}" rx="2"/>
        <text x="${(x0 + sc * r + (r < 0 ? -6 : 6)).toFixed(1)}" y="17" text-anchor="${r < 0 ? "end" : "start"}"
          style="font-size:11px;font-weight:700;fill:${col}">r = ${vg(r)}</text></svg></div>`; };
  const mortal = barM(MO.r_brut, "Entre provinces, moyennes de la période", "#A02233", `p = ${vg(MO.p_brut)} · significatif`)
    + barM(MO.r, "Dans le temps, écarts de chaque province à sa propre moyenne", "#2E6B3F", `p = ${vg(MO.p)} · non significatif`)
    + ``;

  /* ---------- residus de retention ---------- */
  const rr = RT.prov || [];
  const mxr = Math.max(...rr.map(x => Math.abs(x.res)), 1);
  const reten = `<div>${rr.slice().sort((a, b) => a.res - b.res).map(x => {
      const w = 50 * Math.abs(x.res) / mxr, neg = x.res < 0;
      return `<div class="pd-par" style="grid-template-columns:132px 1fr 96px">
        <span class="pd-par-n">${x.pr}</span>
        <span class="pd-par-t" style="position:relative;background:#F0F2F5">
          <span style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:#989A9D"></span>
          <span class="pd-par-f" style="position:absolute;top:0;bottom:0;left:${neg ? 50 - w : 50}%;width:${w}%;
            background:${neg ? "#A02233" : "#2E6B3F"};border-radius:2px"></span></span>
        <span class="pd-par-v"><b style="color:${neg ? "#A02233" : "#2E6B3F"}">${x.res > 0 ? "+" : ""}${d1(x.res)}</b> pts</span></div>`;
    }).join("")}</div>
    `;


  /* ---------- convergence ---------- */
  const CV2 = D.convergence || { prov: [] }, CT = D.contribution || { prov: [] }, MX = D.matrice;
  const cW = 660, cH = 300, cPL = 52, cPR = 100, cPT = 18, cPB = 44;
  const ciw = cW - cPL - cPR, cih = cH - cPT - cPB;
  const dx = CV2.prov.map(x => x.debut), dy = CV2.prov.map(x => x.evo);
  const xmin = 0, xmax = Math.max(...dx) * 1.08;
  const ymin = Math.min(...dy, 0) * 1.2, ymax = Math.max(...dy, 0) * 1.2;
  const CX = v => cPL + ciw * (v - xmin) / (xmax - xmin);
  const CY = v => cPT + cih - cih * (v - ymin) / (ymax - ymin);
  let cg = "";
  for (let k = 0; k <= 4; k++) { const y = cPT + cih - cih * k / 4;
    cg += `<line x1="${cPL}" y1="${y}" x2="${cPL + ciw}" y2="${y}" stroke="#DEE0E3"/>
      <text x="${cPL - 7}" y="${y + 4}" text-anchor="end" class="pd-ax">${d1(ymin + (ymax - ymin) * k / 4)}</text>`; }
  [0, 25, 50, 75, 100].filter(v => v <= xmax).forEach(v => {
    cg += `<line x1="${CX(v)}" y1="${cPT}" x2="${CX(v)}" y2="${cPT + cih}" stroke="#DEE0E3"/>
      <text x="${CX(v)}" y="${cPT + cih + 16}" text-anchor="middle" class="pd-ax">${v}%</text>`; });
  cg += `<line x1="${cPL}" y1="${CY(0).toFixed(1)}" x2="${cPL + ciw}" y2="${CY(0).toFixed(1)}" stroke="#6E7073" stroke-width="1.2"/>
    <text x="${cPL + 4}" y="${(CY(0) - 5).toFixed(1)}" class="pd-zone-lbl">Progression</text>
    <text x="${cPL + 4}" y="${(CY(0) + 13).toFixed(1)}" class="pd-zone-lbl">Recul</text>`;
  const my2 = dy.reduce((a, b) => a + b, 0) / dy.length, mx2 = dx.reduce((a, b) => a + b, 0) / dx.length;
  cg += `<line x1="${CX(xmin)}" y1="${CY(my2 + CV2.pente * (xmin - mx2)).toFixed(1)}"
    x2="${CX(xmax)}" y2="${CY(my2 + CV2.pente * (xmax - mx2)).toFixed(1)}" stroke="#B4913C" stroke-width="2" stroke-dasharray="6 3"/>`;
  const cpos = [];
  CV2.prov.forEach(x => {
    const cx = CX(x.debut), cy = CY(x.evo);
    const col = x.evo >= 0 ? "#2E6B3F" : "#A02233";
    cg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="${col}" fill-opacity=".7" stroke="${col}" stroke-width="1.3">
      <title>${x.pr} · départ ${d1(x.debut)}% · arrivée ${d1(x.fin)}% · ${x.evo >= 0 ? "+" : ""}${d1(x.evo)} pts</title></circle>`;
    let ly = cy + 3.5, lx = cx + 8, k = 0;
    while (cpos.some(o => Math.abs(o.y - ly) < 11 && Math.abs(o.x - lx) < 80) && k < 9) { ly += 11; k++; }
    cpos.push({ x: lx, y: ly });
    cg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" class="pd-pt-lbl">${x.pr}</text>`;
  });
  cg += `<text x="${cPL + ciw / 2}" y="${cH - 6}" text-anchor="middle" class="pd-axt">Niveau au départ, premier semestre</text>
    <text transform="translate(13,${cPT + cih / 2}) rotate(-90)" text-anchor="middle" class="pd-axt">Évolution, points</text>`;
  const conv = `<svg viewBox="0 0 ${cW} ${cH}" style="width:100%;height:auto;display:block">${cg}</svg>
    `;

  /* ---------- contribution ---------- */
  const cmax = Math.max(...CT.prov.map(x => Math.abs(x.contrib)), 0.1);
  const contrib = `<div>${CT.prov.slice().reverse().map(x => {
      const w = 46 * Math.abs(x.contrib) / cmax, neg = x.contrib < 0;
      return `<div class="pd-par" style="grid-template-columns:132px 1fr 128px">
        <span class="pd-par-n">${x.pr}</span>
        <span class="pd-par-t" style="position:relative;background:#F0F2F5">
          <span style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:#989A9D"></span>
          <span class="pd-par-f" style="position:absolute;top:0;bottom:0;left:${neg ? 50 - w : 50}%;width:${w}%;
            background:${neg ? "#A02233" : "#2E6B3F"};border-radius:2px"></span></span>
        <span class="pd-par-v"><b style="color:${neg ? "#A02233" : "#2E6B3F"}">${x.contrib > 0 ? "+" : ""}${vg(x.contrib)}</b> pt · poids ${d1(x.poids)}%</span></div>`;
    }).join("")}</div>
    `;

  /* ---------- matrice de correlation ---------- */
  const colR = r => r == null ? "#E4E6E9" : r >= .8 ? "#1F3864" : r >= .6 ? "#4E6FA0" : r >= .4 ? "#AFC0DB"
    : r > -.4 ? "#EDEFF2" : r > -.6 ? "#DCC084" : "#A02233";
  const txtR = r => r == null ? "#5D5F62" : (r >= .6 || r <= -.6) ? "#fff" : "#181A1D";
  const matrice = `<div style="overflow-x:auto"><table class="qc-hm" style="border-spacing:2px">
    <thead><tr><th class="l"></th>${MX.lib.map(l => `<th style="width:auto;font-size:9.5px;padding:0 4px 6px">${l}</th>`).join("")}</tr></thead>
    <tbody>${MX.m.map((row, i) => `<tr><td class="l">${row.lib}</td>${row.r.map((r, j) => `
      <td style="width:auto;height:30px;background:${colR(r)};color:${txtR(r)};font-size:11.5px;font-weight:700;text-align:center"
        title="${MX.lib[i]} et ${MX.lib[j]} · r = ${r == null ? "ND" : vg(r)}">${i === j ? "—" : (r == null ? "ND" : vg(r))}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div>
    `;

  /* ---------- priorites ---------- */
  const actions = `
    
    
    
    `;

  return { crumbs, html: et +
    `<div class="ph-sub">Croisement des variables programmatiques et logistiques sur ${M.periode},
      ${M.n_prov} provinces. Sources : ${M.source_prog} ; ${M.source_log}.</div></div>
    <div class="content">
      ${constats}
      <div class="pd-grid2">
        ${card("Couverture et stock d'oxytocine", "Chaque cercle est une province · l'aire vaut les naissances attendues", `<div class="pd-scatter">${nuage}</div>`)}
        ${card("Concentration du déficit", `${nb(M.total_deficit)} naissances sans personnel qualifié`, pareto)}
      </div>
      ${card("Continuum de soins par étape", "Couverture nationale moyenne du semestre", `<div class="pd-casc">${cascHtml}</div>${cascNote}`)}
      ${card("Stock et activité du mois suivant", "Test d'association intra-province, activité du mois contre stock du mois précédent", infer)}
      ${card("Profil mensuel, 2025 contre 2026", "Accouchements assistés, mois communs aux deux années", saison)}
      ${card("Décomposition de la variance", "Décomposition de la variance entre provinces et dans le temps", variance)}
      ${card("Accouchement assisté et mortalité maternelle", "Gradient de mortalité maternelle hospitalière, deux niveaux de lecture", mortal)}
      ${card("Écart au niveau attendu d'après la CPN 1", "Écart au niveau attendu compte tenu de la CPN 1", reten)}
      ${card("Équité entre provinces", "Accouchements assistés par quintile de provinces",
        equite + cidTestClassement("dsr:acc_qualifie"))}
      ${card("Convergence entre provinces", "Niveau de départ et évolution sur la période, accouchements assistés", conv)}
      ${card("Contribution des provinces à l'évolution nationale", "Contribution de chaque province à l'évolution nationale, pondérée par sa cohorte", contrib)}
      ${card("Corrélations entre indicateurs", "Corrélations entre moyennes provinciales", matrice)}

      ${""}
    </div>` };
};


/* ==============================================================
   DSR · QUALITE ET COMPLETUDE  (rattachee au Systeme d'information)
============================================================== */
let DSRQ = null;
cidJSON("dsr_qualite.json")
  .then(j => { DSRQ = j; if (state.sub === "dpsis-dsr-qual") renderMain(); }).catch(() => {});

VIEWS["dpsis-dsr-qual"] = () => {
  const crumbs = ["Système d'Information", "Qualité des séries DSR"];
  const et = `<div class="ph"><div class="ph-tag">Accompagnement des directions · CID</div>
    <div class="ph-title">La moitié des indicateurs DSR n'est pas pilotable en l'état</div>`;
  if (!DSRQ) return { crumbs, html: et + `<div class="ph-sub">Contrôle en cours de chargement.</div></div>` };
  const Q = DSRQ, M = Q.meta;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const RAGN = { g: "green", y: "yellow", o: "orange", r: "red" };
  const kk = (l, v, u, d, c) => kpi(l, v, u, d, "", "flat", RAGN[c] || "na");

  const tete =
    kk("Complétude des séries", d1(M.completude), " %", `${nb(M.cells)} cellules contrôlées, ${nb(M.vides)} vides`, M.completude >= 98 ? "g" : "y") +
    kk("Observations signalées", d1(M.part), " %", `${nb(M.n_anom)} écarts relevés, aucun corrigé`, M.part > 10 ? "o" : "g") +
    kk("Indicateurs non pilotables", Q.struct.length, ` /${M.n_ind}`, "Valeurs incompatibles avec leur définition", "r") +
    kk("Périmètre", M.n_ind, " indicateurs", `${M.n_prov} provinces · ${M.n_mois} mois · ${M.periode}`, "g");

  /* indicateurs structurellement faux */
  const struct = `<table class="qc-tbl"><thead><tr><th>Indicateur</th><th>Moyenne nationale</th>
    <th>Lecture</th><th>Conséquence</th></tr></thead><tbody>${
    Q.struct.slice().sort((a, b) => b.moy - a.moy).map(x =>
      `<tr><td><b>${x.lib}</b></td><td><span class="qc-tag ${x.moy > 115 ? "sup150" : "saut"}">${d1(x.moy)}%</span></td>
       <td>${x.motif.charAt(0).toUpperCase() + x.motif.slice(1)}</td>
       <td>Aucune cible chiffrée ne peut être fixée sur cette série tant que la définition n'est pas rétablie.</td></tr>`).join("")}
    </tbody></table>
    `;

  /* matrice de completude */
  const PER = Q.per, PROV = Q.prov;
  const anProv = Q.par_prov || {};
  const lignes = PROV.map(pr => {
    const g = Q.grille[pr] || [];
    const tds = PER.map((p, i) => {
      const v = g[i];
      const c = v == null ? "#E4E6E9" : v > 110 ? "#A02233" : v >= 80 ? "#8FBF9F" : v >= 50 ? "#DCC084" : "#E0A48C";
      return `<td style="background:${c}" title="${pr} · ${p} · ${v == null ? "non disponible" : d1(v) + "%"}"></td>`;
    }).join("");
    return `<tr><td class="l">${pr}</td>${tds}<td class="an">${anProv[pr] || 0}</td></tr>`; }).join("");
  const entete = PER.map(p => p.slice(5) === "01" ? `<th style="color:#1F3864">${p.slice(0, 4)}</th>` : `<th></th>`).join("");
  const matrice = `<div style="overflow-x:auto"><table class="qc-hm">
    <thead><tr><th class="l">Province</th>${entete}<th class="an" style="font-size:9px">Signalés</th></tr></thead>
    <tbody>${lignes}</tbody></table></div>
    <div class="pd-leg"><span><i style="background:#8FBF9F"></i>80% et plus</span>
      <span><i style="background:#DCC084"></i>50 à 80%</span>
      <span><i style="background:#E0A48C"></i>Moins de 50%</span>
      <span><i style="background:#A02233"></i>Au-dessus de 110%</span>
      <span><i style="background:#E4E6E9"></i>Non disponible</span>
      <span>Accouchements assistés, ${PER.length} mois</span></div>`;

  /* routage */
  const dirs = `<div class="qc-dir">
    <div class="qc-d a"><div class="qc-d-h"><span class="qc-d-t">DSR</span><span class="qc-d-n">${nb(Q.par_dir["DSR"] || 0)}</span></div>
      <div class="qc-d-c">${Q.par_type.saut || 0} ruptures de série d'un mois sur l'autre, ${Q.par_type.negatif || 0} valeurs
      négatives et ${Q.par_type.hors_borne || 0} valeurs hors des bornes cliniquement plausibles. S'y ajoutent les
      huit indicateurs dont la formule d'agrégation est à reprendre.</div>
      </div>
    <div class="qc-d b"><div class="qc-d-h"><span class="qc-d-t">DPSIS et INSEED</span><span class="qc-d-n">${nb(Q.par_dir["DPSIS et INSEED"] || 0)}</span></div>
      <div class="qc-d-c">Taux au-dessus de 110%, dont ${Q.par_type.sup150 || 0} au-dessus de 150%. Même origine
      qu'en vaccination : des projections de population qui ne correspondent plus aux effectifs rapportés.</div>
      </div>
    <div class="qc-d c"><div class="qc-d-h"><span class="qc-d-t">Complétude</span><span class="qc-d-n">${d1(M.completude)}%</span></div>
      <div class="qc-d-c">La saisie de terrain tient. ${nb(M.vides)} cellules vides sur ${nb(M.cells)}, concentrées
      sur TD2 et sur les stocks. Tibesti porte le plus de manques avec ${Q.manque_prov["Tibesti"] || 0} cellules.</div>
      </div></div>`;

  const ordre = { negatif: 0, sup150: 1, hors_borne: 2, saut: 3, sup110: 4 };
  const lib = { sup150: "Au-dessus de 150%", sup110: "Au-dessus de 110%", saut: "Rupture de série",
                negatif: "Valeur négative", hors_borne: "Hors bornes" };
  const ech = Q.anomalies.slice().sort((a, b) => (ordre[a.t] - ordre[b.t]) || (Math.abs(b.v) - Math.abs(a.v))).slice(0, 12);
  const anTable = `<table class="qc-tbl"><thead><tr><th>Type</th><th>Province</th><th>Indicateur</th>
    <th>Période</th><th>Valeur</th><th>Lecture</th></tr></thead><tbody>${
    ech.map(a => `<tr><td><span class="qc-tag ${a.t === "hors_borne" ? "saut" : a.t}">${lib[a.t]}</span></td>
      <td><b>${a.pr}</b></td><td>${a.i}</td><td>${a.p}</td><td>${d1(a.v)}</td><td>${a.d}</td></tr>`).join("")}
    </tbody></table>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Contrôle systématique de ${M.n_ind} indicateurs sur ${M.n_prov} provinces et
      ${M.n_mois} mois. Le CID ne corrige pas les données des directions : il rend l'écart visible, le qualifie
      et l'adresse.</div></div>
    <div class="content">
      <div class="kpi-grid">${tete}</div>
      ${card("Indicateurs dont la définition est à reprendre", "Valeurs nationales incompatibles avec l'unité déclarée", struct)}
      ${card("Complétude et cohérence, province par mois", "Chaque case est un relevé mensuel d'accouchements assistés", matrice)}
      ${card("Écarts par direction productrice", "Répartition des écarts par direction productrice", dirs)}
      ${card("Écarts les plus marqués", "Relevés tels qu'ils figurent dans les systèmes sources", anTable)}
    </div>` };
};


/* ==============================================================
   DSR · COCKPIT DU PROGRAMME
   Les tuiles sont construites depuis le registre : un indicateur y
   entre parce que la direction l'a retenu et qu'un releve l'alimente,
   non parce qu'il a ete choisi pour la vue. Le cadre commande
   l'affichage, l'inverse produirait deux listes a tenir.
============================================================== */
/* Rendu d'une tuile, identique a celui du cockpit du Ministre : numero,
   verdict colore, valeur, courbe de rappel, cible et variation. Un
   indicateur sans cible chiffree porte son repere a la place. */
function dsrTuile(o) {
  const ragCol = { green: "#2E7D32", yellow: "#C9A227", orange: "#D97B29", red: "#B3372F", na: "#989A9D" };
  const col = ragCol[o.rag] || ragCol.na;
  const red = o.rag === "red";
  const ndv = (o.value == null || String(o.value).includes("NaN"));
  const val = ndv ? "ND" : String(o.value).replace(".", ",");
  const verdict = o.horsBornes ? "Hors bornes" : o.rag === "" ? "Suivi" : ragLabel(o.rag);
  return `<div class="ck2-tile${red ? " ck2-red" : ""}" style="--rc:${col}">
    <div class="ck2-top">
        <span></span>
      <span class="ck2-stat" style="color:${col}">${red ? '<span class="ck2-dot"></span>' : ''}${verdict}</span>
    </div>
    <div class="ck2-label">${o.label}</div>
    <div class="ck2-cat">${o.category}</div>
    <div class="ck2-mid">
      <div class="ck2-val">${val}${ndv ? '' : `<span class="ck2-unit">${o.unit}</span>`}</div>
      <div class="ck2-spark">${miniSpark(o.sparkData || [], red ? "#B3372F" : (o.sparkColor || "#1F3864"))}</div>
    </div>
    <div class="ck2-foot">
      <span class="ck2-target">${o.horsBornes ? "dénominateur à reprendre" : o.target}</span>
      <span class="ck2-delta ${o.trendDir}">${o.trend}</span>
    </div>
  </div>`;
}

function dsrTuilesCockpit() {
  const reg = CID_CADRE.filter(i => i.dir === "DSR" && i.code && i.tuile);
  const lien = { cpn1: ["dsr", "dsr-mat"], cpn4: ["dsr", "dsr-mat"], acc_qualifie: ["dsr", "dsr-mat"],
    mort_mat_hosp: ["dsr", "dsr-mat"], cesarienne: ["dsr", "dsr-mat"], cpon: ["dsr", "dsr-mat"],
    deces_neonat: ["dsr", "dsr-neonat"], faible_poids: ["dsr", "dsr-neonat"],
    prev_contra: ["dsr", "dsr-pf"], accept_pp: ["dsr", "dsr-pf"] };
  /* Libelles courts : le registre porte l'intitule complet, la tuile
     n'en garde que ce qui se lit d'un coup d'oeil. */
  const court = { mort_mat_hosp: "Mortalité maternelle hospitalière", cpn1: "Couverture CPN 1",
    cpn4: "Couverture CPN 4", acc_qualifie: "Accouchements assistés", cesarienne: "Taux de césarienne",
    cpon: "Couverture CPoN", deces_neonat: "Décès néonatals précoces",
    faible_poids: "Faible poids de naissance", prev_contra: "Prévalence contraceptive",
    accept_pp: "Post-partum immédiat" };
  const cat = { "Santé maternelle": "Santé maternelle · DSR", "Santé de l'enfant": "Santé néonatale · DSR",
    "Planification familiale": "Planification familiale · DSR" };

  return reg.map((i, k) => {
    const t = i.tuile;
    let v = null, per = null, serie = {};
    if (i.niv === "provincial") {
      /* Indicateur tenu au seul niveau provincial : la mediane des provinces
         est retenue, une moyenne de taux sans denominateur commun n'ayant
         pas de sens. */
      const m = (typeof dsrMedianeProv === "function") ? dsrMedianeProv(i.code) : null;
      v = m && m.v != null ? m.v : null; per = m ? m.p : null;
    } else if (DSRN && DSRN.indicateurs[i.code]) {
      serie = DSRN.indicateurs[i.code].serie || {};
      const d = cidDerniere(serie, DSRN.meta.mois_max);
      v = d.v; per = d.p;
    }
    const prec = per && serie[cidPrec(per)] != null ? serie[cidPrec(per)] : null;
    const delta = (v != null && prec != null) ? Math.round((v - prec) * 10) / 10 : null;
    const bon = delta == null ? null : (t.inverse ? delta <= 0 : delta >= 0);
    /* Une valeur au-dessus de 110% sur un taux de couverture ne dit rien de la
       performance : elle dit que le denominateur ne correspond pas au
       numerateur. Elle est signalee comme telle plutot que portee au vert. */
    const horsBornes = (v != null && i.unite === "%" && !t.inverse && v > 110);
    let rag = "na";
    if (v != null && !horsBornes) {
      if (t.cible == null) rag = "";
      else if (t.inverse) rag = v <= t.cible ? "green" : v <= t.cible * 1.5 ? "orange" : "red";
      else rag = pevRag(v, t.cible);
    }
    return {
      n: String(k + 1).padStart(2, "0"),
      label: court[i.code] || i.lib,
      category: cat[i.grp] || "DSR",
      value: v == null ? null : Math.round(v * 10) / 10,
      unit: i.unite === "/100 000" ? "/100k" : i.unite,
      target: t.cible == null ? (t.repere || "suivi") : (t.inverse ? "≤ " : "") + t.cible + (i.unite === "/100 000" ? "/100k" : i.unite),
      trend: delta == null ? "—" : (delta >= 0 ? "+" : "") + String(delta).replace(".", ","),
      trendDir: delta == null ? "flat" : bon ? "up" : "down",
      rag: rag,
      horsBornes: horsBornes,
      sparkData: Object.keys(serie).sort().map(p => serie[p]).filter(x => x != null),
      sparkColor: t.col,
      lien: lien[i.code] || null,
      periode: per
    };
  });
}

/* ==============================================================
   DSR · APERCU DU PROGRAMME (format ministre)
   Meme grammaire que l'apercu PEV. La vue d'ensemble est reprise
   en fin de page plutot que maintenue comme entree separee.
============================================================== */
VIEWS["dsr-apercu"] = () => {
  const crumbs = ["Santé Reproductive", "Aperçu du programme"];

  /* Fraicheur des relevés qui alimentent le programme, sur le modèle du
     cockpit du Ministre : chaque source dit sa dernière période couverte
     ou se déclare en attente. */
  const srcs = [
    { l: "Relevé national", ok: !!DSRN, p: DSRN ? DSRN.meta.mois_max : null },
    { l: "Relevé provincial", ok: !!DSRP, p: DSRP ? DSRP.meta.mois_max : null },
    { l: "Analyse approfondie", ok: !!DSRDD, p: DSRDD ? null : null },
    { l: "PNLP", ok: false, p: null },
    { l: "PNPTME", ok: false, p: null },
  ];
  const ticker = srcs.map(x => `<span class="cid-src ${x.ok ? "ok" : "off"}">${x.l}<em>${x.ok ? (x.p ? cidMoisC(String(x.p).slice(0, 7)) : "à jour") : "en attente"}</em></span>`).join("");
  const regD = CID_CADRE.filter(i => i.dir === "DSR");
  const regA = regD.filter(i => i.code).length;
  const heroDSR = `
    <div class="ck2-hero">
      <div class="ck2-hero-l">
        <div class="ck2-hero-kicker">Direction de la Santé de la Reproduction · Ministère de la Santé Publique et de la Prévention</div>
        <div class="ck2-hero-titre">Aperçu du programme</div>
        <div class="ck2-srcs">◷ ${dateMinistre()} &nbsp;·&nbsp; ${ticker}</div>
      </div>
      <div class="ck2-counts">
        <div class="ck2-count"><div class="ck2-count-val">23</div><div class="ck2-count-lib">provinces</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${regD.length}</div><div class="ck2-count-lib">indicateurs retenus</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${regA}</div><div class="ck2-count-lib">alimentés</div></div>
      </div>
    </div>`;
  const et = `<div class="ph"><div class="ph-tag">Direction de la Santé de la Reproduction · DSR</div>
    <div class="ph-title">Aperçu du programme</div>`;
  /* Le suivi de l'alimentation des indicateurs retenus ne dépend d'aucun
     calcul : il reste affiché même si l'analyse approfondie n'est pas chargée. */
  if (!DSRDD) return { crumbs, html: `<div class="ck2-wrap">${heroDSR}
      <div class="ck2-grid">${dsrTuilesCockpit().map(dsrTuile).join("")}</div></div>
    <div class="content">
      ${card("Indicateurs retenus par la direction", "Cadre de suivi SMNI et indicateurs adossés à la consultation prénatale",
        `<div class="cid-res-note">L'état d'alimentation des indicateurs retenus par la direction est tenu dans le registre transversal,
          sous <strong>Outils transversaux, Cadre d'indicateurs</strong>, où il se lit à côté de celui des autres directions.</div>
         <button class="chc-tab" onclick="selectSub('cadre','cadre-suivi')">Ouvrir le registre</button>`, "")}
    </div>` };

  const D = DSRDD, M = D.meta, I = D.inference, V = D.variance || {}, CV2 = D.convergence || {},
        CT = D.contribution || { prov: [] }, RT = D.retention || { prov: [] }, MO = D.mortalite || {};
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const vg = x => String(x).replace(".", ",");
  const RAGN = { g: "green", y: "yellow", o: "orange", r: "red" };
  const par = D.quadrant.filter(q => q.deficit > 0).sort((a, b) => b.deficit - a.deficit);
  let cu = 0, n80 = 0; for (const q of par) { cu += q.deficit; n80++; if (cu >= 0.8 * M.total_deficit) break; }
  const rr = (RT.prov || []).slice().sort((a, b) => a.res - b.res);

  /* --- veille --- */
  const sparkline = (arr, col) => {
    const v = arr.filter(x => x != null); if (v.length < 2) return "";
    const mn = Math.min(...v), mx = Math.max(...v), w = 52, h = 16;
    const pts = v.map((x, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - (mx === mn ? h / 2 : (x - mn) / (mx - mn) * h)).toFixed(1)}`).join(" ");
    return `<svg width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5"/></svg>`;
  };
  const serN = k => { const d = (DSRN && DSRN.indicateurs[k]) ? DSRN.indicateurs[k].serie : {};
    return Object.keys(d).sort().map(p => d[p]).filter(x => x != null); };
  const rag = (v, c) => v == null ? "" : v >= c ? "g" : v >= c * .85 ? "y" : v >= c * .65 ? "o" : "r";
  const K = (l, v, u, d, c, sp) => kpi(l, v, u, d, "", "flat", RAGN[c] || "na", false, sp || "");
  const veille =
    K("CPN 1", d1(D.cascade[0].v), " %", "Cible 95 · premier contact prénatal", rag(D.cascade[0].v, 95), sparkline(serN("cpn1"), "#8C4A5E")) +
    K("Accouchements assistés", d1(D.cascade[2].v), " %", `Cible ${d1(M.cible_acc)} · personnel qualifié`, rag(D.cascade[2].v, M.cible_acc), sparkline(serN("acc_qualifie"), "#8C4A5E")) +
    K("Naissances sans assistance", nb(M.total_deficit), "", `Semestre · ${n80} provinces en portent 80%`, "r") +
    K("Écart entre provinces", d1(D.quintiles[4] / D.quintiles[0]), " ×", `Du quintile bas à haut, ${d1(D.quintiles[0])}% contre ${d1(D.quintiles[4])}%`, "r") +
    K("Prévalence contraceptive", d1(D.quadrant.reduce((a, q) => a + (q.contra || 0), 0) / D.quadrant.length), " %", "Moyenne des provinces", "o") +
    K("Indicateurs non pilotables", (D.struct || []).length, " /16", "Définition à reprendre avant toute cible", "r");

  /* --- insights --- */
  const insights = `
    
    
    `;

  /* --- plan d'action --- */
  const plan = "";

  /* Situation, dans la grammaire du cockpit : le décompte des
     indicateurs par couleur ouvre la page, les constats la déplient. */
  const tuiles = dsrTuilesCockpit();
  const nRouge = tuiles.filter(t => t.rag === "red").length;
  const nOrange = tuiles.filter(t => t.rag === "orange").length;
  const nVert = tuiles.filter(t => t.rag === "green").length;
  const ins = [];
  ins.push({ n: "red", t: "Rupture entre la grossesse et la naissance",
    d: `${d1(D.cascade[0].v)}% des femmes entrent en consultation prénatale et ${d1(D.cascade[2].v)}% accouchent accompagnées.
        ${nb(M.total_deficit)} naissances sans personnel qualifié, concentrées dans ${n80} provinces.` });
  ins.push({ n: "orange", t: "La capitale porte la plus grande part du déficit",
    d: `${par[0].nom}, la mieux dotée en plateaux techniques, plafonne à ${d1(par[0].couv)}% et concentre ${d1(par[0].part)}% des naissances non couvertes.` });
  ins.push({ n: "orange", t: "L'écart entre provinces se creuse",
    d: `La dispersion entre provinces passe de ${d1(CV2.sd_debut)} à ${d1(CV2.sd_fin)} points sur la période. Sans ciblage explicite, l'écart se creuse.` });
  if ((D.struct || []).length) ins.push({ n: "red", t: "Indicateurs non pilotables",
    d: `${(D.struct || []).length} indicateurs nationaux portent des valeurs incompatibles avec leur définition et ne peuvent pas servir de base à une cible.` });
  const insDSR = `
    `;

  /* Les tuiles renvoient vers la vue de détail de leur composante. */
  setTimeout(() => {
    document.querySelectorAll(".dsr-ck .ck2-tile").forEach((el, i) => {
      const t = tuiles[i]; if (!t || !t.lien) return;
      el.classList.add("cid-cliquable");
      el.onclick = () => selectSub(t.lien[0], t.lien[1]);
    });
  }, 0);

  return { crumbs, html:
    `<div class="ck2-wrap dsr-ck">
      ${heroDSR}
      ${insDSR}
      <div class="ck2-grid">${tuiles.map(dsrTuile).join("")}</div>
    </div>
    <div class="content">
      
      ${cidTestCible("dsrn:acc_qualifie", M.cible_acc)}
      
      ${(() => { try { const v = VIEWS["dsr-overview"](state);
          return v.html.replace(/^[\s\S]*?<div class="content">/, "").replace(/<\/div>\s*$/, "");
        } catch (e) { return ""; } })()}
      ${""}
      ${card("Indicateurs retenus par la direction", "Cadre de suivi SMNI et indicateurs adossés à la consultation prénatale",
        `<div class="cid-res-note">L'état d'alimentation des ${DSR_RETENUS.length} indicateurs retenus par la direction est tenu dans le registre
          transversal du CID, où il se lit à côté de celui des autres directions et programmes.</div>
         <button class="chc-tab" onclick="selectSub('cadre','cadre-suivi')">Ouvrir le registre des indicateurs</button>`,
        "")}
    </div>` };
};
