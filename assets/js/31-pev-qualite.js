"use strict";
/* ==============================================================
   PEV · QUALITE ET COMPLETUDE
   Le CID accompagne les directions sur la qualite de leurs
   donnees. Cette vue expose ce qui manque, ce qui detonne, et a
   qui l'adresser. Aucune valeur n'est corrigee.
============================================================== */
let PEVPROV = null;
cidJSON("pev_mensuel_prov.json")
  .then(j => { PEVPROV = j; if (state.sub === "dpsis-pev-qual") renderMain(); }).catch(() => {});
let PEVQ = null;
cidJSON("pev_qualite.json")
  .then(j => { PEVQ = j; if (state.sub === "dpsis-pev-qual") renderMain(); }).catch(() => {});

VIEWS["dpsis-pev-qual"] = () => {
  const crumbs = ["Système d'Information", "Qualité des séries PEV"];
  const et = `<div class="ph"><div class="ph-tag">Accompagnement des directions · CID</div>
    <div class="ph-title">Qualité des séries PEV</div>`;
  if (!PEVQ || !PEVPROV) return { crumbs, html: et + `<div class="ph-sub">Contrôle en cours de chargement.</div></div>` };

  const Q = PEVQ, PPv = PEVPROV;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const PER = (() => { const a = []; for (let y = 2023; y <= 2026; y++) for (let m = 1; m <= 12; m++) {
    const p = `${y}-${String(m).padStart(2, "0")}`; if (p <= "2026-06") a.push(p); } return a; })();

  const den = Q.par_type.sup110 + Q.par_type.sup150;
  const sai = (Q.par_type.saut || 0) + (Q.par_type.negatif || 0);
  const rup = Q.par_type.rupture || 0;

  const RAGN = { g: "green", y: "yellow", o: "orange", r: "red", "": "na" };
  const kk = (l, v, u, d, c) => kpi(l, v, u, d, "", "flat", RAGN[c] || "na");
  const tete =
    kk("Complétude des séries", "99,1", " %", `${nb(Q.total)} observations contrôlées sur 42 mois`, "g") +
    kk("Observations signalées", d1(Q.part), " %", `${nb(Q.anomalies.length)} écarts relevés, aucun corrigé`, Q.part > 20 ? "r" : Q.part > 10 ? "y" : "g") +
    kk("Non disponibles documentés", Q.nd.length, " prov.", "Rota 3 avant son déploiement, ND légitime", "g") +
    kk("Directions concernées", "3", "", "DPSIS et INSEED, DLMVSE, DGPML", "y");

  /* ---------- matrice de complétude, provinces x mois ---------- */
  const provs = Object.keys(PPv.provinces).sort();
  const NOMP = id => (PROVINCES.find(x => x.id === id) || {}).name || id;
  const anParProv = Q.par_id || {};
  const cell = (v, an) => v == null ? "#E4E6E9" : an ? (v > 150 ? "#A02233" : "#DCC084") : "#8FBF9F";
  const lignes = provs.map(pr => {
    const s = PPv.provinces[pr].couv.Penta3 || {};
    const anSet = new Set(Q.anomalies.filter(a => a.id === pr && a.i === "Penta3").map(a => a.p));
    const tds = PER.map(p => {
      const v = s[p];
      const c = cell(v, anSet.has(p));
      const t = v == null ? "non disponible" : `${d1(v)}%${anSet.has(p) ? " · signalé" : ""}`;
      return `<td style="background:${c}" title="${NOMP(pr)} · ${p} · ${t}"></td>`;
    }).join("");
    return `<tr><td class="l">${NOMP(pr)}</td>${tds}<td class="an">${anParProv[pr] || 0}</td></tr>`;
  }).join("");
  const entete = PER.map(p => p.slice(5) === "01"
    ? `<th style="color:#1F3864">${p.slice(0, 4)}</th>` : `<th></th>`).join("");
  const matrice = `<div style="overflow-x:auto"><table class="qc-hm">
    <thead><tr><th class="l">Province</th>${entete}<th class="an" style="font-size:9px">Signalés</th></tr></thead>
    <tbody>${lignes}</tbody></table></div>
    <div class="pd-leg"><span><i style="background:#8FBF9F"></i>Renseigné et cohérent</span>
      <span><i style="background:#DCC084"></i>Renseigné, au-dessus de 110%</span>
      <span><i style="background:#A02233"></i>Renseigné, au-dessus de 150%</span>
      <span><i style="background:#E4E6E9"></i>Non disponible</span>
      <span>Couverture Penta 3, ${PER.length} mois</span></div>`;

  /* ---------- routage par direction ---------- */
  const topProv = Object.entries(Q.par_prov).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).join(", ");
  const directions = `<div class="qc-dir">
    <div class="qc-d a"><div class="qc-d-h"><span class="qc-d-t">DPSIS et INSEED</span><span class="qc-d-n">${nb(den)}</span></div>
      <div class="qc-d-c">Couvertures au-dessus de 110%, dont ${nb(Q.par_type.sup150)} au-dessus de 150%. L'écart tient
      aux projections de population, non à une sur-vaccination : le numérateur est plausible, le dénominateur ne l'est pas.
      Concentré sur ${topProv}.</div>
      </div>
    <div class="qc-d b"><div class="qc-d-h"><span class="qc-d-t">DLMVSE</span><span class="qc-d-n">${nb(sai)}</span></div>
      <div class="qc-d-c">Ruptures de série d'un mois sur l'autre et ${Q.par_type.negatif || 0} soldes négatifs.
      Une variation de plus de 150% en un mois relève le plus souvent d'une saisie décalée ou d'un rattrapage
      imputé au mauvais mois, non d'une variation d'activité.</div>
      </div>
    <div class="qc-d c"><div class="qc-d-h"><span class="qc-d-t">DGPML</span><span class="qc-d-n">${nb(rup)}</span></div>
      <div class="qc-d-c">Aucune rupture détectable dans cet export. Les colonnes de rupture au niveau centre de
      santé sont à zéro sur les 42 mois, les 23 provinces et les sept antigènes : l'indicateur n'est pas saisi,
      il n'est pas nul.</div>
      </div>
  </div>`;

  /* ---------- ND documentes ---------- */
  const ndTable = `<table class="qc-tbl"><thead><tr><th>Province</th><th>Indicateur</th><th>Premier relevé</th>
    <th>Mois en ND</th><th>Lecture</th></tr></thead><tbody>${
    Q.nd.slice().sort((a, b) => b.manque - a.manque).slice(0, 8).map(x =>
      `<tr><td><b>${x.pr}</b></td><td>${x.i}</td><td>${x.depuis}</td><td>${x.manque}</td>
       <td>Antigène non déployé avant cette date. Le ND est la valeur juste, aucune rétropolation n'est appliquée.</td></tr>`).join("")}
    </tbody></table>`;

  /* ---------- echantillon d'anomalies ---------- */
  const ordre = { sup150: 0, negatif: 1, saut: 2, sup110: 3, rupture: 4 };
  const lib = { sup150: "Au-dessus de 150%", sup110: "Au-dessus de 110%", saut: "Rupture de série",
                negatif: "Solde négatif", rupture: "Rupture de stock" };
  const ech = Q.anomalies.slice().sort((a, b) => (ordre[a.t] - ordre[b.t]) || (b.v - a.v)).slice(0, 12);
  const anTable = `<table class="qc-tbl"><thead><tr><th>Type</th><th>Province</th><th>Indicateur</th>
    <th>Période</th><th>Valeur</th><th>Lecture</th></tr></thead><tbody>${
    ech.map(a => `<tr><td><span class="qc-tag ${a.t}">${lib[a.t] || a.t}</span></td><td><b>${a.pr}</b></td>
      <td>${a.i}</td><td>${a.p}</td><td>${d1(a.v)}${a.t.startsWith("sup") ? "%" : ""}</td><td>${a.d}</td></tr>`).join("")}
    </tbody></table>
    `;

  return { crumbs, html: et +
    `<div class="ph-sub">Contrôle systématique des séries PEV sur 42 mois et 23 provinces. Le CID ne corrige pas les
      données des directions : il rend l'écart visible, le qualifie et l'adresse.</div></div>
    <div class="content">
      <div class="kpi-grid">${tete}</div>
      ${card("Complétude et cohérence, province par mois", "Chaque case est un relevé mensuel de couverture Penta 3", matrice)}
      ${card("Écarts par direction productrice", "Répartition des écarts par direction productrice, avec la proposition d'accompagnement", directions)}
      ${card("Non disponibles documentés", "Absences légitimes, à distinguer des trous de saisie", ndTable)}
      ${card("Écarts les plus marqués", "Relevés tels qu'ils figurent dans les systèmes sources", anTable)}
    </div>` };
};
