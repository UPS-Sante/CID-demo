"use strict";
/* ==============================================================
   SURCOUCHE DEMONSTRATION · vues sans source branchee
   Ces vues attendent leur export dans l'environnement de
   production. En demonstration elles sont peuplees par la couche
   demoValue afin que le parcours complet soit navigable.
============================================================== */
(function () {
  const MOIS24 = (() => { const a = []; for (let i = 23; i >= 0; i--) a.push(i); return a; })();

  function dserie(metric, n) {
    return MOIS24.slice(-n).map(o => demoValue(metric, null, o));
  }
  /* mini graphique en barres, palette du tableau de bord */
  function dbar(metric, n, seuil, inverse) {
    const v = dserie(metric, n), mx = Math.max(...v.filter(x => x != null), 1) * 1.2;
    const W = 620, H = 130, PL = 34, PB = 20, iw = W - PL - 8, ih = H - PB - 8, bw = iw / v.length;
    const col = x => x == null ? "#C6C8CB"
      : (inverse ? (x <= seuil ? "#2E6B3F" : x <= seuil * 1.6 ? "#B4913C" : "#A02233")
                 : (x >= seuil ? "#2E6B3F" : x >= seuil * 0.75 ? "#B4913C" : "#A02233"));
    let g = "";
    for (let i = 0; i < 4; i++) { const y = 8 + ih - ih * i / 3;
      g += `<line x1="${PL}" y1="${y}" x2="${W - 8}" y2="${y}" stroke="#DEE0E3"/>` +
           `<text x="${PL - 6}" y="${y + 4}" text-anchor="end" font-size="9" fill="#6E7073">${Math.round(mx * i / 3)}</text>`; }
    v.forEach((x, i) => { if (x == null) return;
      const h = ih * x / mx;
      g += `<rect x="${(PL + i * bw + bw * .2).toFixed(1)}" y="${(8 + ih - h).toFixed(1)}" width="${(bw * .6).toFixed(1)}" height="${h.toFixed(1)}" fill="${col(x)}" rx="1"><title>${x}</title></rect>`; });
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg>`;
  }
  function dtable(cols, lignes) {
    return `<table class="tbl-s"><thead><tr>${cols.map(c => `<th>${c}</th>`).join("")}</tr></thead>
      <tbody>${lignes.map(r => `<tr>${r.map((c, i) => `<td${i ? ' style="text-align:right"' : ''}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  const prov = () => (typeof PROVINCES !== "undefined" ? PROVINCES.slice(0, 10) : []);
  const val = (m, p) => { const v = demoValue(m, p); return v == null ? "ND" : v; };

  function vue(crumbs, tag, titre, sub, kpis, corps) {
    return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div>
      <div class="ph-title">${titre}</div><div class="ph-sub">${sub}</div>
      <div class="ph-fenetre">Valeurs simulées, en attente du branchement de la source. Aucune décision ne se prend sur cet écran.</div></div>
      <div class="content"><div class="kpi-grid">${kpis}</div>${corps}</div>` };
  }

  VIEWS["vacc-cold"] = () => vue(["Vaccination · PEV", "Chaîne du froid"], "Chaîne du froid · DLMVSE",
    "Fonctionnalité de la chaîne du froid",
    "Équipements fonctionnels, ruptures de température et capacité de stockage des dépôts.",
    kpi("Équipements fonctionnels", val("cdf-fonctionnels"), "%", "Cible : 90%", "", "flat", kpiStatut(val("cdf-fonctionnels"), 90, false)) +
    kpi("Dépôts sans excursion", val("cdf-excursion"), "%", "Cible : 95%", "", "flat", kpiStatut(val("cdf-excursion"), 95, false)) +
    kpi("Capacité de stockage utilisée", val("cdf-capacite"), "%", "Seuil d'alerte : 85%", "", "flat", kpiStatut(val("cdf-capacite"), 85, true), true) +
    kpi("Équipements sous maintenance", val("cdf-maintenance"), "%", "Cible : < 10%", "", "flat", kpiStatut(val("cdf-maintenance"), 10, true), true),
    card("Équipements fonctionnels sur vingt-quatre mois", "Part des réfrigérateurs et congélateurs en état de marche",
         dbar("cdf-fonctionnels", 24, 90)) +
    card("Situation par province", "Dernier relevé mensuel",
         dtable(["Province", "Fonctionnels %", "Excursions", "Capacité %"],
           prov().map(p => [p.name, val("cdf-fonctionnels", p.id), val("cdf-excursion", p.id), val("cdf-capacite", p.id)]))));

  VIEWS["vacc-coord"] = () => vue(["Vaccination · PEV", "Coordination"], "Coordination · PEV",
    "Instances de coordination et engagements des partenaires",
    "Tenue des réunions, suivi des recommandations et décaissement des engagements.",
    kpi("Réunions tenues", val("coord-reunions"), "%", "Cible : 100%", "", "flat", kpiStatut(val("coord-reunions"), 100, false)) +
    kpi("Recommandations closes", val("coord-recomm"), "%", "Cible : 80%", "", "flat", kpiStatut(val("coord-recomm"), 80, false)) +
    kpi("Engagements décaissés", val("coord-decaiss"), "%", "Cible : 90%", "", "flat", kpiStatut(val("coord-decaiss"), 90, false)) +
    kpi("Partenaires actifs", val("coord-partenaires"), "%", "Sur les instances suivies", "", "flat", "na"),
    card("Suivi des recommandations", "Part des recommandations closes dans les délais, vingt-quatre mois",
         dbar("coord-recomm", 24, 80)) +
    card("Décaissement des engagements", "Taux de décaissement mensuel", dbar("coord-decaiss", 24, 90)));

  VIEWS["prog-tb"] = () => vue(["Programmes verticaux", "PNLT · Tuberculose"], "PNLT · Tuberculose",
    "Détection, traitement et co-infection",
    "Notification des cas, succès thérapeutique et dépistage du VIH chez les patients tuberculeux.",
    kpi("Taux de détection", val("tb-detection"), "%", "Cible : 75%", "", "flat", kpiStatut(val("tb-detection"), 75, false)) +
    kpi("Succès thérapeutique", val("tb-succes"), "%", "Cible : 90%", "", "flat", kpiStatut(val("tb-succes"), 90, false)) +
    kpi("Perdus de vue", val("tb-perdus"), "%", "Cible : < 5%", "", "flat", kpiStatut(val("tb-perdus"), 5, true), true) +
    kpi("Dépistage VIH des cas TB", val("tb-vih"), "%", "Cible : 95%", "", "flat", kpiStatut(val("tb-vih"), 95, false)),
    card("Succès thérapeutique sur vingt-quatre mois", "Cohortes mensuelles de patients sous traitement",
         dbar("tb-succes", 24, 90)) +
    card("Détection par province", "Dernier relevé mensuel",
         dtable(["Province", "Détection %", "Succès %", "Perdus de vue %"],
           prov().map(p => [p.name, val("tb-detection", p.id), val("tb-succes", p.id), val("tb-perdus", p.id)]))));

  VIEWS["dpml-perim"] = () => vue(["Logistique · Intrants", "Péremption"], "DGPML · Gestion des péremptions",
    "Produits périmés et proches de péremption",
    "Valeur des pertes, part du stock à moins de six mois de péremption et rotation des lots.",
    kpi("Taux de péremption", val("perim-taux"), "%", "Cible : < 2%", "", "flat", kpiStatut(val("perim-taux"), 2, true), true) +
    kpi("Stock à moins de 6 mois", val("perim-6mois"), "%", "Seuil de vigilance : 15%", "", "flat", kpiStatut(val("perim-6mois"), 15, true), true) +
    kpi("Lots tracés", val("perim-traces"), "%", "Cible : 100%", "", "flat", kpiStatut(val("perim-traces"), 100, false)) +
    kpi("Rotation FEFO respectée", val("perim-fefo"), "%", "Cible : 95%", "", "flat", kpiStatut(val("perim-fefo"), 95, false)),
    card("Taux de péremption sur vingt-quatre mois", "Part de la valeur du stock perdue par péremption",
         dbar("perim-taux", 24, 2, true)) +
    card("Situation par province", "Dernier relevé mensuel",
         dtable(["Province", "Péremption %", "Moins de 6 mois %", "FEFO %"],
           prov().map(p => [p.name, val("perim-taux", p.id), val("perim-6mois", p.id), val("perim-fefo", p.id)]))));

  VIEWS["dsr-com"] = () => vue(["Santé Reproductive", "Santé communautaire"], "Santé communautaire · DSR",
    "Activité des agents de santé communautaire",
    "Couverture en agents, visites à domicile et références vers les formations sanitaires.",
    kpi("Villages couverts", val("com-villages"), "%", "Cible : 80%", "", "flat", kpiStatut(val("com-villages"), 80, false)) +
    kpi("ASC actifs", val("com-asc"), "%", "Sur les ASC formés", "", "flat", "na") +
    kpi("Références abouties", val("com-ref"), "%", "Cible : 70%", "", "flat", kpiStatut(val("com-ref"), 70, false)) +
    kpi("Rapports transmis", val("com-rapports"), "%", "Cible : 95%", "", "flat", kpiStatut(val("com-rapports"), 95, false)),
    card("Couverture communautaire sur vingt-quatre mois", "Part des villages disposant d'un ASC actif",
         dbar("com-villages", 24, 80)) +
    card("Activité par province", "Dernier relevé mensuel",
         dtable(["Province", "Villages couverts %", "ASC actifs %", "Références %"],
           prov().map(p => [p.name, val("com-villages", p.id), val("com-asc", p.id), val("com-ref", p.id)]))));

  if (typeof renderMain === "function") try { renderMain(); } catch (e) {}
})();
