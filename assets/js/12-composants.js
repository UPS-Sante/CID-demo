"use strict";
/* Composants partages : carte d'indicateur (kpi), carte de contenu (card),
   barres horizontales, courbes annuelles. */

/* Statut d'une carte a partir de sa valeur et de la cible affichee */
function kpiStatut(val, cible, inverse) {
  const v = typeof val === "number" ? val : parseFloat(val);
  return Number.isNaN(v) ? "na" : rag(v, cible, inverse);
}

/* Nombre signe : "+" devant un positif, signe moins typographique devant
   un negatif, rien devant zero. ND pour une valeur absente. */
function cidNbSigne(x, dec = 0) {
  const t = cidNb(x, dec);
  if (t === "ND") return t;
  if (!/[1-9]/.test(t)) return t.replace(/^-/, "");
  return t.replace(/^-/, "\u2212").replace(/^(?=\d)/, "+");
}

/* Ecart signe en points de pourcentage, accorde : "pt" en deca de 2. */
function cidPts(d, dec = 1) {
  if (d == null || !Number.isFinite(Number(d))) return "ND";
  return cidNbSigne(d, dec) + "\u00a0pt" + (Math.abs(Number(d)) >= 2 ? "s" : "");
}

/* Nombre avec le signe moins typographique pour un negatif (cidNb rend le
   trait d'union). */
function cidNbTypo(x, dec = 0) { return cidNb(x, dec).replace(/^-(?=\d)/, "\u2212"); }

/* Carte d'indicateur. Valeur absente : ND, sans tendance ni couleur. Un taux
   superieur a 100 % porte la mention "hors bornes" et ne s'affiche jamais
   en vert. */
function kpi(label, val, unit, target, trend, dir, ragClass, inverse = false, spark = "") {
  const nd = val == null || val === "ND" || String(val).includes("NaN");
  if (nd) { val = "ND"; unit = ""; trend = ""; dir = "flat"; ragClass = "na"; }
  /* la valeur arrive en nombre ou deja formatee (virgule, espace fine) */
  const brut = typeof val === "string" ? val.replace(/[\s\u202f\u00a0]/g, "").replace("\u2212", "-").replace(",", ".") : val;
  const num = typeof brut === "number" ? brut : (/^-?\d+(\.\d+)?$/.test(brut) ? Number(brut) : null);
  const horsBornes = num != null && /%/.test(unit || "") && num > 100;
  if (horsBornes && ragClass === "green") ragClass = "na";
  if (typeof val === "number") val = fmt(val);
  const ndTitre = val === "ND" ? ' title="Donnée non disponible pour la période sélectionnée"' : '';
  const trendCls = dir === "up" ? "up" : dir === "down" ? "down" : "flat";
  return `
    <div class="kpi ${ragClass}"${ndTitre}>
      <div class="kpi-head">
        <div class="kpi-label">${label}</div>
        ${spark ? `<div class="kpi-spark">${spark}</div>` : ""}
      </div>
      <div class="kpi-val-row">
        <div class="kpi-value${val === "ND" ? " nd" : ""}">${val}</div>
        <div class="kpi-unit">${unit}</div>
        ${horsBornes ? '<span class="hors-bornes" title="Taux supérieur à 100 % : dénominateur à revoir">hors bornes</span>' : ""}
      </div>
      <div class="kpi-meta">
        <div class="kpi-target">${target}</div>
        <div class="kpi-trend ${trendCls} ${inverse ? 'inverse' : ''}">${trend}</div>
      </div>
    </div>
  `;
}

/* Pied de carte : seules restent les phrases de source, de cible, de mention
   de simulation et d'aide de manipulation. Le commentaire redige que les
   vues placent encore en pied est ecarte ici (a retirer des vues). */
function piedFactuel(pied) {
  if (!pied) return "";
  const texte = String(pied);
  if (/<a |<button|onclick=/.test(texte)) return texte;
  return texte.split(/(?<=\.)\s+(?=[A-ZÀ-Ý0-9])/)
    .filter(p => /^(?:<[^>]+>|\s)*(?:Sources?\s*:|Cible\s*:|Jeu simulé|Valeurs simulées|Cliquer|Choisir)/.test(p))
    .map(p => p.split(/ · (?=(?:Les|Le|La|L'|Un|Une|Des|Ce|Ces|Aucun|Aucune)\b)/)[0])
    .join(" ");
}
function card(title, subtitle, body, footer) {
  footer = piedFactuel(footer);
  return `
    <div class="card">
      <div class="card-hdr">
        <div>
          <div class="card-title" role="heading" aria-level="2">${title}</div>
          ${subtitle ? `<div class="card-sub">${subtitle}</div>` : ""}
        </div>
      </div>
      <div class="card-body">${body}</div>
      ${footer ? `<div class="card-foot">${footer}</div>` : ''}
    </div>
  `;
}


/* Barres horizontales. b.val absent : ND, barre vide. Sur une echelle de
   100 (taux), une valeur superieure a 100 porte la mention "hors bornes" et
   perd sa couleur de statut. */
function renderBars(bars) {
  return `<div class="bar-list">
    ${bars.map(b => {
      const max = b.max || 100;
      const manque = !Number.isFinite(b.val);
      const horsBornes = !manque && !b.showVal && max === 100 && b.val > 100;
      const pct = manque ? 0 : Math.max(0, Math.min(100, (b.val / max) * 100));
      const targetPct = b.target ? Math.min(100, (b.target / max) * 100) : null;
      const ragCls = horsBornes ? "na" : (b.rag || "navy");
      const dec = Number.isInteger(b.val) ? 0 : 1;
      const texte = manque ? "ND" : (b.showVal || cidPct(b.val, dec, max === 100 ? undefined : { sansBorne: true }));
      return `
        <div class="bar-row">
          <div class="bar-label">${b.label}</div>
          <div class="bar-track" aria-hidden="true">
            <div class="bar-fill ${ragCls}" style="width:${pct}%;"></div>
            ${targetPct ? `<div class="bar-target" style="left:${targetPct}%;"></div>` : ''}
          </div>
          <div class="bar-val ${ragCls}">${texte}</div>
        </div>
      `;
    }).join("")}
  </div>`;
}

/* Echelle a graduations rondes (1, 2 ou 5 x 10^n) couvrant [vmin, vmax].
   Une serie positive part de zero quand l'ecart le justifie. Rend min,
   max, ticks (valeurs) et dec (decimales a afficher). */
function cidGraduations(vmin, vmax, nVise = 4) {
  if (!Number.isFinite(vmin) || !Number.isFinite(vmax)) return { min: 0, max: 1, ticks: [0, 1], dec: 0 };
  if (vmin === vmax) { const d = Math.abs(vmin) || 1; vmin -= d * 0.1; vmax += d * 0.1; }
  if (vmin >= 0 && vmin < (vmax - vmin)) vmin = 0;
  const brut = (vmax - vmin) / nVise;
  const e = Math.pow(10, Math.floor(Math.log10(brut)));
  const pas = [1, 2, 5, 10].map(k => k * e).find(x => x >= brut) || 10 * e;
  const min = Math.floor(vmin / pas) * pas, max = Math.ceil(vmax / pas) * pas;
  const ticks = [];
  for (let v = min; v <= max + pas / 2; v += pas) ticks.push(Math.round(v / pas) * pas);
  const dec = pas >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(pas)));
  return { min, max: max > min ? max : min + pas, ticks, dec };
}

/* Courbes sur douze mois (ou opts.labels). Points absents : ND, ni traces
   ni relies. Le tableau des valeurs suit la figure, replie par defaut ;
   s.couvertJusqua (indice du dernier mois releve) laisse vides, et non en
   ND, les mois posterieurs au releve.
   opts.w : largeur de dessin pour une carte pleine largeur (la figure
   suit alors la largeur du conteneur, voir .chart-svg-large). */
function renderLineChart(series, opts = {}) {
  const w = opts.w || 480, h = 200, p = { t:18, r:16, b:30, l:44 };
  /* "dash" accepte comme synonyme de "dashed" */
  series = series.map(s => ({ ...s, style: s.style === "dash" ? "dashed" : s.style, pts: s.data.map((v, i) => ({ v, i })).filter(pt => Number.isFinite(pt.v)) }));
  const allData = series.flatMap(s => s.pts.map(pt => pt.v));
  if (!allData.length) return '<div class="soc-nd">ND : aucune valeur pour cette série.</div>';
  const ech = cidGraduations(Math.min(...allData), Math.max(...allData));
  const decVal = allData.every(Number.isInteger) ? 0 : 1;
  const yMin = ech.min, yRange = ech.max - ech.min;
  const innerW = w - p.l - p.r;
  const innerH = h - p.t - p.b;
  const nPts = Math.max(...series.map(s => s.data.length));
  const xStep = nPts > 1 ? innerW / (nPts - 1) : 0;
  const xDe = i => p.l + (nPts > 1 ? i * xStep : innerW / 2);
  const yDe = v => p.t + innerH - ((v - yMin) / yRange) * innerH;

  const months = opts.labels || ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Août","Sep","Oct","Nov","Déc"];
  const lines = series.map(s => ({
    path: s.pts.map((pt, k) => `${k === 0 ? 'M' : 'L'} ${xDe(pt.i).toFixed(1)} ${yDe(pt.v).toFixed(1)}`).join(" "),
    dots: s.style === 'dashed' ? '' : s.pts.map(pt =>
      `<circle cx="${xDe(pt.i).toFixed(1)}" cy="${yDe(pt.v).toFixed(1)}" r="2.5" fill="${s.color}" stroke="${PAL.surface}" stroke-width="1"/>`).join(""),
    name: s.name, color: s.color,
    style: s.style || 'solid',
    opacity: s.opacity || 1
  }));

  /* le SVG est borne a 200 px de haut : le corps 11 du dessin s'affiche
     a 11 px au plus */
  const grid = ech.ticks.map(v => {
    const y = yDe(v);
    return `<line x1="${p.l}" y1="${y.toFixed(1)}" x2="${w-p.r}" y2="${y.toFixed(1)}" stroke="${PAL.traitLeger}" stroke-width="0.5"/>`
      + `<text class="num-tab" x="${p.l-6}" y="${(y+4).toFixed(1)}" font-size="11" fill="${PAL.discret}" text-anchor="end">${cidNb(v, ech.dec)}</text>`;
  });
  const xLabels = months.map((m, i) => {
    if (i % 2 !== 0 && i !== months.length - 1) return '';
    return `<text x="${xDe(i).toFixed(1)}" y="${h-8}" font-size="11" fill="${PAL.discret}" text-anchor="middle">${m}</text>`;
  }).join("");
  const titre = "Courbes : " + series.map(s => s.name).join(", ");

  return `
    <svg class="chart-svg${opts.w ? " chart-svg-large" : ""}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${cidEsc(titre)}">
      ${grid.join("")}
      ${xLabels}
      ${lines.map(l => `
        <path d="${l.path}" stroke="${l.color}" stroke-width="${l.style === 'dashed' ? 1.5 : 2.2}" fill="none"
          stroke-linecap="round" stroke-linejoin="round" opacity="${l.opacity}"
          ${l.style === 'dashed' ? 'stroke-dasharray="4 3"' : ''}/>
      `).join("")}
      ${lines.map(l => l.dots).join("")}
    </svg>
    <div class="chart-legend">
      ${lines.map(l => `
        <div class="cl-item">
          <span class="cl-mark ${l.style === 'dashed' ? 'soc-cl-tirets' : ''}" style="${l.style === 'dashed' ? 'border-color' : 'background'}:${l.color};opacity:${l.opacity}"></span>${l.name}
        </div>
      `).join("")}
    </div>
    <div class="chart-values-wrap cache">
      <button type="button" class="chart-values-toggle" aria-expanded="false" onclick="const w=this.parentElement;w.classList.toggle('cache');this.setAttribute('aria-expanded',String(!w.classList.contains('cache')))">Afficher ou masquer les valeurs</button>
      <div class="chart-values-defile"><table class="chart-values">
        <tr><th scope="col"><span class="soc-masque">Série</span></th>${months.map(m => `<th scope="col">${m}</th>`).join("")}</tr>
        ${series.map(s => `<tr><th scope="row">${s.name}</th>${s.data.map((v, i) => `<td>${s.couvertJusqua != null && i > s.couvertJusqua ? "" : v == null || !Number.isFinite(v) ? "ND" : cidNb(v, decVal)}</td>`).join("")}</tr>`).join("")}
      </table></div>
      ${series.some(s => s.couvertJusqua != null && s.couvertJusqua < s.data.length - 1) ? '<p class="map-legend-note">Cases vides : mois postérieurs au dernier relevé.</p>' : ""}
    </div>
  `;
}

/* Series annuelles (annee selectionnee en trait plein, deux annees
   precedentes en tirets) a partir de la base reelle. Sans ligne nationale,
   la valeur est la moyenne non ponderee des provinces renseignees, et la
   legende le dit. */
function yoySeriesData(metric, scope = "national") {
  const annee = state.periodYear;
  let moyenne = false;
  const serieAnnee = (a) => Array.from({ length: 12 }, (_, i) => {
    const periode = `${a}-${String(i + 1).padStart(2, "0")}`;
    if (state.provinceFilter) return valeurPeriodeExplicite(metric, state.provinceFilter, periode);
    if (scope === "pda") {
      const vals = PDA_PROVINCES.map(p => valeurPeriodeExplicite(metric, p, periode)).filter(v => v != null);
      if (vals.length) moyenne = true;
      return vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length * 10) / 10 : null;
    }
    const info = valeurNatPeriodeInfo(metric, periode);
    if (info.methode === "moyenne") moyenne = true;
    return info.val;
  });
  const nom = a => `Année ${a}`;
  const series = [{ name: nom(annee), data: serieAnnee(annee), color: PAL.accent, style: "solid", opacity: 1 }];
  [[annee - 1, PAL.discret], [annee - 2, PAL.accentClair]].forEach(([a, c]) => {
    const d = serieAnnee(a);
    if (d.some(v => v != null)) series.push({ name: nom(a), data: d, color: c, style: "dashed", opacity: 0.9 });
  });
  if (moyenne) series.forEach(s => { s.name += " (moyenne non pondérée des provinces)"; });
  return series;
}
