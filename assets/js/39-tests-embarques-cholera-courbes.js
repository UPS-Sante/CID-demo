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
    ${lien ? `<a onclick="cidVersInference('${lien.ind}', ${lien.prov ? `'${lien.prov}'` : "null"}, ${lien.cible == null ? "null" : lien.cible})">Ouvrir le détail du test</a>` : ""}</span></div>`;
}
/* Le niveau national est-il reellement sous la cible ? */
function cidTestCible(indId, cible, prov) {
  const c = cidCatalogue().find(x => x.id === indId); if (!c) return "";
  const sr = c.serie(prov || null); if (!sr) return "";
  const v = Object.keys(sr).filter(p => sr[p] != null).sort().map(p => sr[p]);
  if (v.length < 8) return "";
  const n = v.length, m = ecoMoy(v);
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / (n - 1));
  const se = sd / Math.sqrt(n), tc = infT95(n - 1);
  const lo = m - tc * se, hi = m + tc * se;
  const d1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const u = c.unite === "%" ? "%" : " " + c.unite;
  const sous = hi < cible, sur = lo > cible;
  /* Garde-fou de vraisemblance : un taux dont l'intervalle est entierement
     au-dessus de 110% ne mesure pas une performance, il signale un
     denominateur incompatible. Le declarer conforme serait faux. */
  if (c.unite === "%" && m > 110) {
    return cidTest("att", "Lecture réservée",
      `Moyenne ${d1(m)}% sur ${n} relevés, intervalle de <strong>${d1(lo)} à ${d1(hi)}</strong>, au-dessus
       du plafond de vraisemblance de 110%. Le numérateur est plausible, le dénominateur ne l'est pas : la comparaison à une cible
       de ${d1(cible)}% n'a pas de sens tant que les projections de population ne sont pas recalées. Point signalé
       à la DPSIS et à l'INSEED.`, { ind: indId, prov: prov || null, cible });
  }
  return cidTest(sous ? "att" : sur ? "oui" : "non",
    sous ? "Écart établi" : sur ? "Cible tenue" : "Non conclusif",
    `Moyenne ${d1(m)}${u} sur ${n} relevés, intervalle de confiance à 95% de <strong>${d1(lo)} à ${d1(hi)}</strong>
     contre une cible de ${d1(cible)}${u}. ${sous
      ? "L'écart ne s'explique pas par la variation mensuelle, il justifie une action."
      : sur ? "La cible est tenue au-delà du bruit de mesure."
      : "L'intervalle contient la cible : conclure au retard reviendrait à réagir au bruit."}`,
    { ind: indId, prov: prov || null, cible });
}
/* Un classement de provinces resiste-t-il aux comparaisons multiples ? */
function cidTestClassement(indId) {
  const c = cidCatalogue().find(x => x.id === indId); if (!c) return "";
  const L = [];
  PROVINCES.forEach(pv => { const sp = c.serie(pv.id); if (!sp) return;
    const pp = Object.keys(sp).filter(x => sp[x] != null); if (pp.length < 6) return;
    const v = pp.map(x => sp[x]), mm = ecoMoy(v);
    const ss = Math.sqrt(v.reduce((a, b) => a + (b - mm) * (b - mm), 0) / (v.length - 1));
    L.push({ nom: pv.name, m: mm, se: ss / Math.sqrt(v.length), n: v.length }); });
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
  const d1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const pf = x => x == null ? "ND" : x < .001 ? "< 0,001" : String(Math.round(x * 1000) / 1000).replace(".", ",");
  const ok = pD != null && pD < .05;
  return cidTest(ok && corr === brut ? "oui" : "att",
    ok ? "Podium établi" : "Podium fragile",
    `${brut} province${brut > 1 ? "s se distinguent" : " se distingue"} de la moyenne au seuil brut,
     <strong>${corr}</strong> après correction pour les ${L.length} comparaisons simultanées.
     ${a0.nom} devance ${a1.nom} de ${d1(a0.m - a1.m)} point${Math.abs(a0.m - a1.m) > 1 ? "s" : ""}, p ${pf(pD)}.
     ${ok ? "La première place résiste au test."
          : "L'écart entre les deux premiers n'est pas distinguable du bruit : le rang exact ne doit pas être présenté comme un résultat."}`,
    { ind: indId, prov: null, cible: null });
}
/* Le dernier relevé est-il un signal ou de la variation courante ? */
function cidTestSignal(indId, prov) {
  const c = cidCatalogue().find(x => x.id === indId); if (!c) return "";
  const sr = c.serie(prov || null); if (!sr) return "";
  const pp = Object.keys(sr).filter(x => sr[x] != null).sort();
  if (pp.length < 10) return "";
  const v = pp.map(x => sr[x]), n = v.length, m = ecoMoy(v);
  const mr = []; for (let i = 1; i < n; i++) mr.push(Math.abs(v[i] - v[i - 1]));
  const sg = ecoMoy(mr) / 1.128, lsc = m + 3 * sg, lic = m - 3 * sg;
  const dern = v[n - 1], hors = dern > lsc || dern < lic;
  const d1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const u = c.unite === "%" ? "%" : " " + c.unite;
  return cidTest(hors ? "att" : "non", hors ? "Signal" : "Variation courante",
    `Dernier relevé ${d1(dern)}${u} en ${pp[n - 1]}, limites naturelles de <strong>${d1(lic)} à ${d1(lsc)}</strong>.
     ${hors ? "Le point sort des limites : le processus a changé, la cause est à chercher."
            : "Le point tient dans les limites : cet écart au mois précédent relève de la variation ordinaire et n'appelle pas d'explication particulière."}`,
    { ind: indId, prov: prov || null, cible: null });
}

let CHOL_C = null, CHOL_CONF = null;
cidJSON("chol_complement.json")
  .then(j => { CHOL_C = j; CHOL_CONF = j && j.conf; if (state.program === "cousp") renderMain(); }).catch(() => {});

/* ==============================================================
   CHOLERA · COURBES PAR PROVINCE, DESHYDRATATION, PYRAMIDE
============================================================== */
const CHOL_PROVC = { "Hadjer Lamis": "#8C5A2E", "N'Djamena": "#1F3864" };
/* Courbe journaliere ou hebdomadaire des cas et deces, par province.
   Les deces sont portes en negatif sous l'axe pour rester lisibles a cote
   de volumes de cas dix fois superieurs. */
function cholCourbeProv(gran) {
  if (!CHOL_P) return "";
  const src = gran === "jour" ? CHOL_P.jour : CHOL_P.semaine;
  const cles = Object.keys(src).sort();
  if (cles.length < 2) return "";
  const provs = [...new Set(cles.flatMap(k => (src[k].periode.provinces || []).map(x => x.nom)))];
  const val = (k, pr, ch) => { const o = (src[k].periode.provinces || []).find(x => x.nom === pr); return o ? o[ch] : 0; };
  const totC = cles.map(k => provs.reduce((a, pr) => a + val(k, pr, "cas"), 0));
  const totD = cles.map(k => provs.reduce((a, pr) => a + val(k, pr, "deces"), 0));
  const mxC = Math.max(...totC, 1), mxD = Math.max(...totD, 1);
  const W = 900, H = 300, PL = 46, PR = 14, PT = 16, PB = 46;
  const iw = W - PL - PR, hC = (H - PT - PB) * 0.68, hD = (H - PT - PB) * 0.32;
  const y0 = PT + hC, bw = iw / cles.length;
  let g = "";
  for (let k = 0; k <= 3; k++) { const yy = y0 - hC * k / 3;
    g += `<line x1="${PL}" y1="${yy.toFixed(1)}" x2="${PL + iw}" y2="${yy.toFixed(1)}" stroke="#DEE0E3"/>
      <text x="${PL - 6}" y="${(yy + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${Math.round(mxC * k / 3)}</text>`; }
  g += `<line x1="${PL}" y1="${y0.toFixed(1)}" x2="${PL + iw}" y2="${y0.toFixed(1)}" stroke="#6E7073" stroke-width="1.2"/>`;
  [0, mxD].forEach((v, i) => { const yy = y0 + hD * (i ? 1 : 0);
    if (i) g += `<line x1="${PL}" y1="${yy.toFixed(1)}" x2="${PL + iw}" y2="${yy.toFixed(1)}" stroke="#DEE0E3"/>
      <text x="${PL - 6}" y="${(yy + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${mxD}</text>`; });
  cles.forEach((k, i) => {
    let cum = 0;
    provs.forEach(pr => { const v = val(k, pr, "cas"); if (!v) return;
      const h = hC * v / mxC;
      g += `<rect x="${(PL + i * bw + bw * .16).toFixed(1)}" y="${(y0 - cum - h).toFixed(1)}"
        width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${CHOL_PROVC[pr] || "#989A9D"}" rx="1">
        <title>${k} · ${pr} · ${v} cas</title></rect>`; cum += h; });
    let cd = 0;
    provs.forEach(pr => { const v = val(k, pr, "deces"); if (!v) return;
      const h = hD * v / mxD;
      g += `<rect x="${(PL + i * bw + bw * .16).toFixed(1)}" y="${(y0 + cd).toFixed(1)}"
        width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${CHOL_PROVC[pr] || "#989A9D"}" fill-opacity=".55"
        stroke="#A02233" stroke-width=".6" rx="1"><title>${k} · ${pr} · ${v} décès</title></rect>`; cd += h; });
    const pas = gran === "jour" ? Math.ceil(cles.length / 13) : 1;
    if (i % pas === 0) g += `<text x="${(PL + i * bw + bw / 2).toFixed(1)}" y="${(y0 + hD + 18).toFixed(1)}"
      text-anchor="middle" class="pd-ax">${gran === "jour" ? k.slice(8) + "/" + k.slice(5, 7) : k.slice(5)}</text>`;
  });
  g += `<text transform="translate(13,${(PT + hC / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" class="pd-axt">Cas</text>
    <text transform="translate(13,${(y0 + hD / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" class="pd-axt">Décès</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg>
    <div class="pd-leg">${provs.map(pr => `<span><i style="background:${CHOL_PROVC[pr] || "#989A9D"}"></i>${pr}</span>`).join("")}
      <span>Décès portés sous l'axe, échelle propre</span></div>`;
}
/* Deshydratation : profil par semaine et par province. La part des formes
   severes mesure la precocite du recours aux soins, pas la virulence. */
function cholDeshydratation() {
  if (!CHOL_C) return "";
  const DW = CHOL_C.desh_hebdo.filter(x => x.n > 0), MX = CHOL_C.mix;
  const d1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const COL = { legere: "#2E7D32", moderee: "#D97B29", severe: "#A02233" };
  const barre = (o, lbl, tot) => {
    const seg = ["legere", "moderee", "severe"].map(k => {
      const pct = tot ? 100 * o[k] / tot : 0;
      return pct <= 0 ? "" : `<span style="width:${pct.toFixed(2)}%;background:${COL[k]}"
        title="${lbl} · ${k} · ${o[k]} cas, ${d1(pct)}%"></span>`; }).join("");
    return `<div class="pd-par" style="grid-template-columns:112px 1fr 118px">
      <span class="pd-par-n">${lbl}</span>
      <span class="cd-bar">${seg}</span>
      <span class="pd-par-v"><b>${d1(tot ? 100 * o.severe / tot : 0)}%</b> sévères · ${tot} cas</span></div>`; };
  const hebdo = DW.map(x => barre(x, x.sem.slice(5), x.legere + x.moderee + x.severe)).join("");
  /* Le niveau national est porte dans le meme bloc que les provinces : la
     comparaison d'une province a l'ensemble ne doit pas demander de changer
     de carte. */
  const NAT = MX.reduce((a, x) => ({ legere: a.legere + x.legere, moderee: a.moderee + x.moderee,
    severe: a.severe + x.severe }), { legere: 0, moderee: 0, severe: 0 });
  const totNat = NAT.legere + NAT.moderee + NAT.severe;
  const parProv = MX.map(x => barre(x, x.prov, x.legere + x.moderee + x.severe)).join("")
    + `<div class="cd-nat">${barre(NAT, "Ensemble national", totNat)}</div>`;
  const sevMax = DW.reduce((a, b) => (b.severe / Math.max(1, b.legere + b.moderee + b.severe)) >
    (a.severe / Math.max(1, a.legere + a.moderee + a.severe)) ? b : a, DW[0]);
  const ecart = MX.length === 2
    ? Math.abs(100 * MX[0].severe / MX[0].n - 100 * MX[1].severe / MX[1].n) : null;
  return `<div class="cd-lgd"><span><i style="background:${COL.legere}"></i>Légère</span>
      <span><i style="background:${COL.moderee}"></i>Modérée</span>
      <span><i style="background:${COL.severe}"></i>Sévère</span></div>
    <div class="cd-t">Par semaine épidémiologique</div>${hebdo}
    <div class="cd-t" style="margin-top:14px">Par province et ensemble national</div>${parProv}
    `;
}
/* Age des cas rapporte a la structure de population du pays. Un rapport
   superieur a 1 signale une tranche sur-representee parmi les cas. */
function cholPyramideNationale() {
  if (!CHOL_A || !CHOL_C) return "";
  const ref = CHOL_C.structure_nationale, prof = CHOL_A.profil;
  const d1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const d2 = x => String(Math.round(x * 100) / 100).replace(".", ",");
  const lignes = prof.map(o => {
    const r = ref.find(x => x.tranche === o.tranche);
    const rap = r && r.pct ? o.pct / r.pct : null;
    const col = rap == null ? "#989A9D" : rap >= 1.5 ? "#A02233" : rap >= 1 ? "#D97B29" : "#2E7D32";
    const w = rap == null ? 0 : Math.min(100, 50 * rap);
    return `<div class="pd-par" style="grid-template-columns:120px 62px 62px 1fr 92px">
      <span class="pd-par-n">${o.tranche}</span>
      <span class="pd-par-v" style="text-align:right">${d1(o.pct)}%</span>
      <span class="pd-par-v" style="text-align:right;color:var(--muted)">${r ? d1(r.pct) + "%" : "ND"}</span>
      <span class="pd-par-t" style="position:relative;background:#F0F2F5">
        <span style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:#989A9D"></span>
        <span class="pd-par-f" style="width:${w.toFixed(1)}%;background:${col}"></span></span>
      <span class="pd-par-v"><b style="color:${col}">× ${rap == null ? "ND" : d2(rap)}</b></span></div>`; }).join("");
  const sur = prof.map(o => { const r = ref.find(x => x.tranche === o.tranche);
    return { t: o.tranche, rap: r && r.pct ? o.pct / r.pct : 0 }; }).sort((a, b) => b.rap - a.rap);
  return `<div class="cd-hd"><span>Tranche</span><span>Cas</span><span>Population</span><span></span><span>Rapport</span></div>
    ${lignes}
    `;
}
