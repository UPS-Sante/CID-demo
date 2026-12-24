"use strict";
/* ==============================================================
   SURCOUCHE DE DEMONSTRATION : vues sans source branchee.
   Toutes les valeurs viennent de demoValue() (simulees). Aucune
   cible ni aucun statut n'est affiche : rien ne les source.
   Ces definitions remplacent celles de 10-vues-base.js (vacc-cold,
   vacc-coord) et de 25-dsr-cadre.js (dsr-com, prog-tb), chargees avant.
============================================================== */
(function () {
  const N_MOIS = 24;
  const MENTION = "Valeur simulée";

  /* Valeur simulee formatee : une decimale quand le profil en porte une. */
  function fmtDemo(v) {
    if (v == null) return "ND";
    return cidNb(v, Number.isInteger(v) ? 0 : 1);
  }
  function moisDemo(offset) {
    const p = String(state.periodValue || "");
    return /^\d{4}-\d{2}$/.test(p) ? cidMoisC(drMoisPrecedent(p, offset)) : "";
  }

  /* Barres mensuelles sur vingt-quatre mois, couleur unique (pas de statut). */
  function dbar(metric) {
    const offs = [];
    for (let o = N_MOIS - 1; o >= 0; o--) offs.push(o);
    const v = offs.map(o => demoValue(metric, null, o));
    const presents = v.filter(x => x != null);
    if (!presents.length) return '<p class="pev-vide">ND : aucune valeur simulée pour cet indicateur.</p>';
    const mx = Math.max(...presents, 1) * 1.2;
    const W = 620, H = 130, PL = 34, PB = 20, iw = W - PL - 8, ih = H - PB - 8, bw = iw / v.length;
    let g = "";
    for (let i = 0; i < 4; i++) {
      const y = 8 + ih - ih * i / 3;
      g += `<line x1="${PL}" y1="${y}" x2="${W - 8}" y2="${y}" stroke="${PAL.traitLeger}"/>`
        + `<text x="${PL - 6}" y="${y + 4}" text-anchor="end" font-size="9" fill="${PAL.discret}">${cidNb(mx * i / 3)}</text>`;
    }
    v.forEach((x, i) => {
      if (x == null) return;
      const h = ih * x / mx;
      g += `<rect x="${(PL + i * bw + bw * .2).toFixed(1)}" y="${(8 + ih - h).toFixed(1)}" width="${(bw * .6).toFixed(1)}" height="${h.toFixed(1)}" fill="${PAL.accentMoyen}"><title>${moisDemo(offs[i])} : ${fmtDemo(x)} (simulé)</title></rect>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="pev-svg" role="img" aria-label="Série simulée sur ${N_MOIS} mois">${g}</svg>`;
  }
  function dtable(cols, lignes) {
    return `<table class="tbl-s"><thead><tr>${cols.map((c, i) => `<th${i ? ' class="pev-num"' : ""}>${c}</th>`).join("")}</tr></thead>
      <tbody>${lignes.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="pev-num"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  const valD = (m, p) => fmtDemo(demoValue(m, p));
  const kpiD = (label, m) => kpi(label, valD(m), "%", MENTION, "", "flat", "na");
  const tableProv = (cols, metriques) => dtable(["Province"].concat(cols),
    PROVINCES.map(p => [p.name].concat(metriques.map(m => valD(m, p.id)))));

  function vue(crumbs, tag, titre, sub, kpis, corps) {
    return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div>
      <div class="ph-title">${titre}</div><div class="ph-sub">${sub}</div>
      <div class="ph-fenetre">Données simulées, en attente du branchement de la source. Aucune décision ne se prend sur cet écran.</div></div>
      <div class="content"><div class="kpi-grid">${kpis}</div>${corps}</div>` };
  }

  VIEWS["vacc-coord"] = () => vue(["Vaccination · PEV", "Coordination"], "Coordination · PEV",
    "Instances de coordination et engagements des partenaires",
    "Tenue des réunions, suivi des recommandations et décaissement des engagements.",
    kpiD("Réunions tenues", "coord-reunions") + kpiD("Recommandations closes", "coord-recomm") +
    kpiD("Engagements décaissés", "coord-decaiss") + kpiD("Partenaires actifs", "coord-partenaires"),
    card("Suivi des recommandations", "Part des recommandations closes dans les délais, vingt-quatre mois, valeurs simulées",
         dbar("coord-recomm")) +
    card("Décaissement des engagements", "Taux de décaissement mensuel, valeurs simulées", dbar("coord-decaiss")));

  VIEWS["prog-tb"] = () => vue(["Programmes verticaux", "PNLT · Tuberculose"], "PNLT · Tuberculose",
    "Détection, traitement et co-infection",
    "Notification des cas, succès thérapeutique et dépistage du VIH chez les patients tuberculeux.",
    kpiD("Taux de détection", "tb-detection") + kpiD("Succès thérapeutique", "tb-succes") +
    kpiD("Perdus de vue", "tb-perdus") + kpiD("Dépistage VIH des cas TB", "tb-vih"),
    card("Succès thérapeutique sur vingt-quatre mois", "Cohortes mensuelles de patients sous traitement, valeurs simulées",
         dbar("tb-succes")) +
    card("Détection par province", "Dernier mois, valeurs simulées",
         tableProv(["Détection (%)", "Succès (%)", "Perdus de vue (%)"], ["tb-detection", "tb-succes", "tb-perdus"])));

  VIEWS["dpml-perim"] = () => vue(["Logistique · Intrants", "Péremption"], "DGPML · Gestion des péremptions",
    "Produits périmés et proches de péremption",
    "Valeur des pertes, part du stock à moins de six mois de péremption et rotation des lots.",
    kpiD("Taux de péremption", "perim-taux") + kpiD("Stock à moins de 6 mois", "perim-6mois") +
    kpiD("Lots tracés", "perim-traces") + kpiD("Rotation FEFO respectée", "perim-fefo"),
    card("Taux de péremption sur vingt-quatre mois", "Part de la valeur du stock perdue par péremption, valeurs simulées",
         dbar("perim-taux")) +
    card("Situation par province", "Dernier mois, valeurs simulées",
         tableProv(["Péremption (%)", "Moins de 6 mois (%)", "FEFO (%)"], ["perim-taux", "perim-6mois", "perim-fefo"])));

  VIEWS["dsr-com"] = () => vue(["Santé Reproductive", "Santé communautaire"], "Santé communautaire · DSR",
    "Activité des agents de santé communautaire",
    "Couverture en agents, visites à domicile et références vers les formations sanitaires.",
    kpiD("Villages couverts", "com-villages") + kpiD("ASC actifs", "com-asc") +
    kpiD("Références abouties", "com-ref") + kpiD("Rapports transmis", "com-rapports"),
    card("Couverture communautaire sur vingt-quatre mois", "Part des villages disposant d'un ASC actif, valeurs simulées",
         dbar("com-villages")) +
    card("Activité par province", "Dernier mois, valeurs simulées",
         tableProv(["Villages couverts (%)", "ASC actifs (%)", "Références abouties (%)"], ["com-villages", "com-asc", "com-ref"])));
})();
