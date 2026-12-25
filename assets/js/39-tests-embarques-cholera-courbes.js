"use strict";
/* ==============================================================
   TESTS EMBARQUES DANS LES VUES SECTORIELLES
   Les memes tests que la section inference, rendus en une ligne
   la ou l'affirmation est faite. Chaque bandeau renvoie vers la
   vue complete pour le detail du calcul.
============================================================== */
function cidVersInference(ind, prov, cible) {
  if (typeof INFS !== "undefined") { INFS.ind = ind; if (prov) INFS.prov = prov; if (cible != null) INFS.cible = cible; }
  state.program = "simu"; state.sub = "inference"; renderMain();
}
function cidTest(cls, badge, txt, lien) {
  return `<div class="tst"><span class="tst-b ${cls}">${badge}</span><span>${txt}
    ${lien ? `<a href="#" onclick="cidVersInference('${lien.ind}', ${lien.prov ? `'${lien.prov}'` : "null"}, ${lien.cible == null ? "null" : lien.cible});return false">Ouvrir le détail du test</a>` : ""}</span></div>`;
}
/* Le niveau national est-il reellement sous la cible ? Test t sur la
   moyenne des releves mensuels. */
function cidTestCible(indId, cible, prov) {
  const c = cidCatalogue().find(x => x.id === indId); if (!c) return "";
  const sr = c.serie(prov || null); if (!sr) return "";
  const v = Object.keys(sr).filter(p => sr[p] != null).sort().map(p => sr[p]);
  if (v.length < 8) return "";
  const n = v.length, m = ecoMoy(v);
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / (n - 1));
  const se = sd / Math.sqrt(n), tc = infT95(n - 1);
  const lo = m - tc * se, hi = m + tc * se;
  const d1 = x => cidNb(x, 1);
  const u = c.unite === "%" ? "\u00a0%" : " " + c.unite;
  const sous = hi < cible, sur = lo > cible;
  /* Un taux moyen au-dessus de 100 % signale un denominateur a revoir : la
     comparaison a la cible n'a pas de sens. */
  if (c.unite === "%" && m > 100) {
    return cidTest("att", "Lecture réservée",
      `Moyenne ${cidPct(m)} sur ${n} relevés, intervalle de confiance à 95\u00a0% de <strong>${d1(lo)}\u00a0% à ${d1(hi)}\u00a0%</strong>, au-dessus de 100\u00a0%.
       Le dénominateur est à revoir : la comparaison à une cible de ${d1(cible)}${u} n'a pas de sens tant que les projections
       de population ne sont pas recalées.`, { ind: indId, prov: prov || null, cible });
  }
  return cidTest(sous ? "att" : sur ? "oui" : "non",
    sous ? "Écart établi" : sur ? "Cible tenue" : "Non conclusif",
    `Moyenne ${d1(m)}${u} sur ${n} relevés, intervalle de confiance à 95\u00a0% de <strong>${d1(lo)}${u} à ${d1(hi)}${u}</strong>
     contre une cible de ${d1(cible)}${u}. ${sous
      ? "L'écart dépasse la variation mensuelle."
      : sur ? "La cible est tenue au-delà de la variation mensuelle."
      : "L'intervalle contient la cible : l'écart n'est pas distinguable de la variation mensuelle."}`,
    { ind: indId, prov: prov || null, cible });
}
/* Un classement de provinces resiste-t-il aux comparaisons multiples ?
   Correction de Benjamini-Hochberg. */
function cidTestClassement(indId) {
  const c = cidCatalogue().find(x => x.id === indId); if (!c) return "";
  const L = [];
  PROVINCES.forEach(pv => { const sp = c.serie(pv.id); if (!sp) return;
    const pp = Object.keys(sp).filter(x => sp[x] != null); if (pp.length < 6) return;
    const v = pp.map(x => sp[x]), mm = ecoMoy(v);
    const ss = Math.sqrt(v.reduce((a, b) => a + (b - mm) * (b - mm), 0) / (v.length - 1));
    L.push({ nom: pv.name, m: mm, se: ss / Math.sqrt(v.length), n: v.length }); });
  /* une moyenne de taux au-dessus de 100 % ne se classe pas : denominateur a revoir */
  const horsBornes = c.unite === "%" ? L.filter(x => x.m > 100) : [];
  for (const x of horsBornes) L.splice(L.indexOf(x), 1);
  if (L.length < 5) return "";
  L.sort((a, b) => b.m - a.m);
  const mg = ecoMoy(L.map(x => x.m));
  const ps = L.map(x => infTP((x.m - mg) / (x.se || 1e-9), x.n - 1));
  const bh = infBH(ps);
  const brut = ps.filter(p => p != null && p < .05).length;
  const corr = bh.filter(p => p != null && p < .05).length;
  const a0 = L[0], a1 = L[1];
  const sd2 = Math.sqrt(a0.se * a0.se + a1.se * a1.se);
  const pD = infTP(sd2 ? (a0.m - a1.m) / sd2 : null, Math.min(a0.n, a1.n) - 1);
  const pf = x => x == null ? "= ND" : x < .001 ? "< 0,001" : "= " + cidNb(x, 3);
  const ok = pD != null && pD < .05;
  return cidTest(ok && corr === brut ? "oui" : "att",
    ok ? "Podium établi" : "Podium fragile",
    `${brut} province${brut > 1 ? "s se distinguent" : " se distingue"} de la moyenne au seuil brut,
     <strong>${corr}</strong> après correction pour les ${L.length} comparaisons simultanées.
     ${a0.nom} devance ${a1.nom} de ${cidNb(a0.m - a1.m, 1)} ${c.unite === "%" ? "point" + (Math.abs(a0.m - a1.m) >= 2 ? "s" : "") : c.unite}, p ${pf(pD)}.
     ${ok ? "La première place résiste au test."
          : "L'écart entre les deux premiers n'est pas distinguable du bruit : le rang exact ne doit pas être présenté comme un résultat."}
     ${horsBornes.length ? `Hors classement, moyenne au-dessus de 100\u00a0% (hors bornes) : ${horsBornes.map(x => x.nom).join(", ")}.` : ""}`,
    { ind: indId, prov: null, cible: null });
}

let CHOL_C = null, CHOL_CONF = null, CHOL_CADRES = null;
/* Complement de la liste lineaire (niveau de preuve par district,
   deshydratation hebdomadaire, structure par age du pays) et cadres de la
   carte de la zone epidemique. */
cidJSON("chol_complement.json").then(j => {
  CHOL_C = j; CHOL_CONF = j && j.conf;
  if (!j) console.warn("chol_complement.json absent : statuts de confirmation et déshydratation hebdomadaire en ND");
  if (state.program === "cousp") renderMain();
});
cidJSON("chol_cadres.json").then(j => {
  CHOL_CADRES = j;
  if (!j) console.warn("chol_cadres.json absent : la carte de la zone épidémique ne peut pas être recadrée");
  if (state.program === "cousp") renderMain();
});

/* ==============================================================
   CHOLERA : courbes par province, deshydratation, structure par age
============================================================== */
/* Teintes de series par province (sans statut) : la premiere province
   rencontree prend la serie 1, la suivante la serie 2. */
function cholTeinteProv(provs) {
  const t = {}, s = [PAL.serie1, PAL.serie2, PAL.serie3, PAL.serie4];
  provs.forEach((pr, i) => { t[pr] = s[i % s.length]; });
  return t;
}
/* Courbe journaliere ou hebdomadaire des cas et des deces par province. Les
   deces sont portes sous l'axe, a leur propre echelle. */
function cholCourbeProv(gran) {
  if (!CHOL_P) return "";
  const src = gran === "jour" ? CHOL_P.jour : CHOL_P.semaine;
  const cles = Object.keys(src).sort();
  if (cles.length < 2) return "";
  const provs = [...new Set(cles.flatMap(k => (src[k].periode.provinces || []).map(x => x.nom)))];
  const teinte = cholTeinteProv(provs);
  const val = (k, pr, ch) => { const o = (src[k].periode.provinces || []).find(x => x.nom === pr); return o ? o[ch] : 0; };
  const totC = cles.map(k => provs.reduce((a, pr) => a + val(k, pr, "cas"), 0));
  const totD = cles.map(k => provs.reduce((a, pr) => a + val(k, pr, "deces"), 0));
  /* echelles a graduations rondes ; dessin de 560 de large, a la taille
     d'une carte en demi-largeur, pour un corps d'axe de 11 px */
  const echC = cidGraduations(0, Math.max(...totC, 1), 3), echD = cidGraduations(0, Math.max(...totD, 1), 1);
  const mxC = echC.max, mxD = echD.max;
  const W = 560, H = 280, PL = 46, PR = 10, PT = 16, PB = 46;
  const iw = W - PL - PR, hC = (H - PT - PB) * 0.68, hD = (H - PT - PB) * 0.32;
  const y0 = PT + hC, bw = iw / cles.length;
  const etiq = k => gran === "jour" ? k.slice(8) + "/" + k.slice(5, 7) : "S" + parseInt(k.slice(6), 10);
  let g = "";
  echC.ticks.forEach(t => { const yy = y0 - hC * t / mxC;
    g += `<line x1="${PL}" y1="${yy.toFixed(1)}" x2="${PL + iw}" y2="${yy.toFixed(1)}" stroke="${PAL.traitLeger}"/>
      <text x="${PL - 6}" y="${(yy + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${cidNb(t)}</text>`; });
  g += `<line x1="${PL}" y1="${y0.toFixed(1)}" x2="${PL + iw}" y2="${y0.toFixed(1)}" stroke="${PAL.discret}" stroke-width="1.2"/>
    <line x1="${PL}" y1="${(y0 + hD).toFixed(1)}" x2="${PL + iw}" y2="${(y0 + hD).toFixed(1)}" stroke="${PAL.traitLeger}"/>
    <text x="${PL - 6}" y="${(y0 + hD + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${cidNb(mxD)}</text>`;
  cles.forEach((k, i) => {
    let cum = 0, cd = 0;
    provs.forEach(pr => { const v = val(k, pr, "cas"); if (!v) return;
      const h = hC * v / mxC;
      g += `<rect x="${(PL + i * bw + bw * .16).toFixed(1)}" y="${(y0 - cum - h).toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${teinte[pr]}"><title>${etiq(k)} · ${cidNomProvince(pr)} : ${cidNb(v)} cas</title></rect>`;
      cum += h; });
    provs.forEach(pr => { const v = val(k, pr, "deces"); if (!v) return;
      const h = hD * v / mxD;
      g += `<rect x="${(PL + i * bw + bw * .16).toFixed(1)}" y="${(y0 + cd).toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${teinte[pr]}" fill-opacity=".55" stroke="${PAL.critique}" stroke-width=".6"><title>${etiq(k)} · ${cidNomProvince(pr)} : ${cidNb(v)} décès</title></rect>`;
      cd += h; });
    const pas = gran === "jour" ? Math.ceil(cles.length / 9) : 1;
    if (i % pas === 0) g += `<text x="${(PL + i * bw + bw / 2).toFixed(1)}" y="${(y0 + hD + 18).toFixed(1)}" text-anchor="middle" class="pd-ax">${etiq(k)}</text>`;
  });
  g += `<text transform="translate(13,${(PT + hC / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" class="pd-axt">Cas</text>
    <text transform="translate(13,${(y0 + hD / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" class="pd-axt">Décès</text>`;
  const note = gran === "jour" ? `<div class="vc-note">Seuls les jours ayant au moins un cas figurent sur l'axe (${cles.length} jours entre le ${dateChol(cles[0])} et le ${dateChol(cles[cles.length - 1])}).</div>` : "";
  return `<svg viewBox="0 0 ${W} ${H}" class="vc-svg-plein" role="img" aria-label="Cas et décès ${gran === "jour" ? "journaliers" : "hebdomadaires"} par province">${g}</svg>
    <div class="pd-leg">${provs.map(pr => `<span><i style="background:${teinte[pr]}"></i>${cidNomProvince(pr)}</span>`).join("")}
      <span>Décès portés sous l'axe, à leur propre échelle</span></div>${note}`;
}
/* Deshydratation a l'admission par semaine (chol_complement.json) et par
   province (effectifs de la stratification de chol_analyse.json). */
function cholDeshydratation() {
  if (!CHOL_C) return `<div class="vc-note">Complément de la liste linéaire non chargé.</div>`;
  const NIV = [["legere", "Légère"], ["moderee", "Modérée"], ["severe", "Sévère"]];
  const barre = (o, lbl) => {
    const tot = o.legere + o.moderee + o.severe;
    const seg = NIV.map(([k, l]) => {
      const pc = cholPart(o[k], tot);
      return pc ? `<span class="vc-desh-${k}" style="width:${pc.toFixed(2)}%" title="${lbl} · ${l.toLowerCase()} : ${cidNb(o[k])} cas, ${cidPctTexte(pc)}"></span>` : ""; }).join("");
    return `<div class="pd-par vc-grille-desh">
      <span class="pd-par-n">${lbl}</span>
      <span class="cd-bar">${seg}</span>
      <span class="pd-par-v"><b>${cidPct(cholPart(o.severe, tot))}</b> sévères · ${cidNb(tot)} cas</span></div>`; };
  const DW = (CHOL_C.desh_hebdo || []).filter(x => x.n > 0);
  const hebdo = DW.map(x => barre(x, "S" + parseInt(x.sem.split("-S")[1], 10))).join("");
  /* Les champs legere, moderee et severe de "mix" sont des pourcentages :
     les effectifs par province viennent de la stratification. */
  const strat = CHOL_A ? CHOL_A.strat : null;
  const deStrat = k => { const o = { legere: 0, moderee: 0, severe: 0 };
    strat.forEach(s => { const cle = /^l/i.test(s.niveau) ? "legere" : /^m/i.test(s.niveau) ? "moderee" : "severe"; o[cle] += s[k].n; });
    return o; };
  let parProv = "";
  if (strat) {
    const hl = deStrat("hl"), nd = deStrat("nd");
    const nat = { legere: hl.legere + nd.legere, moderee: hl.moderee + nd.moderee, severe: hl.severe + nd.severe };
    parProv = barre(hl, "Hadjer-Lamis") + barre(nd, "N'Djamena") + `<div class="cd-nat">${barre(nat, "Ensemble")}</div>`;
  }
  return `<div class="cd-lgd">${NIV.map(([k, l]) => `<span><i class="vc-desh-${k}"></i>${l}</span>`).join("")}</div>
    <div class="cd-t">Par semaine épidémiologique</div>${hebdo}
    ${parProv ? `<div class="cd-t vc-mt">Par province, cas d'issue connue</div>${parProv}` : ""}`;
}
/* Age des cas rapporte a la structure par age du pays : un rapport superieur
   a 1 signale une tranche plus representee parmi les cas que dans la
   population. Rapport ND quand la part de reference manque. */
function cholPyramideNationale() {
  if (!CHOL_A || !CHOL_C) return "";
  const ref = CHOL_C.structure_nationale || [], prof = CHOL_A.profil;
  const lignes = prof.map(o => {
    const r = ref.find(x => x.tranche === o.tranche);
    const rap = r && r.pct ? o.pct / r.pct : null;
    const cl = rap == null ? "nd" : "accent";
    const w = rap == null ? 0 : Math.min(100, 50 * rap);
    return `<div class="pd-par vc-grille-age">
      <span class="pd-par-n">${o.tranche}</span>
      <span class="pd-par-v vc-num">${cidPct(o.pct)}</span>
      <span class="pd-par-v vc-num vc-discret">${r ? cidPct(r.pct) : "ND"}</span>
      <span class="pd-par-t vc-rapport"><span class="vc-rapport-1"></span><span class="pd-par-f vc-bg-${cl}" style="width:${w.toFixed(1)}%"></span></span>
      <span class="pd-par-v"><b class="vc-tx-${cl}">${rap == null ? "ND" : "× " + cidNb(rap, 2)}</b></span></div>`; }).join("");
  return `<div class="cd-hd"><span>Tranche</span><span>Cas</span><span>Population</span><span></span><span>Rapport</span></div>
    ${lignes}
    <div class="vc-note">Trait vertical : rapport égal à 1. Structure de référence : ${CHOL_C.source_structure || "source ND"}.</div>`;
}
