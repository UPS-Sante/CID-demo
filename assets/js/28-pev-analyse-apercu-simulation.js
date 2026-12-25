"use strict";
/* ==============================================================
   PEV : analyse approfondie (pev_deepdive.json)
   Croisement couverture, mois de stock et ruptures district.
============================================================== */
let PEVDD = null;
cidJSON("pev_deepdive.json")
  .then(j => { PEVDD = j || false; if (state.sub === "vacc-deepdive" || state.sub === "vacc-apercu") renderMain(); });

/* Seuils de lecture du stock, affiches dans les legendes. */
const PEV_MOS_TENDU = 0.5, PEV_MOS_UN_MOIS = 1;

/* Valeur avec son unite : cidPct pour un taux, nombre suivi de l unite sinon. */
function pevValUnite(v, unite) {
  return unite === "%" ? cidPct(v, 1) : cidNb(v, 1) + (unite ? " " + unite : "");
}

/* Carte kpi pour un taux : au-dela de 100 % le statut reste neutre (kpi()
   ajoute la mention hors bornes) ; sinon statut rag() contre la cible. */
function pevKpiTaux(label, v, ctx, cible, inverse) {
  const hb = v != null && v > 100;
  const statut = v == null || hb || cible == null ? "na" : rag(v, cible, !!inverse);
  return kpi(label, cidNb(v, 1), "%", ctx, "", "flat", statut);
}
/* Antigenes nommes en anglais dans le releve des depots de district. */
const PEV_ANTIGENE_FR = { Measles: "VAR", YF: "VAA", IPV: "VPI", bVPO: "VPOb" };
const pevAntigene = a => PEV_ANTIGENE_FR[a] || a;

/* Les vues analytiques PEV portent une fenetre d'analyse fixe, independante
   du selecteur de periode. */
function fenetreFixe(lib) {
  const p = state.periodValue || "";
  if (p >= "2026-01" && p <= "2026-06") return "";
  return `<div class="ph-fenetre">Fenêtre d'analyse fixe : ${lib}. Le sélecteur de période ne s'y applique pas.</div>`;
}

/* Categorie d'une province dans le nuage couverture x stock. */
function pevCategorie(q, cible) {
  if (q.couv > 100) return { c: PAL.nd, k: "hb" };
  if (q.couv < cible) return q.mos >= PEV_MOS_UN_MOIS ? { c: PAL.vigilance, k: "sousAbond" } : { c: PAL.critique, k: "sousTendu" };
  return q.mos < PEV_MOS_TENDU ? { c: PAL.attention, k: "surTendu" } : { c: PAL.ok, k: "sur" };
}

VIEWS["vacc-deepdive"] = () => {
  const crumbs = ["Vaccination · PEV", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE et DGPML</div>
    <div class="ph-title">Analyse approfondie de la vaccination</div>`;
  if (!PEVDD) return { crumbs, html: et + `<div class="ph-sub">${pevEtatChargement(PEVDD, "pev_deepdive.json")}</div></div>` };

  const D = PEVDD, M = D.meta, Q = D.quadrant.filter(q => q.mos != null);
  const cible = (D.antigenes_nat.Penta3 || {}).obj;
  const nSansStock = D.quadrant.length - Q.length;

  /* ---------- nuage couverture x mois de stock (ordonnee logarithmique) ---------- */
  const W = 680, H = 420, PL = 62, PR = 20, PT = 26, PB = 50;
  const iw = W - PL - PR, ih = H - PT - PB;
  const xMax = Math.max(120, Math.ceil(Math.max(...Q.map(q => q.couv)) / 20) * 20);
  const yMin = 0.25, yMax = 4.5;
  const lg = v => Math.log(Math.max(yMin, Math.min(yMax, v)));
  const X = v => PL + iw * Math.min(v, xMax) / xMax;
  const Y = v => PT + ih - ih * (lg(v) - lg(yMin)) / (lg(yMax) - lg(yMin));
  const rMax = Math.max(...Q.map(q => q.pop));
  let g = "";
  [0.25, 0.5, 1, 2, 4].forEach(v => {
    g += `<line x1="${PL}" y1="${Y(v)}" x2="${PL + iw}" y2="${Y(v)}" stroke="${PAL.traitLeger}"/>
          <text x="${PL - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${cidNb(v, v < 1 ? 2 : 0)}</text>`; });
  for (let v = 0; v <= xMax; v += 20) {
    g += `<line x1="${X(v)}" y1="${PT}" x2="${X(v)}" y2="${PT + ih}" stroke="${PAL.traitLeger}"/>
          <text x="${X(v)}" y="${PT + ih + 17}" text-anchor="middle" class="pd-ax">${v}</text>`; }
  g += `<line x1="${X(100)}" y1="${PT}" x2="${X(100)}" y2="${PT + ih}" stroke="${PAL.nd}" stroke-dasharray="2 3"/>
        <text x="${X(100) + 5}" y="${PT + ih - 6}" class="pd-zone-lbl">100 %</text>
        <line x1="${X(cible)}" y1="${PT}" x2="${X(cible)}" y2="${PT + ih}" stroke="${PAL.accent}" stroke-width="1.5" stroke-dasharray="5 3"/>
        <text x="${X(cible) - 5}" y="${PT + 12}" text-anchor="end" class="pd-zone-lbl">Cible ${cidNb(cible)} %</text>
        <line x1="${PL}" y1="${Y(PEV_MOS_UN_MOIS)}" x2="${PL + iw}" y2="${Y(PEV_MOS_UN_MOIS)}" stroke="${PAL.accent}" stroke-width="1.5" stroke-dasharray="5 3"/>
        <text x="${PL + 6}" y="${(Y(PEV_MOS_UN_MOIS) - 6).toFixed(1)}" class="pd-zone-lbl">1 mois de stock</text>`;
  /* Etiquettes : provinces sous la cible et points extremes (couverture
     la plus haute, stock le plus bas et le plus haut, plus gros effectif),
     placees seulement si la place est libre ; les autres noms restent dans
     l'infobulle. Cercles et libelles fixes sont evites. */
  const etq = pevEtiqueteur({ x0: PL, x1: W - 4, y0: PT, y1: PT + ih }, 7.8, 15);
  const nomCible = "Cible " + cidNb(cible) + " %";
  etq.reserver(X(cible) - 5 - nomCible.length * 7.8, PT, X(cible) - 5, PT + 16);
  etq.reserver(X(100) + 5, PT + ih - 20, X(100) + 5 + 5 * 7.8, PT + ih);
  etq.reserver(PL + 6, Y(PEV_MOS_UN_MOIS) - 20, PL + 6 + 15 * 7.8, Y(PEV_MOS_UN_MOIS) - 2);
  const pts = Q.slice().sort((a, b) => b.pop - a.pop).map(q => ({ q, r: 5 + 13 * Math.sqrt(q.pop / rMax), cx: X(q.couv), cy: Y(q.mos), nom: cidNomProvince(q.nom) }));
  pts.forEach(p => {
    const col = pevCategorie(p.q, cible).c;
    etq.eviter(p.cx, p.cy, p.r);
    g += `<circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="${p.r.toFixed(1)}" fill="${col}" fill-opacity=".55"
            stroke="${col}" stroke-width="1.4"><title>${p.nom} : couverture ${cidPctTexte(p.q.couv)}, ${cidNb(p.q.mos, 1)} mois de stock, ${cidNb(p.q.pop)} enfants de moins d'un an</title></circle>`;
  });
  const extreme = (f, sens) => pts.reduce((a, p) => (sens * f(p.q) > sens * f(a.q) ? p : a), pts[0]);
  const aNommer = pts.filter(p => p.q.couv < cible);
  [extreme(q => q.couv, 1), extreme(q => q.mos, -1), extreme(q => q.mos, 1), pts[0]].forEach(p => { if (p && !aNommer.includes(p)) aNommer.push(p); });
  const libelles = [];
  aNommer.forEach(p => {
    const pos = etq.placer(p.cx, p.cy, p.r, p.nom);
    if (pos) libelles.push(`<text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="${pos.anc}" class="pd-pt-lbl">${p.nom}</text>`);
  });
  g += libelles.join("");
  g += `<text x="${PL + iw / 2}" y="${H - 8}" text-anchor="middle" class="pd-axt">Couverture Penta3 (%), ${M.periode}</text>
        <text transform="translate(16,${PT + ih / 2}) rotate(-90)" text-anchor="middle" class="pd-axt">Mois de stock Penta, échelle logarithmique</text>`;
  const nuage = `<svg viewBox="0 0 ${W} ${H}" class="pev-svg pev-nuage" role="img" aria-label="Couverture Penta3 et mois de stock par province">${g}</svg>
    <div class="pd-leg">
      ${pevSw(PAL.critique, `Sous la cible, moins d'un mois de stock`)}
      ${pevSw(PAL.vigilance, `Sous la cible, un mois de stock ou plus`)}
      ${pevSw(PAL.attention, `À la cible, moins d'un demi-mois de stock`)}
      ${pevSw(PAL.ok, `À la cible, un demi-mois de stock ou plus`)}
      ${pevSw(PAL.nd, `Couverture au-dessus de 100 % : hors bornes, dénominateur à revoir`)}
      <span>Aire du cercle : effectif des moins d'un an. Noms affichés pour les provinces sous la cible et les points extrêmes quand la place le permet ; les autres au survol</span>
      ${nSansStock ? `<span>Sans mois de stock (ND), non placées : ${D.quadrant.filter(q => q.mos == null).map(q => cidNomProvince(q.nom)).join(", ")}</span>` : ""}
    </div>`;

  /* ---------- concentration du deficit (cumul recalcule sur les effectifs) ---------- */
  const par = D.quadrant.filter(q => q.deficit > 0).sort((a, b) => b.deficit - a.deficit);
  const totDef = par.reduce((a, q) => a + q.deficit, 0);
  let cum = 0;
  const pareto = par.slice(0, 10).map(q => {
    const avant = cum;
    cum += q.deficit;
    const pc = totDef ? 100 * cum / totDef : null;
    const w = 100 * q.deficit / par[0].deficit;
    const col = totDef && 100 * avant / totDef < 80 ? PAL.critique : PAL.nd;
    return `<div class="pd-par"><span class="pd-par-n">${cidNomProvince(q.nom)}</span>
      <span class="pd-par-t"><span class="pd-par-f" style="width:${w.toFixed(1)}%;background:${col}"></span></span>
      <span class="pd-par-v"><b>${cidNb(q.deficit)}</b> · ${cidPct(pc, 1)}</span></div>`; }).join("");

  /* ---------- retention entre doses : abandon recalcule (D1 - D2) / D1 ---------- */
  /* Valeur dans la barre en texte simple ; la mention hors bornes est
     portee a cote, hors du fond colore. */
  const cMax = Math.max(...D.cascade.map(c => c.d1));
  const casc = D.cascade.map(c => {
    const abandon = c.d1 ? (c.d1 - c.d2) / c.d1 * 100 : null;
    const hb = [c.d1 > 100 ? c.paire.split(" → ")[0] : null, c.d2 > 100 ? c.paire.split(" → ")[1] : null].filter(Boolean);
    return `<div class="pd-c-row pev-casc"><div class="pd-c-lbl">${c.paire}<small>${c.lib}</small></div>
      <div class="pd-c-bars">
        <span class="pd-c-b b1" style="width:${(100 * c.d1 / cMax).toFixed(1)}%">${cidNb(c.d1, 1)}\u00a0%</span>
        <span class="pd-c-b b2" style="width:${(100 * c.d2 / cMax).toFixed(1)}%">${cidNb(c.d2, 1)}\u00a0%</span>
      </div>
      <div class="pev-casc-perte">Abandon ${cidPct(abandon, 1)}, soit ${pevPoints(c.d1 - c.d2, 1)}${hb.length
        ? `<span class="hors-bornes" title="Taux supérieur à 100 % : dénominateur à revoir">${hb.join(" et ")} hors bornes</span>` : ""}</div></div>`; }).join("");

  /* ---------- mois de stock par antigene ---------- */
  const moisLbl = M.mois.map(m => CID_MOIS_C[parseInt(m.slice(5), 10) - 1]);
  const cellCls = v => v == null ? "nd" : v < PEV_MOS_TENDU ? "critique" : v < PEV_MOS_UN_MOIS ? "vigilance" : v < 2 ? "attention" : "ok";
  const heat = `<table class="pd-hm"><thead><tr><th>Antigène</th>${moisLbl.map(l => `<th>${l}</th>`).join("")}</tr></thead>
    <tbody>${Object.entries(D.mos_antigene).map(([a, v]) => `<tr><td>${a}</td>${v.map(x =>
      `<td><span class="pd-cell pev-mos-${cellCls(x)}">${cidNb(x, 1)}</span></td>`).join("")}</tr>`).join("")}</tbody></table>
    <div class="pd-leg">${pevSw(PAL.critiquePale, "Moins d'un demi-mois")}${pevSw(PAL.vigilancePale, "Un demi-mois à un mois")}
      ${pevSw(PAL.attentionPale, "Un à deux mois")}${pevSw(PAL.okPale, "Deux mois et plus")}${pevSw(PAL.ndPale, "ND")}</div>`;

  /* ---------- ruptures district ---------- */
  const ls = D.log_serie.filter(x => x.districts);
  const dern = ls[ls.length - 1];
  const antTop = Object.entries(dern.antigenes).filter(([, o]) => o.taux_rupture != null)
    .sort((a, b) => b[1].taux_rupture - a[1].taux_rupture).slice(0, 5);
  const rupt = `<div class="pev-tuiles">
    ${antTop.map(([a, o]) => `<div class="pev-tuile">
      <div class="pev-tuile-l">${pevAntigene(a)}</div>
      <div class="pev-tuile-v">${cidPct(o.taux_rupture, 1)}</div>
      <div class="pev-tuile-d">${o.rupture} dépôts sur ${dern.districts - (o.nd || 0)} renseignés</div></div>`).join("")}</div>`;

  /* ---------- saisonnalite des ruptures ---------- */
  const S = D.saison, I = D.inference;
  const sK = Object.keys(S.serie).sort(), sV = sK.map(k => S.serie[k].taux);
  const annees = [...new Set(sK.map(k => k.slice(0, 4)))];
  const coulAn = an => annees.indexOf(an) === annees.length - 1 ? PAL.serie1 : PAL.serie3;
  const sW = 900, sH = 220, sPL = 46, sPT = 12, sPB = 36, sIW = sW - sPL - 12, sIH = sH - sPB - sPT;
  const sEch = cidGraduations(0, Math.max(...sV)), sBW = sIW / sK.length;
  const sY = v => sPT + sIH - sIH * v / sEch.max;
  let sg = "";
  sEch.ticks.forEach(t => {
    sg += `<line x1="${sPL}" y1="${sY(t).toFixed(1)}" x2="${sPL + sIW}" y2="${sY(t).toFixed(1)}" stroke="${PAL.traitLeger}"/>
           <text x="${sPL - 7}" y="${(sY(t) + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${cidNb(t, sEch.dec)}</text>`; });
  sK.forEach((k, i) => {
    const m = parseInt(k.slice(5), 10), pluie = m >= 6 && m <= 9;
    const xc = sPL + i * sBW + sBW / 2;
    if (pluie) sg += `<rect x="${(sPL + i * sBW).toFixed(1)}" y="${sPT}" width="${sBW.toFixed(1)}" height="${sIH}" fill="${PAL.accentPale}"/>`;
    const h = sIH * sV[i] / sEch.max;
    sg += `<rect x="${(sPL + i * sBW + sBW * .18).toFixed(1)}" y="${(sPT + sIH - h).toFixed(1)}" width="${(sBW * .64).toFixed(1)}"
             height="${h.toFixed(1)}" fill="${coulAn(k.slice(0, 4))}"><title>${cidMois(k)} : ${cidPctTexte(sV[i], 1)}, ${S.serie[k].n} districts</title></rect>`;
    sg += `<text x="${xc.toFixed(1)}" y="${sPT + sIH + 15}" text-anchor="middle" class="pd-ax">${CID_MOIS_C[m - 1]}</text>`;
    if (m === 1 || i === 0) sg += `<text x="${xc.toFixed(1)}" y="${sPT + sIH + 31}" text-anchor="middle" class="pev-ax-an">${k.slice(0, 4)}</text>`;
  });
  const saison = `<svg viewBox="0 0 ${sW} ${sH}" class="pev-svg" role="img" aria-label="Part mensuelle des dépôts de district en rupture (%)">${sg}</svg>
    <div class="pd-leg">${annees.map(an => pevSw(coulAn(an), an)).join("")}${pevSw(PAL.accentPale, "Saison des pluies, juin à septembre")}
      <span>Ordonnée : part des dépôts à solde nul (%)</span></div>`;

  /* ---------- inference ---------- */
  const iW = 660;
  const bar = (r, lbl, col, note) => {
    const x0 = iW / 2, sc = iW / 2 - 90;
    return `<div class="pev-inf"><div class="pev-inf-h"><span class="pev-inf-l">${lbl}</span><span class="pev-inf-n">${note}</span></div>
      <svg viewBox="0 0 ${iW} 26" class="pev-inf-svg" role="img" aria-label="${lbl} : r = ${pevNb(r, 3)}">
        <line x1="0" y1="13" x2="${iW}" y2="13" stroke="${PAL.traitLeger}"/>
        <rect x="${(x0 - sc * I.rmin).toFixed(1)}" y="4" width="${(2 * sc * I.rmin).toFixed(1)}" height="18" fill="${PAL.ndPale}"/>
        <line x1="${x0}" y1="2" x2="${x0}" y2="24" stroke="${PAL.discret}" stroke-width="1.2"/>
        <rect x="${(r < 0 ? x0 + sc * r : x0).toFixed(1)}" y="8" width="${Math.abs(sc * r).toFixed(1)}" height="10" fill="${col}"/>
        <text x="${(x0 + sc * r + (r < 0 ? -6 : 6)).toFixed(1)}" y="17" text-anchor="${r < 0 ? "end" : "start"}" font-size="11" font-weight="700" fill="${col}">r = ${pevNb(r, 3)}</text>
      </svg></div>`; };
  const infer = bar(I.r_brut, "Corrélation brute, stock et doses sur la même période", PAL.discret, "sans contrôle de l'effet province")
    + bar(I.r, "Effet du tampon du mois précédent, écarts intra-province", PAL.accent,
          `${I.n} paires, ${I.n_prov} provinces · p = ${cidNb(I.p, 3)}, ${I.p < 0.05 ? "significatif" : "non significatif"} au seuil de 5 %`)
    + `<p class="pev-note">Bande grise : |r| inférieur à ${cidNb(I.rmin, 3)}, seuil de significativité à 5 % pour ${I.n} paires.</p>`;

  /* ---------- equite ---------- */
  const Qi = I.quintiles;
  const eMax = Math.max(100, Math.ceil(Math.max(...Qi) / 10) * 10);
  const equite = `<div>${Qi.map((v, i) => {
      const col = v > 100 ? PAL.nd : v >= cible ? PAL.ok : PAL.vigilance;
      return `<div class="pd-par"><span class="pd-par-n">Quintile ${i + 1}${i === 0 ? " (le plus bas)" : i === Qi.length - 1 ? " (le plus haut)" : ""}</span>
        <span class="pd-par-t"><span class="pd-par-f" style="width:${(100 * v / eMax).toFixed(1)}%;background:${col}"></span></span>
        <span class="pd-par-v"><b>${cidPct(v, 1)}</b></span></div>`; }).join("")}
      <p class="pev-note">Échelle de 0 à ${eMax} %. Cible nationale : ${cidNb(cible)} %. En gris, quintiles au-dessus de 100 % (hors bornes).</p></div>`;

  /* ---------- trajectoire RIM, meme periode sur deux annees ---------- */
  const trajectoire = (() => {
    if (!PEVRIM || !PEVRIM.trajectoire || !PEVRIM.trajectoire.length) return "";
    const T = PEVRIM.trajectoire.filter(t => t.a2025 != null && t.a2026 != null);
    if (!T.length) return "";
    const ecart = t => t.a2026 - t.a2025;
    const tri = T.slice().sort((x, y) => ecart(x) - ecart(y));
    const horsBornes = t => !t.inv && (t.a2026 > 100 || t.a2025 > 100);
    const recule = T.filter(t => !horsBornes(t) && (t.inv ? ecart(t) > 0 : ecart(t) < 0));
    const hb = T.filter(horsBornes);
    const atteint = T.filter(t => t.obj != null && !horsBornes(t) && (t.inv ? t.a2026 <= t.obj : t.a2026 >= t.obj));
    const barre = t => {
      const e = ecart(t), bon = t.inv ? e < 0 : e > 0;
      const col = horsBornes(t) ? PAL.nd : bon ? PAL.ok : PAL.critique;
      const w = Math.min(100, Math.abs(e) * 2.2);
      return `<div class="rim-tr">
        <div class="rim-tr-l">${t.lib}</div>
        <div class="rim-tr-b"><span style="width:${w}%;background:${col}"></span></div>
        <div class="rim-tr-v">${cidPct(t.a2025, 1)} <span>→</span> <strong>${cidPct(t.a2026, 1)}</strong></div>
        <div class="rim-tr-o">${t.obj == null ? "ND" : (t.inv ? "≤ " : "") + cidNb(t.obj) + " %"}</div>
        <div class="rim-tr-e">${pevSigne(e, 1)}</div>
      </div>`;
    };
    /* Le releve RIM est un cumul a fenetre fixe. Le chargement ramene
       mois_max au plafond, pas le cumul : la periode affichee est celle
       que la source declare (meta.periode), et l'ecart a la periode
       choisie ou au plafond est dit. */
    const RM = PEVRIM.meta, perRim = String(RM.periode || "ND");
    const moisN = MOIS_NOMS.map(m => m.toLowerCase());
    const fins = [...perRim.matchAll(new RegExp("(" + moisN.join("|") + ") (\\d{4})", "g"))];
    const finRim = fins.length ? fins[fins.length - 1][2] + "-" + String(moisN.indexOf(fins[fins.length - 1][1]) + 1).padStart(2, "0") : null;
    const ref = drMoisReference(), choisi = ref < CID_PLAFOND ? ref : CID_PLAFOND;
    const fenetre = finRim && finRim !== choisi
      ? `<p class="pev-note">Fenêtre fixe du relevé RIM (${perRim}, telle que déclarée par la source) : elle ne suit pas la période choisie (${cidMois(choisi)})${finRim > CID_PLAFOND ? ` et va au-delà du plafond d'analyse de ${cidMois(CID_PLAFOND)}` : ""}. Le relevé ne fournit pas de cumul arrêté à ${cidMois(choisi)}.</p>` : "";
    return card("Évolution par indicateur, 2025 et 2026", `${perRim.charAt(0).toUpperCase() + perRim.slice(1)}, même période en 2025, relevé RIM`,
      `<div class="rim-tr rim-tr-h"><div class="rim-tr-l">Indicateur</div><div class="rim-tr-b"></div>
         <div class="rim-tr-v">2025 → 2026</div><div class="rim-tr-o">Cible</div><div class="rim-tr-e">Écart (points)</div></div>
       ${tri.map(barre).join("")}
       <p class="pev-note">${pevAccord(recule.length, "indicateur", "indicateurs")} sur ${T.length} ${recule.length >= 2 ? "reculent" : "recule"} ; ${cidNb(hb.length)} ${hb.length >= 2 ? "dépassent" : "dépasse"} 100 % sur l'une des deux années (barre grise, évolution non interprétable tant que le dénominateur n'est pas revu) ; ${cidNb(atteint.length)} ${atteint.length >= 2 ? "atteignent leur" : "atteint sa"} cible sans dépasser 100 %.</p>${fenetre}`,
      "Source : " + PEVRIM.meta.source + ".");
  })();

  return { crumbs, html: et +
    `<div class="ph-sub">Croisement des variables programmatiques et logistiques sur ${M.periode}.
      Sources : ${pevSource(M.source_prog)} ; ${pevMinuscule(pevSource(M.source_log))}.${fenetreFixe(M.periode)}</div></div>
    <div class="content">
      <div class="pd-grid2">
        ${card("Couverture et tampon logistique", "Chaque cercle est une province ; l'aire vaut l'effectif des moins d'un an", `<div class="pd-scatter">${nuage}</div>`)}
        <div>
          ${card("Concentration du déficit", `${cidNb(totDef)} enfants sans Penta3 sur le semestre ; part cumulée du déficit`, pareto)}
          ${card("Ruptures en district", `Part des dépôts à solde nul, ${pevMoisPhrase(dern.periode)}`, rupt)}
        </div>
      </div>
      ${card("Rétention entre doses", `Couverture à la première et à la dernière dose, ${M.periode} ; abandon = (D1 − D2) / D1`,
             `<div class="pd-casc">${casc}</div>`)}
      ${card("Mois de stock par antigène", "Solde de fin de mois rapporté aux doses administrées le même mois", heat)}
      ${card("Saisonnalité des ruptures", `${sK.length} mois de relevés district, ${annees.join(" et ")}`, saison)}
      ${card("Tampon logistique et activité du mois suivant", "Test d'association intra-province, doses du mois contre tampon du mois précédent", infer)}
      ${card("Équité entre districts", `Couverture Penta3 par quintile de districts, ${M.periode}`, equite + cidTestClassement("pev:Penta3"))}
      ${trajectoire}
    </div>` };
};

/* ==============================================================
   PEV : apercu du programme (chiffres reels, pev_deepdive.json)
============================================================== */
VIEWS["vacc-apercu"] = () => {
  const crumbs = ["Vaccination · PEV", "Aperçu du programme"];
  const et = `<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div>
    <div class="ph-title">Aperçu du programme</div>`;
  if (!PEVDD) return { crumbs, html: et + `<div class="ph-sub">${pevEtatChargement(PEVDD, "pev_deepdive.json")}</div></div>` };

  const D = PEVDD, M = D.meta, SC = D.scenario, A = D.antigenes_nat;
  const dernMois = M.mois[M.mois.length - 1];

  /* Soldes nuls en district : total des couples district x antigene a zero
     rapporte aux couples renseignes (pondere, non une moyenne de taux). */
  const rup = D.log_serie.filter(x => x.districts).slice(-1)[0];
  const ants = Object.values(rup.antigenes).filter(o => o.rupture != null);
  const rupN = ants.reduce((a, o) => a + o.rupture, 0);
  const rupD = ants.reduce((a, o) => a + (rup.districts - (o.nd || 0)), 0);
  const rupTaux = rupD ? 100 * rupN / rupD : null;
  const mosPenta = D.mos_antigene.Penta.filter(x => x != null).slice(-1)[0];

  const perSem = M.periode ? M.periode.charAt(0).toUpperCase() + M.periode.slice(1) : "Période ND";
  const veille =
    pevKpiTaux("Couverture Penta3 nationale", A.Penta3.v2026, `${perSem}, couverture du semestre · cible ${cidNb(A.Penta3.obj)} % · 2025 : ${cidPctTexte(A.Penta3.v2025)}`, A.Penta3.obj) +
    pevKpiTaux("Rougeole 2e dose", A.VAR2.v2026, `${perSem}, couverture du semestre · cible ${cidNb(A.VAR2.obj)} % · 2025 : ${cidPctTexte(A.VAR2.v2025)}`, A.VAR2.obj) +
    kpi("Enfants sans Penta3", cidNb(M.total_deficit), "", `Semestre · ${SC.n_prov} provinces en portent ${cidNb(SC.part, 1)} %`, "", "flat", "na") +
    kpi("Soldes nuls en district", cidNb(rupTaux, 1), "%", `${cidMois(rup.periode)} · ${cidNb(rupN)} sur ${cidNb(rupD)} couples district × antigène (${ants.length} antigènes)`, "", "flat", "na") +
    kpi("Tampon Penta", cidNb(mosPenta, 1), " mois", `Mois de stock, ${pevMoisPhrase(dernMois)}`, "", "flat", "na");

  /* Detail des couvertures : corps de la vue vacc-overview (11-cholera.js). */
  let detail;
  try {
    const v = VIEWS["vacc-overview"](state);
    detail = v.html.replace(/^[\s\S]*?<div class="content">/, "").replace(/<\/div>\s*$/, "");
  } catch (e) {
    console.warn("vacc-apercu : vue vacc-overview indisponible", e);
    detail = `<p class="pev-vide">Le détail des couvertures n'a pas pu s'afficher (erreur consignée dans la console).</p>`;
  }

  return { crumbs, html: et +
    `<div class="ph-sub">État du programme sur ${M.periode}. Sources :
      ${pevSource(M.source_prog)} ; ${pevMinuscule(pevSource(M.source_log))}.${fenetreFixe(M.periode)}</div></div>
    <div class="content">
      <div class="kpi-grid pev-kpi-5">${veille}</div>
      ${cidTestCible("pev:Penta3", A.Penta3.obj)}
      ${detail}
    </div>` };
};

/* ==============================================================
   SIMULATION DE SCENARIOS (sim_catalogue.json)
   Socle observe : series mensuelles decomposees en tendance et
   saison. Les sorties sont des projections sous hypotheses.
============================================================== */
let SIMCAT = null;
cidJSON("sim_catalogue.json")
  .then(j => { SIMCAT = j || false; if (SIMCAT) simCiblesNationales(SIMCAT); if (state.sub === "vacc-scenario" || state.sub === "simu-dd") renderMain(); });
/* Cibles nationales (CID_CIBLES_NAT) appliquees au catalogue : deficits et
   provinces sous la cible recalcules sur les effectifs de chaque province.
   La CPN 1, sans cible nationale, garde la cible de travail du catalogue,
   dite comme telle. */
function simCiblesNationales(cat) {
  (cat.catalogue || []).forEach(ind => {
    const n = CID_CIBLES_NAT[ind.cle];
    if (!n) return;
    if (n.v == null) { ind.cible_src = "cible de travail du catalogue ; " + n.src; return; }
    ind.cible = n.v; ind.cible_src = n.src;
    let tot = 0, sous = 0;
    (ind.provinces || []).forEach(q => {
      const ecart = ind.sens === "haut" ? n.v - q.val : q.val - n.v;
      q.deficit = q.val != null && q.pop != null && ecart > 0 ? Math.round(ecart * q.pop / 100) : 0;
      tot += q.deficit; if (q.deficit > 0) sous++;
    });
    ind.deficit = tot; ind.sous_cible = sous;
  });
}
const SCEN = { ind: "Penta3", pts: 10, prov: 7, horizon: 12, preset: "rattrapage" };

/* Part minimale de variance expliquee pour qu'une pente serve de reference. */
const SIM_R2_MIN = 0.10;

/* Atteignabilite d'une cible nationale : ecart signe dans le sens de la
   cible, pente dans le bon sens, significativite de la tendance. Un taux
   au-dessus de 100 % n'est pas juge contre sa cible. */
function simAtteignabilite(ind, horizon) {
  const ecart = ind.sens === "haut" ? ind.cible - ind.actuel : ind.actuel - ind.cible;
  const pente = ind.sens === "haut" ? ind.tend : -ind.tend;
  if (simDenominateurSuspect(ind)) return { etat: "horsBornes", ecart: ecart, requis: null, pente: pente,
    lib: "Hors bornes", det: "Niveau au-dessus de 100 % : dénominateur à revoir, la cible ne peut pas être jugée." };
  if (ecart <= 0) return { etat: "atteinte", ecart: ecart, requis: 0, pente: pente,
    lib: "Cible atteinte au national", det: "L'écart se situe entre provinces." };
  const requis = ecart / horizon;
  if (ind.r2 < SIM_R2_MIN) return { etat: "nonEtabli", ecart: ecart, requis: requis, pente: pente,
    lib: "Rythme non établi", det: "La tendance explique " + cidNb(ind.r2 * 100) + " % de la variance : la pente observée ne peut pas servir de référence." };
  if (pente <= 0) return { etat: "inversion", ecart: ecart, requis: requis, pente: pente,
    lib: "Inversion de tendance requise", det: "L'indicateur évolue de " + pevPoints(Math.abs(pente), 2) + " par mois dans le sens contraire à la cible." };
  const ratio = requis / pente;
  return { etat: ratio <= 1 ? "tenable" : ratio <= 2 ? "acceleration" : "rupture",
    ecart: ecart, requis: requis, pente: pente, ratio: ratio,
    lib: "×" + cidNb(ratio, 1),
    det: pevPoints(requis, 1) + " par mois demandés, " + pevNb(pente, 2) + " observés." };
}
/* Toute couverture au-dessus de 100 % met en cause le denominateur. */
function simDenominateurSuspect(ind) {
  return ind.unite === "%" && ind.sens === "haut" && ind.actuel > 100;
}
/* Libelle du denominateur. Quand la note du catalogue dit le denominateur
   approche sur la cohorte de moins d'un an alors que denom_lib nomme une
   autre population, le libelle de la source est ecarte : les volumes sont
   exprimes dans l'unite de la cohorte. */
function simDenomLib(ind) {
  const approche = /approch\S* à partir de la cohorte de moins d'un an/i.test(ind.note || "");
  return approche && !/moins d'un an/.test(ind.denom_lib || "")
    ? "personnes (dénominateur approché sur la cohorte de moins d'un an)" : (ind.denom_lib || "ND");
}
function simDenomCourt(ind) {
  const l = simDenomLib(ind);
  return l.startsWith("personnes (") ? "Dénominateur approché" : l.charAt(0).toUpperCase() + l.slice(1);
}
/* Periode du niveau actuel : le catalogue ne la nomme pas ; elle est
   retrouvee quand le niveau egale, au dixieme pres, la moyenne simple des
   six derniers mois de la serie. Sinon la periode est dite non precisee. */
function simNiveauPeriode(ind) {
  const per = Object.keys(ind.serie || {}).sort().slice(-6);
  const v = per.map(p => ind.serie[p]);
  if (per.length === 6 && v.every(x => x != null)) {
    const moy = v.reduce((a, b) => a + b, 0) / 6;
    if (Math.abs(moy - ind.actuel) < 0.051) {
      const fin = cidMois(per[5]), debut = per[0].slice(0, 4) === per[5].slice(0, 4) ? cidMois(per[0]).replace(/ \d{4}$/, "") : cidMois(per[0]);
      return "moyenne simple des taux mensuels, " + debut + " à " + fin;
    }
  }
  return "période non précisée par la source";
}
function setScen(k, v) { SCEN[k] = (k === "ind") ? v : parseFloat(v); if (k !== "ind") SCEN.preset = "libre"; renderMain(); }
function scenPreset(nom) {
  const P = { prudent: [5, 5, 18], rattrapage: [10, 7, 12], ambition: [20, 12, 12], maximal: [40, 23, 24] }[nom];
  SCEN.pts = P[0]; SCEN.prov = P[1]; SCEN.horizon = P[2]; SCEN.preset = nom; renderMain();
}

VIEWS["vacc-scenario"] = () => {
  const crumbs = ["Simulation de scénarios", "Simulation de scénarios"];
  const et = `<div class="ph"><div class="ph-tag">Aide à la décision · UPS-Santé</div>
    <div class="ph-title">Simulateur d'indicateurs</div>`;
  if (!SIMCAT) return { crumbs, html: et + `<div class="ph-sub">${pevEtatChargement(SIMCAT, "sim_catalogue.json")}</div></div>` };

  const C = SIMCAT.catalogue;
  const ind = C.find(x => x.cle === SCEN.ind) || C[0];
  const vU = v => pevValUnite(v, ind.unite);

  /* ---------- moteur : gain plafonne a la cible, province par province ---------- */
  const apresProv = q => ind.sens === "haut" ? Math.max(q.val, Math.min(ind.cible, q.val + SCEN.pts)) : Math.min(q.val, Math.max(ind.cible, q.val - SCEN.pts));
  /* seules les provinces sous la cible peuvent etre ciblees : le curseur
     et les compteurs affichent le nombre effectivement retenu */
  const sousCible = ind.provinces.filter(q => q.deficit > 0).sort((a, b) => b.deficit - a.deficit);
  const cibles = sousCible.slice(0, SCEN.prov);
  let gain = 0, atteintes = 0;
  cibles.forEach(q => {
    const apres = apresProv(q);
    gain += q.pop * Math.abs(apres - q.val) / 100;
    if (ind.sens === "haut" ? apres >= ind.cible : apres <= ind.cible) atteintes++;
  });
  const popTot = ind.provinces.reduce((a, q) => a + (q.pop || 0), 0);
  const part = ind.deficit ? Math.min(100, 100 * gain / ind.deficit) : null;
  const reste = ind.deficit != null ? Math.max(0, ind.deficit - gain) : null;
  const ATT = simAtteignabilite(ind, SCEN.horizon);
  /* Gain national en points : gain provincial pondere par le denominateur. */
  const gainNatPts = popTot ? 100 * gain / popTot : null;

  const ragATT = { atteinte: "green", tenable: "green", acceleration: "yellow", rupture: "red", inversion: "red", nonEtabli: "na", horsBornes: "na" };
  const out =
    kpi("Part de l'écart comblée", cidNb(part, 1), "%", `Reste ${cidNb(reste)} ${simDenomLib(ind)} sous la cible`, "", "flat", "na") +
    kpi("Personnes atteintes en plus", cidNb(gain), "", `${cidNb(gain / SCEN.horizon)} par mois sur ${SCEN.horizon} mois`, "", "flat", "na") +
    kpi("Provinces ramenées à la cible", atteintes, ` sur ${cibles.length}`, `${ind.sous_cible} province${ind.sous_cible > 1 ? "s" : ""} sous ${vU(ind.cible)} aujourd'hui`, "", "flat", "na") +
    kpi("Effort requis contre rythme observé", ATT.ratio != null ? ATT.lib : `<span class="pev-kpi-txt">${ATT.lib}</span>`, "", ATT.det, "", "flat", ragATT[ATT.etat] || "na");

  /* ---------- panneau ---------- */
  const doms = [...new Set(C.map(x => x.dom))];
  const choix = doms.map(dm => `<optgroup label="${dm}">${
    C.filter(x => x.dom === dm).map(x => `<option value="${x.cle}" ${x.cle === ind.cle ? "selected" : ""}>${x.lib}${x.fiable && !simDenominateurSuspect(x) ? "" : " (lecture réservée)"}</option>`).join("")
  }</optgroup>`).join("");
  const lev = (k, l, min, max, step, unite, desc, val) => `
    <div class="sc-lev"><div class="sc-lev-h"><label class="sc-lev-l" for="sc-${k}">${l}</label>
      <span class="sc-lev-v">${k === "pts" ? "+" : ""}${cidNb(val != null ? val : SCEN[k])}${unite}</span></div>
      <input id="sc-${k}" type="range" min="${min}" max="${max}" step="${step}" value="${val != null ? val : SCEN[k]}" oninput="setScen('${k}', this.value)"/>
      <div class="sc-lev-d">${desc}</div></div>`;
  const pre = [["prudent", "Prudent"], ["rattrapage", "Rattrapage"], ["ambition", "Ambition"], ["maximal", "Effort maximal"]]
    .map(([v, l]) => `<button class="sc-pre ${SCEN.preset === v ? "on" : ""}" onclick="scenPreset('${v}')">${l}</button>`).join("");
  const panneau = `<div class="sc-pan">
    <h4>Indicateur</h4><p class="sub">Tous domaines confondus, ${C.length} indicateurs disponibles.</p>
    <select class="sc-sel" aria-label="Indicateur simulé" onchange="setScen('ind', this.value)">${choix}</select>
    <div class="sc-etat"><span>Niveau actuel</span><b>${vU(ind.actuel)}</b></div>
    <div class="sc-lev-d pev-sc-per">National, ${simNiveauPeriode(ind)}${ind.note ? " ; " + pevMinuscule(ind.note) : ""}.</div>
    <div class="sc-etat"><span>Cible</span><b>${vU(ind.cible)}</b></div>${ind.cible_src ? `<div class="sc-lev-d">${cidEsc(ind.cible_src.charAt(0).toUpperCase() + ind.cible_src.slice(1))}.</div>` : ""}
    <div class="sc-etat"><span>Historique</span><b>${ind.n} mois</b></div>
    <h4 class="pev-h4-sep">Leviers</h4><p class="sub">Déplacez un curseur, la projection se recalcule.</p>
    <div class="sc-presets">${pre}</div>
    ${lev("pts", "Points gagnés dans les provinces ciblées", 0, 40, 1, " points", `Plafonné à la cible de ${vU(ind.cible)}.`)}
    ${sousCible.length
      ? lev("prov", "Provinces ciblées", 1, sousCible.length, 1, ` sur ${sousCible.length} sous la cible`, "Classées par volume d'écart à la cible, du plus grand au plus petit.", cibles.length)
      : `<div class="sc-lev"><div class="sc-lev-h"><span class="sc-lev-l">Provinces ciblées</span><span class="sc-lev-v">0</span></div>
          <div class="sc-lev-d">Aucune province sous la cible : aucun gain à simuler.</div></div>`}
    ${lev("horizon", "Horizon", 6, 36, 3, " mois", "Étalement de l'effort : il fixe le rythme mensuel à tenir.")}
    </div>`;

  /* ---------- graphique ---------- */
  const per = Object.keys(ind.serie).sort(), obs2 = per.map(x => ind.serie[x]);
  const W = 700, HT = 250, PL = 52, PR = 14, PT = 16, PB = 40;
  const iw = W - PL - PR, ih = HT - PT - PB;
  const nPrev = ind.prev.length;
  const pas = gainNatPts == null ? 0 : gainNatPts / SCEN.horizon;
  const scen = ind.prev.map((q, k) => q.v + (ind.sens === "haut" ? 1 : -1) * pas * Math.min(k + 1, SCEN.horizon));
  const all = obs2.concat(ind.prev.map(x => x.hi), scen, [ind.cible]).filter(v => v != null);
  const ech = cidGraduations(Math.min(...obs2.concat(ind.prev.map(x => x.lo)).filter(v => v != null), ind.cible), Math.max(...all));
  const mx = ech.max, mn = ech.min;
  const tot = per.length + nPrev;
  const X = i => PL + iw * i / (tot - 1), Y = v => PT + ih - ih * (v - mn) / (mx - mn);
  let g = "";
  ech.ticks.forEach(t => { const yy = Y(t).toFixed(1);
    g += `<line x1="${PL}" y1="${yy}" x2="${PL + iw}" y2="${yy}" stroke="${PAL.traitLeger}"/>
          <text x="${PL - 7}" y="${Number(yy) + 4}" text-anchor="end" class="pd-ax">${pevNb(t, ech.dec)}</text>`; });
  per.forEach((x, i) => { if (x.slice(5) === "01") {
    g += `<line x1="${X(i)}" y1="${PT}" x2="${X(i)}" y2="${PT + ih}" stroke="${PAL.trait}" stroke-dasharray="3 3"/>
          <text x="${X(i)}" y="${PT + ih + 16}" text-anchor="middle" class="pev-ax-an">${x.slice(0, 4)}</text>`; } });
  g += `<line x1="${PL}" y1="${Y(ind.cible).toFixed(1)}" x2="${PL + iw}" y2="${Y(ind.cible).toFixed(1)}" stroke="${PAL.discret}" stroke-width="1.4" stroke-dasharray="6 3"/>
        <text x="${PL + iw - 4}" y="${(Y(ind.cible) - 5).toFixed(1)}" text-anchor="end" class="pd-zone-lbl">Cible ${vU(ind.cible).replace(/<[^>]+>/g, "")}</text>`;
  if (ind.unite === "%" && mx > 100) g += `<line x1="${PL}" y1="${Y(100).toFixed(1)}" x2="${PL + iw}" y2="${Y(100).toFixed(1)}" stroke="${PAL.nd}" stroke-dasharray="2 3"/>
        <text x="${PL + 4}" y="${(Y(100) - 4).toFixed(1)}" class="pd-zone-lbl">100 %</text>`;
  const hi = ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(q.hi).toFixed(1)}`).join(" ");
  const lo = ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(Math.max(mn, q.lo)).toFixed(1)}`).reverse().join(" ");
  const anc = `${X(per.length - 1).toFixed(1)},${Y(obs2[obs2.length - 1]).toFixed(1)}`;
  g += `<polygon points="${anc} ${hi} ${lo} ${anc}" fill="${PAL.accentClair}" opacity=".3"/>
        <polyline points="${obs2.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="${PAL.accent}" stroke-width="1.9"/>
        <polyline points="${anc} ${ind.prev.map((q, k) => `${X(per.length + k).toFixed(1)},${Y(q.v).toFixed(1)}`).join(" ")}" fill="none" stroke="${PAL.accent}" stroke-width="1.8" stroke-dasharray="5 3"/>
        <polyline points="${anc} ${scen.map((v, k) => `${X(per.length + k).toFixed(1)},${Y(Math.max(mn, Math.min(mx, v))).toFixed(1)}`).join(" ")}" fill="none" stroke="${PAL.serie2}" stroke-width="2.4"/>
        <text x="${PL + iw / 2}" y="${HT - 6}" text-anchor="middle" class="pd-axt">${ind.lib} (${ind.unite})</text>`;
  const graph = `<svg viewBox="0 0 ${W} ${HT}" class="pev-svg" role="img" aria-label="Série observée, prévision et trajectoire du scénario">${g}</svg>
    <div class="pd-leg">${pevSw(PAL.accent, `Observé, ${ind.n} mois`)}${pevSw(PAL.accentClair, `Prévision sur ${nPrev} mois et son intervalle`)}
      ${pevSw(PAL.serie2, "Trajectoire du scénario")}${pevSw(PAL.discret, "Cible")}</div>`;

  const rows = cibles.map(q => {
    const ap = apresProv(q);
    const gg = q.pop * Math.abs(ap - q.val) / 100;
    return `<tr><td>${cidNomProvince(q.nom)}</td><td>${cidNb(q.pop)}</td><td>${vU(q.val)}</td><td>${vU(ap)}</td>
      <td class="gain">${gg >= 1 ? "+" + cidNb(gg) : "aucun"}</td><td>${cidNb(Math.max(0, q.deficit - gg))}</td></tr>`; }).join("");

  const suspect = simDenominateurSuspect(ind);
  const reserve = (ind.fiable && !suspect) ? "" :
    `<div class="pev-reserve">
      <strong>Lecture réservée.</strong> Niveau observé de ${vU(ind.actuel)} pour une cible de ${vU(ind.cible)} :
      ${ind.motif || (suspect ? "une couverture au-dessus de 100 % met en cause le dénominateur" : "écart de plausibilité")}.
      Les volumes projetés sont des ordres de grandeur ; l'anomalie est à transmettre à la direction productrice.</div>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Chaque indicateur est adossé à sa propre série observée, décomposée en tendance et saison,
      avec une prévision sur ${nPrev} mois. Les sorties sont des projections sous hypothèses, non des observations.</div></div>
    <div class="content">
      <div class="sc-grid">${panneau}
        <div>${reserve}
          <div class="kpi-grid">${out}</div>
          ${card("Trajectoire de l'indicateur", `${ind.dom} · ${ind.src}`, graph)}
          ${card("Effet province par province", `${cibles.length} province${cibles.length > 1 ? "s" : ""} ciblée${cibles.length > 1 ? "s" : ""}, classée${cibles.length > 1 ? "s" : ""} par écart à la cible`,
            `<table class="sc-tbl"><thead><tr><th>Province</th><th>${simDenomCourt(ind)}</th><th>Niveau</th><th>Après</th><th>Gain</th><th>Écart restant</th></tr></thead><tbody>${rows}</tbody></table>`)}
          ${card("Hypothèses du modèle", "À énoncer avant toute décision",
            `<div class="dd-limites">
              <div class="dd-lim"><div class="dd-lim-t">Socle</div>${ind.n} mois observés. La tendance explique
                ${cidNb(ind.r2 * 100)} % de la variance désaisonnalisée ; écart-type résiduel : ${pevPoints(ind.se, 1)}. ${ind.note ? ind.note + "." : ""}</div>
              <div class="dd-lim"><div class="dd-lim-t">Gain</div>Chaque province ciblée gagne au plus ${cidNb(SCEN.pts)} points, sans
                dépasser la cible ; une province déjà conforme ne gagne rien. Le gain en personnes vaut le gain en points multiplié
                par le dénominateur provincial (${simDenomLib(ind)}).</div>
              <div class="dd-lim"><div class="dd-lim-t">Rythme</div>Le compteur « effort requis » divise l'écart national à la cible
                par l'horizon de ${SCEN.horizon} mois et compare ce rythme à la pente observée. Il n'est pas calculé quand la tendance
                explique moins de ${cidNb(SIM_R2_MIN * 100)} % de la variance, ni quand le niveau dépasse 100 %.</div>
              <div class="dd-lim"><div class="dd-lim-t">Trajectoire</div>La courbe du scénario ajoute à la prévision le gain national
                (${pevPoints(gainNatPts, 2)}, gain provincial pondéré par le dénominateur) réparti également sur l'horizon ;
                elle n'est tracée que sur les ${nPrev} mois de prévision.</div>
              <div class="dd-lim"><div class="dd-lim-t">Linéarité</div>Un point gagné est supposé coûter le même effort du premier
                au dernier. Les derniers points étant en pratique les plus coûteux, la projection est optimiste dans sa partie haute.</div>
              <div class="dd-lim"><div class="dd-lim-t">Non modélisé</div>Personnel, chaîne d'approvisionnement, financement et
                acceptation communautaire : le simulateur dit ce qu'il faudrait atteindre, pas si les moyens le permettent.</div></div>`)}
        </div>
      </div>
    </div>` };
};

/* ==============================================================
   SIMULATION : lecture d'ensemble des indicateurs du catalogue
============================================================== */
VIEWS["simu-dd"] = () => {
  const crumbs = ["Simulation de scénarios", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Analyse approfondie · Simulation</div>
    <div class="ph-title">Analyse approfondie des cibles</div>`;
  if (!SIMCAT) return { crumbs, html: et + `<div class="ph-sub">${pevEtatChargement(SIMCAT, "sim_catalogue.json")}</div></div>` };

  const C = SIMCAT.catalogue;
  const H = SCEN.horizon;

  const L = C.map(x => {
    const a = simAtteignabilite(x, H);
    const pr = x.provinces.filter(p => p.deficit > 0).sort((u, v) => v.deficit - u.deficit);
    const tot = pr.reduce((s2, p) => s2 + p.deficit, 0);
    let cum = 0, n80 = 0;
    for (const p of pr) { cum += p.deficit; n80++; if (tot && cum >= 0.8 * tot) break; }
    const part5 = tot ? pr.slice(0, 5).reduce((s2, p) => s2 + p.deficit, 0) / tot * 100 : null;
    return { x, a, pr, tot, n80, part5, suspect: simDenominateurSuspect(x) };
  });

  const ordre = { horsBornes: 0, rupture: 1, inversion: 2, nonEtabli: 3, acceleration: 4, tenable: 5, atteinte: 6 };
  const libEtat = { atteinte: "Cible atteinte au national", tenable: "Rythme actuel suffisant",
    acceleration: "Accélération à obtenir", rupture: "Rupture de rythme", inversion: "Inversion de tendance",
    nonEtabli: "Rythme non établi", horsBornes: "Hors bornes, dénominateur à revoir" };
  const colEtat = { atteinte: PAL.ok, tenable: PAL.ok, acceleration: PAL.attention,
    rupture: PAL.critique, inversion: PAL.critique, nonEtabli: PAL.nd, horsBornes: PAL.nd };

  const parEtat = {};
  L.forEach(e => { (parEtat[e.a.etat] = parEtat[e.a.etat] || []).push(e); });
  const etatsTri = Object.keys(parEtat).sort((u, v) => ordre[u] - ordre[v]);
  const vU = e => pevValUnite(e.x.actuel, e.x.unite);

  const tblAtt = L.slice().sort((u, v) => ordre[u.a.etat] - ordre[v.a.etat] || v.tot - u.tot).map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong><div class="dsr-o">${e.x.dom}</div></td>
      <td class="num">${vU(e)}<div class="pev-sous">${simNiveauPeriode(e.x)}</div></td>
      <td class="num">${pevValUnite(e.x.cible, e.x.unite)}</td>
      <td class="num">${e.a.requis == null || e.a.ecart <= 0 ? "sans objet" : cidNb(e.a.requis, 1)}</td>
      <td class="num">${e.x.r2 < SIM_R2_MIN ? "ND" : pevNb(e.a.pente, 1)}</td>
      <td><span class="ddx-etat" style="background:${colEtat[e.a.etat]}"></span>${libEtat[e.a.etat]}</td>
    </tr>`).join("");

  const avecDef = L.filter(e => e.tot > 0).sort((u, v) => v.tot - u.tot);
  const tblConc = avecDef.map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong><div class="dsr-o">${simDenomLib(e.x)}</div></td>
      <td class="num">${cidNb(e.tot)}</td>
      <td class="num">${e.n80}</td>
      <td class="num">${cidPct(e.part5, 1)}</td>
      <td class="l">${e.pr.slice(0, 3).map(p => cidNomProvince(p.nom)).join(", ")}</td>
    </tr>`).join("");

  const masque = L.filter(e => (e.a.etat === "atteinte" || e.a.etat === "horsBornes") && e.x.sous_cible > 0)
    .sort((u, v) => v.x.sous_cible - u.x.sous_cible);
  const tblMasque = masque.map(e => {
    const bas = e.x.provinces.filter(p => p.val != null).sort((u, v) => e.x.sens === "haut" ? u.val - v.val : v.val - u.val)[0];
    return `
    <tr><td class="l"><strong>${e.x.lib}</strong></td>
      <td class="num">${vU(e)}<div class="pev-sous">${simNiveauPeriode(e.x)}</div></td>
      <td class="num">${e.x.sous_cible}</td>
      <td class="num">${cidNb(e.tot)}</td>
      <td class="l">${bas ? cidNomProvince(bas.nom) + " · " + pevValUnite(bas.val, e.x.unite) : "ND"}</td>
    </tr>`; }).join("");

  const socle = L.slice().sort((u, v) => u.x.r2 - v.x.r2).map(e => `
    <tr><td class="l"><strong>${e.x.lib}</strong></td>
      <td class="num">${e.x.n}</td>
      <td class="num">${cidPct(e.x.r2 * 100, 1)}</td>
      <td class="num">${cidNb(e.x.se, 1)}</td>
      <td>${e.suspect ? `<span class="pill na">dénominateur en cause</span>`
        : !e.x.fiable ? `<span class="pill na">lecture réservée</span>`
        : e.x.r2 < SIM_R2_MIN ? `<span class="pill na">tendance non informative</span>`
        : `<span class="pill green">exploitable</span>`}</td>
    </tr>`).join("");

  return { crumbs, html: et + `<div class="ph-sub">Les ${C.length} indicateurs du simulateur, pris ensemble, sur l'horizon de ${H} mois réglé dans le simulateur :
      rythme demandé par la cible, concentration de l'écart restant et solidité de la série.</div></div>
    <div class="content">
      ${card("Cibles atteignables", `Rythme mensuel demandé pour atteindre la cible en ${H} mois, comparé au rythme observé (points par mois)`, `
        <table class="dt"><thead><tr><th>Indicateur</th><th class="pev-num">Niveau</th><th class="pev-num">Cible</th>
          <th class="pev-num">Demandé par mois</th><th class="pev-num">Observé par mois</th><th>Verdict</th></tr></thead>
        <tbody>${tblAtt}</tbody></table>
        <div class="chol-st-legende">${etatsTri.map(k => `<span class="chol-st-lib"><span class="chol-st-pastille" style="background:${colEtat[k]}"></span>${libEtat[k]} : ${parEtat[k].length}</span>`).join("")}</div>`,
        "")}

      ${card("Concentration du déficit par province", "Provinces nécessaires pour couvrir 80 % de l'écart à la cible", `
        <table class="dt"><thead><tr><th>Indicateur</th><th class="pev-num">Écart total</th>
          <th class="pev-num">Provinces pour 80 %</th><th class="pev-num">Part des 5 premières</th><th>Trois premières</th></tr></thead>
        <tbody>${tblConc}</tbody></table>`,
        "")}

      ${masque.length ? card("Provinces sous la cible malgré le niveau national", "Indicateurs à la cible ou au-dessus de 100 % au national, avec des provinces sous la cible", `
        <table class="dt"><thead><tr><th>Indicateur</th><th class="pev-num">Niveau national</th>
          <th class="pev-num">Provinces sous la cible</th><th class="pev-num">Écart à combler</th><th>Province la plus basse</th></tr></thead>
        <tbody>${tblMasque}</tbody></table>`,
        "") : ""}

      ${card("Solidité des séries", `Variance expliquée par la tendance ; seuil d'exploitation : ${cidNb(SIM_R2_MIN * 100)} %`, `
        <table class="dt"><thead><tr><th>Indicateur</th><th class="pev-num">Mois observés</th>
          <th class="pev-num">Variance expliquée</th><th class="pev-num">Écart-type résiduel</th><th>Statut</th></tr></thead>
        <tbody>${socle}</tbody></table>`,
        "")}
    </div>` };
};
