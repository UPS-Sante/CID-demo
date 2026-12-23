"use strict";
/* ==============================================================
   PEV · ANALYSE APPROFONDIE
   Croisement des variables programmatiques (couverture, doses,
   retention) et logistiques (stock de fin de mois, mois de
   couverture, ruptures district). Lecture de type unite de
   livraison : ou est le deficit, quel goulot le produit, quelle
   action le deplace.
============================================================== */
let PEVDD = null;
cidJSON("pev_deepdive.json")
  .then(j => { PEVDD = j; if (state.sub === "vacc-deepdive") renderMain(); }).catch(() => {});

VIEWS["vacc-deepdive"] = () => {
  const crumbs = ["Vaccination · PEV", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE et DGPML</div>
    <div class="ph-title">Analyse approfondie de la vaccination</div>`;
  if (!PEVDD) return { crumbs, html: et + `<div class="ph-sub">Analyse en cours de chargement.</div></div>` };

  const D = PEVDD, Q = D.quadrant.filter(q => q.mos != null), M = D.meta;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");

  /* ---------- constats ---------- */
  const abond = Q.filter(q => q.mos >= 1.5 && q.couv < 90).sort((a, b) => b.mos - a.mos);
  const tendu = Q.filter(q => q.mos < 0.5).sort((a, b) => a.mos - b.mos);
  const par = D.quadrant.filter(q => q.deficit > 0).sort((a, b) => b.deficit - a.deficit);
  let c = 0, n80 = 0; for (const q of par) { c += q.deficit; n80++; if (c >= 0.8 * M.total_deficit) break; }
  const casMax = D.cascade.slice().sort((a, b) => b.perte - a.perte)[0];

  const constats = ``;

  /* ---------- nuage couverture x mois de stock ---------- */
  /* Echelle logarithmique en ordonnee : les mois de stock s'etalent de 0,3 a 3,9
     et la lecture lineaire ecrase le peloton sous un mois, la ou se joue le risque. */
  const W = 680, H = 420, PL = 58, PR = 116, PT = 26, PB = 48;
  const iw = W - PL - PR, ih = H - PT - PB;
  const xMax = 140, yMin = 0.25, yMax = 4.5;
  const lg = v => Math.log(Math.max(yMin, Math.min(yMax, v)));
  const X = v => PL + iw * Math.min(v, xMax) / xMax;
  const Y = v => PT + ih - ih * (lg(v) - lg(yMin)) / (lg(yMax) - lg(yMin));
  const rMax = Math.max(...Q.map(q => q.pop));
  let g = `<rect x="${PL}" y="${PT}" width="${X(90) - PL}" height="${Y(1) - PT}" fill="#FBEEE3" opacity=".5"/>
           <rect x="${PL}" y="${Y(1)}" width="${X(90) - PL}" height="${PT + ih - Y(1)}" fill="#F3D8DA" opacity=".38"/>
           <rect x="${X(90)}" y="${Y(1)}" width="${PL + iw - X(90)}" height="${PT + ih - Y(1)}" fill="#F6EED6" opacity=".5"/>
           <rect x="${X(90)}" y="${PT}" width="${PL + iw - X(90)}" height="${Y(1) - PT}" fill="#D8EBDD" opacity=".4"/>`;
  [0.25, 0.5, 1, 2, 4].forEach(v => {
    g += `<line x1="${PL}" y1="${Y(v)}" x2="${PL + iw}" y2="${Y(v)}" stroke="#DEE0E3"/>
          <text x="${PL - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${String(v).replace(".", ",")}</text>`; });
  [0, 30, 60, 90, 120].forEach(v => {
    g += `<line x1="${X(v)}" y1="${PT}" x2="${X(v)}" y2="${PT + ih}" stroke="#DEE0E3"/>
          <text x="${X(v)}" y="${PT + ih + 16}" text-anchor="middle" class="pd-ax">${v}%</text>`; });
  g += `<line x1="${X(90)}" y1="${PT}" x2="${X(90)}" y2="${PT + ih}" stroke="#1F3864" stroke-width="1.5" stroke-dasharray="5 3"/>
        <text x="${X(90) + 5}" y="${PT + 11}" class="pd-zone-lbl" fill="#1F3864">Cible 90%</text>
        <line x1="${PL}" y1="${Y(1)}" x2="${PL + iw}" y2="${Y(1)}" stroke="#1F3864" stroke-width="1.5" stroke-dasharray="5 3"/>
        <text x="${PL + iw - 6}" y="${(Y(1) - 6).toFixed(1)}" text-anchor="end" class="pd-zone-lbl" fill="#1F3864">1 mois de stock</text>
        <text x="${PL + 8}" y="${(Y(1) - 22).toFixed(1)}" class="pd-zone-lbl">Goulot d'accès · les doses sont là</text>
        <text x="${PL + 8}" y="${PT + ih - 10}" class="pd-zone-lbl">Goulot d'approvisionnement</text>
        <text x="${PL + iw - 6}" y="${PT + 26}" text-anchor="end" class="pd-zone-lbl">Conforme et couvert</text>
        <text x="${PL + iw - 6}" y="${(Y(1) + 16).toFixed(1)}" text-anchor="end" class="pd-zone-lbl">Performant mais tendu</text>`;
  /* placement des etiquettes avec evitement simple des collisions */
  const poses = [];
  const libelles = [];
  Q.slice().sort((a, b) => b.pop - a.pop).forEach(q => {
    const r = 5 + 13 * Math.sqrt(q.pop / rMax);
    const cx = X(q.couv), cy = Y(q.mos);
    const col = q.couv < 90 ? (q.mos >= 1 ? "#AF4E10" : "#A02233") : (q.mos < 0.5 ? "#B4913C" : "#2E6B3F");
    g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity=".58"
            stroke="${col}" stroke-width="1.4"><title>${q.nom} · couverture ${d1(q.couv)}% · ${d1(q.mos)} mois de stock · ${nb(q.pop)} enfants de moins d'un an</title></circle>`;
    /* on nomme les cas qui portent la lecture : hors cible, tampon critique, ou gros effectif */
    if (!(q.couv < 90 || q.mos < 0.45 || q.mos >= 1.5 || q.pop > 60000)) return;
    let ly = cy + 3.5, lx = cx + r + 5, anc = "start";
    if (lx + q.nom.length * 5.2 > PL + iw + PR - 6) { lx = cx - r - 5; anc = "end"; }
    let k = 0;
    while (poses.some(o => Math.abs(o.y - ly) < 11 && Math.abs(o.x - lx) < 76) && k < 8) { ly += 11.5; k++; }
    poses.push({ x: lx, y: ly });
    libelles.push(`<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(anc === "start" ? lx - 2 : lx + 2).toFixed(1)}" y2="${(ly - 3).toFixed(1)}" stroke="${col}" stroke-width=".8" opacity=".45"/>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anc}" class="pd-pt-lbl">${q.nom}</text>`);
  });
  g += libelles.join("");
  g += `<text x="${PL + iw / 2}" y="${H - 8}" text-anchor="middle" class="pd-axt">Couverture Penta3, moyenne du semestre</text>
        <text transform="translate(15,${PT + ih / 2}) rotate(-90)" text-anchor="middle" class="pd-axt">Mois de stock Penta · échelle log</text>`;
  const nuage = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg>
    <div class="pd-leg">
      <span><i style="background:#A02233"></i>Sous cible, tampon sous un mois</span>
      <span><i style="background:#AF4E10"></i>Sous cible, stock abondant</span>
      <span><i style="background:#B4913C"></i>Sur cible, moins d'un demi-mois</span>
      <span><i style="background:#2E6B3F"></i>Sur cible, tampon suffisant</span>
      <span>Aire du cercle : effectif des moins d'un an</span>
    </div>`;

  /* ---------- concentration du deficit ---------- */
  let cum = 0;
  const pareto = par.slice(0, 10).map(q => {
    cum += q.part;
    const w = 100 * q.deficit / par[0].deficit;
    const col = cum <= 80 ? "#A02233" : "#C6C8CB";
    return `<div class="pd-par"><span class="pd-par-n">${q.nom}</span>
      <span class="pd-par-t"><span class="pd-par-f" style="width:${w.toFixed(1)}%;background:${col}"></span></span>
      <span class="pd-par-v"><b>${nb(q.deficit)}</b> · ${d1(cum)}%</span></div>`; }).join("");

  /* ---------- cascade des doses ---------- */
  const casc = D.cascade.map(c => {
    const mx = 125;
    return `<div class="pd-c-row"><div class="pd-c-lbl">${c.paire}<small>${c.lib}</small></div>
      <div class="pd-c-bars">
        <span class="pd-c-b b1" style="width:${(100 * c.d1 / mx).toFixed(1)}%">${d1(c.d1)}%</span>
        <span class="pd-c-b b2" style="width:${(100 * c.d2 / mx).toFixed(1)}%">${d1(c.d2)}%</span>
        <span class="pd-c-perte">− ${d1(c.perte)} pts</span>
      </div></div>`; }).join("");

  /* ---------- mois de stock par antigene ---------- */
  const moisLbl = M.mois.map(m => ["", "Janv", "Févr", "Mars", "Avr", "Mai", "Juin"][parseInt(m.slice(5), 10)]);
  const cellCol = v => v == null ? ["#E4E6E9", "#5D5F62"] : v < 0.5 ? ["#F3D8DA", "#A02233"]
    : v < 1 ? ["#FBEEE3", "#AF4E10"] : v < 2 ? ["#F6EED6", "#7D5C07"] : ["#D8EBDD", "#2E6B3F"];
  const heat = `<table class="pd-hm"><thead><tr><th>Antigène</th>${moisLbl.map(l => `<th>${l}</th>`).join("")}</tr></thead>
    <tbody>${Object.entries(D.mos_antigene).map(([a, v]) => `<tr><td>${a}</td>${v.map(x => {
      const [bg, fg] = cellCol(x);
      return `<td><span class="pd-cell" style="background:${bg};color:${fg}">${x == null ? "ND" : d1(x)}</span></td>`; }).join("")}</tr>`).join("")}</tbody></table>
    <div class="pd-leg"><span><i style="background:#F3D8DA"></i>Moins d'un demi-mois</span>
      <span><i style="background:#FBEEE3"></i>Un demi-mois à un mois</span>
      <span><i style="background:#F6EED6"></i>Un à deux mois</span>
      <span><i style="background:#D8EBDD"></i>Deux mois et plus</span>
      <span><i style="background:#E4E6E9"></i>Non disponible</span></div>`;

  /* ---------- ruptures district ---------- */
  const ls = D.log_serie.filter(x => x.districts);
  const dern = ls[ls.length - 1];
  const antTop = Object.entries(dern.antigenes).filter(([, o]) => o.taux_rupture != null)
    .sort((a, b) => b[1].taux_rupture - a[1].taux_rupture).slice(0, 5);
  const rupt = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:9px">
    ${antTop.map(([a, o]) => `<div style="border:1px solid var(--border);border-radius:6px;padding:9px 11px;background:var(--surface-2)">
      <div style="font-size:10px;color:var(--muted);font-weight:600">${a}</div>
      <div style="font-family:var(--font-h);font-size:22px;font-weight:600;color:var(--ink);margin-top:3px">${d1(o.taux_rupture)}<span style="font-size:12px;color:var(--muted-2)">%</span></div>
      <div style="font-size:10.5px;color:var(--muted);margin-top:2px">${o.rupture} districts à zéro</div></div>`).join("")}</div>`;

  /* ---------- saisonnalite ---------- */
  const S = D.saison, I = D.inference;
  const vg = x => String(x).replace(".", ",");
  const sK = Object.keys(S.serie).sort(), sV = sK.map(k => S.serie[k].taux);
  const sW = 660, sH = 190, sPL = 40, sPB = 34, sIW = sW - sPL - 12, sIH = sH - sPB - 12;
  const sMx = Math.max(...sV) * 1.15, sBW = sIW / sK.length;
  let sg = "";
  for (let i = 0; i <= 4; i++) { const y = 12 + sIH - sIH * i / 4;
    sg += `<line x1="${sPL}" y1="${y}" x2="${sPL + sIW}" y2="${y}" stroke="#DEE0E3"/>
           <text x="${sPL - 7}" y="${y + 4}" text-anchor="end" class="pd-ax">${(sMx * i / 4).toFixed(0)}%</text>`; }
  sK.forEach((k, i) => {
    const m = parseInt(k.slice(5), 10), pluie = m >= 6 && m <= 9;
    if (pluie) sg += `<rect x="${(sPL + i * sBW).toFixed(1)}" y="12" width="${sBW.toFixed(1)}" height="${sIH}" fill="#2DA2BB" opacity=".07"/>`;
    const h = sIH * sV[i] / sMx;
    sg += `<rect x="${(sPL + i * sBW + sBW * .18).toFixed(1)}" y="${(12 + sIH - h).toFixed(1)}" width="${(sBW * .64).toFixed(1)}"
             height="${h.toFixed(1)}" fill="${k.slice(0,4) === "2023" ? "#8C5A2E" : "#1F3864"}" rx="1.5"><title>${k} · ${vg(sV[i])}% · ${S.serie[k].n} districts</title></rect>`;
    if (m === 1 || i === 0) sg += `<text x="${(sPL + i * sBW + sBW / 2).toFixed(1)}" y="${12 + sIH + 26}" text-anchor="middle" class="axy" style="font-size:11px;fill:#1F3864;font-weight:700">${k.slice(0,4)}</text>`;
    if (m % 2 === 0) sg += `<text x="${(sPL + i * sBW + sBW / 2).toFixed(1)}" y="${12 + sIH + 13}" text-anchor="middle" class="pd-ax">${m}</text>`;
  });
  const saison = `<svg viewBox="0 0 ${sW} ${sH}" style="width:100%;height:auto;display:block">${sg}</svg>
    <div class="pd-leg"><span><i style="background:#8C5A2E"></i>2023</span><span><i style="background:#1F3864"></i>2025</span>
      <span><i style="background:#CFE7EE"></i>Saison des pluies, juin à septembre</span></div>
    `;

  /* ---------- inference ---------- */
  const iW = 660, iH = 62;
  const bar = (r, lbl, col, note) => {
    const x0 = iW / 2, sc = (iW / 2 - 90) / 1;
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
  const infer = bar(I.r_brut, "Corrélation brute, stock et doses sur la même période", "#A02233", "lecture trompeuse")
    + bar(I.r, "Effet du tampon du mois précédent, écarts intra-province", "#2E6B3F", `p = ${vg(I.p)} · non significatif`)
    + ``;

  /* ---------- equite ---------- */
  const Qi = I.quintiles;
  const equite = `<div>${Qi.map((v, i) => {
      const col = v >= 90 ? "#2E6B3F" : v >= 80 ? "#B4913C" : v >= 60 ? "#AF4E10" : "#A02233";
      return `<div class="pd-par"><span class="pd-par-n">Quintile ${i + 1}${i === 0 ? " · le plus bas" : i === 4 ? " · le plus haut" : ""}</span>
        <span class="pd-par-t"><span class="pd-par-f" style="width:${Math.min(100, 100 * v / 150).toFixed(1)}%;background:${col}"></span></span>
        <span class="pd-par-v"><b>${vg(v)}%</b></span></div>`; }).join("")}<div style="font-size:10.5px;color:var(--muted);margin-top:6px">Échelle commune de 0 à 150%. La cible nationale est de 90%.</div></div>
    `;

  /* ---------- lecture delivrologie ---------- */
  const sousCible = Q.filter(q => q.couv < 90);
  const combine = sousCible.filter(q => q.mos < 1).sort((a, b) => b.deficit - a.deficit);
  const etJoin = a => a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " et " + a[a.length - 1];
  const nomsAbond = etJoin(abond.map(q => q.nom));
  const nomsComb = etJoin(combine.map(q => q.nom));
  const cible = par.slice(0, n80).map(q => q.nom).join(", ");
  const actions = `
    
    
    
    
    `;

  /* ---------- reserves ---------- */
  const sup100 = D.quadrant.filter(q => q.couv > 110).map(q => q.nom);
  const ndAnt = Object.entries(D.mos_antigene).filter(([, v]) => v.every(x => x == null)).map(([a]) => a);
  const reserves = `<div class="dd-limites">
    
    
    
    </div>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Croisement des variables programmatiques et logistiques sur ${M.periode}.
      Sources : ${M.source_prog} ; ${M.source_log}.${fenetreFixe(M.periode)}</div></div>
    <div class="content">
      ${constats}
      <div class="pd-grid2">
        ${card("Couverture et tampon logistique", "Chaque cercle est une province · l'aire vaut l'effectif des moins d'un an", `<div class="pd-scatter">${nuage}</div>`)}
        <div>
          ${card("Concentration du déficit", `${nb(M.total_deficit)} enfants sans Penta3 sur le semestre`, pareto)}
          ${card("Ruptures en district", `Part des dépôts à solde nul · ${dern.periode}`, rupt)}
        </div>
      </div>
      ${card("Rétention entre doses", "Couverture au premier contact et à la dose suivante, cumul du semestre",
             `<div class="pd-casc">${casc}</div>`)}
      ${card("Mois de stock par antigène", "Solde de fin de mois rapporté aux doses administrées le même mois", heat)}
      ${card("Saisonnalité des ruptures", "Vingt mois de relevés district réels, 2023 et 2025", saison)}
      ${card("Tampon logistique et activité du mois suivant", "Test d'association intra-province, doses du mois contre tampon du mois précédent", infer)}
      ${card("Équité entre districts", "Couverture Penta3 par quintile de districts, cumul du semestre", equite + cidTestClassement("pev:Penta3"))}
      ${""}
      ${(() => {
        /* Trajectoire d'une annee sur l'autre. Le releve RIM porte les memes
           sept mois en 2025 et en 2026 : la comparaison est a perimetre
           constant, ce qui n'est pas le cas d'un ecart entre deux annees
           completes. Elle dit dans quel sens va chaque antigene, et l'ecart
           a la cible dit s'il y va assez vite. */
        if (!PEVRIM || !PEVRIM.trajectoire || !PEVRIM.trajectoire.length) return "";
        const T = PEVRIM.trajectoire.filter(t => t.a2025 != null && t.a2026 != null);
        if (!T.length) return "";
        const dd = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
        const ecart = t => t.a2026 - t.a2025;
        const tri = T.slice().sort((x, y) => ecart(x) - ecart(y));
        const recule = tri.filter(t => (t.inv ? ecart(t) > 0 : ecart(t) < 0));
        const hb = T.filter(t => !t.inv && t.a2026 > 100);
        /* Une cible franchie au-dela de la borne des cent pour cent ne compte
           pas comme atteinte : le depassement met en cause le denominateur. */
        const atteint = T.filter(t => t.obj != null && hb.indexOf(t) < 0 && (t.inv ? t.a2026 <= t.obj : t.a2026 >= t.obj));
        const pire = tri[0], best = tri[tri.length - 1];
        const barre = t => {
          const g = ecart(t), bon = t.inv ? g < 0 : g > 0;
          const w = Math.min(100, Math.abs(g) * 2.2);
          return `<div class="rim-tr">
            <div class="rim-tr-l">${t.lib}</div>
            <div class="rim-tr-b"><span style="width:${w}%;background:${bon ? "#2E7D32" : "#B3372F"}"></span></div>
            <div class="rim-tr-v">${dd(t.a2025)} <span>→</span> <strong>${dd(t.a2026)}</strong></div>
            <div class="rim-tr-o">${t.obj == null ? "—" : (t.inv ? "≤ " : "") + dd(t.obj)}</div>
            <div class="rim-tr-e" style="color:${bon ? "#2E7D32" : "#B3372F"}">${g >= 0 ? "+" : ""}${dd(g)}</div>
          </div>`;
        };
        return card("Évolution par antigène, 2025 et 2026", "Sept mois de 2025 comparés aux sept mêmes mois de 2026 · relevé RIM",
          `<div class="rim-tr rim-tr-h"><div class="rim-tr-l">Indicateur</div><div class="rim-tr-b"></div>
             <div class="rim-tr-v">2025 → 2026</div><div class="rim-tr-o">Cible</div><div class="rim-tr-e">Écart</div></div>
           ${tri.map(barre).join("")}`,
          `${(recule.length)} des ${(T.length)} indicateurs reculent d'une année sur l'autre, ${(pire.lib.toLowerCase())} en tête avec
           ${(dd(Math.abs(ecart(pire))))} points perdus, quand ${(best.lib.toLowerCase())} en gagne ${(dd(Math.abs(ecart(best))))}. ${(hb.length ? ` ${hb.length} indicateurs dépassent cent pour cent en 2026 : leur progression ne se lit pas tant qu'un dénominateur vraisemblable n'est pas arrêté.` : "")}
           ${(atteint.length ? ` ${atteint.length} indicateurs atteignent leur cible.` : " Aucun indicateur n'atteint sa cible sans dépasser la borne des cent pour cent.")}`);
      })()}
      ${""}
    </div>` };
};

/* ==============================================================
   PEV · APERCU DU PROGRAMME (format ministre)
   Une page : ou en est le programme, ce qu'il faut retenir,
   ce qu'il faut decider. Chiffres reels, aucune valeur simulee.
============================================================== */

/* Les vues analytiques PEV portent une fenetre d'analyse fixe, independante du
   selecteur de periode. On le signale plutot que de laisser croire a un filtre. */
function fenetreFixe(lib) {
  const p = state.periodValue || "";
  if (p >= "2026-01" && p <= "2026-06") return "";
  return `<div class="ph-fenetre">Fenêtre d'analyse fixe : ${lib}. Le sélecteur de période ne s'y applique pas ;
    les vues Couverture, Zéro-dose et Vaccins et intrants couvrent, elles, les 42 mois disponibles.</div>`;
}
VIEWS["vacc-apercu"] = () => {
  const crumbs = ["Vaccination · PEV", "Aperçu du programme"];
  const et = `<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div>
    <div class="ph-title">Aperçu du programme</div>`;
  if (!PEVDD) return { crumbs, html: et + `<div class="ph-sub">Aperçu en cours de chargement.</div></div>` };

  const D = PEVDD, M = D.meta, I = D.inference, S = D.saison, SC = D.scenario;
  const Q = D.quadrant.filter(q => q.mos != null);
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const vg = x => String(x).replace(".", ",");

  /* --- veille : six compteurs, format ministre --- */
  const A = D.antigenes_nat;
  const rup = D.log_serie.filter(x => x.districts).slice(-1)[0];
  const rupMoy = (() => { const v = Object.values(rup.antigenes).map(o => o.taux_rupture).filter(x => x != null);
    return v.length ? Math.round(v.reduce((a, b) => a + b) / v.length * 10) / 10 : null; })();
  const mosPenta = D.mos_antigene.Penta.filter(x => x != null).slice(-1)[0];
  const sparkline = (arr, col) => {
    const v = arr.filter(x => x != null); if (v.length < 2) return "";
    const mn = Math.min(...v), mx = Math.max(...v), w = 52, h = 16;
    const pts = v.map((x, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - (mx === mn ? h / 2 : (x - mn) / (mx - mn) * h)).toFixed(1)}`).join(" ");
    return `<svg width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5"/></svg>`;
  };
  const ragC = (v, seuil, inv) => v == null ? "" : inv ? (v <= seuil ? "g" : v <= seuil * 2 ? "y" : v <= seuil * 4 ? "o" : "r")
    : (v >= seuil ? "g" : v >= seuil * .9 ? "y" : v >= seuil * .7 ? "o" : "r");
  /* Toutes les cartes du tableau de bord passent par le meme composant kpi(). */
  const RAGN = { g: "green", y: "yellow", o: "orange", r: "red", "": "na" };
  const vcard = (l, val, unit, ctx, cls, spark) =>
    kpi(l, val, unit, ctx, "", "flat", RAGN[cls] || "na", false, spark || "");
  const serPenta = M.mois.map(m => (D.doses_nat.Penta || {})[m]);
  const veille =
    vcard("Penta3 national", d1(A.Penta3.v2026), " %", `Cible 90 · ${d1(A.Penta3.v2025)}% en 2025`, ragC(A.Penta3.v2026, 90), sparkline(serPenta, "#1F3864")) +
    vcard("Rougeole 2e dose", d1(A.VAR2.v2026), " %", `Cible 90 · le point bas du calendrier`, ragC(A.VAR2.v2026, 90)) +
    vcard("Enfants sans Penta3", nb(M.total_deficit), "", `Semestre · ${SC.n_prov} provinces en portent ${d1(SC.part)}%`, "r") +
    vcard("Districts en rupture", d1(rupMoy), " %", `${rup.periode} · moyenne 8 antigènes`, ragC(rupMoy, 2, true)) +
    vcard("Tampon Penta", d1(mosPenta), " mois", `Antigène le plus consommé`, ragC(mosPenta, 1)) +
    vcard("Complétude RMA", d1(D.qualite.completude.v2026), " %", `Promptitude ${d1(D.qualite.promptitude.v2026)}%`, ragC(D.qualite.completude.v2026, 95));

  /* --- trois insights --- */
  const abond = Q.filter(q => q.mos >= 1.5 && q.couv < 90).sort((a, b) => b.mos - a.mos);
  const casMax = D.cascade.slice().sort((a, b) => b.perte - a.perte)[0];
  const insights = `
    
    
    `;

  /* --- plan d'action --- */
  const plan = "";

  return { crumbs, html: et +
    `<div class="ph-sub">État du programme sur ${M.periode}, lecture pour le Cabinet. Sources réelles :
      ${M.source_prog} ; ${M.source_log}.${fenetreFixe(M.periode)}</div></div>
    <div class="content">
      
      <div class="kpi-grid g6">${veille}</div>
      ${cidTestCible("pev:Penta3", 90)}
      
      ${(() => { try { const v = VIEWS["vacc-overview"](state);
          return v.html.replace(/^[\s\S]*?<div class="content">/, "").replace(/<\/div>\s*$/, "");
        } catch (e) { return ""; } })()}
      ${""}
    </div>` };
};

/* ==============================================================
   PEV · SIMULATION DE SCENARIOS
   Trois leviers actionnables, un horizon, une projection.
   Le socle est reel : 42 mois de consommation Pentavalent issus
   de l'export DHIS2, decomposes en tendance et saison. Les
   sorties sont des projections, pas des observations.
============================================================== */
let SIMCAT = null;
cidJSON("sim_catalogue.json")
  .then(j => { SIMCAT = j; if (state.sub === "vacc-scenario") renderMain(); }).catch(() => {});
const SCEN = { ind: "Penta3", pts: 10, prov: 7, horizon: 12, preset: "rattrapage" };

/* Atteignabilite d'une cible nationale. Trois pieges se cumulaient dans le
   calcul precedent, tous produits par une valeur absolue.
   L'ecart a la cible etait pris en valeur absolue : un indicateur deja
   au-dessus de sa cible affichait un effort a fournir alors qu'il n'y a
   rien a combler au national. La pente observee l'etait aussi : un
   indicateur qui se degrade etait traite comme s'il progressait, et le
   rapport des deux donnait un multiple d'acceleration la ou il faut
   d'abord inverser le sens. Enfin la pente etait utilisee sans egard a
   sa significativite : une tendance qui n'explique presque rien de la
   variance produisait un multiple stable en apparence et vide en fait. */
const SIM_R2_MIN = 0.10;
function simAtteignabilite(ind, horizon) {
  const ecart = ind.sens === "haut" ? ind.cible - ind.actuel : ind.actuel - ind.cible;
  const pente = ind.sens === "haut" ? ind.tend : -ind.tend;   // progression dans le bon sens
  if (ecart <= 0) return { etat: "atteinte", ecart: ecart, requis: 0, pente: pente,
    lib: "Cible atteinte au national", det: "L'écart se situe entre provinces." };
  const requis = ecart / horizon;
  if (ind.r2 < SIM_R2_MIN) return { etat: "nonEtabli", ecart: ecart, requis: requis, pente: pente,
    lib: "Rythme non établi", det: "La tendance explique " + Math.round(ind.r2 * 100) + "% de la variance : la pente observée ne peut pas servir de référence." };
  if (pente <= 0) return { etat: "inversion", ecart: ecart, requis: requis, pente: pente,
    lib: "Inversion de tendance requise", det: "L'indicateur évolue de " + String(Math.round(Math.abs(pente) * 100) / 100).replace(".", ",") + " point par mois dans le sens contraire à la cible." };
  const ratio = requis / pente;
  return { etat: ratio <= 1 ? "tenable" : ratio <= 2 ? "acceleration" : "rupture",
    ecart: ecart, requis: requis, pente: pente, ratio: ratio,
    lib: "×" + String(Math.round(ratio * 10) / 10).replace(".", ","),
    det: String(Math.round(requis * 10) / 10).replace(".", ",") + " pt par mois demandé, " + String(Math.round(pente * 100) / 100).replace(".", ",") + " observé." };
}
/* Une couverture au-dessus de cent pour cent met en cause le denominateur,
   quel que soit le depassement. Le catalogue ne signalait que les ecarts
   les plus francs, laissant passer des couvertures a 101 et 109%. */
function simDenominateurSuspect(ind) {
  return ind.unite === "%" && ind.sens === "haut" && ind.actuel > 100;
}
function setScen(k, v) { SCEN[k] = (k === "ind") ? v : parseFloat(v); if (k !== "ind") SCEN.preset = "libre"; renderMain(); }
function scenPreset(nom) {
  const P = { prudent: [5, 5, 18], rattrapage: [10, 7, 12], ambition: [20, 12, 12], maximal: [40, 23, 24] }[nom];
  SCEN.pts = P[0]; SCEN.prov = P[1]; SCEN.horizon = P[2]; SCEN.preset = nom; renderMain();
}

VIEWS["vacc-scenario"] = () => {
  const crumbs = ["Outils transversaux", "Simulation de scénarios"];
  const et = `<div class="ph"><div class="ph-tag">Aide à la décision · UPS-Santé</div>
    <div class="ph-title">Simulateur d'indicateurs</div>`;
  if (!SIMCAT) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };

  const C = SIMCAT.catalogue;
  const ind = C.find(x => x.cle === SCEN.ind) || C[0];
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const vg = x => String(x).replace(".", ",");

  /* ---------- moteur ---------- */
  const cibles = ind.provinces.filter(q => q.deficit > 0).slice(0, SCEN.prov);
  let gain = 0, atteintes = 0;
  cibles.forEach(q => {
    const apres = ind.sens === "haut" ? Math.min(ind.cible, q.val + SCEN.pts) : Math.max(ind.cible, q.val - SCEN.pts);
    const ec = Math.abs(apres - q.val);
    gain += q.pop * ec / 100;
    if (ind.sens === "haut" ? apres >= ind.cible : apres <= ind.cible) atteintes++;
  });
  const part = ind.deficit ? Math.min(100, 100 * gain / ind.deficit) : 0;
  const reste = Math.max(0, ind.deficit - gain);
  const parMois = Math.round(gain / SCEN.horizon);
  const ATT = simAtteignabilite(ind, SCEN.horizon);

  const rag = v => v >= 80 ? "g" : v >= 50 ? "y" : v >= 20 ? "o" : "r";
  const ragATT = { atteinte: "g", tenable: "g", acceleration: "y", rupture: "r", inversion: "r", nonEtabli: "" };
  const RAGN = { g: "green", y: "yellow", o: "orange", r: "red", "": "na" };
  const K = (l, v, u, d, c) => kpi(l, v, u, d, "", "flat", RAGN[c] || "na");
  const out =
    K("Part de l'écart comblée", d1(part), " %", `Reste ${nb(reste)} personnes sous la cible`, rag(part)) +
    K("Personnes atteintes en plus", nb(gain), "", `${nb(parMois)} par mois sur ${SCEN.horizon} mois`, "g") +
    K("Provinces ramenées à la cible", atteintes, ` /${cibles.length}`, `${ind.sous_cible} provinces sous ${d1(ind.cible)}% aujourd'hui`,
      atteintes === cibles.length ? "g" : atteintes ? "y" : "o") +
    K("Effort requis contre rythme observé", ATT.lib, "", ATT.det, ragATT[ATT.etat]);

  /* ---------- panneau ---------- */
  const doms = [...new Set(C.map(x => x.dom))];
  const choix = doms.map(dm => `<optgroup label="${dm}">${
    C.filter(x => x.dom === dm).map(x => `<option value="${x.cle}" ${x.cle === ind.cle ? "selected" : ""}>${x.lib}${x.fiable ? "" : " · lecture réservée"}</option>`).join("")
  }</optgroup>`).join("");
  const lev = (k, l, min, max, step, unite, desc) => `
    <div class="sc-lev"><div class="sc-lev-h"><span class="sc-lev-l">${l}</span>
      <span class="sc-lev-v">${k === "pts" ? "+" : ""}${vg(SCEN[k])}${unite}</span></div>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${SCEN[k]}" oninput="setScen('${k}', this.value)"/>
      <div class="sc-lev-d">${desc}</div></div>`;
  const pre = [["prudent", "Prudent"], ["rattrapage", "Rattrapage"], ["ambition", "Ambition"], ["maximal", "Effort maximal"]]
    .map(([v, l]) => `<button class="sc-pre ${SCEN.preset === v ? "on" : ""}" onclick="scenPreset('${v}')">${l}</button>`).join("");
  const panneau = `<div class="sc-pan">
    <h4>Indicateur</h4><p class="sub">Tous domaines confondus, ${C.length} indicateurs disponibles.</p>
    <select class="sc-sel" onchange="setScen('ind', this.value)">${choix}</select>
    <div class="sc-etat"><span>Niveau actuel</span><b>${d1(ind.actuel)}%</b></div>
    <div class="sc-etat"><span>Cible</span><b>${d1(ind.cible)}%</b></div>
    <div class="sc-etat"><span>Historique</span><b>${ind.n} mois</b></div>
    <h4 style="margin-top:18px">Leviers</h4><p class="sub">Déplacez un curseur, la projection se recalcule.</p>
    <div class="sc-presets">${pre}</div>
    ${lev("pts", "Points gagnés dans les provinces ciblées", 0, 40, 1, " pts", `Plafonné à la cible de ${d1(ind.cible)}%. Au-delà, aucun gain supplémentaire n'est compté.`)}
    ${lev("prov", "Provinces ciblées", 1, 23, 1, "", "Classées par volume d'écart, la première étant celle qui en porte le plus.")}
    ${lev("horizon", "Horizon", 6, 36, 3, " mois", "Étalement de l'effort. Il détermine le rythme mensuel à tenir.")}
    </div>`;

  /* ---------- graphique ---------- */
  const per = Object.keys(ind.serie).sort(), obs2 = per.map(x => ind.serie[x]);
  const W = 700, HT = 250, PL = 52, PR = 14, PT = 16, PB = 40;
  const iw = W - PL - PR, ih = HT - PT - PB;
  const all = obs2.concat(ind.prev.map(x => x.hi)).concat([ind.cible]);
  const mx = Math.max(...all) * 1.05, mn = Math.min(...obs2.concat(ind.prev.map(x => x.lo)), ind.cible) * .9;
  const tot = per.length + ind.prev.length;
  const X = i => PL + iw * i / (tot - 1), Y = v => PT + ih - ih * (v - mn) / (mx - mn);
  let g = "";
  for (let k = 0; k <= 4; k++) { const yy = PT + ih - ih * k / 4;
    g += `<line x1="${PL}" y1="${yy}" x2="${PL + iw}" y2="${yy}" stroke="#DEE0E3"/>
          <text x="${PL - 7}" y="${yy + 4}" text-anchor="end" class="pd-ax">${d1(mn + (mx - mn) * k / 4)}</text>`; }
  per.forEach((x, i) => { if (x.slice(5) === "01") {
    g += `<line x1="${X(i)}" y1="${PT}" x2="${X(i)}" y2="${PT + ih}" stroke="#C6C8CB" stroke-dasharray="3 3"/>
          <text x="${X(i)}" y="${PT + ih + 16}" text-anchor="middle" style="font-size:11px;fill:#1F3864;font-weight:700">${x.slice(0, 4)}</text>`; } });
  g += `<line x1="${PL}" y1="${Y(ind.cible).toFixed(1)}" x2="${PL + iw}" y2="${Y(ind.cible).toFixed(1)}" stroke="#2E6B3F" stroke-width="1.4" stroke-dasharray="6 3"/>
        <text x="${PL + iw - 4}" y="${(Y(ind.cible) - 5).toFixed(1)}" text-anchor="end" style="font-size:10.5px;fill:#2E6B3F;font-weight:700">Cible ${d1(ind.cible)}%</text>`;
  const hi = ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(q.hi).toFixed(1)}`).join(" ");
  const lo = ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(q.lo).toFixed(1)}`).reverse().join(" ");
  const anc = `${X(per.length - 1).toFixed(1)},${Y(obs2[obs2.length - 1]).toFixed(1)}`;
  g += `<polygon points="${anc} ${hi} ${lo} ${anc}" fill="#1F3864" opacity=".1"/>
        <polyline points="${obs2.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="#1F3864" stroke-width="1.9"/>
        <polyline points="${anc} ${ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(q.v).toFixed(1)}`).join(" ")}" fill="none" stroke="#1F3864" stroke-width="1.8" stroke-dasharray="5 3"/>`;
  const pas = SCEN.pts * (cibles.reduce((a, q) => a + q.pop, 0) / (ind.provinces.reduce((a, q) => a + q.pop, 0) || 1)) / SCEN.horizon;
  g += `<polyline points="${anc} ${ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(Math.min(mx, q.v + pas * (k + 1))).toFixed(1)}`).join(" ")}" fill="none" stroke="#B4913C" stroke-width="2.4"/>`;
  g += `<text x="${PL + iw / 2}" y="${HT - 6}" text-anchor="middle" class="pd-axt">${ind.lib} · ${ind.unite}</text>`;
  const graph = `<svg viewBox="0 0 ${W} ${HT}" style="width:100%;height:auto;display:block">${g}</svg>
    <div class="pd-leg"><span><i style="background:#1F3864"></i>Observé, ${ind.n} mois</span>
      <span><i style="background:#8898B8"></i>Prévision et intervalle à 95%</span>
      <span><i style="background:#B4913C"></i>Trajectoire du scénario</span>
      <span><i style="background:#2E6B3F"></i>Cible</span></div>`;

  const rows = cibles.map(q => {
    const ap = ind.sens === "haut" ? Math.min(ind.cible, q.val + SCEN.pts) : Math.max(ind.cible, q.val - SCEN.pts);
    const gg = q.pop * Math.abs(ap - q.val) / 100;
    return `<tr><td>${q.nom}</td><td>${nb(q.pop)}</td><td>${d1(q.val)}%</td><td>${d1(ap)}%</td>
      <td class="gain">${gg >= 1 ? "+" + nb(gg) : "—"}</td><td>${nb(Math.max(0, q.deficit - gg))}</td></tr>`; }).join("");

  const reserve = (ind.fiable && !simDenominateurSuspect(ind)) ? "" :
    `<div class="sc-note" style="border-left-color:var(--rag-red);margin-bottom:12px">
      <strong>Lecture réservée.</strong> Niveau observé de ${d1(ind.actuel)}% pour une cible de ${d1(ind.cible)}% :
      ${ind.motif || (simDenominateurSuspect(ind) ? "une couverture au-dessus de cent pour cent met en cause le dénominateur" : "écart de plausibilité")}.
      L'anomalie porte sur la source. Les pourcentages
      restent lisibles, les volumes projetés sont à traiter comme des ordres de grandeur et l'anomalie est à
      transmettre à la direction concernée.</div>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Simulateur transversal. Chaque indicateur est adossé à sa propre série observée,
      décomposée en tendance et saison, avec projection à six mois. Les sorties sont des projections sous
      hypothèses, non des observations.</div></div>
    <div class="content">
      <div class="sc-grid">${panneau}
        <div>${reserve}
          <div class="kpi-grid">${out}</div>
          ${card("Trajectoire de l'indicateur", `${ind.dom} · ${ind.src}`, graph)}
          ${card("Effet province par province", `Les ${cibles.length} provinces ciblées, classées par écart à la cible`,
            `<table class="sc-tbl"><thead><tr><th>Province</th><th>${ind.denom_lib.charAt(0).toUpperCase() + ind.denom_lib.slice(1)}</th><th>Niveau</th><th>Après</th><th>Gain</th><th>Écart restant</th></tr></thead><tbody>${rows}</tbody></table>
             <div class="sc-note"><strong>Aide à la lecture.</strong> Le gain est plafonné à la cible : pousser une province
             déjà conforme ne récupère personne, ce que la colonne Gain marque par un tiret. Le compteur
             « effort requis contre rythme observé » compare le rythme mensuel qu'exige la cible au rythme
             effectivement constaté, à trois réserves près. Une cible déjà atteinte au national ne demande aucun
             effort national et le compteur le dit : l'écart se joue alors entre provinces. Un indicateur qui
             évolue dans le sens contraire à sa cible appelle une inversion de tendance. Une tendance qui explique moins d'un dixième de la variance ne peut servir de
             référence, et le rythme est déclaré non établi. Hors de ces cas, au-delà de deux, l'ambition
             suppose une rupture de rythme.</div>`)}
          ${card("Hypothèses du modèle", "Hypothèses et limites, à énoncer avant toute décision",
            `<div class="dd-limites">
              <div class="dd-lim"><div class="dd-lim-t">Socle</div>${ind.n} mois observés. La tendance explique
                ${vg(Math.round(ind.r2 * 100))}% de la variance désaisonnalisée, l'écart-type résiduel est de
                ${d1(ind.se)} point. ${ind.note || ""}</div>
              <div class="dd-lim"><div class="dd-lim-t">Dénominateur</div>Les volumes sont exprimés en
                ${ind.denom_lib}. Un dénominateur de population erroné déplace proportionnellement tous les
                volumes projetés, sans changer les pourcentages.</div>
              <div class="dd-lim"><div class="dd-lim-t">Linéarité</div>Un point gagné est supposé coûter le même
                effort du premier au dernier. Les derniers points sont en pratique les plus coûteux : la projection
                est optimiste dans sa partie haute.</div>
              <div class="dd-lim"><div class="dd-lim-t">Éléments non modélisés</div>Personnel, chaîne
                d'approvisionnement, financement et acceptation communautaire. Le simulateur dit ce qu'il faudrait
                atteindre, pas si les moyens le permettent.</div></div>`)}
        </div>
      </div>
    </div>` };
};

/* ==============================================================
   SIMULATION · ANALYSE APPROFONDIE
   Le simulateur traite un indicateur a la fois. Cette vue les
   prend ensemble : lesquels peuvent porter une cible, ou le
   deficit se concentre, et ce que la moyenne nationale masque.
============================================================== */
VIEWS["simu-dd"] = () => {
  const crumbs = ["Simulation de scénarios", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Analyse approfondie · Simulation</div>
    <div class="ph-title">Analyse approfondie des cibles</div>`;
  if (!SIMCAT) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };

  const C = SIMCAT.catalogue;
  const H = SCEN.horizon;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");

  /* Chaque indicateur est evalue sur trois plans : l'atteignabilite de sa
     cible, la concentration de son deficit, la solidite de son socle. */
  const L = C.map(x => {
    const a = simAtteignabilite(x, H);
    const pr = x.provinces.filter(p => p.deficit > 0).slice().sort((u, v) => v.deficit - u.deficit);
    const tot = pr.reduce((s2, p) => s2 + p.deficit, 0);
    let cum = 0, n80 = 0;
    for (const p of pr) { cum += p.deficit; n80++; if (tot && cum >= 0.8 * tot) break; }
    const part5 = tot ? pr.slice(0, 5).reduce((s2, p) => s2 + p.deficit, 0) / tot * 100 : null;
    return { x, a, pr, tot, n80, part5, suspect: simDenominateurSuspect(x) };
  });

  const ordre = { rupture: 0, inversion: 1, nonEtabli: 2, acceleration: 3, tenable: 4, atteinte: 5 };
  const libEtat = { atteinte: "Cible atteinte au national", tenable: "Rythme actuel suffisant",
    acceleration: "Accélération à obtenir", rupture: "Rupture de rythme", inversion: "Inversion de tendance",
    nonEtabli: "Rythme non établi" };
  const colEtat = { atteinte: "#2E7D32", tenable: "#2E7D32", acceleration: "#C9A227",
    rupture: "#B3372F", inversion: "#B3372F", nonEtabli: "#6E7073" };
  const detEtat = {
    atteinte: "Aucun effort national à fournir : la cible est franchie en moyenne. Ce qui reste à traiter se joue entre provinces.",
    tenable: "Le rythme observé suffit à atteindre la cible dans l'horizon retenu, à condition qu'il se maintienne.",
    acceleration: "La cible demande d'aller plus vite que le rythme observé, dans un rapport de un à deux.",
    rupture: "La cible demande plus du double du rythme observé : elle suppose un changement de dispositif.",
    inversion: "L'indicateur s'éloigne de sa cible. Avant toute ambition chiffrée, il faut arrêter la dégradation.",
    nonEtabli: "La tendance n'explique pas assez de la variance pour servir de référence : le rythme observé n'est pas mesurable."
  };

  const parEtat = {};
  L.forEach(e => { (parEtat[e.a.etat] = parEtat[e.a.etat] || []).push(e); });
  const etatsTri = Object.keys(parEtat).sort((u, v) => ordre[u] - ordre[v]);

  /* --- Volet 1 : atteignabilite --- */
  const tblAtt = L.slice().sort((u, v) => ordre[u.a.etat] - ordre[v.a.etat] || v.tot - u.tot).map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong><div class="dsr-o">${e.x.dom}</div></td>
      <td class="num">${d1(e.x.actuel)}${e.x.unite}</td>
      <td class="num">${d1(e.x.cible)}${e.x.unite}</td>
      <td class="num">${e.a.ecart <= 0 ? "—" : d1(e.a.requis)}</td>
      <td class="num">${e.x.r2 < SIM_R2_MIN ? "ND" : d1(e.a.pente)}</td>
      <td><span class="ddx-etat" style="background:${colEtat[e.a.etat]}"></span>${libEtat[e.a.etat]}</td>
    </tr>`).join("");

  const nAtt = (parEtat.atteinte || []).length, nTen = (parEtat.tenable || []).length;
  const nDur = (parEtat.rupture || []).length + (parEtat.inversion || []).length;
  const nNE = (parEtat.nonEtabli || []).length;

  /* --- Volet 2 : concentration du deficit --- */
  const avecDef = L.filter(e => e.tot > 0).sort((u, v) => v.tot - u.tot);
  const tblConc = avecDef.map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong></td>
      <td class="num">${nb(e.tot)}</td>
      <td class="num">${e.n80}</td>
      <td class="num">${d1(e.part5)} %</td>
      <td class="l">${e.pr.slice(0, 3).map(p => p.nom).join(", ")}</td>
    </tr>`).join("");
  const concMoy = avecDef.length ? avecDef.reduce((a, e) => a + e.n80, 0) / avecDef.length : null;

  /* --- Volet 3 : ce que le national masque --- */
  const masque = L.filter(e => e.a.etat === "atteinte" && e.x.sous_cible > 0)
    .sort((u, v) => v.x.sous_cible - u.x.sous_cible);
  const tblMasque = masque.map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong></td>
      <td class="num">${d1(e.x.actuel)}${e.x.unite}</td>
      <td class="num">${e.x.sous_cible}</td>
      <td class="num">${nb(e.tot)}</td>
      <td class="l">${e.pr.length ? e.pr[0].nom + " · " + d1(e.pr[0].val) + e.x.unite : "—"}</td>
    </tr>`).join("");

  /* --- Volet 4 : solidite du socle --- */
  const socle = L.slice().sort((u, v) => u.x.r2 - v.x.r2).map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong></td>
      <td class="num">${e.x.n}</td>
      <td class="num">${d1(e.x.r2 * 100)} %</td>
      <td class="num">${d1(e.x.se)}</td>
      <td>${e.suspect ? `<span class="pill red">dénominateur en cause</span>`
        : !e.x.fiable ? `<span class="pill red">lecture réservée</span>`
        : e.x.r2 < SIM_R2_MIN ? `<span class="pill na">tendance non informative</span>`
        : `<span class="pill green">exploitable</span>`}</td>
    </tr>`).join("");
  const nSuspect = L.filter(e => e.suspect || !e.x.fiable).length;
  const nFaible = L.filter(e => e.x.r2 < SIM_R2_MIN).length;
  const nSain = L.filter(e => !e.suspect && e.x.fiable && e.x.r2 >= SIM_R2_MIN).length;

  return { crumbs, html: et + `<div class="ph-sub">Les ${C.length} indicateurs du simulateur, pris ensemble.
      Horizon de ${H} mois, celui réglé dans le simulateur. Une cible ne se juge pas seulement à son écart :
      elle se juge au rythme qu'elle demande, à la concentration de ce qui reste à combler et à la solidité de
      la série qui la mesure.</div></div>
    <div class="content">
      ${card("Cibles atteignables", `Rythme mensuel demandé pour atteindre la cible en ${H} mois, comparé au rythme observé`, `
        <table class="dt"><thead><tr><th>Indicateur</th><th style="text-align:right">Niveau</th><th style="text-align:right">Cible</th>
          <th style="text-align:right">Demandé /mois</th><th style="text-align:right">Observé /mois</th><th>Verdict</th></tr></thead>
        <tbody>${tblAtt}</tbody></table>
        <div class="chol-st-legende">${etatsTri.map(k => `<span class="chol-st-lib"><span class="chol-st-pastille" style="background:${colEtat[k]}"></span>${libEtat[k]} · ${parEtat[k].length}</span>`).join("")}</div>`,
        `${(nAtt + nTen)} des ${(C.length)} cibles sont hors de portée d'un effort supplémentaire au sens strict :
         ${(nAtt)} sont déjà franchies au national et ${(nTen)} le seront au rythme actuel. ${(nDur)} ${(nDur > 1 ? "demandent" : "demande")} une rupture de rythme ou une inversion de tendance, donc un changement de dispositif plutôt qu'un effort accru. ${(nNE)} ${(nNE > 1 ? "reposent" : "repose")} sur une série dont la pente n'est pas mesurable : fixer une cible chiffrée y revient à s'engager sans référence.
`)}

      ${card("Concentration du déficit par province", "Provinces nécessaires pour couvrir quatre cinquièmes de l'écart à la cible", `
        <table class="dt"><thead><tr><th>Indicateur</th><th style="text-align:right">Écart total</th>
          <th style="text-align:right">Provinces pour 80%</th><th style="text-align:right">Part des 5 premières</th><th>Trois premières</th></tr></thead>
        <tbody>${tblConc}</tbody></table>`,
        "")}

      ${masque.length ? card("Provinces sous la cible malgré la moyenne nationale", "Indicateurs à la cible au national, avec des provinces en dessous", `
        <table class="dt"><thead><tr><th>Indicateur</th><th style="text-align:right">Niveau national</th>
          <th style="text-align:right">Provinces sous la cible</th><th style="text-align:right">Écart à combler</th><th>Province la plus basse</th></tr></thead>
        <tbody>${tblMasque}</tbody></table>`,
        "") : ""}

      ${card("Solidité des séries", "Solidité du socle statistique de chaque indicateur", `
        <table class="dt"><thead><tr><th>Indicateur</th><th style="text-align:right">Mois observés</th>
          <th style="text-align:right">Variance expliquée</th><th style="text-align:right">Écart-type résiduel</th><th>Statut</th></tr></thead>
        <tbody>${socle}</tbody></table>`,
        `${(nSain)} indicateurs sur ${(C.length)} réunissent les conditions d'une projection : dénominateur plausible et
         tendance informative. ${(nSuspect)} portent une anomalie de source, ${(nFaible)} une tendance qui explique moins
         d'un dixième de la variance.`)}
    </div>` };
};
