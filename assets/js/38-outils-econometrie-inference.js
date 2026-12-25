"use strict";
/* ==============================================================
   OUTILS · CADRE D'INDICATEURS
   Registre des indicateurs retenus par direction et etat de leur
   alimentation (CID_CADRE, 25-dsr-cadre.js).
============================================================== */
function setCadreDir(d) { state.cadreDir = d === "*" ? null : d; renderMain(); }

VIEWS["cadre-suivi"] = () => {
  const crumbs = ["Cadre d'indicateurs", "Indicateurs retenus par direction"];
  const dir = state.cadreDir || null;
  const tot = CID_CADRE.length, alim = CID_CADRE.filter(i => i.code).length;
  const dirs = CID_DIR_ORDRE.filter(d => CID_CADRE.some(i => i.dir === d));
  const onglet = (v, l, n, a) => {
    const on = (dir || "*") === v;
    return `<button type="button" class="chc-tab ${on ? "on" : ""}" aria-pressed="${on}" onclick="setCadreDir('${v}')">${l}
      <span class="cad-cpt" title="${a} indicateurs alimentés sur ${n}">${a}/${n}</span></button>`;
  };
  const barre = `<div class="chc-tabs cad-tabs" role="group" aria-label="Direction">
    ${onglet("*", "Toutes les directions", tot, alim)}
    ${dirs.map(d => onglet(d, d, CID_CADRE.filter(i => i.dir === d).length,
      CID_CADRE.filter(i => i.dir === d && i.code).length)).join("")}
  </div>`;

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
        dsrTableauSources(dir, !!dir), "")}
      ${enAttente.length ? card("Données restant à obtenir", "Par direction, " + enAttente.length + " indicateur" + (enAttente.length > 1 ? "s" : "") + " en attente",
        `<div class="cad-charge">${charge}</div>`, "") : ""}
    </div>` };
};

/* ==============================================================
   PRIMITIVES STATISTIQUES
   Partagees avec 39-tests-embarques (ecoMoy, infTP, infT95, infBH).
============================================================== */
function ecoMoy(v) { return v.reduce((a, b) => a + b, 0) / v.length; }
/* Variance de population (diviseur n), pour le centrage-reduction. */
function ecoVar(v) { const m = ecoMoy(v); return v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length; }
/* Ecart-type d'echantillon (diviseur n - 1). */
function ecoSd(v) { const m = ecoMoy(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, v.length - 1)); }
function ecoMediane(v) {
  const s = v.slice().sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null;
}
/* Autocorrelation d'ordre k, estimateur usuel (denominateur commun). */
function ecoACF(v, k) {
  const n = v.length, m = ecoMoy(v);
  const d = v.reduce((a, b) => a + (b - m) * (b - m), 0); if (!d) return 0;
  let s = 0; for (let i = 0; i + k < n; i++) s += (v[i] - m) * (v[i + k] - m);
  return s / d;
}
/* Inversion de Gauss-Jordan avec pivot partiel ; null si singuliere. */
function ecoInv(A) {
  const k = A.length;
  const M = A.map((r, i) => r.concat(Array.from({ length: k }, (_, j) => i === j ? 1 : 0)));
  for (let c = 0; c < k; c++) {
    let piv = c; for (let r = c; r < k; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    const d = M[c][c]; if (Math.abs(d) < 1e-12) return null;
    M[c] = M[c].map(x => x / d);
    for (let r = 0; r < k; r++) if (r !== c) { const f = M[r][c]; M[r] = M[r].map((x, j) => x - f * M[c][j]); }
  }
  return M.map(r => r.slice(k));
}
/* Moindres carres ordinaires : beta = (X'X)^-1 X'y, variance s2 (X'X)^-1,
   s2 = SCR / (n - k). */
function ecoOLS(X, y) {
  const k = X[0].length, n = X.length;
  const XtX = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) =>
    X.reduce((s, r) => s + r[a] * r[b], 0)));
  const Xty = Array.from({ length: k }, (_, a) => X.reduce((s, r, i) => s + r[a] * y[i], 0));
  const inv = ecoInv(XtX); if (!inv) return null;
  const beta = inv.map(r => r.reduce((s, v, b) => s + v * Xty[b], 0));
  const res = y.map((v, i) => v - X[i].reduce((s, x, a) => s + x * beta[a], 0));
  const sse = res.reduce((s, r) => s + r * r, 0);
  const s2 = sse / Math.max(1, n - k);
  return { beta, se: inv.map((r, a) => Math.sqrt(Math.max(0, s2 * r[a]))), res, sse, n, k };
}
/* Fonction d'erreur, Abramowitz et Stegun 7.1.26 (erreur < 1,5e-7), x >= 0. */
function ecoErf(x) {
  const t = 1 / (1 + 0.3275911 * x);
  return 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
}
/* Fonction de repartition de la loi normale centree reduite. */
function ecoNorm(z) { const p = 0.5 * (1 + ecoErf(Math.abs(z) / Math.SQRT2)); return z >= 0 ? p : 1 - p; }
/* Valeur p bilaterale d'une statistique normale. */
function ecoP(z) { return z == null || !isFinite(z) ? null : Math.max(0, Math.min(1, 2 * (1 - ecoNorm(Math.abs(z))))); }
/* Valeur p d'une statistique F a (d1, d2) degres de liberte : P(F > f). */
function ecoFP(f, d1, d2) {
  if (f == null || !isFinite(f) || f < 0 || !(d1 > 0) || !(d2 > 0)) return null;
  return Math.max(0, Math.min(1, infBetaI(d2 / 2, d1 / 2, d2 / (d2 + d1 * f))));
}

/* Lien logit ou probit : repartition F et densite f. */
function ecoLien(lien) {
  if (lien === "logit") {
    const F = z => 1 / (1 + Math.exp(-Math.max(-35, Math.min(35, z))));
    return { F, f: z => { const q = F(z); return q * (1 - q); } };
  }
  return { F: z => ecoNorm(Math.max(-8, Math.min(8, z))), f: z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) };
}
/* Modele binaire par scores de Fisher. Poids f^2 / (q(1-q)), score
   (y - q) f / (q(1-q)). Ecarts-types : inverse de l'information de Fisher. */
function ecoGLM(X, y, lien) {
  const k = X[0].length, n = X.length, L = ecoLien(lien);
  let beta = new Array(k).fill(0), inv = null;
  for (let it = 0; it < 60; it++) {
    const g = new Array(k).fill(0), H = Array.from({ length: k }, () => new Array(k).fill(0));
    for (let i = 0; i < n; i++) {
      const z = X[i].reduce((s, x, a) => s + x * beta[a], 0);
      const q = Math.min(Math.max(L.F(z), 1e-9), 1 - 1e-9), d = L.f(z);
      const w = d * d / (q * (1 - q)), r = (y[i] - q) * d / (q * (1 - q));
      for (let a = 0; a < k; a++) {
        g[a] += X[i][a] * r;
        for (let b = 0; b < k; b++) H[a][b] += w * X[i][a] * X[i][b];
      }
    }
    inv = ecoInv(H); if (!inv) break;
    const step = inv.map(r => r.reduce((s, v, b) => s + v * g[b], 0));
    beta = beta.map((v, a) => v + step[a]);
    if (Math.max(...step.map(Math.abs)) < 1e-8) break;
  }
  if (!inv || beta.some(b => !isFinite(b))) return null;
  let ll = 0, ok = 0; const me = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    const z = X[i].reduce((s, x, a) => s + x * beta[a], 0);
    const q = Math.min(Math.max(L.F(z), 1e-9), 1 - 1e-9);
    ll += y[i] * Math.log(q) + (1 - y[i]) * Math.log(1 - q);
    if ((q >= .5 ? 1 : 0) === y[i]) ok++;
    for (let a = 1; a < k; a++) me[a] += L.f(z) * beta[a];
  }
  const pb = ecoMoy(y);
  const ll0 = n * (pb * Math.log(Math.max(pb, 1e-9)) + (1 - pb) * Math.log(Math.max(1 - pb, 1e-9)));
  return { beta, se: inv.map((r, a) => Math.sqrt(Math.max(0, r[a]))), n, k, ll, ll0,
    r2: 1 - ll / ll0, acc: 100 * ok / n, taux: 100 * pb, me: me.map(v => 100 * v / n), lien };
}
/* Ecarts-types groupes par province : sandwich H^-1 M H^-1, correction
   G/(G-1) x (n-1)/(n-k). Null sous trois groupes. */
function ecoCluster(X, y, beta, groupes, lien) {
  const k = X[0].length, n = X.length, L = ecoLien(lien);
  const H = Array.from({ length: k }, () => new Array(k).fill(0));
  const sc = {};
  for (let i = 0; i < n; i++) {
    const z = X[i].reduce((a, x, j) => a + x * beta[j], 0);
    const q = Math.min(Math.max(L.F(z), 1e-9), 1 - 1e-9), d = L.f(z);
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
/* Correction de Benjamini-Hochberg (taux de fausses decouvertes). */
function infBH(ps) {
  const idx = ps.map((p, i) => ({ p, i })).filter(o => o.p != null).sort((a, b) => a.p - b.p);
  const m = idx.length, out = new Array(ps.length).fill(null);
  let prec = 1;
  for (let r = m - 1; r >= 0; r--) { prec = Math.min(prec, idx[r].p * m / (r + 1)); out[idx[r].i] = Math.min(1, prec); }
  return out;
}
/* Fraction continue de la beta incomplete (Lentz modifie). */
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
/* Beta incomplete reguliere I_x(a, b). */
function infBetaI(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(infLnG(a + b) - infLnG(a) - infLnG(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * infBetaCF(a, b, x) / a
                                   : 1 - bt * infBetaCF(b, a, 1 - x) / b;
}
/* Logarithme de la fonction gamma (Lanczos). */
function infLnG(z) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z, y = z, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp); let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += g[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}
/* Valeur p bilaterale d'un t de Student a df degres de liberte. */
function infTP(t, df) {
  if (t == null || !isFinite(t) || !isFinite(df) || df < 1) return null;
  return Math.max(0, Math.min(1, infBetaI(df / 2, 0.5, df / (df + t * t))));
}
/* Quantile a 97,5 % de la loi de Student, par inversion de infTP. */
function infT95(df) {
  if (!(df >= 1)) return Infinity;
  let lo = 1.9, hi = 13;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (infTP(mid, df) > 0.05) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/* ---------- series ---------- */
function ecoMoisIdx(p) { const [a, m] = p.split("-").map(Number); return a * 12 + m - 1; }
/* Releves non ND d'une serie du catalogue, tries. */
function ecoReleves(s) {
  if (!s) return [];
  return Object.keys(s).filter(p => /^\d{4}-\d{2}$/.test(p) && s[p] != null && Number.isFinite(Number(s[p]))).sort();
}
/* Serie pour les tests temporels : plus longue sequence de mois consecutifs.
   Les mois ND sont exclus et comptes, jamais remplaces. */
function ecoSerie(id, scope) {
  const c = cidCatalogue().find(x => x.id === id); if (!c) return null;
  const s = c.serie(scope); const per = ecoReleves(s);
  if (!per.length) return null;
  let deb = 0, best = [0, 1];
  for (let i = 1; i <= per.length; i++) {
    if (i === per.length || ecoMoisIdx(per[i]) !== ecoMoisIdx(per[i - 1]) + 1) {
      if (i - deb > best[1] - best[0]) best = [deb, i];
      deb = i;
    }
  }
  const pc = per.slice(best[0], best[1]);
  return { per: pc, v: pc.map(p => Number(s[p])), c, nTot: per.length,
    nManq: ecoMoisIdx(per[per.length - 1]) - ecoMoisIdx(per[0]) + 1 - per.length,
    debut: per[0], fin: per[per.length - 1] };
}
/* Panel province-mois pour le modele binaire. Explicatives centrees sur la
   moyenne de leur province puis reduites par leur ecart-type commun. */
function ecoPanel(depId, covIds, seuil, sens) {
  const cat = cidCatalogue(); const dep = cat.find(x => x.id === depId);
  const cov = covIds.map(i => cat.find(x => x.id === i)).filter(Boolean);
  if (!dep) return null;
  const rows = []; let nProvExcl = 0;
  PROVINCES.forEach(pv => {
    const sd = dep.serie(pv.id);
    const sc = cov.map(c => c.serie(pv.id));
    if (!sd || sc.some(x => !x)) { nProvExcl++; return; }
    const per = Object.keys(sd).filter(p => sd[p] != null && sc.every(x => x[p] != null)).sort();
    if (per.length < 6) { nProvExcl++; return; }
    const moy = sc.map(x => ecoMoy(per.map(p => x[p])));
    per.forEach(p => {
      rows.push({ pr: pv.id, p,
        y: sens === "sous" ? (sd[p] < seuil ? 1 : 0) : (sd[p] > seuil ? 1 : 0),
        x: sc.map((x, a) => x[p] - moy[a]) });
    });
  });
  const sd = cov.map((_, a) => Math.sqrt(ecoVar(rows.map(r => r.x[a]))) || 1);
  rows.forEach(r => { r.x = r.x.map((v, a) => v / sd[a]); });
  return { rows, dep, cov, sd, nProv: PROVINCES.length - nProvExcl, nProvExcl };
}

/* ---------- formatage ---------- */
function ecoValeur(x, unite, dec) {
  return unite === "%" ? cidPct(x, dec == null ? 1 : dec) : rhiNb(x, dec == null ? 1 : dec) + (unite ? " " + unite : "");
}
function ecoEcartUnite(unite) { return unite === "%" ? " points" : (unite ? " " + unite : ""); }
function ecoPCell(p) { return p == null ? "ND" : p < 0.001 ? "< 0,001" : rhiNb(p, 3); }
function ecoPTexte(p) { return p == null ? "p non calculable" : p < 0.001 ? "p < 0,001" : "p = " + rhiNb(p, 3); }
/* Libelle du catalogue avec espace insecable avant % (« 1 % »). */
function ecoLib(c) { return String(c.libelle).replace(/(\d)\s?%/g, "$1\u00a0%"); }
function ecoOptions(cat, sel, exclure) {
  return [...new Set(cat.map(c => c.dom))].map(dm => `<optgroup label="${dm}">${
    cat.filter(c => c.dom === dm && c.id !== exclure).map(c =>
      `<option value="${c.id}" ${c.id === sel ? "selected" : ""}>${ecoLib(c)}</option>`).join("")}</optgroup>`).join("");
}

/* ==============================================================
   OUTILS · TESTS ECONOMETRIQUES
   Tout indicateur du catalogue transversal peut alimenter une analyse
   de serie ou un modele binaire. Lecture generee a partir des valeurs.
============================================================== */
const ECOS = { ind: "pev:Penta3", scope: null, dep: "dsr:acc_qualifie", seuil: 80,
               sens: "sous", cov: ["dsr:cpn1", "dsr:partogramme", "dsr:stock_oxytocine"], lien: "logit" };
function setEco(k, v) {
  if (k === "cov") { if (!v) return; const i = ECOS.cov.indexOf(v); if (i >= 0) ECOS.cov.splice(i, 1); else if (ECOS.cov.length < 5) ECOS.cov.push(v); }
  else if (k === "seuil") { const x = parseFloat(v); if (Number.isFinite(x)) ECOS.seuil = x; }
  else ECOS[k] = v === "" ? null : v;
  renderMain();
}

/* Chow sur une tendance lineaire par segment, date de rupture inconnue :
   statistique F maximale sur les dates candidates (au moins six mois de
   part et d'autre), valeur p corrigee de Bonferroni. */
function ecoChow(y, per) {
  const n = y.length;
  const scr = v => { const xs = v.map((_, i) => i), mx = ecoMoy(xs), my = ecoMoy(v);
    const den = xs.reduce((s, x) => s + (x - mx) * (x - mx), 0) || 1;
    const b = xs.reduce((s, x, i) => s + (x - mx) * (v[i] - my), 0) / den, a = my - b * mx;
    return v.reduce((s, val, i) => s + Math.pow(val - (a + b * xs[i]), 2), 0); };
  const St = scr(y); let best = null, m = 0;
  for (let c = 6; c <= n - 6; c++) {
    m++;
    const Su = scr(y.slice(0, c)) + scr(y.slice(c));
    const F = Su > 0 ? ((St - Su) / 2) / (Su / (n - 4)) : null;
    if (F != null && (!best || F > best.F)) best = { i: c, p: per[c], F };
  }
  if (!best) return null;
  const p = ecoFP(best.F, 2, n - 4);
  return Object.assign(best, { m, pBrut: p, pBonf: p == null ? null : Math.min(1, p * m), df2: n - 4 });
}
/* Dickey-Fuller augmente d'ordre 1 avec constante :
   dy_t = a + rho y_(t-1) + g dy_(t-1) + e. Valeur critique a 5 % de
   MacKinnon (1991), cas avec constante sans tendance. */
function ecoADF(y) {
  const X = [], Z = [];
  for (let i = 2; i < y.length; i++) { X.push([1, y[i - 1], y[i - 1] - y[i - 2]]); Z.push(y[i] - y[i - 1]); }
  if (X.length < 8) return null;
  const R = ecoOLS(X, Z);
  if (!R || !(R.se[1] > 0)) return null;
  const T = Z.length;
  return { t: R.beta[1] / R.se[1], crit: -2.8621 - 2.738 / T - 8.36 / (T * T), T };
}

function ecoBlocSerie(S) {
  if (!S || S.v.length < 12) {
    return `<div class="dd-test-note"><strong>Série trop courte.</strong>
      ${S ? `${S.v.length} mois consécutifs disponibles (${S.nTot} relevés au total, ${S.nManq} mois ND entre ${cidMois(S.debut)} et ${cidMois(S.fin)})`
          : "Aucun relevé disponible"} ; douze mois consécutifs au minimum pour un test de série chronologique.</div>`;
  }
  const y = S.v, n = y.length;
  const nHB = S.c.unite === "%" ? y.filter(v => v > 100 || v < 0).length : 0;
  const distinctes = new Set(y.map(v => Math.round(v * 1000))).size;
  if (ecoVar(y) < 1e-9 || distinctes < 5) {
    return `<div class="dd-test-note"><strong>Série trop peu variable.</strong>
      ${foncPl(distinctes, "valeur distincte", "valeurs distinctes")} sur ${n} mois : ni autocorrélation ni racine unitaire ne sont estimables.</div>`;
  }
  const ic = 1.96 / Math.sqrt(n), kmax = Math.min(18, n - 3);
  const ACF = Array.from({ length: kmax }, (_, i) => ({ k: i + 1, r: ecoACF(y, i + 1) }));
  const adf = ecoADF(y);
  const chow = ecoChow(y, S.per);

  const aW = 1000, aH = 230, aPL = 50, aPB = 36, aiw = aW - aPL - 14, aih = aH - aPB - 14;
  const gA = rhiGrad(-Math.max(...ACF.map(a => Math.abs(a.r)), ic) * 1.1, Math.max(...ACF.map(a => Math.abs(a.r)), ic) * 1.1, 6);
  const amx = Math.max(-gA.bas, gA.haut);
  const AY = v => 14 + aih / 2 - (aih / 2) * v / amx, bw = aiw / ACF.length;
  let ag = `<rect x="${aPL}" y="${AY(ic).toFixed(1)}" width="${aiw}" height="${(AY(-ic) - AY(ic)).toFixed(1)}" fill="${PAL.accentPale}"/>`;
  gA.ticks.filter(v => Math.abs(v) <= amx + 1e-9).forEach(v => {
    ag += `<line x1="${aPL}" y1="${AY(v).toFixed(1)}" x2="${aPL + aiw}" y2="${AY(v).toFixed(1)}" stroke="${v === 0 ? PAL.discret : PAL.traitLeger}"/>
      <text x="${aPL - 7}" y="${(AY(v) + 4).toFixed(1)}" text-anchor="end" class="pd-ax">${rhiNb(v, gA.dec)}</text>`; });
  ACF.forEach((a, i) => {
    const x = aPL + i * bw + bw / 2, col = Math.abs(a.r) > ic ? PAL.accent : PAL.nd;
    ag += `<line x1="${x.toFixed(1)}" y1="${AY(0).toFixed(1)}" x2="${x.toFixed(1)}" y2="${AY(a.r).toFixed(1)}" stroke="${col}" stroke-width="3.4"/>
      <circle cx="${x.toFixed(1)}" cy="${AY(a.r).toFixed(1)}" r="3" fill="${col}"><title>Décalage ${a.k} mois · r = ${rhiNb(a.r, 3)}</title></circle>`;
    if (a.k % 3 === 0 || a.k === 1) ag += `<text x="${x.toFixed(1)}" y="${14 + aih + 17}" text-anchor="middle" class="pd-ax">${a.k}</text>`;
  });
  ag += `<text x="${aPL + aiw / 2}" y="${aH - 4}" text-anchor="middle" class="pd-axt">Décalage, en mois</text>`;
  const a12 = ACF.find(a => a.k === 12);
  const nSig = ACF.filter(a => Math.abs(a.r) > ic).length;
  const lieu = ECOS.scope ? (PROVINCES.find(p => p.id === ECOS.scope) || {}).name : "national";

  return `<svg viewBox="0 0 ${aW} ${aH}" class="vo-svg" role="img" aria-label="Corrélogramme, ${n} mois">${ag}</svg>
    <div class="pd-leg"><span><i class="vo-q4"></i>Au-delà du seuil</span>
      <span><i class="vo-s-nd"></i>Non distinguable de zéro</span>
      <span><i class="vo-q1"></i>Bande de non-significativité, ± ${rhiNb(ic, 3)}</span></div>
    <div class="dd-test-note vo-mt">
      <strong>${S.c.libelle}</strong> · ${lieu}, ${n} mois consécutifs de ${cidMois(S.per[0])} à ${cidMois(S.per[n - 1])}${
        S.nTot > n || S.nManq ? ` (${S.nTot} relevés de ${cidMois(S.debut)} à ${cidMois(S.fin)}, ${S.nManq} mois ND ; analyse sur la plus longue séquence continue)` : ""}.
      ${nSig ? `${foncPl(nSig, "décalage dépasse", "décalages dépassent")} le seuil de ${rhiNb(ic, 3)}.` : "Aucun décalage ne dépasse le seuil."}
      ${a12 ? (Math.abs(a12.r) > ic ? ` Autocorrélation à douze mois : ${rhiNb(a12.r, 3)}, compatible avec un cycle annuel.`
        : ` Autocorrélation à douze mois : ${rhiNb(a12.r, 3)}, sous le seuil.`) : ""}
      ${Math.abs(ACF[0].r) > ic ? " Les mois voisins sont corrélés : les relevés ne sont pas des observations indépendantes." : ""}
      ${nHB ? ` ${foncPl(nHB, "relevé hors bornes", "relevés hors bornes")} (hors de 0 à 100 %) conservé${nHB > 1 ? "s" : ""} tels que transmis : dénominateur à revoir.` : ""}</div>
    <div class="ec-verdict vo-mt"><b>${adf ? rhiNb(adf.t, 3) : "non estimé"}</b><span>
      <strong>Racine unitaire, Dickey-Fuller augmenté d'ordre 1 avec constante.</strong>
      ${!adf ? "La régression auxiliaire est dégénérée sur cette série ; le test n'est pas concluant."
        : `Statistique ${rhiNb(adf.t, 3)} contre ${rhiNb(adf.crit, 2)}, valeur critique à 5 % (MacKinnon) pour ${adf.T} observations.
          ${adf.t < adf.crit ? "L'hypothèse de racine unitaire est rejetée : la série revient vers un niveau moyen."
            : "L'hypothèse de racine unitaire n'est pas rejetée : la série peut dériver sans niveau d'équilibre, une extrapolation linéaire est fragile."}
          Test de faible puissance sur une série courte.`}</span></div>
    <div class="ec-verdict"><b>${chow ? "F = " + rhiNb(chow.F, 1) : "non estimé"}</b><span>
      <strong>Rupture structurelle, test de Chow à date inconnue.</strong> ${!chow
        ? "Statistique non calculable : série trop courte ou trop plate pour comparer deux sous-périodes."
        : `Date la plus probable ${cidMois(chow.p)}, F(2, ${chow.df2}) = ${rhiNb(chow.F, 1)}, ${ecoPTexte(chow.pBonf)} après correction de Bonferroni sur ${chow.m} dates candidates (${ecoPTexte(chow.pBrut)} sans correction).
          ${chow.pBonf != null && chow.pBonf < .05 ? `Rupture significative : la tendance diffère avant et après ${cidMois(chow.p)}. L'événement correspondant reste à identifier.`
            : "Aucune rupture significative une fois la recherche de la date prise en compte."}`}</span></div>`;
}

function ecoBlocModele(PN) {
  if (!PN || PN.rows.length < 40 || !PN.cov.length) {
    return `<div class="dd-test-note">Données insuffisantes pour estimer le modèle :
      ${PN ? PN.rows.length : 0} observations province-mois avec toutes les variables renseignées, quarante au minimum,
      et au moins une variable explicative.</div>`;
  }
  const X = PN.rows.map(r => [1].concat(r.x)), Y = PN.rows.map(r => r.y);
  const taux = ecoMoy(Y);
  if (taux < 0.03 || taux > 0.97) {
    return `<div class="dd-test-note">L'événement se produit dans ${cidPct(100 * taux, 1)} des ${PN.rows.length} observations.
      En deçà de 3 % ou au-delà de 97 %, l'estimation n'est plus fiable. Déplacez le seuil.</div>`;
  }
  const L = ecoGLM(X, Y, "logit"), P2 = ecoGLM(X, Y, "probit");
  if (!L || !P2) {
    return `<div class="dd-test-note">L'estimation n'a pas convergé, vraisemblablement du fait de variables explicatives
      trop proches les unes des autres. Retirez-en une.</div>`;
  }
  const noms = ["Constante"].concat(PN.cov.map((c, a) => `${c.libelle}, par écart-type (${rhiNb(PN.sd[a], 1)}${ecoEcartUnite(c.unite)})`));
  const grp = PN.rows.map(r => r.pr);
  const CL = ecoCluster(X, Y, L.beta, grp, "logit");
  const CP = ecoCluster(X, Y, P2.beta, grp, "probit");
  const seL = CL ? CL.se : L.se, seP = CP ? CP.se : P2.se;
  const pL = L.beta.map((b, a) => { const t = seL[a] ? b / seL[a] : null; return CL ? infTP(t, CL.df) : ecoP(t); });
  const pP = P2.beta.map((b, a) => { const t = seP[a] ? b / seP[a] : null; return CP ? infTP(t, CP.df) : ecoP(t); });
  const naif = L.beta.map((b, a) => ecoP(L.se[a] ? b / L.se[a] : null));
  const bascule = noms.filter((_, a) => a && naif[a] != null && pL[a] != null && naif[a] < .05 && pL[a] >= .05);
  const lignes = noms.map((nm, a) => `<tr><td>${nm}</td>
    <td>${rhiNb(L.beta[a], 3)}</td><td>${rhiNb(seL[a], 3)}</td>
    <td>${ecoPCell(pL[a])}${a && pL[a] != null ? `<span class="ec-sig ${pL[a] < .05 ? "oui" : "non"}">${pL[a] < .05 ? "signif." : "n.s."}</span>` : ""}</td>
    <td>${rhiNb(P2.beta[a], 3)}</td><td>${ecoPCell(pP[a])}</td>
    <td>${a ? (L.me[a] > 0 ? "+" : "") + rhiNb(L.me[a], 1) + " points" : "sans objet"}</td></tr>`).join("");
  const rangs = noms.map((nm, a) => ({ a, nm, p: pL[a], me: L.me[a] })).slice(1)
    .sort((x, z) => (x.p == null ? 1 : x.p) - (z.p == null ? 1 : z.p));
  const rets = rangs.filter(r => r.p != null && r.p < .05);
  const nuls = rangs.filter(r => r.p != null && r.p >= .05);
  const memeSigne = noms.slice(1).every((_, i) => Math.sign(L.beta[i + 1]) === Math.sign(P2.beta[i + 1]));
  const G = CL ? CL.G : new Set(grp).size;
  const uDep = PN.dep.unite === "%" ? " %" : " " + PN.dep.unite;

  return `
    <div class="dd-test-note vo-mb">
      <strong>Événement modélisé.</strong> ${PN.dep.libelle} ${ECOS.sens === "sous" ? "en dessous de" : "au-dessus de"}
      ${rhiNb(ECOS.seuil, 1)}${uDep}, sur ${L.n} observations province-mois issues de ${G} provinces
      (${foncPl(PN.nProvExcl, "province écartée", "provinces écartées")} faute de six mois complets).
      Il se produit dans ${cidPct(L.taux, 1)} des cas. Les variables explicatives sont centrées sur la moyenne de
      chaque province : le modèle exploite leur variation dans le temps, pas les écarts de niveau entre provinces.
      ${CL ? ` Écarts-types groupés par province (sandwich, correction CR1, ${CL.G} groupes), valeurs p lues sur ${CL.df} degrés de liberté.${bascule.length
          ? ` Sans ce regroupement, ${bascule.length === 1 ? "une variable ressortirait" : bascule.length + " variables ressortiraient"} à tort comme significative${bascule.length > 1 ? "s" : ""} : ${bascule.join(", ")}.`
          : " Aucune conclusion ne change par rapport aux écarts-types non groupés."}`
        : " Regroupement par province impossible (moins de trois provinces) : les écarts-types supposent des observations indépendantes et sont probablement trop faibles."}</div>
    <table class="ec-tbl"><thead><tr><th>Variable</th><th>Logit β</th><th>Écart-type${CL ? " groupé" : ""}</th><th>p</th>
      <th>Probit β</th><th>p</th><th>Effet marginal moyen</th></tr></thead><tbody>${lignes}</tbody></table>
    <div class="ec-verdict vo-mt"><b>${cidPct(L.acc, 1)}</b><span>
      d'observations correctement classées (seuil de probabilité 0,5), pseudo-R² de McFadden ${rhiNb(L.r2, 3)} pour le logit et ${rhiNb(P2.r2, 3)}
      pour le probit. ${memeSigne ? "Les deux liens donnent le même signe pour toutes les variables."
        : "Les deux liens divergent sur le signe d'au moins une variable : résultat à ne pas retenir."}</span></div>
    <div class="dd-test-note">
      <strong>Lecture.</strong> ${rets.length
        ? `${rets.length === 1 ? "Une variable atteint le seuil de 5 %" : rets.length + " variables atteignent le seuil de 5 %"} : ${
          rets.map(r => `${r.nm.split(",")[0]} (${(r.me > 0 ? "+" : "") + rhiNb(r.me, 1)} points de probabilité par écart-type, ${ecoPTexte(r.p)})`).join(", ")}.`
        : "Aucune variable n'atteint le seuil de 5 %."}
      ${nuls.length ? ` Sans association détectable : ${nuls.map(r => r.nm.split(",")[0] + " (" + ecoPTexte(r.p) + ")").join(", ")}.` : ""}
      <br><br><strong>Limites.</strong> Le modèle mesure des associations, pas des effets : une variable significative peut
      refléter la capacité générale de la structure plutôt qu'agir sur l'événement. Il ne teste que les variables
      sélectionnées : une variable omise déplace les coefficients des autres.</div>`;
}

VIEWS["econometrie"] = () => {
  const crumbs = ["Simulation de scénarios", "Tests économétriques"];
  const et = `<div class="ph"><div class="ph-tag">Méthodes quantitatives · UPS-Santé</div>
    <div class="ph-title">Tests économétriques</div>`;
  const cat = cidCatalogue();
  if (!cat.length) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };

  const blocA = ecoBlocSerie(ecoSerie(ECOS.ind, ECOS.scope));
  const blocB = ecoBlocModele(ecoPanel(ECOS.dep, ECOS.cov, ECOS.seuil, ECOS.sens));

  const provOpts = `<option value="">National</option>` + PROVINCES.map(p =>
    `<option value="${p.id}" ${ECOS.scope === p.id ? "selected" : ""}>${p.name}</option>`).join("");
  const panA = `<div class="ec-cmd vo-cmd">
    <label class="vo-cmd-ind">Indicateur<select class="sc-sel" onchange="setEco('ind', this.value)">${ecoOptions(cat, ECOS.ind)}</select></label>
    <label>Niveau<select class="sc-sel" onchange="setEco('scope', this.value)">${provOpts}</select></label></div>`;
  /* Variables retenues en liste, ajout par une liste deroulante du catalogue. */
  const covSel = ECOS.cov.map(id => cat.find(c => c.id === id)).filter(Boolean);
  const covList = covSel.map(c =>
    `<button type="button" class="ec-cov on" aria-label="Retirer ${cidEsc(ecoLib(c))}" onclick="setEco('cov','${c.id}')">${ecoLib(c)} <span aria-hidden="true">×</span></button>`).join("")
    || `<span class="vo-sous">Aucune variable retenue.</span>`;
  const covAjout = ECOS.cov.length < 5
    ? `<label class="vo-cmd-ind vo-mt">Ajouter une variable explicative<select class="sc-sel" onchange="setEco('cov', this.value)">
        <option value="">Choisir dans le catalogue</option>${ecoOptions(cat.filter(c => !ECOS.cov.includes(c.id)), null, ECOS.dep)}</select></label>`
    : `<div class="vo-sous vo-mt">Cinq variables retenues, le maximum : retirez-en une pour en ajouter une autre.</div>`;
  const panB = `<div class="ec-cmd vo-cmd">
    <label class="vo-cmd-ind">Variable expliquée<select class="sc-sel" onchange="setEco('dep', this.value)">${ecoOptions(cat, ECOS.dep)}</select></label>
    <label>Sens<select class="sc-sel" onchange="setEco('sens', this.value)">
      <option value="sous" ${ECOS.sens === "sous" ? "selected" : ""}>En dessous du seuil</option>
      <option value="sur" ${ECOS.sens === "sur" ? "selected" : ""}>Au-dessus du seuil</option></select></label>
    <label class="vo-cmd-num">Seuil<input class="sc-sel" type="number" step="any" value="${ECOS.seuil}" onchange="setEco('seuil', this.value)"></label>
    </div>
    <div class="ec-covwrap"><div class="ec-covlbl">Variables explicatives · ${ECOS.cov.length} sur 5 au plus</div>
      <div class="ec-covlist vo-covlist" role="group" aria-label="Variables explicatives retenues">${covList}</div>${covAjout}</div>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Les ${cat.length} indicateurs du catalogue transversal peuvent alimenter une analyse de série
      ou un modèle binaire. Les calculs sont refaits à chaque changement ; les mois ND sont exclus et comptés.</div></div>
    <div class="content">
      ${card("Série chronologique", "Autocorrélation, racine unitaire et rupture structurelle", panA + blocA)}
      ${card("Modèle à variable binaire", "Logit et probit estimés sur les mêmes données, en panel province-mois", panB + blocB)}
      ${card("Aide à la lecture des sorties", "Portée et limites de chaque test",
        `<div class="dd-limites vo-lim">
          <div class="dd-lim"><div class="dd-lim-t">Autocorrélation</div>Ressemblance entre un mois et celui qui le
          précède de k mois. Une valeur forte à douze mois signale un cycle annuel. Une série autocorrélée apporte moins
          d'information indépendante que son nombre de relevés.</div>
          <div class="dd-lim"><div class="dd-lim-t">Racine unitaire</div>Une série non stationnaire n'a pas de niveau
          d'équilibre. Deux séries non stationnaires peuvent sembler liées sans l'être.</div>
          <div class="dd-lim"><div class="dd-lim-t">Rupture structurelle</div>Le test cherche la date où la tendance
          change le plus. Il en trouve toujours une : la valeur p est donc corrigée pour le nombre de dates essayées.</div>
          <div class="dd-lim"><div class="dd-lim-t">Logit et probit</div>Deux fonctions de lien pour le même problème.
          Un résultat qui ne tient que sur l'une des deux n'est pas retenu.</div>
          <div class="dd-lim"><div class="dd-lim-t">Effet marginal moyen</div>Variation moyenne de la probabilité de
          l'événement, en points, pour un écart-type de la variable explicative. C'est une association, pas un effet causal.</div>
          <div class="dd-lim"><div class="dd-lim-t">Centrage intra-province</div>Les explicatives sont exprimées en écart
          à la moyenne de leur province, ce qui retire leurs différences de niveau entre provinces.</div></div>`)}
    </div>` };
};

/* ==============================================================
   OUTILS · TESTS D'INFERENCE
   Chaque carte pose une question de decision, nomme le test et
   produit le verdict a partir du calcul.
============================================================== */
const INFS = { ind: "dsr:acc_qualifie", prov: "NDJ", cible: 80, rupture: null, comp: "LOO" };
function setInf(k, v) {
  if (k === "cible") { const x = parseFloat(v); if (Number.isFinite(x)) INFS.cible = x; }
  else INFS[k] = v === "" ? null : v;
  renderMain();
}
/* Releves non ND d'une province : periodes, valeurs, index de mois. */
function infSerie(C, id) {
  const s = C ? C.serie(id) : null, per = ecoReleves(s);
  return { per, y: per.map(p => Number(s[p])), t: per.map(ecoMoisIdx), s };
}
/* Pente de moindres carres sur l'index de mois reel. */
function infPente(t, v) {
  const k = v.length, mx = ecoMoy(t), my = ecoMoy(v);
  const den = t.reduce((a, x) => a + (x - mx) * (x - mx), 0) || 1;
  const b = t.reduce((a, x, i) => a + (x - mx) * (v[i] - my), 0) / den;
  const s2 = v.reduce((a, val, i) => a + Math.pow(val - (my + b * (t[i] - mx)), 2), 0) / Math.max(1, k - 2);
  return { b, se: Math.sqrt(s2 / den), k };
}

function infTestCible(A, cible) {
  const { n, m, sd, val, eu } = A;
  const se = sd / Math.sqrt(n), t = (m - cible) / se, p = infTP(t, n - 1);
  const tc = infT95(n - 1), ic = [m - tc * se, m + tc * se];
  const dessous = ic[1] < cible, dessus = ic[0] > cible;
  const r1 = ecoACF(A.y, 1), auto = Math.abs(r1) > 1.96 / Math.sqrt(n);
  if (A.pct && (m > 100 || m < 0)) return infR("vo-ind", "Hors bornes",
    `Moyenne ${val(m)} sur ${n} relevés : un taux moyen hors de 0 à 100 % met en cause le dénominateur.
     La comparaison à la cible de ${val(cible)} n'est pas interprétable tant qu'il n'est pas revu.`);
  return infR(dessous || dessus ? "vo-sig" : "vo-ind", dessous ? "Sous la cible" : dessus ? "Au-dessus" : "Indécis",
    `Moyenne ${val(m)} sur ${n} relevés, intervalle de confiance à 95 % de <strong>${val(ic[0])} à ${val(ic[1])}</strong>
     (t de Student, ${n - 1} degrés de liberté). Cible ${val(cible)}, écart ${rhiNb(m - cible, 1)}${eu}, ${ecoPTexte(p)}.
     ${dessous ? "L'intervalle est entièrement sous la cible : l'écart dépasse la variation mensuelle observée."
      : dessus ? "L'intervalle est entièrement au-dessus de la cible."
      : "L'intervalle contient la cible : les données ne permettent pas de situer le niveau par rapport à elle."}
     ${auto ? ` Les relevés successifs sont corrélés (r = ${rhiNb(r1, 2)} à un mois) : l'intervalle est probablement trop étroit.` : ""}`);
}
function infTestTendance(A, cible) {
  const { n, y, t, val, eu } = A;
  let Sk = 0; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) Sk += Math.sign(y[j] - y[i]);
  const egalites = {}; y.forEach(v => { egalites[v] = (egalites[v] || 0) + 1; });
  const corrEg = Object.values(egalites).reduce((a, g) => a + g * (g - 1) * (2 * g + 5), 0);
  const varS = (n * (n - 1) * (2 * n + 5) - corrEg) / 18;
  const z = varS > 0 ? (Sk > 0 ? (Sk - 1) / Math.sqrt(varS) : Sk < 0 ? (Sk + 1) / Math.sqrt(varS) : 0) : null;
  const p = ecoP(z);
  const pentes = [];
  for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) pentes.push((y[j] - y[i]) / (t[j] - t[i]));
  const sen = ecoMediane(pentes);
  const b0 = ecoMediane(y.map((v, i) => v - sen * (t[i] - t[0])));
  const niveau = b0 + sen * (t[n - 1] - t[0]);
  const sig = p != null && p < .05;
  let proj = "";
  if (sig && sen !== 0) {
    const mois = (cible - niveau) / sen;
    proj = mois > 0 ? ` Prolongée, la droite de Sen atteindrait la cible de ${val(cible)} dans environ ${foncPl(Math.ceil(mois), "mois", "mois")} ; projection sans valeur de prévision.`
      : ` La droite de Sen, à ${val(niveau)} au dernier mois, ${(cible - niveau) * sen < 0 ? "s'éloigne de" : "a déjà franchi"} la cible de ${val(cible)}.`;
  }
  return infR(sig ? "vo-sig" : "vo-ind", sig ? (sen > 0 ? "Hausse" : "Baisse") : "Aucune tendance",
    `Statistique z = ${rhiNb(z, 2)}, ${ecoPTexte(p)} (Mann-Kendall, correction des ex aequo et de continuité).
     Pente médiane de Sen <strong>${rhiNb(sen, 2)}${eu} par mois</strong>, soit ${rhiNb(sen * 12, 1)}${eu} par an.
     ${sig ? (sen > 0 ? "La hausse est statistiquement établie." : "La baisse est statistiquement établie.") + proj
      : "Les hausses et les baisses se compensent : une variation d'un mois sur l'autre n'est pas interprétable comme tendance."}
     Le test ne suppose ni normalité ni linéarité ; il suppose des relevés indépendants.`);
}
function infTestSignal(A) {
  const { n, y, t, per, m, val } = A;
  const mr = []; for (let i = 1; i < n; i++) if (t[i] === t[i - 1] + 1) mr.push(Math.abs(y[i] - y[i - 1]));
  if (mr.length < 5) return `<div class="dd-test-note">Moins de cinq paires de mois consécutifs : limites non calculables.</div>`;
  const sigma = ecoMoy(mr) / 1.128, lsc = m + 3 * sigma, lic = m - 3 * sigma;
  const hors = per.map((p, i) => ({ p, v: y[i] })).filter(o => o.v > lsc || o.v < lic);
  let run = 0, seq = false;
  for (let i = 0; i < n; i++) { run = i && (y[i] > m) === (y[i - 1] > m) ? run + 1 : 1; if (run >= 7) seq = true; }
  const dern = y[n - 1], dernHors = dern > lsc || dern < lic;
  return infR(dernHors ? "vo-sig" : "vo-ind", dernHors ? "Signal" : "Variation courante",
    `Dernier relevé ${val(dern)} en ${cidMois(per[n - 1])}. Limites naturelles (moyenne ± 3 sigma, sigma = amplitude mobile moyenne / 1,128,
     sur ${mr.length} paires de mois consécutifs) : <strong>${val(lic)} à ${val(lsc)}</strong>.
     ${dernHors ? "Le point sort des limites : la cause est à chercher."
      : "Le point est dans les limites : l'écart au mois précédent relève de la variation ordinaire."}
     ${hors.length ? ` Sur la période, ${hors.length} relevé${hors.length > 1 ? "s sortent" : " sort"} des limites : ${hors.slice(0, 4).map(o => cidMois(o.p)).join(", ")}${hors.length > 4 ? " et " + (hors.length - 4) + " autres" : ""}.` : " Aucun relevé hors limites sur la période."}
     ${seq ? " Au moins sept relevés consécutifs du même côté de la moyenne : déplacement probable du niveau." : ""}`);
}
function infTestComparaison(A, B, nomA, nomB) {
  const titre = "L'écart entre les deux provinces est-il réel ?";
  if (INFS.comp === INFS.prov) return infBloc(titre, "Test de Welch", `<div class="dd-test-note">Choisissez une province de comparaison différente.</div>`);
  const communs = A.per.filter(p => B.s && B.s[p] != null && Number.isFinite(Number(B.s[p])));
  if (communs.length < 8) return infBloc(titre, "Test de Welch",
    `<div class="dd-test-note">${nomA} et ${nomB} n'ont que ${communs.length} mois renseignés en commun pour cet indicateur ; huit au minimum.</div>`);
  const y1 = communs.map(p => Number(A.s[p])), y2 = communs.map(p => Number(B.s[p]));
  const n = communs.length, m1 = ecoMoy(y1), m2 = ecoMoy(y2);
  const v1 = Math.pow(ecoSd(y1), 2), v2 = Math.pow(ecoSd(y2), 2);
  const se = Math.sqrt(v1 / n + v2 / n), tW = se ? (m1 - m2) / se : null;
  const df = se ? Math.pow(v1 / n + v2 / n, 2) / (Math.pow(v1 / n, 2) / (n - 1) + Math.pow(v2 / n, 2) / (n - 1)) : null;
  const p = infTP(tW, df);
  const d = (v1 + v2) > 0 ? Math.abs(m1 - m2) / Math.sqrt((v1 + v2) / 2) : null;
  const sig = p != null && p < .05;
  return infBloc(titre, "Test de Welch, variances non supposées égales",
    infR(sig ? "vo-sig" : "vo-ind", sig ? "Écart réel" : "Non conclusif",
      `Sur ${n} mois communs (${cidMois(communs[0])} à ${cidMois(communs[n - 1])}) : ${nomA} ${A.val(m1)} contre ${nomB} ${A.val(m2)}, écart de
       <strong>${rhiNb(m1 - m2, 1)}${A.eu}</strong>. t = ${rhiNb(tW, 2)}, ${rhiNb(df, 1)} degrés de liberté, ${ecoPTexte(p)}, taille d'effet d de Cohen = ${rhiNb(d, 2)}.
       ${sig ? "L'écart dépasse la variation mensuelle des deux séries."
        : "L'écart tient dans la variation mensuelle des deux séries : un classement de ces deux provinces n'est pas fondé."}
       ${d != null && d < .2 ? " Taille d'effet faible : un écart significatif n'est pas forcément important." : ""}`));
}
function infTestDD(A, B, nomA, nomB) {
  const titre = "Une évolution propre à la province après une date ?";
  if (!INFS.rupture) return infBloc(titre, "Doubles différences contre province témoin",
    `<div class="dd-test-note">Choisissez une date d'intervention dans les paramètres. Le test compare l'évolution de
     ${nomA} avant et après cette date à celle de ${nomB}, prise comme témoin.</div>`);
  if (INFS.comp === INFS.prov) return infBloc(titre, "Doubles différences", `<div class="dd-test-note">Choisissez une province témoin différente.</div>`);
  if (B.y.length < 8) return infBloc(titre, "Doubles différences", `<div class="dd-test-note">La province témoin a moins de huit relevés.</div>`);
  const rows = [];
  A.per.forEach((p, i) => rows.push({ y: A.y[i], tr: 1, post: p >= INFS.rupture ? 1 : 0 }));
  B.per.forEach((p, i) => rows.push({ y: B.y[i], tr: 0, post: p >= INFS.rupture ? 1 : 0 }));
  const grp = (tr, post) => rows.filter(r => r.tr === tr && r.post === post).map(r => r.y);
  const ga = grp(1, 0), gb = grp(1, 1), gc = grp(0, 0), gd = grp(0, 1);
  if ([ga, gb, gc, gd].some(g => g.length < 3)) return infBloc(titre, "Doubles différences",
    `<div class="dd-test-note">Moins de trois relevés dans l'une des quatre cellules (${ga.length}, ${gb.length}, ${gc.length}, ${gd.length}). Déplacez la date.</div>`);
  const avant = S => { const i = S.per.map((p, k) => p < INFS.rupture ? k : -1).filter(k => k >= 0);
    return infPente(i.map(k => S.t[k]), i.map(k => S.y[k])); };
  const pT = avant(A), pC = avant(B);
  const sePar = Math.sqrt(pT.se * pT.se + pC.se * pC.se);
  const tPar = sePar ? (pT.b - pC.b) / sePar : null;
  const pPar = infTP(tPar, Math.max(1, pT.k + pC.k - 4));
  const paralleles = pPar == null || pPar >= .05;
  const O = ecoOLS(rows.map(r => [1, r.tr, r.post, r.tr * r.post]), rows.map(r => r.y));
  if (!O) return infBloc(titre, "Doubles différences", `<div class="dd-test-note">Régression non estimable sur ces données.</div>`);
  const did = O.beta[3], seD = O.se[3], pD = infTP(seD ? did / seD : null, O.n - O.k);
  const dTr = ecoMoy(gb) - ecoMoy(ga), dCo = ecoMoy(gd) - ecoMoy(gc);
  const sig = pD != null && pD < .05;
  return infBloc(titre, "Doubles différences contre province témoin",
    infR(!paralleles ? "vo-ind" : sig ? "vo-sig" : "vo-ind",
      !paralleles ? "Non valide" : (did > 0 ? "+" : "") + rhiNb(did, 1) + A.eu,
      `Après ${cidMois(INFS.rupture)}, ${nomA} évolue de ${rhiNb(dTr, 1)}${A.eu} (${ga.length} relevés avant, ${gb.length} après),
       ${nomB} de ${rhiNb(dCo, 1)}${A.eu} (${gc.length} avant, ${gd.length} après). Différence des évolutions :
       <strong>${rhiNb(did, 1)}${A.eu}</strong>, écart-type ${rhiNb(seD, 1)}, ${ecoPTexte(pD)}.
       ${sig ? "L'écart d'évolution dépasse ce que le hasard produit. Il n'est attribuable à l'intervention que si les deux provinces auraient suivi des trajectoires parallèles sans elle, et si aucun autre événement propre à la province n'est survenu à la même date."
        : "L'écart d'évolution n'est pas distinguable de zéro : ces données ne détectent pas d'effet, ce qui ne prouve pas son absence."}
       Les écarts-types supposent des relevés mensuels indépendants.
       <br><br><strong>Tendances parallèles, pré-test.</strong> Avant ${cidMois(INFS.rupture)}, ${nomA} évoluait de ${rhiNb(pT.b, 2)}${A.eu}
       par mois et ${nomB} de ${rhiNb(pC.b, 2)}${A.eu}. Écart de pente ${rhiNb(pT.b - pC.b, 2)}, t = ${rhiNb(tPar, 2)}, ${ecoPTexte(pPar)}.
       ${paralleles ? "Les deux trajectoires ne se distinguent pas avant la date : le témoin est acceptable sur ce critère."
         : "Les deux provinces divergeaient déjà avant la date : l'estimation mélange l'intervention et une divergence préexistante. Choisissez un autre témoin."}
       ${pT.k < 4 || pC.k < 4 ? " Le pré-test porte sur peu de mois, sa portée est limitée." : ""}`));
}
function infTestPuissance(A, cible) {
  const { n, sd, m, val, eu } = A;
  const mde = 2.8 * sd / Math.sqrt(n);
  const nPour = d => Math.ceil(Math.pow(2.8 * sd / d, 2));
  const ecart = Math.abs(cible - m);
  return infR(mde > ecart ? "vo-ind" : "vo-sig", rhiNb(mde, 1) + eu,
    `Avec ${n} relevés et un écart-type de ${rhiNb(sd, 1)}${eu}, le plus petit écart détectable à 80 % de puissance et 5 % de risque
     (approximation normale, 2,8 écarts-types de la moyenne) est de <strong>${rhiNb(mde, 1)}${eu}</strong>.
     Détecter ${rhiNb(mde / 2, 1)}${eu} exigerait ${nPour(mde / 2)} relevés, détecter ${rhiNb(mde * 2, 1)}${eu} en demanderait ${nPour(mde * 2)}.
     ${mde > ecart ? `L'écart actuel à la cible, ${rhiNb(ecart, 1)}${eu}, est plus petit que ce que la série permet de détecter : un test non significatif ne prouverait pas que la cible est tenue.`
      : "L'écart à la cible dépasse le seuil de détection : la série est assez informative pour cette question."}
     Une évaluation sous-dimensionnée a une forte probabilité de manquer un effet réel.`);
}
function infTestClassement(C, val, eu) {
  const titre = "Le classement des provinces est-il fiable ?";
  const pct = C.unite === "%";
  const tousP = [], horsB = [];
  PROVINCES.forEach(pv => {
    const S = infSerie(C, pv.id); if (S.y.length < 6) return;
    const mm = ecoMoy(S.y), ss = ecoSd(S.y);
    if (pct && (mm > 100 || mm < 0)) { horsB.push(pv.name + " : " + cidPct(mm, 1)); return; }
    if (!(ss > 0)) return;
    tousP.push({ nom: pv.name, m: mm, se: ss / Math.sqrt(S.y.length), n: S.y.length });
  });
  const noteHB = horsB.length ? `<br><br>${foncPl(horsB.length, "province écartée", "provinces écartées")} du classement, moyenne hors bornes (dénominateur à revoir) : ${horsB.join(" ; ")}.` : "";
  if (tousP.length < 5) return infBloc(titre, "Comparaisons multiples",
    `<div class="dd-test-note">Moins de cinq provinces ont au moins six relevés variables et une moyenne dans les bornes.${noteHB}</div>`);
  tousP.sort((a, b) => b.m - a.m);
  const mg = ecoMoy(tousP.map(x => x.m));
  const ps = tousP.map(x => infTP((x.m - mg) / x.se, x.n - 1));
  const bh = infBH(ps);
  const brut = ps.filter(p => p != null && p < .05).length;
  const corr = bh.filter(p => p != null && p < .05).length;
  const perdus = tousP.filter((_, i) => ps[i] != null && ps[i] < .05 && bh[i] >= .05).map(x => x.nom);
  const ecartPremier = x => { const s = Math.sqrt(tousP[0].se * tousP[0].se + x.se * x.se);
    return infTP(s ? (tousP[0].m - x.m) / s : null, Math.min(tousP[0].n, x.n) - 1); };
  const a0 = tousP[0], a1 = tousP[1], pD2 = ecartPremier(a1);
  const indist = tousP.slice(1).filter(x => { const p = ecartPremier(x); return p != null && p >= .05; }).length;
  return infBloc(titre, "Comparaisons multiples, correction de Benjamini-Hochberg",
    infR(brut || corr ? "vo-sig" : "vo-ind", `${corr} / ${tousP.length}`,
      `${foncPl(brut, "province se distingue", "provinces se distinguent")} de la moyenne non pondérée des moyennes provinciales
       (${val(mg)}) au seuil brut de 5 %. Après correction pour les ${tousP.length} comparaisons simultanées, il en reste
       <strong>${corr}</strong>. ${perdus.length ? `Ne résistent pas à la correction : ${perdus.slice(0, 5).join(", ")}${perdus.length > 5 ? " et " + (perdus.length - 5) + " autres" : ""}.`
        : brut ? "Toutes les provinces significatives le restent." : ""}
       <br><br>Avec ${tousP.length} tests au seuil de 5 %, environ ${rhiNb(tousP.length * 0.05, 1)} ressortiraient par hasard si aucune province ne différait réellement.
       <br><br><strong>Le premier rang.</strong> ${a0.nom} arrive en tête à ${val(a0.m)} devant ${a1.nom} à ${val(a1.m)}, ${ecoPTexte(pD2)}.
       ${pD2 != null && pD2 < .05 ? "L'écart entre les deux premiers est significatif."
         : `L'écart entre les deux premiers n'est pas distinguable du bruit ; ${foncPl(indist, "province ne se distingue", "provinces ne se distinguent")} pas de la première.`}
       ${noteHB}`));
}

function infR(cls, val, txt) { return `<div class="inf-r ${cls}"><b>${val}</b><span>${txt}</span></div>`; }
function infBloc(q, h, corps) { return `<div class="inf-q"><div class="inf-sq">${q}</div><div class="inf-h">${h}</div>${corps}</div>`; }

VIEWS["inference"] = () => {
  const crumbs = ["Simulation de scénarios", "Tests d'inférence"];
  const et = `<div class="ph"><div class="ph-tag">Méthodes quantitatives · UPS-Santé</div>
    <div class="ph-title">Tests d'inférence</div>`;
  const cat = cidCatalogue();
  if (!cat.length) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };

  const nomP = id => (PROVINCES.find(p => p.id === id) || {}).name || id;
  const C = cat.find(c => c.id === INFS.ind);
  const A = infSerie(C, INFS.prov);

  const optsP = k => PROVINCES.map(p => `<option value="${p.id}" ${INFS[k] === p.id ? "selected" : ""}>${p.name}</option>`).join("");
  const optsR = `<option value="">Aucune</option>` + A.per.slice(4, -4).map(p =>
    `<option value="${p}" ${INFS.rupture === p ? "selected" : ""}>${cidMois(p)}</option>`).join("");
  const cmd = `<div class="ec-cmd vo-cmd">
    <label class="vo-cmd-ind">Indicateur<select class="sc-sel" onchange="setInf('ind', this.value)">${ecoOptions(cat, INFS.ind)}</select></label>
    <label>Province<select class="sc-sel" onchange="setInf('prov', this.value)">${optsP("prov")}</select></label>
    <label class="vo-cmd-num">Cible<input class="sc-sel" type="number" step="any" value="${INFS.cible}" onchange="setInf('cible', this.value)"></label>
    <label>Province de comparaison<select class="sc-sel" onchange="setInf('comp', this.value)">${optsP("comp")}</select></label>
    <label>Date d'intervention<select class="sc-sel" onchange="setInf('rupture', this.value)">${optsR}</select></label>
  </div>`;

  const n = A.y.length;
  if (!C || n < 8) {
    const natSeul = C && !n && ecoReleves(C.serie(null)).length > 0;
    return { crumbs, html: et + `<div class="ph-sub">Sélectionnez un indicateur et une province disposant d'au moins huit relevés.</div></div>
      <div class="content">${card("Paramètres", "", cmd + `<div class="dd-test-note">${foncPl(n, "relevé", "relevés")}
        pour ${C ? C.libelle : "cet indicateur"} en ${nomP(INFS.prov)}. Huit au minimum.${natSeul
          ? " Cet indicateur n'est publié qu'au niveau national ; les tests de cette page portent sur une province. La vue des tests économétriques accepte le niveau national." : ""}</div>`)}</div>` };
  }

  const m = ecoMoy(A.y), sd = ecoSd(A.y);
  const val = x => ecoValeur(x, C.unite, 1), eu = ecoEcartUnite(C.unite);
  const nManq = A.t[n - 1] - A.t[0] + 1 - n;
  const nHB = C.unite === "%" ? A.y.filter(v => v > 100 || v < 0).length : 0;
  const entete = `${C.libelle} · ${nomP(INFS.prov)} · ${n} relevés de ${cidMois(A.per[0])} à ${cidMois(A.per[n - 1])}${nManq ? `, ${foncPl(nManq, "mois ND exclu", "mois ND exclus")}` : ""}.`
    + (nHB ? ` ${foncPl(nHB, "relevé hors bornes", "relevés hors bornes")} (hors de 0 à 100 %) conservé${nHB > 1 ? "s" : ""} : dénominateur à revoir.` : "");

  if (!(sd > 0)) {
    return { crumbs, html: et + `<div class="ph-sub">${entete}</div></div>
       <div class="content">${card("Paramètres", "Les tests se recalculent à chaque changement", cmd)}
       ${card("Aucun test applicable", "",
         `<div class="dd-test-note"><strong>La série est constante</strong> : ${val(m)} sur les ${n} relevés. Avec un écart-type nul,
          aucun test n'est calculable. Une suite de zéros peut traduire un événement absent ou un défaut de saisie :
          à vérifier auprès de la direction productrice.</div>`)}
       </div>` };
  }

  const Aa = { n, y: A.y, t: A.t, per: A.per, m, sd, val, eu, pct: C.unite === "%" };
  const B = infSerie(C, INFS.comp);
  B.s = C.serie(INFS.comp);
  const Ab = { per: A.per, s: A.s, val, eu };

  return { crumbs, html: et +
    `<div class="ph-sub">${entete} Source : ${C.src}.</div></div>
    <div class="content">
      ${card("Paramètres", "Les sept tests se recalculent à chaque changement", cmd)}
      <div class="inf-grid">
        ${card("Décider d'agir", "", infBloc("Le niveau est-il sous la cible ?", "Test de Student sur un échantillon", infTestCible(Aa, INFS.cible)))}
        ${card("Décider de maintenir ou d'infléchir", "", infBloc("La série a-t-elle une tendance ?", "Test de tendance de Mann-Kendall et pente de Sen", infTestTendance(Aa, INFS.cible)))}
        ${card("Décider de chercher une cause", "", infBloc("Le dernier mois est-il un signal ?", "Carte de contrôle à limites naturelles", infTestSignal(Aa)))}
        ${card("Décider de comparer deux territoires", "", infTestComparaison(Ab, B, nomP(INFS.prov), nomP(INFS.comp)))}
      </div>
      ${card("Décider si une intervention a marché", "", infTestDD(Aa, B, nomP(INFS.prov), nomP(INFS.comp)))}
      ${card("Décider si la question est mesurable", "", infBloc("Quel écart ces données permettraient-elles de voir ?", "Puissance et taille d'effet détectable", infTestPuissance(Aa, INFS.cible)))}
      ${card("Décider de classer les provinces", "", infTestClassement(C, val, eu))}
    </div>` };
};
