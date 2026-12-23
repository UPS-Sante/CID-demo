"use strict";
/* ==============================================================
   COMPONENT HELPERS
============================================================== */
/* Statut d'une carte a partir de sa valeur et de la cible affichee */
function kpiStatut(val, cible, inverse) {
  const v = typeof val === "number" ? val : parseFloat(val);
  return Number.isNaN(v) ? "na" : rag(v, cible, inverse);
}
function kpi(label, val, unit, target, trend, dir, ragClass, inverse = false, spark = "") {
  if (val == null || String(val).includes("NaN")) { val = "ND"; trend = "—"; dir = "flat"; ragClass = "na"; }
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
        <div class="kpi-value">${val}</div>
        <div class="kpi-unit">${unit}</div>
      </div>
      <div class="kpi-meta">
        <div class="kpi-target">${target}</div>
        <div class="kpi-trend ${trendCls} ${inverse ? 'inverse' : ''}">${trend}</div>
      </div>
    </div>
  `;
}

/* Pied de carte : seules restent la source, la cible, la mention de simulation
   et l'aide de manipulation. Le commentaire redige n'est plus affiche. */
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
          <div class="card-title">${title}</div>
          <div class="card-sub">${subtitle || ''}</div>
        </div>
      </div>
      <div class="card-body">${body}</div>
      ${footer ? `<div class="card-foot">${footer}</div>` : ''}
    </div>
  `;
}

function aiBox(title, text, meta) {
  // Desactive : les analyses automatiques reviendront lorsqu'un moteur
  // d'analyse alimente par les donnees reelles sera en place.
  return '';
}

function alert(rag, icon, title, desc, meta) {
  // Desactive : le fil d'alertes sera branche sur un flux reel.
  return '';
}

function renderBars(bars) {
  return `<div class="bar-list">
    ${bars.map(b => {
      const max = b.max || 100;
      const manque = !Number.isFinite(b.val);
      const pct = manque ? 0 : Math.min(100, (b.val / max) * 100);
      const targetPct = b.target ? Math.min(100, (b.target / max) * 100) : null;
      const ragCls = b.rag || "navy";
      return `
        <div class="bar-row">
          <div class="bar-label">${b.label}</div>
          <div class="bar-track">
            <div class="bar-fill ${ragCls}" data-w="${pct}" style="width:0%;"></div>
            ${targetPct ? `<div class="bar-target" style="left:${targetPct}%;"></div>` : ''}
          </div>
          <div class="bar-val ${ragCls}">${manque ? "ND" : (b.showVal || b.val + '%')}</div>
        </div>
      `;
    }).join("")}
  </div>`;
}

function renderLineChart(series, opts = {}) {
  const w = 480, h = 200, p = { t:18, r:16, b:28, l:34 };
  series = series.map(s => ({ ...s, pts: s.data.map((v, i) => ({ v, i })).filter(p => Number.isFinite(p.v)) }));
  const allData = series.flatMap(s => s.pts.map(p => p.v));
  if (!allData.length) return '<div style="padding:24px;color:#94A3B8;text-align:center;">ND</div>';
  const min = Math.min(...allData);
  const max = Math.max(...allData);
  const range = max - min || 1;
  const padding = range * 0.1;
  const yMin = Math.max(0, min - padding);
  const yMax = max + padding;
  const yRange = yMax - yMin;
  const innerW = w - p.l - p.r;
  const innerH = h - p.t - p.b;
  const xStep = innerW / (series[0].data.length - 1);

  const months = opts.labels || ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
  const lines = series.map((s, idx) => {
    const path = s.pts.map((pt, k) => {
      const x = p.l + pt.i * xStep;
      const y = p.t + innerH - ((pt.v - yMin) / yRange) * innerH;
      return `${k === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ");

    // Area fill (only for solid lines)
    const areaPath = (s.style !== 'dashed' && s.pts.length) ? path + ` L ${p.l + s.pts[s.pts.length-1].i * xStep} ${p.t + innerH} L ${p.l + s.pts[0].i * xStep} ${p.t + innerH} Z` : '';

    const dots = s.style === 'dashed' ? '' : s.pts.map((pt) => {
      const x = p.l + pt.i * xStep;
      const y = p.t + innerH - ((pt.v - yMin) / yRange) * innerH;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" fill="${s.color}" stroke="white" stroke-width="1"/>`;
    }).join("");
    return {
      path, areaPath, dots,
      name: s.name, color: s.color,
      style: s.style || 'solid',
      opacity: s.opacity || 1
    };
  });

  const yTicks = 4;
  const grid = [];
  for (let i = 0; i <= yTicks; i++) {
    const v = yMin + (yRange * i / yTicks);
    const y = p.t + innerH - (innerH * i / yTicks);
    grid.push(`<line x1="${p.l}" y1="${y.toFixed(1)}" x2="${w-p.r}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-width="0.5" stroke-dasharray="2 3"/>`);
    grid.push(`<text x="${p.l-6}" y="${(y+3).toFixed(1)}" font-size="9" fill="#989A9D" text-anchor="end" font-family="JetBrains Mono">${Math.round(v)}</text>`);
  }

  const xLabels = months.map((m, i) => {
    if (i % 2 !== 0 && i !== months.length - 1) return '';
    const x = p.l + i * xStep;
    return `<text x="${x.toFixed(1)}" y="${h-6}" font-size="9" fill="#989A9D" text-anchor="middle">${m}</text>`;
  }).join("");

  // Areas (rendered first, behind lines)
  const areas = lines.filter(l => l.style !== 'dashed').map((l, idx) =>
    `<path d="${l.areaPath}" fill="${l.color}" opacity="${l.style === 'dashed' ? 0.04 : 0.08}"/>`
  ).join("");

  return `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
      ${grid.join("")}
      ${xLabels}
      ${areas}
      ${lines.map(l => `
        <path d="${l.path}"
          stroke="${l.color}"
          stroke-width="${l.style === 'dashed' ? 1.5 : 2.2}"
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity="${l.opacity}"
          ${l.style === 'dashed' ? 'stroke-dasharray="4 3"' : ''}
        />
      `).join("")}
      ${lines.map(l => l.dots).join("")}
    </svg>
    <div class="chart-legend">
      ${lines.map(l => `
        <div class="cl-item">
          <span class="cl-mark" style="background:${l.color}; ${l.style === 'dashed' ? 'border:1px dashed '+l.color+'; background:transparent; height:0;' : ''}; opacity:${l.opacity}"></span>${l.name}
        </div>
      `).join("")}
    </div>
    <div class="chart-values-wrap">
      <button class="chart-values-toggle" onclick="this.parentElement.classList.toggle('cache')">Afficher / masquer les valeurs</button>
      <table class="chart-values">
        <tr><th></th>${months.map(m => `<td><strong>${m}</strong></td>`).join("")}</tr>
        ${series.map(s => `<tr><th>${s.name}</th>${s.data.map(v => `<td>${v == null || !Number.isFinite(v) ? "—" : v}</td>`).join("")}</tr>`).join("")}
      </table>
    </div>
  `;
}

// Helper to build YoY chart series (current year solid + N-1 dashed)
function yoySeriesData(metric, scope = "national") {
  const annee = state.periodYear;
  const serieAnnee = (a) => Array.from({ length: 12 }, (_, i) => {
    const periode = `${a}-${String(i + 1).padStart(2, "0")}`;
    if (state.provinceFilter) return valeurPeriodeExplicite(metric, state.provinceFilter, periode);
    if (scope === "pda") {
      const vals = PDA_PROVINCES.map(p => valeurPeriodeExplicite(metric, p, periode)).filter(v => v != null);
      return vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length * 10) / 10 : null;
    }
    return valeurNatPeriode(metric, periode);
  });
  const series = [{ name: `Année ${annee}`, data: serieAnnee(annee), color: "#1F3864", style: "solid", opacity: 1 }];
  [[annee - 1, "#989A9D"], [annee - 2, "#C6C8CB"]].forEach(([a, c]) => {
    const d = serieAnnee(a);
    if (d.some(v => v != null)) series.push({ name: `Année ${a}`, data: d, color: c, style: "dashed", opacity: 0.9 });
  });
  return series;
}
