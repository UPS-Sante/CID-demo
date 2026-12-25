"use strict";
/* ==============================================================
   DPSIS : completude et promptitude du rapportage RMA
   Valeurs de la source (DHIS2, agregees a partir des rapports recus
   et attendus) ; les comptes du releve servent au controle du
   denominateur.
============================================================== */
/* Legende d'une carte coloree par cidStatut, seuils lus dans seuils_rag.json. */
function tvLegendeStatut(cle) {
  const s = cidSeuilsDe(cle);
  const c = cidCible(cle);
  const it = s ? [["green", "≥ " + cidNb(s.vert)], ["yellow", "≥ " + cidNb(s.jaune)], ["orange", "≥ " + cidNb(s.orange)], ["red", "< " + cidNb(s.orange)]]
    : [["green", "≥ " + cidNb(c)], ["yellow", "≥ " + cidNb(c * SEUILS.normal.jaune)], ["orange", "≥ " + cidNb(c * SEUILS.normal.orange)], ["red", "en deçà"]];
  return '<div class="fn-lg">' + it.map(x => '<span><i style="background:' + cidCouleur(x[0]) + '"></i>' + cidLibStatut(x[0]) + " " + x[1] + "</span>").join("")
    + '<span><i style="background:' + cidCouleur("hb") + '"></i>plus de 100 % : hors bornes, dénominateur à revoir</span>'
    + '<span><i style="background:' + cidCouleur("na") + '"></i>ND : donnée absente</span></div>';
}

VIEWS["dpsis-comp"] = () => {
  const crumbs = ["Système d'Information", "Complétude & promptitude"];
  const et = `<div class="ph"><div class="ph-tag">Rapportage de routine · DPSIS</div><div class="ph-title">Complétude et promptitude du rapportage</div>`;
  if (!DPSISQ) return { crumbs, html: et + `<div class="ph-sub">Données DPSIS en cours de chargement.</div></div>` };
  const derP = DPSISQ.meta.derniere_periode_couverte;
  const per = cidPerCourante();
  const hors = state.periodMode !== "month" || per < "2020-01" || per > derP;
  const perAff = hors ? derP : per;
  const V = DPSISQ.valeurs[perAff] || {};
  const nat = V["National"] || {};
  const lireN = (sys, ch) => nat[sys] && nat[sys][ch] != null ? nat[sys][ch] : null;

  /* Comptes nationaux : ligne nationale du releve, sinon somme des provinces (signalee). */
  const vols = DPSISQ.volumes[perAff] || {};
  const somme = cle => {
    if (vols["National"] && vols["National"][cle] != null) return { v: vols["National"][cle], somme: false };
    let s = 0, vu = false;
    Object.keys(PROV_CANON).forEach(id => { const u = vols[PROV_CANON[id]]; if (u && u[cle] != null) { s += u[cle]; vu = true; } });
    return { v: vu ? s : null, somme: vu };
  };
  const csA = somme("cs_attendus"), csS = somme("cs_saisis"), hA = somme("hdhp_attendus"), hS = somme("hdhp_saisis");
  const ratio = (n, d) => n.v != null && d.v ? n.v / d.v * 100 : null;
  const compCS = ratio(csS, csA), compH = ratio(hS, hA);
  const compGlobComptes = csS.v != null && hS.v != null && csA.v && hA.v ? (csS.v + hS.v) / (csA.v + hA.v) * 100 : null;

  /* indice du dernier mois releve dans l'annee (mois suivants : a venir) */
  const finReleve = annee => { const [a, m] = String(derP).split("-").map(Number); return a === annee ? m - 1 : null; };
  const serieNat = (ch, annee) => {
    const s = {};
    Object.keys(DPSISQ.valeurs).forEach(p => {
      const u = DPSISQ.valeurs[p]["National"];
      if (u && u.rma_global && u.rma_global[ch] != null) s[p] = u.rma_global[ch];
    });
    return cidAnnee(s, annee);
  };

  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const u = V[PROV_CANON[id]];
    valProv[id] = u && u.rma_global && u.rma_global.comp != null ? u.rma_global.comp : null;
  });
  const pires = Object.keys(valProv).filter(id => valProv[id] != null).sort((a, b) => valProv[a] - valProv[b]).slice(0, 8);
  const vertComp = cidCible("compRMA");

  const lgnSys = [["rma_cs", "Centres de santé"], ["rma_hdhp", "Hôpitaux de district et provinciaux"], ["rma_hn", "Hôpitaux nationaux"], ["ids", "Surveillance IDS"], ["vih", "Sites VIH"]].map(([sys, lib]) => {
    const c = lireN(sys, "comp"), p = lireN(sys, "promp");
    const sysDef = DPSISQ.systemes.find(s => s.code === sys) || {};
    const prov = Object.keys(PROV_CANON).map(id => { const u = V[PROV_CANON[id]]; return u && u[sys] ? u[sys].comp : null; }).filter(v => v != null);
    const sous = prov.filter(v => CID_NIV_DE_STATUT[cidStatut("compRMA", v)]).length;
    const st = cidStatut("compRMA", c);
    /* perimetre de la source affiche seulement s'il ajoute un mot au libelle */
    const mots = t => String(t || "").toLowerCase().split(/[^a-zà-ÿ]+/).filter(m => m.length > 2);
    const ajoute = sysDef.perimetre && mots(sysDef.perimetre).some(m => mots(lib).indexOf(m) < 0);
    const peri = ajoute ? `<div class="cid-sous-lib">${cidEsc(sysDef.perimetre)}</div>` : "";
    return `<tr><td class="l">${lib}${peri}</td>
      <td class="num">${cidPct(c, 1)}</td>
      <td class="num">${cidPct(p, 1)}</td>
      <td class="num">${prov.length ? sous + " sur " + prov.length : "ND"}</td>
      <td><span class="pill ${cidClasse(st)}">${st === "na" ? "ND" : cidLibStatut(st)}</span></td></tr>`;
  }).join("");

  const ctrl = [
    ["Centres de santé", lireN("rma_cs", "comp"), compCS, csS.v, csA.v],
    ["Hôpitaux de district et provinciaux", lireN("rma_hdhp", "comp"), compH, hS.v, hA.v],
    ["RMA global", lireN("rma_global", "comp"), compGlobComptes, csS.v != null && hS.v != null ? csS.v + hS.v : null, csA.v != null && hA.v != null ? csA.v + hA.v : null]
  ].map(([l, src, cpt, n, d]) => `<tr><td class="l">${l}</td><td class="num">${cidNb(n)}</td><td class="num">${cidNb(d)}</td>
      <td class="num">${cidPct(cpt, 1)}</td><td class="num">${cidPct(src, 1)}</td>
      <td class="num">${src != null && cpt != null ? (Math.abs(src - cpt) < 0.05 ? "moins de 0,1\u00a0pt" : cidPts(src - cpt)) : "ND"}</td></tr>`).join("");
  const ecartGlob = lireN("rma_global", "comp") != null && compGlobComptes != null ? Math.abs(lireN("rma_global", "comp") - compGlobComptes) : null;

  const anomP = (DPSISQ.anomalies || []).filter(a => a.periode === perAff);
  const reserves = (DPSISQ.anomalies || []).filter(a => !a.periode && !a.systeme);
  const cs = DPSISQ.carte_sanitaire || {};
  /* Ligne nationale du releve ; a defaut, somme des seules provinces. */
  const carteCS = cle => {
    if (cs["National"] && cs["National"][cle] != null) return cs["National"][cle];
    const v = Object.keys(cs).filter(k => k !== "National").map(k => cs[k][cle]).filter(x => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) : null;
  };

  return { crumbs, html: et + `<div class="ph-sub">${hors ? `Aucun relevé pour ${periodLabel()} : affichage du dernier mois couvert, ${cidMois(derP)}.` : `Relevé de ${cidMois(perAff)}, série disponible de ${cidMois(DPSISQ.meta.debut)} à ${cidMois(derP)}.`}</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Complétude RMA globale", lireN("rma_global", "comp") == null ? null : cidNb(lireN("rma_global", "comp"), 1), "%", "Seuil vert " + cidPctTexte(vertComp, 0) + " · " + cidMois(perAff), "", "flat", cidClasse(cidStatut("compRMA", lireN("rma_global", "comp"))))}
        ${kpi("Promptitude RMA globale", lireN("rma_global", "promp") == null ? null : cidNb(lireN("rma_global", "promp"), 1), "%", "Cible " + cidPctTexte(cidCible("prompRMA"), 0) + " (à valider) · " + cidMois(perAff), "", "flat", cidClasse(cidStatut("prompRMA", lireN("rma_global", "promp"))))}
        ${kpi("Rapports CS saisis", csS.v == null ? null : cidNb(csS.v), "", csA.v == null ? "Attendus ND" : "sur " + cidNb(csA.v) + " attendus, soit " + cidPctTexte(compCS, 1) + (csS.somme ? " (somme des provinces)" : ""), "", "flat", cidClasse(cidStatut("compRMA", compCS)))}
        ${kpi("Rapports HD et HP saisis", hS.v == null ? null : cidNb(hS.v), "", hA.v == null ? "Attendus ND" : "sur " + cidNb(hA.v) + " attendus, soit " + cidPctTexte(compH, 1) + (hS.somme ? " (somme des provinces)" : ""), "", "flat", cidClasse(cidStatut("compRMA", compH)))}
      </div>
      <div class="grid-2">
        ${card("Complétude RMA · 2026 et 2025", "Série nationale mensuelle, seuil vert " + cidPctTexte(vertComp, 0), renderLineChart([
          { name: "2026", data: serieNat("comp", 2026), color: PAL.serie1, style: "solid", couvertJusqua: finReleve(2026) },
          { name: "2025", data: serieNat("comp", 2025), color: PAL.serie3, style: "dashed" },
        ]), "Source : " + cidSourceLisible(DPSISQ.meta.source))}
        ${card("Promptitude RMA · 2026 et 2025", "Série nationale mensuelle, cible " + cidPctTexte(cidCible("prompRMA"), 0), renderLineChart([
          { name: "2026", data: serieNat("promp", 2026), color: PAL.serie1, style: "solid", couvertJusqua: finReleve(2026) },
          { name: "2025", data: serieNat("promp", 2025), color: PAL.serie3, style: "dashed" },
        ]), "Source : " + cidSourceLisible(DPSISQ.meta.source))}
      </div>
      <div class="g-2-1">
        ${card("Complétude RMA par province · " + cidMois(perAff), "Couleurs selon les seuils de complétude (bouton Seuils)",
          cidCarte(valProv, { couleur: v => cidCouleur(cidStatut("compRMA", v)), format: v => cidPctTexte(v, 1) }) + tvLegendeStatut("compRMA"), "")}
        ${card("Complétudes les plus basses", "Huit provinces · " + cidMois(perAff), renderBars(pires.map(id => ({
          label: cidProvNom(id), val: valProv[id], target: vertComp, rag: cidClasse(cidStatut("compRMA", valProv[id])), showVal: cidPctTexte(valProv[id], 1)
        }))), "")}
      </div>
      ${card("Rapportage par périmètre · " + cidMois(perAff), "Valeurs nationales de la source et provinces sous le seuil vert de " + cidPctTexte(vertComp, 0), `
        <table class="dt"><thead><tr><th>Périmètre</th><th class="tv-num">Complétude</th><th class="tv-num">Promptitude</th><th class="tv-num">Provinces sous le seuil (sur celles renseignées)</th><th>État</th></tr></thead>
        <tbody>${lgnSys}</tbody></table>`, "")}
      ${card("Contrôle du dénominateur · " + cidMois(perAff), "Complétude recalculée sur les rapports saisis et attendus du relevé, comparée à la valeur de la source", `
        <table class="dt"><thead><tr><th>Périmètre</th><th class="tv-num">Saisis</th><th class="tv-num">Attendus</th><th class="tv-num">Sur les comptes</th><th class="tv-num">Valeur source</th><th class="tv-num">Écart</th></tr></thead>
        <tbody>${ctrl}</tbody></table>
        ${ecartGlob != null && ecartGlob >= 0.05 ? `<p class="cid-res-note">Le RMA global de la source ne se retrouve pas sur les comptes des centres de santé et des hôpitaux de district et provinciaux : il porte un autre dénominateur (hôpitaux nationaux inclus ou référentiel différent). Les deux séries ne se moyennent pas.</p>` : ""}`, "")}
      ${reserves.length ? card("Réserves sur le relevé", "Signalées par la chaîne de traitement, valables pour toute la série",
        `<ul class="tv-liste">${reserves.map(a => `<li>${cidEsc(a.detail)}</li>`).join("")}</ul>`, "") : ""}
      ${anomP.length ? card("Signalements qualité · " + cidMois(perAff), anomP.length + " signalement" + (anomP.length > 1 ? "s" : "") + ", valeurs affichées sans correction",
        `<ul class="tv-liste">` + anomP.slice(0, 8).map(a => `<li><strong>${cidEsc(a.unite ? cidNomProvince(a.unite) : "ND")}</strong> · ${cidEsc(((DPSISQ.systemes.find(x => x.code === a.systeme) || {}).libelle) || a.systeme || "")}${a.valeur != null ? " : " + cidNbTypo(a.valeur, 1) : ""}, ${cidEsc(a.detail)}</li>`).join("") + `</ul>`
        + (anomP.length > 8 ? `<p class="cid-res-note">Et ${anomP.length - 8} autres, visibles dans la vue Qualité des données.</p>` : ""), "") : ""}
      ${card("Carte sanitaire de référence", "Dénominateurs du relevé DPSIS, ligne nationale", `
        <div class="cid-strip">
          <div class="cid-strip-item"><div class="cid-strip-val">${cidNb(carteCS("districts"))}</div><div class="cid-strip-lib">districts</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidNb(carteCS("hopitaux_district"))}</div><div class="cid-strip-lib">hôpitaux de district</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidNb(carteCS("hopitaux_provinciaux"))}</div><div class="cid-strip-lib">hôpitaux provinciaux</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidNb(carteCS("hopitaux_nationaux"))}</div><div class="cid-strip-lib">hôpitaux nationaux</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidNb(carteCS("centres_sante_pev"))}</div><div class="cid-strip-lib">centres de santé PEV</div></div>
          <button type="button" class="cid-btn-csv" onclick="selectSub('dpsis','dpsis-carte')">Ouvrir le répertoire</button>
        </div>`, "")}
    </div>` };
};

/* ==============================================================
   DPSIS : qualite des donnees, centre des signalements
============================================================== */
/* Libelles des types de signalement et des codes lus dans les fichiers ;
   un code inconnu est rendu lisible (tirets bas en espaces). */
const CID_TYPES_SIGNALEMENT = {
  completude_hors_bornes: "Complétude hors bornes", promptitude_hors_bornes: "Promptitude hors bornes",
  promptitude_non_mesuree: "Promptitude non mesurée", promptitude_superieure_completude: "Promptitude supérieure à la complétude",
  saisis_superieurs_attendus: "Rapports saisis supérieurs aux attendus", systeme_non_renseigne: "Système non renseigné",
  denominateurs_constants: "Dénominateurs constants", zero_non_distinguable: "Zéro non distinguable",
  series_globales_paralleles: "Séries globales parallèles", superieur_100: "Valeur supérieure à 100 %",
  superieur_150: "Valeur supérieure à 150 %", cascade_cpn_incoherente: "Cascade des CPN incohérente",
  valeur_negative: "Valeur négative", stock_negatif: "Stock négatif", letalite_hors_bornes: "Létalité hors bornes",
  periode_non_couverte: "Période non couverte", unite_absente_export: "Unité absente de l'export",
  metrique_manquante: "Métrique manquante", unite_de_mesure_non_documentee: "Unité de mesure non documentée",
  lignes_vides_ecartees: "Lignes vides écartées", rattachement_divergent: "Rattachement divergent",
  doublon_population_divergente: "Doublon à population divergente", population_en_rupture: "Population en rupture",
  libelle_population_perime: "Libellé de population périmé", convention_cible_modifiee: "Convention de cible modifiée",
  besoins_vaccinaux_absents: "Besoins vaccinaux absents", centres_nouveaux: "Centres nouveaux",
  centres_du_referentiel_absents: "Centres du référentiel absents"
};
function cidLibCode(c) {
  if (c == null || c === "") return "ND";
  const t = String(c).replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function cidLibSignalement(a) {
  const ind = a.indicateur ? ((DSRP && DSRP.indicateurs[a.indicateur]) || (DSRN && DSRN.indicateurs[a.indicateur]) || {}).libelle || a.indicateur : null;
  const prod = a.produit && DPML ? (DPML.produits.find(x => x.code === a.produit) || {}).libelle || a.produit : a.produit;
  const sys = a.systeme && DPSISQ ? (DPSISQ.systemes.find(x => x.code === a.systeme) || {}).libelle || a.systeme : a.systeme;
  return [sys, ind, prod, a.maladie, a.detail].filter(Boolean).join(" : ") || null;
}

VIEWS["dpsis-qual"] = () => {
  const crumbs = ["Système d'Information", "Qualité des données"];
  const jeux = [
    { l: "DPSIS · complétude et promptitude", a: DPSISQ ? DPSISQ.anomalies : null, vue: ["dpsis", "dpsis-comp"] },
    { l: "DSR · relevé national", a: DSRN ? DSRN.anomalies : null, vue: ["dsr", "dsr-apercu"] },
    { l: "DSR · relevé provincial", a: DSRP ? DSRP.anomalies : null, vue: ["dsr", "dsr-mat"] },
    { l: "Surveillance intégrée IDS", a: SURV ? SURV.anomalies : null, vue: ["vacc", "vacc-surv"] },
    { l: "DGPML · stocks", a: DPML ? DPML.anomalies : null, vue: ["dpml", "dpml-dispo"] },
    { l: "PEV · couvertures mensuelles", a: PEVP ? PEVP.anomalies : null, vue: ["vacc", "vacc-couv"] },
    { l: "Référentiel des zones de responsabilité", a: STDS ? STDS.anomalies : null, vue: ["dpsis", "dpsis-carte"] },
  ];
  const total = jeux.reduce((s, j) => s + (j.a ? j.a.length : 0), 0);
  const charges = jeux.filter(j => j.a != null).length;
  const sup100 = jeux.reduce((s, j) => s + (j.a || []).filter(a => /hors_bornes|superieur_1\d\d/.test(String(a.type || ""))).length, 0);
  const negatifs = jeux.reduce((s, j) => s + (j.a || []).filter(a => String(a.type || "").includes("negati")).length, 0);

  const lignesJeux = jeux.map(j => `<tr>
    <td class="l">${j.l}</td>
    <td class="num">${j.a == null ? "ND" : cidNb(j.a.length)}</td>
    <td>${j.a == null ? '<span class="pill na">non chargé</span>' : j.a.length === 0 ? '<span class="pill na">aucun signalement</span>' : '<span class="pill yellow">à reprendre avec la source</span>'}</td>
    <td><button type="button" class="cid-lien" onclick="selectSub('${j.vue[0]}','${j.vue[1]}')">Ouvrir la vue</button></td></tr>`).join("");

  const tout = [];
  jeux.forEach(j => (j.a || []).forEach(a => tout.push({
    jeu: j.l, type: a.type || null, periode: a.periode || null, unite: a.unite || a.province || null,
    detail: cidLibSignalement(a), valeur: a.valeur != null ? a.valeur : null
  })));
  tout.sort((a, b) => String(b.periode || "").localeCompare(String(a.periode || "")));
  window.__cidCSV["qualite"] = {
    entetes: ["jeu", "type", "periode", "unite", "detail", "valeur"],
    lignes: tout.map(x => [x.jeu, CID_TYPES_SIGNALEMENT[x.type] || cidLibCode(x.type), x.periode, x.unite ? cidNomProvince(x.unite) : null, x.detail, x.valeur])
  };
  const lignesDetail = tout.slice(0, 30).map(x => `<tr>
    <td class="l tv-col-jeu">${x.jeu}</td><td>${cidEsc(CID_TYPES_SIGNALEMENT[x.type] || cidLibCode(x.type))}</td><td class="tv-nowrap">${x.periode ? cidMois(x.periode) : "ND"}</td>
    <td>${cidEsc(x.unite ? cidNomProvince(x.unite) : "ND")}</td><td>${cidEsc(x.detail || "ND")}</td><td class="num">${x.valeur == null ? "ND" : cidNbTypo(x.valeur, 1)}</td></tr>`).join("");

  const corrections = STDS && STDS.meta ? STDS.meta.corrections : null;

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Qualité des données · DPSIS</div><div class="ph-title">Centre des signalements qualité</div>
    <div class="ph-sub">Toute valeur hors bornes est affichée telle que transmise et consignée ici, sans correction.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Signalements consignés", cidNb(total), "", charges + " jeux de données chargés sur " + jeux.length, "", "flat", "")}
        ${kpi("Taux hors bornes", cidNb(sup100), "", "complétudes ou taux supérieurs à cent pour cent", "", "flat", "")}
        ${kpi("Valeurs négatives", cidNb(negatifs), "", "stocks ou effectifs sous zéro", "", "flat", "")}
        ${kpi("Corrections du référentiel ZR", corrections == null ? null : cidNb(corrections), "", "rapprochements 2024 vers 2025 documentés", "", "flat", "")}
      </div>
      ${card("Signalements par jeu de données", "État au dernier chargement", `
        <table class="dt"><thead><tr><th>Jeu de données</th><th class="tv-num">Signalements</th><th>État</th><th></th></tr></thead>
        <tbody>${lignesJeux}</tbody></table>`, "")}
      ${card("Derniers signalements", "Trente entrées les plus récentes · export complet disponible", `
        <div class="cid-table-defile"><table class="dt"><thead><tr><th>Jeu</th><th>Type</th><th>Période</th><th>Unité</th><th>Détail</th><th class="tv-num">Valeur</th></tr></thead>
        <tbody>${lignesDetail || '<tr><td colspan="6" class="l">Aucun signalement.</td></tr>'}</tbody></table></div>
        <div class="tv-actions">${cidBoutonCSV("qualite", "signalements_qualite_cid.csv")}</div>`, "")}
    </div>` };
};

/* ==============================================================
   DPSIS : carte sanitaire et repertoire des formations sanitaires
============================================================== */
VIEWS["dpsis-carte"] = () => {
  const crumbs = ["Système d'Information", "Carte sanitaire · Répertoire"];
  const et = `<div class="ph"><div class="ph-tag">Carte sanitaire · DPSIS</div><div class="ph-title">Répertoire national des formations sanitaires</div>`;
  if (!FOSAR) return { crumbs, html: et + `<div class="ph-sub">Répertoire en cours de chargement.</div></div>` };
  const q = String(window.__fosaQ || "").trim();
  const provSel = PROV_CANON[window.__fosaProv] ? window.__fosaProv : null;

  const nFosa = {};
  Object.keys(PROV_CANON).forEach(id => {
    const p = FOSAR.provinces[PROV_CANON[id]];
    nFosa[id] = p ? p.n_fosa : null;
  });

  const resultats = [];
  if (q.length >= 2 || provSel) {
    const qn = q.toLowerCase();
    Object.keys(FOSAR.provinces).forEach(prov => {
      if (provSel && CANON_PROV[prov] !== provSel) return;
      const ds = FOSAR.provinces[prov].districts;
      Object.keys(ds).forEach(dist => {
        ds[dist].forEach(f => {
          if (!qn || f.toLowerCase().includes(qn) || dist.toLowerCase().includes(qn) || prov.toLowerCase().includes(qn))
            resultats.push([prov, dist, f]);
        });
      });
    });
  }
  window.__cidCSV["fosa"] = { entetes: ["province", "district", "formation_sanitaire"], lignes: resultats };
  const nRes = resultats.length;
  const lignes = resultats.slice(0, 200).map(r => `<tr><td>${cidEsc(cidNomProvince(r[0]))}</td><td>${cidEsc(r[1])}</td><td class="l">${cidEsc(r[2])}</td></tr>`).join("");

  const std24 = STDS && STDS.annees && STDS.annees["2024"] ? STDS.annees["2024"].national : null;

  return { crumbs, html: et + `<div class="ph-sub">${cidNb(FOSAR.meta.n_fosa)} formations sanitaires rattachées à ${cidNb(FOSAR.meta.n_districts)} districts et ${cidNb(FOSAR.meta.n_provinces || PROVINCES.length)} délégations provinciales. Recherche plein texte et export CSV.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Formations sanitaires", cidNb(FOSAR.meta.n_fosa), "", "répertoire DPSIS", "", "flat", "")}
        ${kpi("Districts sanitaires", cidNb(FOSAR.meta.n_districts), "", "présents dans le répertoire", "", "flat", "")}
        ${kpi("Zones de responsabilité", std24 ? cidNb(std24.zr) : null, "", "référentiel ZR 2024", "", "flat", "")}
        ${kpi("Population de référence", std24 ? cidNb(std24.pop) : null, "", "référentiel ZR 2024 · cible 0-11 mois " + (std24 ? cidNb(std24.cible) : "ND"), "", "flat", "")}
      </div>
      <div class="g-2-1">
        ${card("Formations sanitaires par province", "Nombre de formations sanitaires, teinte selon le volume · cliquer une province pour restreindre le répertoire",
          cidCarte(nFosa, { couleur: cidEchelleVolume(nFosa), format: v => cidNb(v), clic: "cidFosaClic" }) + cidLegendeVolume(nFosa, "formations sanitaires"), "Source : référentiel des formations sanitaires de la DPSIS.")}
        ${card("Recherche dans le répertoire", provSel ? "Province : " + cidProvNom(provSel) : "Toutes provinces", `
          <div class="cid-recherche">
            <input id="cid-fosa-q" class="cid-input" type="search" aria-label="Rechercher une formation sanitaire, un district ou une province" placeholder="Nom de FOSA, district ou province" value="${cidEsc(q)}"
              onkeydown="if(event.key==='Enter'){window.__fosaQ=this.value;renderMain();}">
            <button type="button" class="cid-btn-csv" onclick="window.__fosaQ=document.getElementById('cid-fosa-q').value;renderMain()">Rechercher</button>
            ${provSel ? `<button type="button" class="cid-btn-csv" onclick="window.__fosaProv=null;renderMain()">Retirer le filtre</button>` : ""}
          </div>
          ${q.length >= 2 || provSel ? `
            <div class="cid-res-note">${cidNb(nRes)} résultat${nRes > 1 ? "s" : ""}${nRes > 200 ? ", 200 affichés, export complet disponible" : ""}</div>
            <div class="cid-table-defile"><table class="dt"><thead><tr><th>Province</th><th>District</th><th>Formation sanitaire</th></tr></thead>
            <tbody>${lignes || '<tr><td colspan="3" class="l">Aucun résultat.</td></tr>'}</tbody></table></div>
            <div class="tv-actions">${cidBoutonCSV("fosa", "repertoire_fosa.csv")}</div>`
          : `<div class="cid-res-note">Saisir au moins deux caractères, ou cliquer une province sur la carte.</div>`}`, "")}
      </div>
    </div>` };
};
function cidFosaClic(id) { window.__fosaProv = id; renderMain(); }

/* ==============================================================
   CHAINE DU FROID · INVENTAIRE NATIONAL DES EQUIPEMENTS
   Releve a l'appareil (outil OMS d'inventaire et d'analyse des ecarts).
   Le parc froid se lit avec le parc bati de la DIEM.
============================================================== */
let CCE = null;
let CCE_ABSENT = false;
cidJSON("cce_inventaire.json").then(j => {
  CCE = j;
  CCE_ABSENT = !j;
  if (String(state.sub).indexOf("diem") === 0) renderMain();
});

const CDF_VUES = { carte: "Carte", tableau: "Tableau", croise: "Croisement" };
function cdfSel() {
  return {
    vue: CDF_VUES[window.__cdfVue] ? window.__cdfVue : "carte",
    mes: CDF_MESURES.some(m => m.c === window.__cdfMes) ? window.__cdfMes : "part_hs",
    prov: window.__cdfProv || "*"
  };
}
/* La panne dit ce qui ne fonctionne plus, la couverture ce qui n'a jamais ete equipe. */
const CDF_MESURES = [
  { c: "part_hs", l: "Part hors service", u: "%", sens: -1,
    sub: "Appareils à l'arrêt pour panne, sur l'ensemble des appareils recensés" },
  { c: "part_fonct", l: "Part en bon état de marche", u: "%", sens: 1,
    sub: "Appareils qui fonctionnent sans réserve" },
  { c: "couv_parc", l: "Couverture du parc de structures", u: "%", sens: 1,
    sub: "Formations dotées d'au moins un appareil, sur le parc relevé par la DIEM" },
  { c: "age_moy", l: "Âge moyen des appareils", u: "ans", sens: -1,
    sub: "Années écoulées depuis l'installation" },
  { c: "cap_par_1000", l: "Capacité positive pour mille habitants", u: "L", sens: 1,
    sub: "Litres à +5 °C rapportés à la population estimée" },
  { c: "eq_par_fosa", l: "Appareils par formation dotée", u: "", sens: 1,
    sub: "Densité d'équipement là où il y a déjà un appareil" }
];

function cdfVal(p, mes) { const v = p[mes]; return (v === null || v === undefined) ? null : v; }
function cdfBornes(mes) {
  const v = CCE.provinces.map(p => cdfVal(p, mes)).filter(x => x != null).sort((a, b) => a - b);
  if (v.length < 5) return [];
  return [1, 2, 3, 4].map(k => v[Math.floor(v.length * k / 5)]);
}
function cdfCoul(v, b, sens) {
  if (v == null || !b.length) return PAL.nd;
  let k = 0; while (k < b.length && v >= b[k]) k++;
  return INFRA_PAL[sens > 0 ? k : 4 - k];
}
function cdfFmt(v, u) { return v == null ? "ND" : u === "%" ? cidPctTexte(v, 1) : u === "" ? cidNb(v, 2) : cidNb(v, 1) + " " + u; }
function cdfMediane(champ) {
  const v = CCE.provinces.map(p => p[champ]).filter(x => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
function cdfAttente(et, crumbs) {
  return { crumbs, html: et + '<div class="ph-sub">' + (CCE_ABSENT ? "Inventaire de la chaîne du froid indisponible : fichier cce_inventaire.json absent ou illisible." : "Inventaire en cours de chargement.") + '</div></div>' };
}

VIEWS["diem-cdf"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Chaîne du froid"];
  const et = '<div class="ph"><div class="ph-tag">Chaîne du froid · DIEM et DLMVSE</div>'
    + '<div class="ph-title">État du parc froid</div>';
  if (!CCE) return cdfAttente(et, crumbs);

  const S = cdfSel(), M = CCE.meta, N = CCE.national;
  const def = CDF_MESURES.filter(x => x.c === S.mes)[0];
  const bornes = cdfBornes(S.mes);
  const vals = {}; CCE.provinces.forEach(p => { vals[p.id] = cdfVal(p, S.mes); });
  const parcDIEM = CCE.provinces.reduce((a, p) => a + (p.parc || 0), 0);

  const barre = '<div class="fn-f">'
    + cidListeFiltre("Mesure", CDF_MESURES.map(x => ({ v: x.c, l: x.l })), "__cdfMes", S.mes)
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(
        CCE.provinces.slice().sort((a, b) => cidProvNom(a.id).localeCompare(cidProvNom(b.id)))
          .map(p => ({ v: p.id, l: cidProvNom(p.id) }))), "__cdfProv", S.prov)
    + '</div>'
    + '<div class="si-bascule">' + Object.keys(CDF_VUES).map(k =>
        '<button type="button" class="si-bt' + (k === S.vue ? " on" : "") + '" aria-pressed="' + (k === S.vue)
          + '" onclick="window.__cdfVue=\'' + k + '\';renderMain()">' + CDF_VUES[k] + '</button>').join("") + '</div>';

  const legende = bornes.length ? '<div class="fn-lg">'
    + ["cinquième le moins favorable", "deuxième cinquième", "cinquième médian", "quatrième cinquième", "cinquième le plus favorable"]
      .map((l, k) => '<span><i style="background:' + INFRA_PAL[k] + '"></i>' + l + '</span>').join("")
    + '<span><i style="background:' + PAL.nd + '"></i>ND</span></div>' : "";

  let corps = "", sousTitre = "", note = "";
  const sel = S.prov === "*" ? null : CCE.provinces.filter(p => p.id === S.prov)[0];
  const clicProv = id => 'onclick="window.__cdfProv=\'' + (S.prov === id ? "*" : id) + '\';renderMain()"';

  if (S.vue === "carte") {
    const paths = Object.keys(PROVINCE_PATHS).map(id => {
      const v = vals[id];
      return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + cdfCoul(v, bornes, def.sens)
        + '" stroke="' + (S.prov === id ? PAL.encre : PAL.surface) + '" stroke-width="' + (S.prov === id ? 3 : 1.4) + '"'
        + ' class="tv-cliquable" ' + clicProv(id) + '>'
        + '<title>' + cidEsc(cidProvNom(id) + ' · ' + cdfFmt(v, def.u)) + '</title></path>';
    }).join("");
    const lab = cidEtiqCarte(Object.keys(PROVINCE_PATHS).filter(id => CID_CENTROIDES[id] && vals[id] != null).map(id => ({
      x: CID_CENTROIDES[id][0], y: CID_CENTROIDES[id][1], nom: cidProvCourt(id), val: cidNb(vals[id], def.u === "" ? 2 : 1) })));
    corps = '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte" data-etq="1" role="img" aria-label="Carte du parc froid par province">' + paths + lab + '</svg>' + legende;
    sousTitre = def.sub + " · unité : " + (def.u || "appareils");
    note = "Cliquer une province la retient pour les autres lectures ; un second clic la relâche.";
  }

  if (S.vue === "tableau") {
    const cle = p => cdfVal(p, S.mes);
    const L = CCE.provinces.slice().sort((a, b) => (cle(a) == null) - (cle(b) == null) || (cle(b) - cle(a)) * def.sens);
    corps = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
      + '<th>Province</th><th>Appareils</th><th>Marche bien</th><th>Réparation</th><th>Panne</th>'
      + '<th>Formations dotées</th><th>Parc DIEM</th><th>Couverture</th><th>Âge moyen</th><th>Capacité +5 °C</th></tr></thead><tbody>'
      + L.map(p => {
          const on = S.prov === p.id;
          return '<tr' + (on ? ' class="tv-sel"' : "") + '>'
            + '<td class="tv-g"><button type="button" class="cid-lien" ' + clicProv(p.id) + '>' + cidProvNom(p.id) + '</button></td>'
            + '<td>' + cidNb(p.n) + '</td><td>' + cidNb(p.mb) + '</td><td>' + cidNb(p.mr) + '</td>'
            + '<td>' + cidNb(p.ar) + (p.ar ? ' <span class="tv-discret">(' + cidPctTexte(p.part_hs, 1) + ')</span>' : "") + '</td>'
            + '<td>' + cidNb(p.fosa) + '</td><td>' + cidNb(p.parc) + '</td><td>' + cidPct(p.couv_parc, 1) + '</td>'
            + '<td>' + cidNb(p.age_moy, 1) + '</td><td>' + cidNb(p.cap5) + ' L</td></tr>';
        }).join("")
      + '</tbody></table></div>';
    sousTitre = "Provinces classées de la plus favorable à la moins favorable sur la mesure retenue. Parc DIEM : centres de santé, hôpitaux de district et hôpital de province relevés par la DIEM.";
  }

  const P = CCE.provinces.filter(p => p.couv_parc != null && p.part_hs != null);
  if (S.vue === "croise" && !P.length) corps = '<p class="cid-res-note">Aucune province ne porte à la fois la couverture et la part hors service.</p>';
  else if (S.vue === "croise") {
    /* Abscisse : couverture du parc ; ordonnee : part hors service. */
    const W = 860, H = 380, mx = 62, my = 34;
    const X = P.map(p => p.couv_parc), Y = P.map(p => p.part_hs);
    const x0 = Math.floor(Math.min.apply(null, X) / 5) * 5, x1 = Math.ceil(Math.max.apply(null, X) / 5) * 5;
    const echY = cidGraduations(0, Math.max(2, Math.max.apply(null, Y)), 4), y1 = echY.max;
    const px = v => mx + (v - x0) / Math.max(1, x1 - x0) * (W - mx - 26);
    const py = v => H - my - v / y1 * (H - my - 26);
    const medX = cdfMediane("couv_parc"), medY = cdfMediane("part_hs");
    const pts = P.map(p => {
      const on = S.prov === p.id;
      const crit = p.couv_parc < medX && p.part_hs > medY;
      return '<g class="tv-cliquable" ' + clicProv(p.id) + '>'
        + '<circle cx="' + px(p.couv_parc).toFixed(1) + '" cy="' + py(p.part_hs).toFixed(1) + '" r="' + (on ? 8 : 5.5)
        + '" fill="' + (crit ? PAL.critique : PAL.accentMoyen) + '" fill-opacity="' + (on ? 1 : .78)
        + '" stroke="' + PAL.surface + '" stroke-width="1.4"><title>' + cidEsc(cidProvNom(p.id) + ' · couverture '
        + cidPctTexte(p.couv_parc, 1) + ' · hors service ' + cidPctTexte(p.part_hs, 1)) + '</title></circle>'
        + ((crit || on) ? '<text x="' + (px(p.couv_parc) + 9).toFixed(1) + '" y="' + (py(p.part_hs) + 3.5).toFixed(1)
          + '" font-size="12" fill="' + PAL.encre + '">' + cidEsc(cidProvCourt(p.id)) + '</text>' : "")
        + '</g>';
    }).join("");
    const grille = echY.ticks.map(v => {
      return '<line x1="' + mx + '" y1="' + py(v).toFixed(1) + '" x2="' + (W - 26) + '" y2="' + py(v).toFixed(1)
        + '" stroke="' + PAL.traitLeger + '" stroke-width="1"/>'
        + '<text x="' + (mx - 8) + '" y="' + (py(v) + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="' + PAL.discret + '">'
        + cidPctTexte(v, 0) + '</text>';
    }).join("");
    const axeX = cidGraduations(x0, x1, 4).ticks.filter(v => v >= x0 && v <= x1).map(v =>
      '<text x="' + px(v).toFixed(1) + '" y="' + (H - my + 18) + '" text-anchor="middle" font-size="12" fill="' + PAL.discret + '">'
        + cidPctTexte(v, 0) + '</text>').join("");
    corps = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tv-svg" role="img" aria-label="Couverture du parc et part hors service par province">' + grille
      + '<line x1="' + px(medX).toFixed(1) + '" y1="20" x2="' + px(medX).toFixed(1) + '" y2="' + (H - my)
      + '" stroke="' + PAL.trait + '" stroke-dasharray="4 3"/>'
      + '<line x1="' + mx + '" y1="' + py(medY).toFixed(1) + '" x2="' + (W - 26) + '" y2="' + py(medY).toFixed(1)
      + '" stroke="' + PAL.trait + '" stroke-dasharray="4 3"/>'
      + pts + axeX
      + '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="12" fill="' + PAL.discret + '">'
      + 'Couverture du parc de structures</text>'
      + '<text x="14" y="16" font-size="12" fill="' + PAL.discret + '">Part hors service</text></svg>'
      + '<div class="fn-lg"><span><i style="background:' + PAL.critique + '"></i>sous la médiane de couverture et au-dessus de la médiane de panne</span>'
      + '<span><i style="background:' + PAL.accentMoyen + '"></i>autres provinces</span>'
      + '<span>traits pointillés : médianes</span></div>';
    sousTitre = "Couverture du parc de structures et part des appareils hors service, par province";
    note = "Cliquer une province la retient pour les autres lectures.";
  }

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">' + cidNb(M.n_equipements) + ' appareils recensés dans '
      + cidNb(M.n_fosa) + ' formations sanitaires et ' + cidNb(M.n_districts) + ' districts'
      + (typeof FOSAR !== "undefined" && FOSAR && FOSAR.meta && FOSAR.meta.n_districts !== M.n_districts
        ? ' (nombre de l\'inventaire ; le répertoire des formations sanitaires en compte ' + cidNb(FOSAR.meta.n_districts) + ', écart à vérifier à la source)' : '')
      + ' : '
      + cidPctTexte(N.part_fonct, 1) + ' marchent sans réserve, ' + cidPctTexte(N.part_hs, 1) + ' sont à l\'arrêt pour panne. '
      + 'Source : ' + cidEsc(cidSourceLisible(M.source)) + ', ' + cidEsc(String(M.version).replace(/\bVF\b/, "version finale")) + '.</div></div>'
      + '<div class="content">'
      + '<div class="kpi-grid">'
      + kpi("Appareils recensés", cidNb(M.n_equipements), "", cidNb(M.hors_province) + " en dépôts centraux et sous-nationaux, hors ratios provinciaux", "", "flat", "")
      + kpi("Formations dotées", cidNb(M.n_fosa), "", cidPctTexte(parcDIEM ? N.fosa / parcDIEM * 100 : null, 1) + " des " + cidNb(parcDIEM) + " structures du parc DIEM", "", "flat", "")
      + kpi("Hors service", cidNb(N.part_hs, 1), "%", cidNb(N.ar) + " appareils à l'arrêt pour panne", "", "flat", "")
      + kpi("Alimentés en solaire", cidNb(N.solaire / M.n_equipements * 100, 1), "%", cidNb(N.solaire) + " appareils sur " + cidNb(M.n_equipements)
          + (N.solaire === N.mb ? " · effectif identique à celui des appareils en bon état : à vérifier à la source" : ""), "", "flat", "")
      + '</div>'
      + card(sel ? cidProvNom(sel.id) + " · " + def.l : def.l, sousTitre, barre + corps, note)
      + (sel ? card(cidProvNom(sel.id) + " · détail du parc froid",
          cidNb(sel.n) + " appareils dans " + cidNb(sel.fosa) + " formations et " + cidNb(sel.districts) + " districts",
          '<div class="kpi-grid">'
          + kpi("Marche bien", cidNb(sel.mb), "", cidPctTexte(sel.part_fonct, 1) + " des appareils", "", "flat", "")
          + kpi("Arrêt pour panne", cidNb(sel.ar), "", cidPctTexte(sel.part_hs, 1) + " des appareils", "", "flat", "")
          + kpi("Couverture du parc", cidNb(sel.couv_parc, 1), "%", cidNb(sel.fosa) + " formations dotées sur " + cidNb(sel.parc), "", "flat", "")
          + kpi("Âge moyen", cidNb(sel.age_moy, 1), "ans", cidNb(sel.a_remplacer) + " appareils portés à remplacer", "", "flat", "")
          + '</div>', "") : "")
      + '</div>'
  };
};

/* Financeurs lus en casse de titre dans l'inventaire : sigles retablis. */
const CDF_FINANCEURS = { "Cceop": "CCEOP", "Unicef": "UNICEF", "Pnud": "PNUD", "Rss": "RSS", "Cdc Africa": "CDC Afrique",
  "Msp": "MSP", "Covax": "COVAX", "Acf": "ACF", "Pev/Msp": "PEV et MSP" };
function cdfFinanceur(src) { return CDF_FINANCEURS[src] || src; }

VIEWS["diem-cdf-renouv"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Vieillissement et renouvellement"];
  const et = '<div class="ph"><div class="ph-tag">Chaîne du froid · renouvellement du parc</div>'
    + '<div class="ph-title">Vieillissement et renouvellement du parc froid</div>';
  if (!CCE) return cdfAttente(et, crumbs);

  const M = CCE.meta, N = CCE.national;
  /* Annee de reference : celle de la version de l'inventaire (VF du 26 mars 2026). */
  const anRef = (String(M.version).match(/(20\d{2})/) || [])[1] ? Number(String(M.version).match(/(20\d{2})/)[1]) : new Date().getFullYear();
  /* Fenetre jusqu'a 2040, queue regroupee. */
  const BORNE = 2040;
  const CAL = CCE.calendrier.filter(c => c.annee <= BORNE).slice();
  const queue = CCE.calendrier.filter(c => c.annee > BORNE).reduce((a, c) => a + c.n, 0);
  if (queue) CAL.push({ annee: "après " + BORNE, n: queue, apres: true });
  const maxN = Math.max.apply(null, CAL.map(c => c.n));
  const W = 860, H = 240, mx = 20, my = 44;
  const bw = (W - mx - 24) / CAL.length;
  const barres = CAL.map((c, i) => {
    const h = c.n / maxN * (H - my - 26);
    const x = mx + i * bw, y = H - my - h;
    const echu = !c.apres && c.annee <= anRef;
    return '<rect x="' + (x + bw * .16).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * .68).toFixed(1)
      + '" height="' + h.toFixed(1) + '" fill="' + (echu ? PAL.critique : PAL.accentMoyen) + '">'
      + '<title>' + c.annee + ' · ' + cidNb(c.n) + ' appareil' + (c.n > 1 ? 's' : '') + '</title></rect>'
      + '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" font-size="12" fill="' + PAL.encre + '">'
      + cidNb(c.n) + '</text>'
      + (c.apres
        ? '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - my + 17) + '" text-anchor="middle" font-size="12" fill="' + PAL.discret + '">après'
          + '<tspan x="' + (x + bw / 2).toFixed(1) + '" dy="14">' + BORNE + '</tspan></text>'
        : '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - my + 17) + '" text-anchor="middle" font-size="12" fill="' + PAL.discret + '">' + c.annee + '</text>');
  }).join("");
  const nEchus = CCE.calendrier.filter(c => c.annee <= anRef).reduce((a, c) => a + c.n, 0);

  const FIN = CCE.financement;
  const maxFin = Math.max.apply(null, FIN.map(f => f.n));
  const barreFin = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th>Source de financement</th><th>Appareils</th><th>Part</th><th>Répartition</th></tr></thead><tbody>'
    + FIN.map(f => '<tr><td class="tv-g">' + cidEsc(cdfFinanceur(f.src)) + '</td><td>' + cidNb(f.n) + '</td>'
        + '<td>' + cidPctTexte(f.n / M.n_equipements * 100, 1) + '</td>'
        + '<td class="tv-col-barre"><div class="tv-barre' + (f.src === "Non renseigné" ? " tv-barre-nd" : "") + '" style="width:'
        + (f.n / maxFin * 100).toFixed(1) + '%"></div></td></tr>').join("")
    + '</tbody></table></div>';

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">Chaque appareil porte une année de remplacement prévue, déduite de sa durée '
      + 'de vie technique et de son année d\'installation. ' + cidNb(CCE.en_retard) + ' appareils ont atteint ou dépassé la leur en ' + anRef + '. '
      + 'Âge moyen du parc : ' + cidNb(N.age_moy, 1) + ' ans.'
      + (nEchus !== CCE.en_retard ? ' Le calendrier compte ' + cidNb(nEchus) + ' échéances jusqu\'en ' + anRef + ', à rapprocher du total de la source.' : '')
      + '</div></div>'
      + '<div class="content">'
      + '<div class="kpi-grid">'
      + kpi("Remplacements échus", cidNb(CCE.en_retard), "", "Année de remplacement prévue atteinte ou dépassée en " + anRef, "", "flat", "")
      + kpi("Âge moyen du parc", cidNb(N.age_moy, 1), "ans", cidEsc(M.version), "", "flat", "")
      + kpi("Maintenance annuelle", cidNb(N.maint), "dollars US", "Estimation de l'outil d'inventaire OMS", "", "flat", "")
      + kpi("Énergie annuelle", cidNb(N.cout_energie), "dollars US", "Estimation de l'outil d'inventaire OMS", "", "flat", "")
      + '</div>'
      + card("Calendrier de remplacement",
          "Nombre d'appareils atteignant leur année de mise au rebut prévue",
          '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tv-svg" role="img" aria-label="Calendrier de remplacement des appareils">' + barres + '</svg>'
          + '<div class="fn-lg"><span><i style="background:' + PAL.critique + '"></i>échéance atteinte en ' + anRef + ' ou avant</span>'
          + '<span><i style="background:' + PAL.accentMoyen + '"></i>échéance à venir</span></div>', "")
      + card("Âge des appareils selon l'état de fonctionnement", "Âge moyen et médian par état",
          '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
          + '<th>État</th><th>Appareils</th><th>Âge moyen</th><th>Âge médian</th><th>Plus de dix ans</th></tr></thead><tbody>'
          + CCE.age_etat.map(a => '<tr><td class="tv-g">' + cidEsc(a.lib) + '</td><td>' + cidNb(a.n) + '</td>'
              + '<td>' + cidNb(a.age_moy, 1) + ' ans</td><td>' + cidNb(a.age_med, 1) + ' ans</td>'
              + '<td>' + cidPctTexte(a.part_plus10, 1) + '</td></tr>').join("")
          + '</tbody></table></div>', "")
      + card("Financement du parc en place", "Source de financement déclarée à l'inventaire", barreFin, "")
      + '</div>'
  };
};
