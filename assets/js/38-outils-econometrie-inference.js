"use strict";
/* ==============================================================
   OUTILS · CADRE D'INDICATEURS
   Registre unique des indicateurs que chaque direction retient pour
   son pilotage, avec l'etat d'alimentation de chacun. Il sert de
   plan de charge : ce qui manque au CID s'y lit par interlocuteur.
============================================================== */
function setCadreDir(d) { state.cadreDir = d === "*" ? null : d; renderMain(); }

VIEWS["cadre-suivi"] = () => {
  const crumbs = ["Outils transversaux", "Cadre d'indicateurs"];
  const dir = state.cadreDir || null;
  const tot = CID_CADRE.length, alim = CID_CADRE.filter(i => i.code).length;
  const dirs = CID_DIR_ORDRE.filter(d => CID_CADRE.some(i => i.dir === d));
  const onglet = (v, l, n, a) => `<button class="chc-tab ${(dir || "*") === v ? "on" : ""}" onclick="setCadreDir('${v}')">${l}
    <span class="cad-cpt">${a}/${n}</span></button>`;
  const barre = `<div class="chc-tabs cad-tabs">
    ${onglet("*", "Toutes les directions", tot, alim)}
    ${dirs.map(d => onglet(d, d, CID_CADRE.filter(i => i.dir === d).length,
      CID_CADRE.filter(i => i.dir === d && i.code).length)).join("")}
  </div>`;

  /* Plan de charge : ce qui manque, range par interlocuteur a saisir. */
  const enAttente = cidRegistre(dir).filter(i => !i.code);
  const parDir = {};
  enAttente.forEach(i => { (parDir[i.dir] = parDir[i.dir] || []).push(i); });
  const charge = Object.keys(parDir).sort((a, b) => CID_DIR_ORDRE.indexOf(a) - CID_DIR_ORDRE.indexOf(b))
    .map(d => `<div class="cad-ch">
      <div class="cad-ch-t">${d}<span>${parDir[d].length} indicateur${parDir[d].length > 1 ? "s" : ""} en attente</span></div>
      <ul class="cad-ch-l">${parDir[d].map(i => `<li>${i.lib}</li>`).join("")}</ul>
    </div>`).join("");

  return { crumbs, html: `
    <div class="ph">
      <div class="ph-tag">Cadre d'indicateurs · UPS-Santé</div>
      <div class="ph-title">Indicateurs retenus par direction</div>
      <div class="ph-sub">Indicateurs retenus par chaque direction et sources qui les alimentent.
        ${alim} des ${tot} indicateurs recensés sont servis par un relevé déposé.</div>
    </div>
    <div class="content">
      ${barre}
      ${card(dir ? "Cadre de la direction " + dir : "Registre des indicateurs retenus",
        dir ? "État de l'alimentation, composante par composante" : "Toutes directions et programmes du CID",
        dsrTableauSources(dir, !!dir),
        "")}
      ${enAttente.length ? card("Données restant à obtenir", "Plan de charge par direction, " + enAttente.length + " indicateur" + (enAttente.length > 1 ? "s" : "") + " en attente",
        `<div class="cad-charge">${charge}</div>`,
        "") : ""}
    </div>` };
};

/* ==============================================================
   OUTILS · TESTS ECONOMETRIQUES
   Boite a outils generique : tout indicateur du catalogue
   transversal peut alimenter une analyse de serie chronologique
   ou un modele a variable binaire. Les calculs sont faits a la
   volee, la lecture des resultats est produite a partir des
   valeurs obtenues et non ecrite a l'avance.
============================================================== */
const ECOS = { ind: "pev:Penta3", scope: null, dep: "dsr:acc_qualifie", seuil: 80,
               sens: "sous", cov: ["dsr:cpn1", "dsr:partogramme", "dsr:stock_oxytocine"], lien: "logit" };
function setEco(k, v) {
  if (k === "cov") { const i = ECOS.cov.indexOf(v); if (i >= 0) ECOS.cov.splice(i, 1); else if (ECOS.cov.length < 5) ECOS.cov.push(v); }
  else ECOS[k] = (k === "seuil") ? parseFloat(v) : (v === "" ? null : v);
  renderMain();
}

/* ---------- primitives ---------- */
function ecoMoy(v) { return v.reduce((a, b) => a + b, 0) / v.length; }
function ecoVar(v) { const m = ecoMoy(v); return v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length; }
function ecoACF(v, k) { const n = v.length, m = ecoMoy(v);
  const d = v.reduce((a, b) => a + (b - m) * (b - m), 0); if (!d) return 0;
  let s = 0; for (let i = 0; i + k < n; i++) s += (v[i] - m) * (v[i + k] - m); return s / d; }
function ecoInv(A) { const k = A.length;
  const M = A.map((r, i) => r.concat(Array.from({ length: k }, (_, j) => i === j ? 1 : 0)));
  for (let c = 0; c < k; c++) {
    let piv = c; for (let r = c; r < k; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    const d = M[c][c]; if (Math.abs(d) < 1e-12) return null;
    M[c] = M[c].map(x => x / d);
    for (let r = 0; r < k; r++) if (r !== c) { const f = M[r][c]; M[r] = M[r].map((x, j) => x - f * M[c][j]); }
  }
  return M.map(r => r.slice(k)); }
function ecoOLS(X, y) { const k = X[0].length, n = X.length;
  const XtX = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) =>
    X.reduce((s, r, i) => s + r[a] * r[b], 0)));
  const Xty = Array.from({ length: k }, (_, a) => X.reduce((s, r, i) => s + r[a] * y[i], 0));
  const inv = ecoInv(XtX); if (!inv) return null;
  const beta = inv.map(r => r.reduce((s, v, b) => s + v * Xty[b], 0));
  const res = y.map((v, i) => v - X[i].reduce((s, x, a) => s + x * beta[a], 0));
  const s2 = res.reduce((s, r) => s + r * r, 0) / Math.max(1, n - k);
  return { beta, se: inv.map((r, a) => Math.sqrt(Math.max(0, s2 * r[a]))), res, sse: res.reduce((s, r) => s + r * r, 0), n, k }; }
function ecoNorm(z) { return 0.5 * (1 + ecoErf(Math.abs(z) / Math.SQRT2)); }
function ecoErf(x) { const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return y; }
function ecoP(t) { return t == null || !isFinite(t) ? null : Math.max(0, Math.min(1, 2 * (1 - ecoNorm(t)))); }
function ecoGLM(X, y, lien) {
  const k = X[0].length, n = X.length; let beta = new Array(k).fill(0), inv = null;
  const F = lien === "logit" ? (z => 1 / (1 + Math.exp(-Math.max(-35, Math.min(35, z)))))
                             : (z => { const a = Math.max(-8, Math.min(8, z)); return a >= 0 ? ecoNorm(a) : 1 - ecoNorm(a); });
  const f = lien === "logit" ? (z => { const q = F(z); return q * (1 - q); })
                             : (z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI));
  for (let it = 0; it < 60; it++) {
    const g = new Array(k).fill(0), H = Array.from({ length: k }, () => new Array(k).fill(0));
    for (let i = 0; i < n; i++) {
      const z = X[i].reduce((s, x, a) => s + x * beta[a], 0);
      const q = Math.min(Math.max(F(z), 1e-9), 1 - 1e-9), d = f(z);
      const w = d * d / (q * (1 - q)), r = (y[i] - q) * d / (q * (1 - q));
      for (let a = 0; a < k; a++) { g[a] += X[i][a] * r;
        for (let b = 0; b < k; b++) H[a][b] += w * X[i][a] * X[i][b]; }
    }
    inv = ecoInv(H); if (!inv) break;
    const step = inv.map(r => r.reduce((s, v, b) => s + v * g[b], 0));
    beta = beta.map((v, a) => v + step[a]);
    if (Math.max(...step.map(Math.abs)) < 1e-8) break;
  }
  if (!inv) return null;
  let ll = 0, ok = 0; const me = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    const z = X[i].reduce((s, x, a) => s + x * beta[a], 0);
    const q = Math.min(Math.max(F(z), 1e-9), 1 - 1e-9);
    ll += y[i] * Math.log(q) + (1 - y[i]) * Math.log(1 - q);
    if ((q >= .5 ? 1 : 0) === y[i]) ok++;
    for (let a = 1; a < k; a++) me[a] += f(z) * beta[a];
  }
  const pb = ecoMoy(y);
  const ll0 = n * (pb * Math.log(Math.max(pb, 1e-9)) + (1 - pb) * Math.log(Math.max(1 - pb, 1e-9)));
  return { beta, se: inv.map((r, a) => Math.sqrt(Math.max(0, r[a]))), n, k, ll, ll0,
    r2: 1 - ll / ll0, acc: 100 * ok / n, taux: 100 * pb, me: me.map(v => 100 * v / n), lien }; }

/* Ecarts-types groupes par province, estimateur sandwich a correction CR1.
   Les observations d'une meme province ne sont pas independantes : les ignorer
   donne des valeurs p trop optimistes. */
function ecoCluster(X, y, beta, groupes, lien) {
  const k = X[0].length, n = X.length;
  const F = lien === "logit" ? (z => 1 / (1 + Math.exp(-Math.max(-35, Math.min(35, z)))))
                             : (z => { const a = Math.max(-8, Math.min(8, z)); return a >= 0 ? ecoNorm(a) : 1 - ecoNorm(a); });
  const f = lien === "logit" ? (z => { const q = F(z); return q * (1 - q); })
                             : (z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI));
  const H = Array.from({ length: k }, () => new Array(k).fill(0));
  const sc = {};
  for (let i = 0; i < n; i++) {
    const z = X[i].reduce((a, x, j) => a + x * beta[j], 0);
    const q = Math.min(Math.max(F(z), 1e-9), 1 - 1e-9), d = f(z);
    const w = d * d / (q * (1 - q)), r = (y[i] - q) * d / (q * (1 - q));
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) H[a][b] += w * X[i][a] * X[i][b];
    const g = groupes[i]; if (!sc[g]) sc[g] = new Array(k).fill(0);
    for (let a = 0; a < k; a++) sc[g][a] += X[i][a] * r;
  }
  const inv = ecoInv(H); if (!inv) return null;
  const G = Object.keys(sc).length; if (G < 3) return null;
  const M = Array.from({ length: k }, () => new Array(k).fill(0));
  Object.values(sc).forEach(u => { for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) M[a][b] += u[a] * u[b]; });
  const c1 = (G / (G - 1)) * ((n - 1) / (n - k));
  const IM = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) =>
    inv[a].reduce((sm, v, x1) => sm + v * M[x1][b], 0)));
  const V = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) =>
    c1 * IM[a].reduce((sm, v, x1) => sm + v * inv[x1][b], 0)));
  return { se: V.map((r, a) => Math.sqrt(Math.max(0, r[a]))), G, df: G - 1 };
}
/* Correction de Benjamini-Hochberg : classer 23 provinces produit 23 tests,
   dont environ un faux positif par pur hasard au seuil de 5%. */
function infBH(ps) {
  const idx = ps.map((p, i) => ({ p, i })).filter(o => o.p != null).sort((a, b) => a.p - b.p);
  const m = idx.length, out = new Array(ps.length).fill(null);
  let prec = 1;
  for (let r = m - 1; r >= 0; r--) { prec = Math.min(prec, idx[r].p * m / (r + 1)); out[idx[r].i] = Math.min(1, prec); }
  return out;
}
/* ---------- assemblage des donnees ---------- */
function ecoSerie(id, scope) { const c = cidCatalogue().find(x => x.id === id); if (!c) return null;
  const s = c.serie(scope); if (!s) return null;
  const per = Object.keys(s).filter(p => s[p] != null).sort();
  return per.length ? { per, v: per.map(p => s[p]), c } : null; }
function ecoPanel(depId, covIds, seuil, sens) {
  const cat = cidCatalogue(); const dep = cat.find(x => x.id === depId);
  const cov = covIds.map(i => cat.find(x => x.id === i)).filter(Boolean);
  if (!dep) return null;
  const rows = [];
  PROVINCES.forEach(pv => {
    const sd = dep.serie(pv.id); if (!sd) return;
    const sc = cov.map(c => c.serie(pv.id));
    if (sc.some(x => !x)) return;
    const per = Object.keys(sd).filter(p => sd[p] != null && sc.every(x => x[p] != null)).sort();
    if (per.length < 6) return;
    /* les variables explicatives sont centrees sur la moyenne de leur province :
       le modele exploite la variation dans le temps, pas les ecarts de niveau */
    const moy = sc.map(x => ecoMoy(per.map(p => x[p])));
    per.forEach(p => {
      rows.push({ pr: pv.id, p,
        y: sens === "sous" ? (sd[p] < seuil ? 1 : 0) : (sd[p] > seuil ? 1 : 0),
        x: sc.map((x, a) => x[p] - moy[a]) });
    });
  });
  /* Les explicatives sont ensuite ramenees a un ecart-type commun. Sans cela un
     stock en milliers d'unites et un taux en points donnent des coefficients
     incomparables, celui du stock etant arrondi a zero. */
  const sd = cov.map((_, a) => {
    const col = rows.map(r => r.x[a]);
    return Math.sqrt(ecoVar(col)) || 1; });
  rows.forEach(r => { r.x = r.x.map((v, a) => v / sd[a]); });
  return { rows, dep, cov, sd }; }

VIEWS["econometrie"] = () => {
  const crumbs = ["Outils transversaux", "Tests économétriques"];
  const et = `<div class="ph"><div class="ph-tag">Méthodes quantitatives · UPS-Santé</div>
    <div class="ph-title">Tests économétriques</div>`;
  const cat = cidCatalogue();
  if (!cat.length) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };

  const d1 = x => x == null || !isFinite(x) ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const d3 = x => x == null || !isFinite(x) ? "ND" : String(Math.round(x * 1000) / 1000).replace(".", ",");
  const pf = x => x == null ? "ND" : x < 0.001 ? "< 0,001" : d3(x);
  const doms = [...new Set(cat.map(c => c.dom))];
  const opts = (sel, exclure) => doms.map(dm => `<optgroup label="${dm}">${
    cat.filter(c => c.dom === dm && c.id !== exclure).map(c =>
      `<option value="${c.id}" ${c.id === sel ? "selected" : ""}>${c.libelle}</option>`).join("")}</optgroup>`).join("");

  /* ============ A · SERIE CHRONOLOGIQUE ============ */
  const S = ecoSerie(ECOS.ind, ECOS.scope);
  let blocA;
  const varS = S ? ecoVar(S.v) : 0;
  const distinctes = S ? new Set(S.v.map(v => Math.round(v * 1000))).size : 0;
  if (!S || S.v.length < 12) {
    blocA = `<div class="dd-test-note"><strong>Série trop courte.</strong>
      ${S ? S.v.length : 0} observation${S && S.v.length > 1 ? "s" : ""} disponible${S && S.v.length > 1 ? "s" : ""},
      douze au minimum pour un test de série chronologique. Choisissez un autre indicateur, ou le niveau national
      lorsque la série provinciale est plus courte.</div>`;
  } else if (varS < 1e-9 || distinctes < 5) {
    blocA = `<div class="dd-test-note"><strong>Série trop peu variable.</strong> Elle ne prend que
      ${distinctes} valeur${distinctes > 1 ? "s" : ""} distincte${distinctes > 1 ? "s" : ""} sur ${S.v.length}
      observations. Une série quasi constante, souvent une suite de zéros, ne permet ni d'estimer une
      autocorrélation ni de tester une racine unitaire. C'est en soi une information : l'indicateur n'est
      pratiquement pas renseigné ou l'événement ne survient pas.</div>`;
  } else {
    const y = S.v, n = y.length, ic = 1.96 / Math.sqrt(n);
    const kmax = Math.min(18, n - 3);
    const ACF = Array.from({ length: kmax }, (_, i) => ({ k: i + 1, r: ecoACF(y, i + 1) }));
    /* Dickey-Fuller augmente d'ordre 1 */
    const mu = ecoMoy(y), dy = y.slice(1).map((v, i) => v - y[i]);
    const Xa = [], Za = [];
    for (let i = 1; i < n - 1; i++) { Xa.push([y[i] - mu, dy[i - 1]]); Za.push(dy[i]); }
    const RA = Xa.length > 4 ? ecoOLS(Xa, Za) : null;
    const tADF = RA && RA.se[0] ? RA.beta[0] / RA.se[0] : null;
    const crit = -1.95, stat = tADF != null && tADF < crit;
    /* Chow */
    const sse = v => { const m = v.length, xs = v.map((_, i) => i), mx = ecoMoy(xs), my = ecoMoy(v);
      const den = xs.reduce((s, x) => s + (x - mx) * (x - mx), 0) || 1;
      const b = xs.reduce((s, x, i) => s + (x - mx) * (v[i] - my), 0) / den, a = my - b * mx;
      return v.reduce((s, val, i) => s + Math.pow(val - (a + b * xs[i]), 2), 0); };
    const St = sse(y); let best = null;
    for (let c = 6; c < n - 6; c++) { const F = ((St - (sse(y.slice(0, c)) + sse(y.slice(c)))) / 2) / ((sse(y.slice(0, c)) + sse(y.slice(c))) / (n - 4));
      if (!best || F > best.F) best = { i: c, p: S.per[c], F }; }
    const seuilF = 3.23;
    /* correlogramme */
    const aW = 660, aH = 190, aPL = 46, aPB = 30, aiw = aW - aPL - 14, aih = aH - aPB - 14;
    const amx = Math.max(...ACF.map(a => Math.abs(a.r)), ic) * 1.15;
    const AY = v => 14 + aih / 2 - (aih / 2) * v / amx, bw = aiw / ACF.length;
    let ag = `<rect x="${aPL}" y="${AY(ic).toFixed(1)}" width="${aiw}" height="${(AY(-ic) - AY(ic)).toFixed(1)}" fill="#1F3864" opacity=".08"/>`;
    [-amx, -amx / 2, 0, amx / 2, amx].forEach(v => {
      ag += `<line x1="${aPL}" y1="${AY(v).toFixed(1)}" x2="${aPL + aiw}" y2="${AY(v).toFixed(1)}" stroke="${v === 0 ? "#6E7073" : "#DEE0E3"}"/>
        <text x="${aPL - 7}" y="${(AY(v) + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${d1(v)}</text>`; });
    ACF.forEach((a, i) => { const x = aPL + i * bw + bw / 2, col = Math.abs(a.r) > ic ? "#1F3864" : "#989A9D";
      ag += `<line x1="${x.toFixed(1)}" y1="${AY(0).toFixed(1)}" x2="${x.toFixed(1)}" y2="${AY(a.r).toFixed(1)}" stroke="${col}" stroke-width="3.4"/>
        <circle cx="${x.toFixed(1)}" cy="${AY(a.r).toFixed(1)}" r="3" fill="${col}"><title>Décalage ${a.k} mois · r = ${d3(a.r)}</title></circle>`;
      if (a.k % 3 === 0 || a.k === 1) ag += `<text x="${x.toFixed(1)}" y="${14 + aih + 16}" text-anchor="middle" class="pd-ax">${a.k}</text>`; });
    ag += `<text x="${aPL + aiw / 2}" y="${aH - 4}" text-anchor="middle" class="pd-axt">Décalage, en mois</text>`;
    const a12 = ACF.find(a => a.k === 12);
    const nSig = ACF.filter(a => Math.abs(a.r) > ic).length;
    blocA = `<svg viewBox="0 0 ${aW} ${aH}" style="width:100%;height:auto;display:block">${ag}</svg>
      <div class="pd-leg"><span><i style="background:#1F3864"></i>Au-delà du seuil</span>
        <span><i style="background:#989A9D"></i>Non distinguable de zéro</span>
        <span><i style="background:#D5DCE9"></i>Bande de non-significativité, ± ${d3(ic)}</span></div>
      <div class="dd-test-note" style="margin-top:12px">
        <strong>${S.c.libelle}</strong>${ECOS.scope ? " · " + (PROVINCES.find(p => p.id === ECOS.scope) || {}).name : " · national"},
        ${n} observations de ${S.per[0]} à ${S.per[n - 1]}.
        ${nSig ? `${nSig} décalage${nSig > 1 ? "s dépassent" : " dépasse"} le seuil de ${d3(ic)}.` : "Aucun décalage ne dépasse le seuil : la série se comporte comme un bruit, aucune structure temporelle exploitable."}
        ${a12 && Math.abs(a12.r) > ic ? ` L'autocorrélation à douze mois vaut ${d3(a12.r)}, signature d'un cycle annuel.`
          : a12 ? ` À douze mois elle vaut ${d3(a12.r)}, sous le seuil : pas de cycle annuel détectable.` : ""}
        ${Math.abs(ACF[0].r) > ic ? " Les mois voisins se ressemblent, ce qui interdit de traiter chaque relevé comme une observation indépendante dans un test." : ""}</div>
      <div class="ec-verdict" style="margin-top:12px"><b>${tADF == null || !isFinite(tADF) ? "non estimé" : d3(tADF)}</b><span>
        <strong>Racine unitaire, Dickey-Fuller augmenté.</strong> Statistique ${d3(tADF)} contre ${d1(crit)} à 5%.
        ${(tADF == null || !isFinite(tADF)) ? "La régression auxiliaire du test est dégénérée sur cette série, vraisemblablement du fait de valeurs répétées à l'identique. Le test n'est pas concluant."
          : stat ? "L'hypothèse de racine unitaire est rejetée : la série revient vers son niveau moyen, une projection garde un sens."
                 : "L'hypothèse de racine unitaire n'est pas rejetée : la série dérive sans point d'ancrage, toute extrapolation linéaire est fragile."}</span></div>
      <div class="ec-verdict"><b>${!best || !isFinite(best.F) ? "non estimé" : "F = " + d1(best.F)}</b><span>
        <strong>Rupture structurelle, test de Chow.</strong> ${!best || !isFinite(best.F)
          ? "La statistique n'est pas calculable : la série est trop courte ou trop plate pour comparer deux sous-périodes."
          : `Point le plus probable ${best.p}, F = ${d1(best.F)} contre ${d1(seuilF)} à 5%.`}
        ${best && isFinite(best.F) && best.F > seuilF ? `Rupture significative : la relation entre le temps et l'indicateur diffère avant et après ${best.p}. Identifier l'événement de cette date avant toute projection.`
                          : (best && isFinite(best.F) ? "Aucune rupture significative : la série se comporte de la même façon sur toute la période." : "")}</span></div>`;
  }

  /* ============ B · MODELE A VARIABLE BINAIRE ============ */
  const PN = ecoPanel(ECOS.dep, ECOS.cov, ECOS.seuil, ECOS.sens);
  let blocB;
  if (!PN || PN.rows.length < 40 || !PN.cov.length) {
    blocB = `<div class="dd-test-note">Données insuffisantes pour estimer le modèle.
      ${PN ? PN.rows.length : 0} observations province-mois avec toutes les variables renseignées simultanément,
      quarante au minimum, et au moins une variable explicative. Réduisez le nombre de variables ou choisissez des
      indicateurs issus de la même source.</div>`;
  } else {
    const X = PN.rows.map(r => [1].concat(r.x)), Y = PN.rows.map(r => r.y);
    const taux = ecoMoy(Y);
    if (taux < 0.03 || taux > 0.97) {
      blocB = `<div class="dd-test-note">L'événement se produit dans ${d1(100 * taux)}% des observations.
        En deçà de 3% ou au-delà de 97%, l'estimation n'est plus fiable. Déplacez le seuil.</div>`;
    } else {
      const L = ecoGLM(X, Y, "logit"), P2 = ecoGLM(X, Y, "probit");
      if (!L || !P2) blocB = `<div class="dd-test-note">L'estimation n'a pas convergé, vraisemblablement du fait de
        variables explicatives trop proches les unes des autres. Retirez-en une.</div>`;
      else {
        const noms = ["Constante"].concat(PN.cov.map((c, a) => `${c.libelle}, par écart-type (${d1(PN.sd[a])} ${c.unite === "%" ? "pts" : c.unite})`));
        const grp = PN.rows.map(r => r.pr);
        const CL = ecoCluster(X, Y, L.beta, grp, "logit");
        const CP = ecoCluster(X, Y, P2.beta, grp, "probit");
        const seL = CL ? CL.se : L.se, seP = CP ? CP.se : P2.se;
        const tL = L.beta.map((b, a) => seL[a] ? b / seL[a] : null);
        const tP = P2.beta.map((b, a) => seP[a] ? b / seP[a] : null);
        const pL = tL.map(t => CL ? infTP(t, CL.df) : ecoP(t));
        const pP = tP.map(t => CP ? infTP(t, CP.df) : ecoP(t));
        const naif = L.beta.map((b, a) => ecoP(L.se[a] ? b / L.se[a] : null));
        const bascule = noms.map((_, a) => a && naif[a] != null && pL[a] != null && naif[a] < .05 && pL[a] >= .05)
          .map((v, a) => v ? noms[a] : null).filter(Boolean);
        const lignes = noms.map((nm, a) => `<tr><td>${nm}</td>
          <td>${d3(L.beta[a])}</td><td>${d3(seL[a])}</td>
          <td>${pf(pL[a])}${a ? `<span class="ec-sig ${pL[a] < .05 ? "oui" : "non"}">${pL[a] < .05 ? "signif." : "n.s."}</span>` : ""}</td>
          <td>${d3(P2.beta[a])}</td><td>${pf(pP[a])}</td>
          <td>${a ? (L.me[a] > 0 ? "+" : "") + d1(L.me[a]) + " pts" : "—"}</td></tr>`).join("");
        /* lecture produite a partir des resultats */
        const rangs = noms.map((nm, a) => ({ a, nm, p: pL[a], me: L.me[a] })).slice(1)
          .sort((x, z) => (x.p == null ? 1 : x.p) - (z.p == null ? 1 : z.p));
        const rets = rangs.filter(r => r.p != null && r.p < .05);
        const nuls = rangs.filter(r => r.p != null && r.p >= .05);
        const memeSigne = noms.slice(1).every((_, i) => Math.sign(L.beta[i + 1]) === Math.sign(P2.beta[i + 1]));
        blocB = `
          <div class="dd-test-note" style="margin-bottom:12px">
            <strong>Événement modélisé.</strong> ${PN.dep.libelle} ${ECOS.sens === "sous" ? "en dessous de" : "au-dessus de"}
            ${d1(ECOS.seuil)}${PN.dep.unite === "%" ? "%" : " " + PN.dep.unite}, sur ${L.n} observations province-mois.
            Il se produit dans ${d1(L.taux)}% des cas. Les variables explicatives sont centrées sur la moyenne de
            chaque province : le modèle exploite la variation dans le temps et non les écarts de niveau entre
            territoires.
            ${CL ? ` Les écarts-types sont groupés par province, estimateur sandwich à correction CR1 sur ${CL.G}
              groupes, valeurs p lues sur ${CL.df} degrés de liberté.${bascule.length
                ? ` Sans ce traitement, ${bascule.length === 1 ? "une variable ressortirait" : bascule.length + " variables ressortiraient"} à tort comme significative${bascule.length > 1 ? "s" : ""} : ${bascule.join(", ").toLowerCase()}.`
                : " Aucune conclusion ne bascule par rapport aux écarts-types non groupés."}`
              : " Le regroupement par province n'a pas pu être appliqué, moins de trois provinces exploitables."}</div>
          <table class="ec-tbl"><thead><tr><th>Variable</th><th>Logit β</th><th>Écart-type groupé</th><th>p</th>
            <th>Probit β</th><th>p</th><th>Effet marginal</th></tr></thead><tbody>${lignes}</tbody></table>
          <div class="ec-verdict" style="margin-top:14px"><b>${d1(L.acc)}%</b><span>
            d'observations correctement classées, pseudo-R² de McFadden ${d3(L.r2)} pour le logit et ${d3(P2.r2)}
            pour le probit. ${memeSigne ? "Les deux liens donnent le même sens pour toutes les variables."
              : "Attention : les deux liens ne concordent pas sur le signe d'au moins une variable, résultat à ne pas retenir."}</span></div>
          <div class="dd-test-note">
            <strong>Lecture.</strong> ${rets.length
              ? `${rets.length === 1 ? "Une seule variable atteint le seuil de 5%" : rets.length + " variables atteignent le seuil de 5%"} : ${
                rets.map(r => `${r.nm.split(",")[0]} (${(r.me > 0 ? "+" : "") + d1(r.me)} points de probabilité, p ${pf(r.p)})`).join(", ")}.`
              : "Aucune variable n'atteint le seuil de 5%. Sur ces données, aucun des facteurs retenus ne prédit l'événement."}
            ${nuls.length ? ` Sans effet détectable : ${nuls.map(r => r.nm.split(",")[0] + " (p " + pf(r.p) + ")").join(", ")}.` : ""}
            <br><br><strong>Limites du modèle.</strong> Une association robuste ne démontre pas un mécanisme :
            une variable significative peut mesurer la capacité générale de la structure plutôt qu'agir directement.
            Les observations d'une même province ne sont pas indépendantes, ce qui rend les écarts-types optimistes ;
            les seuils se lisent comme des ordres de grandeur. Enfin le modèle ne teste que les variables
            sélectionnées : une omission importante déplace les coefficients de celles qui restent.</div>`;
      }
    }
  }

  /* ============ PANNEAUX DE COMMANDE ============ */
  const provOpts = `<option value="">National</option>` + PROVINCES.map(p =>
    `<option value="${p.id}" ${ECOS.scope === p.id ? "selected" : ""}>${p.name}</option>`).join("");
  const panA = `<div class="ec-cmd">
    <label>Indicateur<select class="sc-sel" onchange="setEco('ind', this.value)">${opts(ECOS.ind)}</select></label>
    <label>Niveau<select class="sc-sel" onchange="setEco('scope', this.value)">${provOpts}</select></label></div>`;
  const covList = cat.filter(c => c.id !== ECOS.dep).map(c =>
    `<button class="ec-cov ${ECOS.cov.includes(c.id) ? "on" : ""}" onclick="setEco('cov','${c.id}')">${c.libelle}</button>`).join("");
  const panB = `<div class="ec-cmd">
    <label>Variable expliquée<select class="sc-sel" onchange="setEco('dep', this.value)">${opts(ECOS.dep)}</select></label>
    <label>Sens<select class="sc-sel" onchange="setEco('sens', this.value)">
      <option value="sous" ${ECOS.sens === "sous" ? "selected" : ""}>En dessous du seuil</option>
      <option value="sur" ${ECOS.sens === "sur" ? "selected" : ""}>Au-dessus du seuil</option></select></label>
    <label>Seuil<input class="sc-sel" type="number" step="any" value="${ECOS.seuil}" onchange="setEco('seuil', this.value)"></label>
    </div>
    <div class="ec-covwrap"><div class="ec-covlbl">Variables explicatives · ${ECOS.cov.length} sur 5 au plus</div>
      <div class="ec-covlist">${covList}</div></div>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Boîte à outils générique. Les ${cat.length} indicateurs du catalogue transversal, tous
      domaines confondus, peuvent alimenter une analyse de série ou un modèle. Les calculs sont refaits à chaque
      changement et la lecture des résultats est produite à partir des valeurs obtenues.</div></div>
    <div class="content">
      ${card("Série chronologique", "Autocorrélation, racine unitaire et rupture structurelle", panA + blocA)}
      ${card("Modèle à variable binaire", "Logit et probit estimés sur les mêmes données, en panel province-mois", panB + blocB)}
      ${card("Aide à la lecture des sorties", "Portée et limites de chaque test",
        `<div class="dd-limites">
          <div class="dd-lim"><div class="dd-lim-t">Autocorrélation</div>Mesure la ressemblance entre un mois et
          celui qui le précède de k mois. Une valeur forte à douze mois signale un cycle annuel. Une série
          autocorrélée ne fournit pas autant d'information indépendante que son nombre d'observations le suggère.</div>
          <div class="dd-lim"><div class="dd-lim-t">Racine unitaire</div>Une série non stationnaire n'a pas de
          niveau d'équilibre : elle peut s'éloigner indéfiniment. Y ajuster une tendance produit des relations
          apparentes entre séries qui n'ont rien à voir.</div>
          <div class="dd-lim"><div class="dd-lim-t">Rupture structurelle</div>Le test de Chow cherche la date où la
          relation change le plus. Il en trouve toujours une ; seul le dépassement du seuil la rend significative,
          et la date reste à interpréter au regard d'un événement réel.</div>
          <div class="dd-lim"><div class="dd-lim-t">Logit et probit</div>Deux fonctions de lien pour le même
          problème. Elles doivent donner le même sens et des seuils voisins. Un résultat qui ne tient que sur l'une
          des deux ne doit pas être retenu.</div>
          <div class="dd-lim"><div class="dd-lim-t">Effet marginal</div>Variation de la probabilité de l'événement,
          en points, pour une unité de la variable, moyennée sur l'échantillon. Plus lisible que le coefficient,
          qui s'exprime en log-odds pour le logit.</div>
          <div class="dd-lim"><div class="dd-lim-t">Centrage intra-province</div>Les explicatives sont exprimées en
          écart à la moyenne de leur province. Cela retire les différences structurelles entre territoires et évite
          d'attribuer à une variable ce qui relève de la taille ou de la richesse d'une province.</div></div>`)}
    </div>` };
};


/* ==============================================================
   OUTILS · TESTS D'INFERENCE
   Chaque carte repond a une question de decision, pas a une
   question statistique. Le test est nomme, le verdict est produit
   a partir du calcul, et la portee du resultat est bornee.
============================================================== */
const INFS = { ind: "dsr:acc_qualifie", prov: "NDJ", cible: 80, rupture: null, comp: "LOO" };
function setInf(k, v) { INFS[k] = (k === "cible") ? parseFloat(v) : (v === "" ? null : v); renderMain(); }

/* loi de Student : fonction beta incomplete reguliere, algorithme de Lentz */
function infBetaCF(a, b, x) {
  const MAXIT = 260, EPS = 3e-14, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function infBetaI(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(infLnG(a + b) - infLnG(a) - infLnG(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * infBetaCF(a, b, x) / a
                                   : 1 - bt * infBetaCF(b, a, 1 - x) / b;
}
/* valeur p bilaterale d'un t de Student a df degres de liberte */
function infTP(t, df) {
  if (t == null || !isFinite(t) || !isFinite(df) || df < 1) return null;
  return Math.max(0, Math.min(1, infBetaI(df / 2, 0.5, df / (df + t * t))));
}
function infLnG(z) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091,
  -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z, y = z, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp); let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += g[j] / ++y; return -tmp + Math.log(2.5066282746310005 * ser / x); }
function infT95(df) { /* quantile de Student a 97,5% */
  const z = 1.959964; return z + (Math.pow(z, 3) + z) / (4 * df) + (5 * Math.pow(z, 5) + 16 * Math.pow(z, 3) + 3 * z) / (96 * df * df); }

VIEWS["inference"] = () => {
  const crumbs = ["Outils transversaux", "Tests d'inférence"];
  const et = `<div class="ph"><div class="ph-tag">Méthodes quantitatives · UPS-Santé</div>
    <div class="ph-title">Tests d'inférence</div>`;
  const cat = cidCatalogue();
  if (!cat.length) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };

  const d1 = x => x == null || !isFinite(x) ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const d2 = x => x == null || !isFinite(x) ? "ND" : String(Math.round(x * 100) / 100).replace(".", ",");
  const pf = x => x == null ? "ND" : x < 0.001 ? "< 0,001" : String(Math.round(x * 1000) / 1000).replace(".", ",");
  const nomP = id => (PROVINCES.find(p => p.id === id) || {}).name || id;
  const C = cat.find(c => c.id === INFS.ind);
  const S = C ? C.serie(INFS.prov) : null;
  const per = S ? Object.keys(S).filter(p => S[p] != null).sort() : [];
  const y = per.map(p => S[p]);
  const R = (cls, val, txt) => `<div class="inf-r ${cls}"><b>${val}</b><span>${txt}</span></div>`;
  const bloc = (q, h, corps) => `<div class="inf-q"><div class="inf-sq">${q}</div><div class="inf-h">${h}</div>${corps}</div>`;

  /* ---------- commandes ---------- */
  const doms = [...new Set(cat.map(c => c.dom))];
  const optsI = doms.map(dm => `<optgroup label="${dm}">${cat.filter(c => c.dom === dm).map(c =>
    `<option value="${c.id}" ${c.id === INFS.ind ? "selected" : ""}>${c.libelle}</option>`).join("")}</optgroup>`).join("");
  const optsP = k => PROVINCES.map(p => `<option value="${p.id}" ${INFS[k] === p.id ? "selected" : ""}>${p.name}</option>`).join("");
  const optsR = `<option value="">Aucune</option>` + per.slice(4, -4).map(p =>
    `<option value="${p}" ${INFS.rupture === p ? "selected" : ""}>${p}</option>`).join("");
  const cmd = `<div class="ec-cmd">
    <label>Indicateur<select class="sc-sel" onchange="setInf('ind', this.value)">${optsI}</select></label>
    <label>Province<select class="sc-sel" onchange="setInf('prov', this.value)">${optsP("prov")}</select></label>
    <label>Cible<input class="sc-sel" type="number" step="any" value="${INFS.cible}" onchange="setInf('cible', this.value)"></label>
    <label>Province de comparaison<select class="sc-sel" onchange="setInf('comp', this.value)">${optsP("comp")}</select></label>
    <label>Date d'intervention<select class="sc-sel" onchange="setInf('rupture', this.value)">${optsR}</select></label>
  </div>`;

  if (!C || y.length < 8) {
    return { crumbs, html: et + `<div class="ph-sub">Sélectionnez un indicateur et une province disposant d'au moins huit relevés.</div></div>
      <div class="content">${card("Paramètres", "", cmd + `<div class="dd-test-note">${y.length} relevé${y.length > 1 ? "s" : ""}
        pour ${C ? C.libelle : "cet indicateur"} en ${nomP(INFS.prov)}. Huit au minimum.</div>`)}</div>` };
  }

  const n = y.length, m = ecoMoy(y);
  const sd = Math.sqrt(y.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, n - 1));
  const unite = C.unite === "%" ? "%" : " " + C.unite;
  /* Une serie constante, le plus souvent une suite de zeros, ne supporte aucun
     test : l'ecart-type nul fait diverger toutes les statistiques. Le dire
     plutot que d'afficher des valeurs non definies. */
  if (!(sd > 0)) {
    return { crumbs, html: et +
      `<div class="ph-sub">${C.libelle} · ${nomP(INFS.prov)} · ${n} relevés de ${per[0]} à ${per[n - 1]}.</div></div>
       <div class="content">${card("Paramètres", "Les tests se recalculent à chaque changement", cmd)}
       ${card("Aucun test applicable", "",
         `<div class="dd-test-note"><strong>La série est constante</strong>, elle vaut ${d1(m)}${unite} sur les
          ${n} relevés. Un écart-type nul rend inopérant l'ensemble des tests : ni intervalle de confiance, ni
          tendance, ni limites de contrôle, ni puissance.
          <br><br>C'est en soi un résultat. Soit l'événement ne survient pas dans cette province, soit
          l'indicateur n'y est pas saisi et la valeur zéro est un défaut de rapportage plutôt qu'une observation.
          Les deux appellent une vérification auprès de la direction productrice.</div>`)}
       </div>` };
  }

  /* ===== 1. Sous la cible pour de bon, ou bruit ? ===== */
  const se1 = sd / Math.sqrt(n), t1 = se1 ? (m - INFS.cible) / se1 : null;
  const p1 = t1 == null ? null : infTP(t1, n - 1);
  const tc = infT95(n - 1), ic1 = [m - tc * se1, m + tc * se1];
  const dessous = ic1[1] < INFS.cible, dessus = ic1[0] > INFS.cible;
  const T1 = bloc("Le niveau est-il sous la cible ?", "Test de Student sur un échantillon",
    R(dessous ? "att" : dessus ? "oui" : "non",
      dessous ? "Oui" : dessus ? "Au-dessus" : "Indécis",
      `Moyenne observée ${d1(m)}${unite} sur ${n} relevés, intervalle de confiance à 95% de
       <strong>${d1(ic1[0])} à ${d1(ic1[1])}</strong>. Cible ${d1(INFS.cible)}${unite}, écart ${d1(m - INFS.cible)},
       p ${pf(p1)}.
       ${dessous ? "L'intervalle est entièrement sous la cible : l'écart n'est pas imputable à la variation mensuelle. Une action est justifiée."
        : dessus ? "L'intervalle est entièrement au-dessus : la cible est tenue."
        : "L'intervalle contient la cible. Les données ne permettent pas de conclure que la province est en dessous, et déclencher une action sur cette base reviendrait à réagir au bruit."}`));

  /* ===== 2. Progression réelle ? Mann-Kendall + pente ===== */
  let Sk = 0; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) Sk += Math.sign(y[j] - y[i]);
  const varS = n * (n - 1) * (2 * n + 5) / 18;
  const zMK = Sk > 0 ? (Sk - 1) / Math.sqrt(varS) : Sk < 0 ? (Sk + 1) / Math.sqrt(varS) : 0;
  const pMK = ecoP(zMK);
  const pentes = []; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) pentes.push((y[j] - y[i]) / (j - i));
  pentes.sort((a, b) => a - b);
  const sen = pentes[Math.floor(pentes.length / 2)];
  const T2 = bloc("La province progresse-t-elle ?", "Test de tendance de Mann-Kendall et pente de Sen",
    R(pMK < .05 ? (sen > 0 ? "oui" : "att") : "non",
      pMK < .05 ? (sen > 0 ? "Progression" : "Recul") : "Aucune tendance",
      `Statistique z = ${d2(zMK)}, p ${pf(pMK)}. Pente médiane de <strong>${d2(sen)}${unite} par mois</strong>,
       soit ${d1(sen * 12)} par an.
       ${pMK < .05 ? (sen > 0
         ? `À ce rythme la cible de ${d1(INFS.cible)} serait atteinte en ${sen > 0 && m < INFS.cible ? Math.ceil((INFS.cible - m) / sen) + " mois" : "moins d'un an"}, sous réserve que la tendance se maintienne.`
         : "Le recul est statistiquement établi, il ne s'agit pas d'une mauvaise passe.")
        : "Les hausses et les baisses se compensent. Commenter une évolution mensuelle sur cette série revient à commenter du bruit."}
       Ce test ne suppose ni normalité ni linéarité, ce qui le rend adapté aux séries courtes et irrégulières.`));

  /* ===== 3. Signal ou variation courante ? carte de contrôle ===== */
  const mr = []; for (let i = 1; i < n; i++) mr.push(Math.abs(y[i] - y[i - 1]));
  const mrb = ecoMoy(mr), sigma = mrb / 1.128;
  const lsc = m + 3 * sigma, lic = m - 3 * sigma;
  const hors = per.map((p, i) => ({ p, v: y[i] })).filter(o => o.v > lsc || o.v < lic);
  /* serie de sept points du meme cote */
  let run = 0, runs = [];
  for (let i = 0; i < n; i++) { if ((y[i] > m) === (y[Math.max(0, i - 1)] > m)) run++; else run = 1;
    if (run >= 7) runs.push(per[i]); }
  const dern = y[n - 1], dernHors = dern > lsc || dern < lic;
  const T3 = bloc("Le dernier mois est-il un signal ?", "Carte de contrôle à limites naturelles",
    R(dernHors ? "att" : hors.length ? "non" : "oui",
      dernHors ? "Signal" : "Variation courante",
      `Dernier relevé ${d1(dern)}${unite} en ${per[n - 1]}. Limites naturelles calculées sur l'amplitude mobile :
       <strong>${d1(lic)} à ${d1(lsc)}</strong>.
       ${dernHors ? "Le point sort des limites : quelque chose a changé dans le processus, la cause est à chercher."
        : "Le point est dans les limites : cet écart au mois précédent relève de la variation ordinaire du système et ne justifie pas d'explication particulière."}
       ${hors.length ? ` Sur l'ensemble de la période, ${hors.length} relevé${hors.length > 1 ? "s sortent" : " sort"} des limites : ${hors.slice(0, 4).map(o => o.p).join(", ")}${hors.length > 4 ? "…" : ""}.` : " Aucun point hors limites sur la période."}
       ${runs.length ? " Une séquence d'au moins sept relevés du même côté de la moyenne est présente, ce qui signale un déplacement du niveau même sans point extrême." : ""}`));

  /* ===== 4. Comparaison de deux provinces, Welch ===== */
  const S2 = C.serie(INFS.comp), per2 = S2 ? Object.keys(S2).filter(p => S2[p] != null).sort() : [];
  const y2 = per2.map(p => S2[p]);
  let T4;
  if (y2.length < 8) T4 = bloc("L'écart entre les deux provinces est-il réel ?", "Test de Welch",
    `<div class="dd-test-note">${nomP(INFS.comp)} ne dispose que de ${y2.length} relevés pour cet indicateur.</div>`);
  else {
    const m2 = ecoMoy(y2), n2 = y2.length;
    const v1 = y.reduce((a, b) => a + (b - m) * (b - m), 0) / (n - 1);
    const v2 = y2.reduce((a, b) => a + (b - m2) * (b - m2), 0) / (n2 - 1);
    const seW = Math.sqrt(v1 / n + v2 / n2), tW = seW ? (m - m2) / seW : null;
    const dfW = seW ? Math.pow(v1 / n + v2 / n2, 2) / (Math.pow(v1 / n, 2) / (n - 1) + Math.pow(v2 / n2, 2) / (n2 - 1)) : 1;
    const pW = infTP(tW, dfW);
    const dc = Math.abs(m - m2) / Math.sqrt((v1 + v2) / 2);
    T4 = bloc("L'écart entre les deux provinces est-il réel ?", "Test de Welch, variances non supposées égales",
      R(pW < .05 ? "att" : "non", pW < .05 ? "Écart réel" : "Non conclusif",
        `${nomP(INFS.prov)} ${d1(m)}${unite} contre ${nomP(INFS.comp)} ${d1(m2)}${unite}, écart de
         <strong>${d1(m - m2)}</strong>. t = ${d2(tW)}, p ${pf(pW)}, taille d'effet d = ${d2(dc)}.
         ${pW < .05 ? "L'écart dépasse ce que la variation mensuelle des deux séries peut produire. Comparer leurs pratiques a du sens."
          : "L'écart tient dans la variation ordinaire des deux séries. Classer ces deux provinces l'une par rapport à l'autre n'est pas fondé."}
         ${dc < .2 ? " La taille d'effet reste faible, un écart significatif n'est pas nécessairement un écart important."
          : dc > .8 ? " La taille d'effet est élevée, l'écart est aussi substantiel qu'il est significatif." : ""}`));
  }

  /* ===== 5. Effet d'une intervention, doubles différences ===== */
  let T5;
  if (!INFS.rupture) T5 = bloc("L'intervention a-t-elle produit un effet ?", "Doubles différences contre province témoin",
    `<div class="dd-test-note">Choisissez une date d'intervention dans les paramètres. Le test compare l'évolution
     de ${nomP(INFS.prov)} avant et après cette date à celle de ${nomP(INFS.comp)}, prise comme témoin. Il isole
     ainsi ce qui relève de l'intervention de ce qui serait arrivé de toute façon.</div>`);
  else if (y2.length < 8) T5 = bloc("L'intervention a-t-elle produit un effet ?", "Doubles différences",
    `<div class="dd-test-note">La province témoin ne dispose pas d'assez de relevés.</div>`);
  else {
    const rows = [];
    per.forEach((p, i) => rows.push({ y: y[i], tr: 1, post: p >= INFS.rupture ? 1 : 0 }));
    per2.forEach((p, i) => rows.push({ y: y2[i], tr: 0, post: p >= INFS.rupture ? 1 : 0 }));
    const grp = (tr, post) => rows.filter(r => r.tr === tr && r.post === post).map(r => r.y);
    const ga = grp(1, 0), gb = grp(1, 1), gc = grp(0, 0), gd = grp(0, 1);
    if ([ga, gb, gc, gd].some(g => g.length < 3)) T5 = bloc("L'intervention a-t-elle produit un effet ?", "Doubles différences",
      `<div class="dd-test-note">Moins de trois relevés dans l'une des quatre cellules. Déplacez la date d'intervention.</div>`);
    else {
      /* Pre-test : les deux provinces suivaient-elles la meme trajectoire avant
         l'intervention ? Sans cela l'effet estime n'est pas attribuable. */
      const avT = per.filter(pp => pp < INFS.rupture), avC = per2.filter(pp => pp < INFS.rupture);
      const pente = (ps, sr) => { const v = ps.map(pp => sr[pp]), k = v.length;
        const xs = v.map((_, i) => i), mx = ecoMoy(xs), my = ecoMoy(v);
        const den = xs.reduce((a, x) => a + (x - mx) * (x - mx), 0) || 1;
        const bb = xs.reduce((a, x, i) => a + (x - mx) * (v[i] - my), 0) / den;
        const aa = my - bb * mx;
        const s2 = v.reduce((a, val, i) => a + Math.pow(val - (aa + bb * xs[i]), 2), 0) / Math.max(1, k - 2);
        return { b: bb, se: Math.sqrt(s2 / den), k }; };
      const pT = pente(avT, S), pC = pente(avC, S2);
      const sePar = Math.sqrt(pT.se * pT.se + pC.se * pC.se);
      const tPar = sePar ? (pT.b - pC.b) / sePar : null;
      const dfPar = Math.max(1, pT.k + pC.k - 4);
      const pPar = infTP(tPar, dfPar);
      const paralleles = pPar == null || pPar >= .05;
      const X = rows.map(r => [1, r.tr, r.post, r.tr * r.post]), Yv = rows.map(r => r.y);
      const O = ecoOLS(X, Yv);
      const did = O ? O.beta[3] : null, seD = O ? O.se[3] : null;
      const tD = seD ? did / seD : null, pD = infTP(tD, O.n - O.k);
      const dTr = ecoMoy(gb) - ecoMoy(ga), dCo = ecoMoy(gd) - ecoMoy(gc);
      T5 = bloc("L'intervention a-t-elle produit un effet ?", "Doubles différences contre province témoin",
        R(!paralleles ? "att" : pD < .05 ? (did > 0 ? "oui" : "att") : "non",
          !paralleles ? "Non valide" : (did > 0 ? "+" : "") + d1(did) + unite,
          `${nomP(INFS.prov)} évolue de ${d1(dTr)} après ${INFS.rupture}, ${nomP(INFS.comp)} de ${d1(dCo)} sur la même
           période. L'effet propre est la différence des deux : <strong>${d1(did)}${unite}</strong>,
           écart-type ${d1(seD)}, p ${pf(pD)}.
           ${pD < .05 ? "L'écart d'évolution dépasse ce que le hasard produit. Sous réserve que les deux provinces auraient suivi des trajectoires parallèles sans intervention, l'effet est attribuable."
            : "L'écart d'évolution n'est pas distinguable de zéro. Cela ne prouve pas l'absence d'effet, seulement que ces données ne le détectent pas."}
           <br><br><strong>Tendances parallèles, pré-test.</strong> Avant ${INFS.rupture}, ${nomP(INFS.prov)}
           évoluait de ${d2(pT.b)}${unite} par mois et ${nomP(INFS.comp)} de ${d2(pC.b)}. L'écart de pente vaut
           ${d2(pT.b - pC.b)}, t = ${d2(tPar)}, p ${pf(pPar)}.
           ${paralleles
             ? "Les deux trajectoires ne se distinguent pas avant l'intervention : la condition de validité tient, le témoin est acceptable."
             : `Les deux provinces divergeaient <strong>déjà</strong> avant l'intervention. La condition de validité
                n'est pas remplie et l'effet estimé ci-dessus mélange l'intervention et une divergence préexistante.
                Choisissez un autre témoin avant de conclure quoi que ce soit.`}
           ${avT.length < 4 || avC.length < 4 ? " Le pré-test ne porte que sur peu de mois, sa portée est limitée." : ""}`));
    }
  }

  /* ===== 7. Le classement des provinces tient-il ? ===== */
  const tousP = [];
  PROVINCES.forEach(pv => { const sp = C.serie(pv.id); if (!sp) return;
    const pp = Object.keys(sp).filter(x => sp[x] != null); if (pp.length < 6) return;
    const v = pp.map(x => sp[x]), mm = ecoMoy(v);
    const ss = Math.sqrt(v.reduce((a, b) => a + (b - mm) * (b - mm), 0) / (v.length - 1));
    tousP.push({ id: pv.id, nom: pv.name, m: mm, se: ss / Math.sqrt(v.length), n: v.length }); });
  tousP.sort((a, b) => b.m - a.m);
  let T7;
  if (tousP.length < 5) T7 = bloc("Le classement des provinces est-il fiable ?", "Comparaisons multiples",
    `<div class="dd-test-note">Moins de cinq provinces disposent d'assez de relevés pour cet indicateur.</div>`);
  else {
    const mg = ecoMoy(tousP.map(x => x.m));
    const ps = tousP.map(x => { const se = x.se || 1e-9; return infTP((x.m - mg) / se, x.n - 1); });
    const bh = infBH(ps);
    const brut = ps.filter(p => p != null && p < .05).length;
    const corr = bh.filter(p => p != null && p < .05).length;
    const perdus = tousP.filter((_, i) => ps[i] != null && ps[i] < .05 && bh[i] >= .05).map(x => x.nom);
    /* le premier se distingue-t-il du deuxieme ? */
    const a0 = tousP[0], a1 = tousP[1];
    const seD = Math.sqrt(a0.se * a0.se + a1.se * a1.se);
    const pD2 = infTP(seD ? (a0.m - a1.m) / seD : null, Math.min(a0.n, a1.n) - 1);
    /* combien de provinces ne se distinguent pas du premier */
    const indist = tousP.filter((x, i) => i > 0 && (() => {
      const sd2 = Math.sqrt(a0.se * a0.se + x.se * x.se);
      const pv = infTP(sd2 ? (a0.m - x.m) / sd2 : null, Math.min(a0.n, x.n) - 1);
      return pv != null && pv >= .05; })()).length;
    T7 = bloc("Le classement des provinces est-il fiable ?", "Comparaisons multiples, correction de Benjamini-Hochberg",
      R(corr < brut ? "att" : "oui", `${corr} / ${tousP.length}`,
        `${brut} province${brut > 1 ? "s se distinguent" : " se distingue"} de la moyenne nationale au seuil brut de 5%.
         Après correction pour les ${tousP.length} comparaisons simultanées, il n'en reste que
         <strong>${corr}</strong>. ${perdus.length
          ? `Ne résistent pas à la correction : ${perdus.slice(0, 5).join(", ")}${perdus.length > 5 ? "…" : ""}.`
          : "Toutes les provinces significatives le restent."}
         <br><br>Comparer ${tousP.length} provinces revient à faire ${tousP.length} tests : au seuil de 5%, on en
         déclare environ un significatif par pur hasard. La correction ramène le risque global à 5% au lieu de le
         laisser courir sur chaque test pris isolément.
         <br><br><strong>Le podium.</strong> ${a0.nom} arrive en tête à ${d1(a0.m)}${unite} devant ${a1.nom} à
         ${d1(a1.m)}, p ${pf(pD2)}.
         ${pD2 != null && pD2 < .05
           ? "L'écart entre les deux premiers est réel, la première place est acquise."
           : `L'écart entre les deux premiers n'est pas distinguable du bruit. ${indist} province${indist > 1 ? "s ne se distinguent" : " ne se distingue"} pas de la première : présenter un classement ordonné donnerait une précision que les données n'ont pas.`}`));
  }

  /* ===== 6. Que peut-on détecter ? puissance ===== */
  const mde = 2.8 * sd / Math.sqrt(n);
  const nPour = (d) => Math.ceil(Math.pow(2.8 * sd / d, 2));
  const T6 = bloc("Quel changement ces données permettraient-elles de voir ?", "Puissance et taille d'effet détectable",
    R(mde > Math.abs(INFS.cible - m) ? "att" : "oui", d1(mde) + unite,
      `Avec ${n} relevés et un écart-type de ${d1(sd)}, le plus petit changement détectable à 80% de puissance est de
       <strong>${d1(mde)}${unite}</strong>. Détecter ${d1(mde / 2)} exigerait ${nPour(mde / 2)} relevés,
       détecter ${d1(mde * 2)} en suffirait de ${nPour(mde * 2)}.
       ${mde > Math.abs(INFS.cible - m)
        ? `L'écart actuel à la cible, ${d1(Math.abs(INFS.cible - m))}, est plus petit que ce que la série permet de détecter. Un test négatif sur cette série ne signifierait rien : la question posée dépasse ce que la mesure peut trancher.`
        : "L'écart à la cible dépasse le seuil de détection : la série est assez informative pour trancher cette question."}
       <br><br>À calculer avant de lancer une évaluation, non après. Une évaluation sous-dimensionnée conclut
       systématiquement à l'absence d'effet, quel que soit l'effet réel.`));

  return { crumbs, html: et +
    `<div class="ph-sub">${C.libelle} · ${nomP(INFS.prov)} · ${n} relevés de ${per[0]} à ${per[n - 1]}.
      Chaque carte pose une question de décision et y répond par un test nommé, avec la portée du résultat et sa
      limite. Source : ${C.src}.</div></div>
    <div class="content">
      ${card("Paramètres", "Les six tests se recalculent à chaque changement", cmd)}
      <div class="inf-grid">
        ${card("Décider d'agir", "", T1)}
        ${card("Décider de maintenir ou d'infléchir", "", T2)}
        ${card("Décider de chercher une cause", "", T3)}
        ${card("Décider de comparer deux territoires", "", T4)}
      </div>
      ${card("Décider si une intervention a marché", "", T5)}
      ${card("Décider si la question est mesurable", "", T6)}
      ${card("Décider de classer les provinces", "", T7)}
    </div>` };
};
