"use strict";
/* ==============================================================
   INFRASTRUCTURES SANITAIRES : RELEVE DIEM (infra_sante.json)
   Etat du bati aux trois echelons (hopitaux de province, hopitaux de
   district, centres de sante). Valeurs du releve, sans redressement.
============================================================== */
let INFRA = null, INFRA_ABSENT = false;
cidJSON("infra_sante.json").then(j => {
  if (j) INFRA = j; else INFRA_ABSENT = true;
  if (String(state.sub).indexOf("diem") === 0) renderMain();
});

/* Melange lineaire de deux couleurs hexadecimales (t entre 0 et 1). */
function rhiMelange(a, b, t) {
  const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const x = h(a), y = h(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
/* Echelle a cinq classes, de la moins favorable a la plus favorable.
   Egalement lue par 22-dpsis-dgpml-cdf.js (cdfCoul et legende). */
const INFRA_PAL = [PAL.critique, PAL.vigilance, PAL.attention, rhiMelange(PAL.ok, PAL.surface, 0.45), PAL.ok];

/* Paliers de lecture de la part en bon etat : retenus par le tableau de
   bord, ils ne sont pas des normes nationales. */
const INFRA_PALIERS = [40, 55, 70];
const INFRA_PALIERS_LIB = "Paliers de lecture du tableau de bord, non normatifs";
function infraRag(p) {
  if (p == null) return "na";
  return p >= INFRA_PALIERS[2] ? "green" : p >= INFRA_PALIERS[1] ? "yellow" : p >= INFRA_PALIERS[0] ? "orange" : "red";
}
function infraCoul(p) { return palStatut(infraRag(p)); }
const RHI_ST = { green: "ok", yellow: "attention", orange: "vigilance", red: "critique" };
function infraStClasse(p) { return "rhi-st-" + (RHI_ST[infraRag(p)] || "nd"); }

const INFRA_NIV = {
  cs: { lib: "Centres de santé", court: "CS" },
  hd: { lib: "Hôpitaux de district", court: "HD" },
  hp: { lib: "Hôpitaux de province", court: "HP" }
};
function infraPart(p, niv) {
  const t = p[niv + "_total"];
  return t ? p[niv + "_bon"] / t * 100 : null;
}
/* Tri croissant, valeurs absentes en fin de liste. */
function infraTriNd(fa) {
  return (a, b) => { const x = fa(a), y = fa(b); return x == null ? (y == null ? 0 : 1) : y == null ? -1 : x - y; };
}
function setInfraNiv(v) { state.infraNiv = v; renderMain(); }

/* Carte provinciale du releve DIEM. */
function infraCarte(niv) {
  const idx = {};
  INFRA.provinces.forEach(p => { idx[p.id] = p; });
  const paths = PROVINCES.map(pv => {
    const geo = PROVINCE_PATHS[pv.id], d = idx[pv.id];
    if (!geo) return "";
    let fill = PAL.ndPale, tip = pv.name + " · ND";
    if (d && niv === "hp") {
      const bon = d.hp_etat === "bon";
      fill = bon ? PAL.ok : PAL.vigilance;
      tip = pv.name + " · " + d.hp_nom + " · " + (bon ? "bon état" : "partiellement endommagé");
    } else if (d) {
      const val = infraPart(d, niv);
      fill = val == null ? PAL.ndPale : infraCoul(val);
      tip = pv.name + " · " + d[niv + "_bon"] + " sur " + d[niv + "_total"] + " " + INFRA_NIV[niv].court + " en bon état · " + cidPctTexte(val);
    }
    return `<path d="${geo.d}" fill="${fill}" stroke="${PAL.surface}" stroke-width="1.1"><title>${tip}</title></path>`;
  }).join("");
  const lab = rhiEtiqCarte(PROVINCES.filter(pv => PROVINCE_PATHS[pv.id] && CID_CENTROIDES[pv.id] && idx[pv.id]).map(pv => {
    const d = idx[pv.id];
    return { x: CID_CENTROIDES[pv.id][0], y: CID_CENTROIDES[pv.id][1], nom: cidProvCourt(pv.id),
      val: niv === "hp" ? (d.hp_etat === "bon" ? "bon" : "partiel") : cidPctTexte(infraPart(d, niv), 0) };
  }));
  return `<svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte" role="img" aria-label="Carte de l'état du parc, ${INFRA_NIV[niv].lib.toLowerCase()}">${paths}${lab}</svg>`;
}
function infraLegende(niv) {
  if (niv === "hp") return `<div class="fn-lg"><span><i class="rhi-s-ok"></i>Bon état</span><span><i class="rhi-s-vigilance"></i>Partiellement endommagé</span></div>`;
  const [a, b, c] = INFRA_PALIERS;
  return `<div class="fn-lg">
    <span><i class="rhi-s-critique"></i>moins de ${a} %</span><span><i class="rhi-s-vigilance"></i>${a} à ${b} %</span>
    <span><i class="rhi-s-attention"></i>${b} à ${c} %</span><span><i class="rhi-s-ok"></i>${c} % et plus</span>
    <span>${INFRA_PALIERS_LIB}</span></div>`;
}
function infraEtatHp(p) { return p.hp_etat === "bon" ? "bon état" : "partiellement endommagé"; }

VIEWS["diem-apercu"] = () => {
  const crumbs = ["Infrastructures sanitaires", "État du parc"];
  const tag = "Direction des Infrastructures, des Équipements et de la Maintenance · DIEM";
  if (!INFRA) return rhiAttente(crumbs, tag, "État du parc sanitaire", INFRA_ABSENT, "Relevé DIEM");
  const M = INFRA.meta;
  const cascade = [
    { l: "Hôpitaux de province", bon: M.hp.bon, tot: M.hp.total, d: rhiNb(M.hp.partiel) + " partiellement endommagés" },
    { l: "Hôpitaux de district", bon: M.hd.bon, tot: M.hd.total, d: rhiNb(M.hd.mauvais) + " en mauvais état" },
    { l: "Centres de santé", bon: M.cs.bon, tot: M.cs.total, d: rhiNb(M.cs.mauvais) + " en mauvais état" }
  ].map(x => Object.assign(x, { p: x.tot ? x.bon / x.tot * 100 : null }));
  const [cHp, cHd, cCs] = cascade;
  const casc = cascade.map(x => `
    <div class="inf-c">
      <div class="inf-c-h"><span class="inf-c-l">${x.l}</span>
        <span class="inf-c-v">${rhiNb(x.bon)} sur ${rhiNb(x.tot)} en bon état</span></div>
      <div class="inf-c-b"><span class="${infraStClasse(x.p)}" style="width:${(x.p || 0).toFixed(1)}%"></span></div>
      <div class="inf-c-d">${cidPct(x.p)} du parc · ${x.d}</div>
    </div>`).join("");
  const tri = cascade.slice().sort((a, b) => a.p - b.p);
  const lecture = `L'échelon dont la part en bon état est la plus basse est celui des ${tri[0].l.toLowerCase()} (${cidPct(tri[0].p)}),
    la plus haute celui des ${tri[2].l.toLowerCase()} (${cidPct(tri[2].p)}), soit ${rhiNb(tri[2].p - tri[0].p, 1)} points d'écart.`;

  const bas = INFRA.provinces.slice().sort(infraTriNd(p => infraPart(p, "cs"))).slice(0, 6);
  const aReprendre = M.cs.mauvais + M.hd.mauvais + M.hp.partiel;

  return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">État du parc sanitaire</div>
    <div class="ph-sub">Relevé ${M.annee} : ${rhiNb(M.cs.total + M.hd.total + M.hp.total)} structures recensées aux trois échelons de l'offre,
      valeurs du relevé sans redressement. Source : ${M.source}.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Centres de santé en bon état", rhiNb(cCs.p, 1), " %", rhiNb(M.cs.bon) + " sur " + rhiNb(M.cs.total) + " recensés", cCs.d, "flat", infraRag(cCs.p), true)}
        ${kpi("Hôpitaux de district en bon état", rhiNb(cHd.p, 1), " %", rhiNb(M.hd.bon) + " sur " + rhiNb(M.hd.total), cHd.d, "flat", infraRag(cHd.p), true)}
        ${kpi("Hôpitaux de province en bon état", rhiNb(M.hp.bon), " / " + M.hp.total, "Un par province", cHp.d, "flat", infraRag(cHp.p), true)}
        ${kpi("Structures en mauvais état ou endommagées", rhiNb(aReprendre), "", "Tous échelons confondus", "", "flat", "", true)}
      </div>
      ${card("État du parc par échelon", "Part en bon état à chaque échelon · " + INFRA_PALIERS_LIB.toLowerCase(),
        `<div class="inf-casc">${casc}</div><p class="rhi-note">${lecture}</p>`, "")}
      ${card("Provinces où la part de centres de santé en bon état est la plus basse", "Six provinces", `
        <table class="dt"><thead><tr><th>Province</th><th class="rhi-r">CS en bon état</th>
          <th class="rhi-r">Part (%)</th><th class="rhi-r">CS en mauvais état</th><th>Hôpital de province</th></tr></thead>
        <tbody>${bas.map(p => `<tr><td class="l"><strong>${cidProvNom(p.id)}</strong></td>
          <td class="num">${rhiNb(p.cs_bon)} / ${rhiNb(p.cs_total)}</td>
          <td class="num"><span class="pill ${infraRag(infraPart(p, "cs"))}">${rhiNb(infraPart(p, "cs"), 1)}</span></td>
          <td class="num">${rhiNb(p.cs_mauvais)}</td>
          <td>${p.hp_nom} · ${infraEtatHp(p)}</td></tr>`).join("")}</tbody></table>`,
        "")}
    </div>` };
};

/* ==============================================================
   EQUIPEMENTS ET MOBILITE
   Le besoin se calcule sur le parc recense ; le parc d'equipements
   n'est pas releve et reste en ND.
============================================================== */

/* Regles de dimensionnement : hypotheses de calcul retenues par le
   tableau de bord, a arreter avec la DIEM. Ce ne sont pas des normes
   nationales. */
const INFRA_REGLES = {
  ambulance: [
    { cle: "hd", lib: "Une par hôpital de district", base: p => p.hd_total,
      det: "Rattachement de l'ambulance à l'hôpital de district, échelon de la référence." },
    { cle: "hd2", lib: "Deux par hôpital de district", base: p => p.hd_total * 2,
      det: "Un véhicule en service et un en relais par hôpital de district." },
    { cle: "pop", lib: "Une pour 50 000 habitants", base: () => null,
      det: "Règle démographique non calculable : aucune population provinciale de référence n'accompagne le relevé DIEM." }
  ],
  moto: [
    { cle: "cs", lib: "Une par centre de santé", base: p => p.cs_total,
      det: "Supervision et vaccination en stratégie avancée depuis le centre de santé." },
    { cle: "csbon", lib: "Une par centre de santé en bon état", base: p => p.cs_bon,
      det: "Besoin limité aux centres de santé dont le bâti est en bon état." }
  ],
  solaire: [
    { cle: "cs", lib: "Un par centre de santé", base: p => p.cs_total,
      det: "Un kit sur chaque centre de santé." },
    /* Un hopital de province par province. */
    { cle: "tout", lib: "Un par structure, tous échelons", base: p => p.cs_total + p.hd_total + 1,
      det: "Un kit par centre de santé, par hôpital de district et pour l'hôpital de province." }
  ]
};
const INFRA_EQ = {
  ambulance: { lib: "Ambulances", u: "véhicules", echelon: "district",
    champs: "parc total, véhicules en panne, véhicules en activité, date du dernier contrôle" },
  moto: { lib: "Motos", u: "motos", echelon: "centre de santé",
    champs: "motos affectées par centre de santé, motos en panne" },
  solaire: { lib: "Kits solaires", u: "kits", echelon: "centre de santé",
    champs: "kits installés, kits en panne, structures raccordées au réseau" }
};
function setInfraEq(v) { state.infraEq = v; state.infraRegle = null; renderMain(); }
function setInfraRegle(v) { state.infraRegle = v; renderMain(); }

VIEWS["diem-equip"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Équipements et mobilité"];
  const tag = "Infrastructures sanitaires · DIEM";
  if (!INFRA) return rhiAttente(crumbs, tag, "Équipements et mobilité", INFRA_ABSENT, "Relevé DIEM");
  const eq = INFRA_EQ[state.infraEq] ? state.infraEq : "ambulance";
  const regles = INFRA_REGLES[eq];
  const reg = regles.find(r => r.cle === state.infraRegle) || regles[0];
  const E = INFRA_EQ[eq];
  const besoinConnu = reg.base(INFRA.provinces[0]) != null;
  const totBesoin = besoinConnu ? INFRA.provinces.reduce((a, p) => a + reg.base(p), 0) : null;

  const lignes = INFRA.provinces.slice()
    .sort((a, b) => besoinConnu ? reg.base(b) - reg.base(a) : cidProvNom(a.id).localeCompare(cidProvNom(b.id)))
    .map(p => `<tr><td class="l"><strong>${cidProvNom(p.id)}</strong></td>
      <td class="num">${rhiNb(reg.base(p))}</td><td class="num">ND</td><td class="num">ND</td></tr>`).join("");

  const ongEq = Object.keys(INFRA_EQ).map(k =>
    `<button class="chc-tab ${eq === k ? "on" : ""}" onclick="setInfraEq('${k}')">${INFRA_EQ[k].lib}</button>`).join("");
  const ongReg = regles.map(r =>
    `<button class="chc-tab ${reg.cle === r.cle ? "on" : ""}" onclick="setInfraRegle('${r.cle}')">${r.lib}</button>`).join("");

  return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">Équipements et mobilité</div>
    <div class="ph-sub">Le besoin est calculé sur le parc de structures recensé, selon une règle de dimensionnement retenue comme hypothèse
      de calcul et non comme norme nationale. Le parc d'équipements n'est pas relevé : il reste en ND.</div></div>
    <div class="content">
      <div class="chc-tabs">${ongEq}</div>
      <div class="chc-tabs cad-tabs rhi-tabs-2">${ongReg}</div>
      <div class="kpi-grid">
        ${kpi("Besoin selon la règle retenue", besoinConnu ? rhiNb(totBesoin) : null, " " + E.u, reg.lib.toLowerCase() + " (hypothèse)", "", "flat", "", true)}
        ${kpi("Parc en activité", null, "", "Relevé attendu de la DIEM", "", "flat", "na", true)}
        ${kpi("Couverture du besoin", null, "", "Parc en activité rapporté au besoin", "", "flat", "na", true)}
      </div>
      ${card("Besoin et parc par province", reg.lib + " · " + E.u, `
        <div class="cid-table-defile"><table class="dt"><thead><tr>
          <th>Province</th><th class="rhi-r">Besoin (hypothèse)</th><th class="rhi-r">Parc en activité</th>
          <th class="rhi-r">Couverture (%)</th></tr></thead>
        <tbody>${lignes}</tbody></table></div>
        <p class="rhi-note">Règle de dimensionnement retenue : ${reg.lib.toLowerCase()}. ${reg.det} Hypothèse de calcul à arrêter avec la DIEM, non une norme nationale.</p>`,
        "")}
      ${card("Données à obtenir", "Champs attendus et échelon de relevé", `
        <table class="dt"><thead><tr><th>Objet</th><th>Champs</th><th>Échelon</th><th>Source pressentie</th></tr></thead><tbody>
          ${Object.keys(INFRA_EQ).map(k => `<tr><td class="l"><strong>${INFRA_EQ[k].lib}</strong></td>
            <td>${INFRA_EQ[k].champs}</td><td>${INFRA_EQ[k].echelon}</td><td>DIEM</td></tr>`).join("")}
          <tr><td class="l"><strong>Population provinciale</strong></td><td>population totale par province, année de projection</td>
            <td>province</td><td>Institut national de la statistique</td></tr>
          <tr><td class="l"><strong>Fonctionnalité des services</strong></td>
            <td>par hôpital de district : bloc opératoire, maternité, laboratoire, imagerie, banque de sang, oxygène</td>
            <td>hôpital de district</td><td>DIEM</td></tr>
        </tbody></table>`,
        "")}
    </div>` };
};

/* ==============================================================
   FONCTIONNALITE DES HOPITAUX DE DISTRICT
   Etat du bati releve ; fonctionnalite des services non relevee.
============================================================== */
const INFRA_SERVICES = [
  { cle: "bloc", lib: "Bloc opératoire", det: "Césarienne et chirurgie d'urgence" },
  { cle: "mat", lib: "Maternité", det: "Accouchements assistés et soins obstétricaux d'urgence" },
  { cle: "labo", lib: "Laboratoire", det: "Analyses de base et confirmation biologique" },
  { cle: "img", lib: "Imagerie", det: "Radiologie et échographie" },
  { cle: "sang", lib: "Banque de sang", det: "Transfusion" },
  { cle: "oxy", lib: "Oxygène médical", det: "Réanimation et prise en charge respiratoire" }
];

VIEWS["diem-fonct"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Fonctionnalité des HD"];
  const tag = "Infrastructures sanitaires · DIEM";
  const titre = "Fonctionnalité des services des hôpitaux de district";
  if (!INFRA) return rhiAttente(crumbs, tag, titre, INFRA_ABSENT, "Relevé DIEM");
  const M = INFRA.meta;
  const pBon = M.hd.total ? M.hd.bon / M.hd.total * 100 : null;
  const lignes = INFRA.provinces.slice().sort((a, b) => b.hd_total - a.hd_total).map(p => `<tr>
      <td class="l"><strong>${cidProvNom(p.id)}</strong></td><td class="num">${rhiNb(p.hd_total)}</td>
      <td class="num">${rhiNb(p.hd_bon)} / ${rhiNb(p.hd_total)}</td>
      <td class="num">${rhiNb(infraPart(p, "hd"), 1)}</td><td class="num">ND</td></tr>`).join("");

  return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">${titre}</div>
    <div class="ph-sub">L'état du bâti des ${rhiNb(M.hd.total)} hôpitaux de district est relevé ; la fonctionnalité de leurs services
      ne l'est pas. Les six services listés ci-dessous restent en ND jusqu'à transmission du relevé.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Hôpitaux de district", rhiNb(M.hd.total), "", "Relevé DIEM " + M.annee, "", "flat", "", true)}
        ${kpi("Bâti en bon état", rhiNb(M.hd.bon), " / " + M.hd.total, cidPct(pBon) + " du parc", rhiNb(M.hd.mauvais) + " en mauvais état", "flat", infraRag(pBon), true)}
        ${kpi("Services relevés", null, "", INFRA_SERVICES.map(s => s.lib.toLowerCase()).join(", "), "", "flat", "na", true)}
        ${kpi("Hôpitaux pleinement fonctionnels", null, "", "Six services présents et en marche", "", "flat", "na", true)}
      </div>
      ${card("Services attendus dans un hôpital de district", "Fonctionnalité par service", `
        <table class="dt"><thead><tr><th>Service</th><th>Ce qu'il conditionne</th><th class="rhi-r">Hôpitaux couverts</th></tr></thead>
        <tbody>${INFRA_SERVICES.map(sv => `<tr><td class="l"><strong>${sv.lib}</strong></td><td>${sv.det}</td>
          <td class="num">ND</td></tr>`).join("")}</tbody></table>`,
        "")}
      ${card("Grille par province", "État du bâti relevé, fonctionnalité non relevée", `
        <div class="cid-table-defile"><table class="dt"><thead><tr>
          <th>Province</th><th class="rhi-r">HD</th><th class="rhi-r">Bâti en bon état</th>
          <th class="rhi-r">Part (%)</th><th class="rhi-r">Services relevés</th></tr></thead>
        <tbody>${lignes}</tbody></table></div>`,
        "")}
    </div>` };
};

/* ==============================================================
   ANALYSE APPROFONDIE
   Coherence entre echelons d'une province, concentration du parc en
   mauvais etat, etat selon la taille du reseau, croisement au district.
============================================================== */
/* Rangs moyens (ex aequo partages), pour la correlation de Spearman. */
function infraRangs(vals) {
  const o = vals.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const r = new Array(vals.length);
  for (let i = 0; i < o.length;) {
    let j = i; while (j + 1 < o.length && o[j + 1].v === o[i].v) j++;
    for (let k = i; k <= j; k++) r[o[k].i] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}
function infraPearson(x, y) {
  const n = x.length; if (n < 3) return null;
  const mx = x.reduce((a, v) => a + v, 0) / n, my = y.reduce((a, v) => a + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}
function infraStat(l, v, d) { return `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`; }

VIEWS["diem-dd"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Analyse approfondie"];
  const tag = "Analyse approfondie · Infrastructures";
  if (!INFRA) return rhiAttente(crumbs, tag, "Analyse approfondie du parc sanitaire", INFRA_ABSENT, "Relevé DIEM");
  const M = INFRA.meta, PR = INFRA.provinces;

  /* 1. Coherence entre echelons d'une meme province */
  const coh = PR.map(p => ({ p, cs: infraPart(p, "cs"), hd: infraPart(p, "hd") }))
    .filter(x => x.cs != null && x.hd != null)
    .map(x => Object.assign(x, { ecart: x.cs - x.hd }));
  const divergent = coh.slice().sort((a, b) => Math.abs(b.ecart) - Math.abs(a.ecart)).slice(0, 6);
  const rho = infraPearson(infraRangs(coh.map(x => x.cs)), infraRangs(coh.map(x => x.hd)));

  /* 2. Concentration des structures en mauvais etat */
  const bes = PR.map(p => ({ p, hp: p.hp_etat === "bon" ? 0 : 1 }))
    .map(x => Object.assign(x, { n: x.p.cs_mauvais + x.p.hd_mauvais + x.hp }))
    .sort((a, b) => b.n - a.n);
  const totBes = bes.reduce((a, x) => a + x.n, 0);
  let cum = 0, n80 = 0;
  for (const x of bes) { cum += x.n; n80++; if (cum >= 0.8 * totBes) break; }
  const part5 = totBes ? bes.slice(0, 5).reduce((a, x) => a + x.n, 0) / totBes * 100 : null;

  /* 3. Etat du parc selon la taille du reseau de centres de sante (parts ponderees) */
  const dens = PR.map(p => ({ p, cs: p.cs_total, part: infraPart(p, "cs") })).sort((a, b) => b.cs - a.cs);
  const groupe = g => ({ cs: rhiSomme(g.map(x => x.p), "cs_total"), part: rhiSomme(g.map(x => x.p), "cs_bon") / rhiSomme(g.map(x => x.p), "cs_total") * 100 });
  const gros = groupe(dens.slice(0, 8)), petits = groupe(dens.slice(-8));

  /* 4. Croisement au district : etat de l'hopital et part de CS en bon etat */
  const CR = M.croisement || {};
  const dsAp = (INFRA.districts || []).filter(x => x.hd && x.t);
  const partCs = x => x.b / x.t * 100;
  const vCs = dsAp.map(partCs).sort((a, b) => a - b);
  const medCs = vCs.length ? (vCs.length % 2 ? vCs[(vCs.length - 1) / 2] : (vCs[vCs.length / 2 - 1] + vCs[vCs.length / 2]) / 2) : null;
  const quad = { bh: [], bb: [], mh: [], mb: [] };
  dsAp.forEach(x => { quad[(x.hd === "bon" ? "b" : "m") + (partCs(x) >= medCs ? "h" : "b")].push(x); });
  const a11 = quad.bh.length, a10 = quad.bb.length, a01 = quad.mh.length, a00 = quad.mb.length;
  const den = Math.sqrt((a11 + a10) * (a01 + a00) * (a11 + a01) * (a10 + a00));
  const phi = den ? (a11 * a00 - a10 * a01) / den : null;
  const nomP = {}; PR.forEach(p => { nomP[p.id] = cidProvNom(p.id); });
  const pires = quad.mb.slice().sort((x, y) => partCs(x) - partCs(y)).slice(0, 8);

  /* 5. Ecarts releves au controle (meta.anomalies), affiches sans correction */
  const AN = M.anomalies || {};
  const dbl = AN.doublon_district || null, nom = AN.cs_nommes || null;
  const ecarts = [];
  if (dbl) ecarts.push(`Le district d'${dbl.nom} figure sous ${dbl.provinces.join(" et ")} avec les mêmes effectifs, soit ${rhiNb(dbl.cs)} centres de santé comptés deux fois dans le total national. ${dbl.note}`);
  if (nom) ecarts.push(`Les listes nominatives totalisent ${rhiNb(M.cs.total - (nom.bon + nom.mauvais))} centres de santé de moins que les colonnes de comptage : ${rhiNb(nom.bon)} noms pour ${rhiNb(nom.bon_compte)} comptés en bon état, ${rhiNb(nom.mauvais)} pour ${rhiNb(nom.mauvais_compte)} en mauvais état.`);
  if (CR.ndj_ecarte) ecarts.push(`Les ${CR.ndj_ecarte} districts de N'Djamena ne sont pas croisés : la liste des centres de santé les désigne par leur numéro d'arrondissement, le relevé des hôpitaux par des noms de quartier.`);

  const tblCoh = divergent.map(x => `
    <tr><td class="l"><strong>${cidProvNom(x.p.id)}</strong></td>
      <td class="num">${rhiNb(x.cs, 1)}</td><td class="num">${rhiNb(x.hd, 1)}</td>
      <td class="num">${rhiSigne(x.ecart, 1)}</td><td>${infraEtatHp(x.p)}</td>
      <td>${x.ecart > 0 ? "centres de santé mieux tenus que les hôpitaux de district" : "hôpitaux de district mieux tenus que les centres de santé"}</td></tr>`).join("");

  const tblBes = bes.slice(0, 10).map(x => `
    <tr><td class="l"><strong>${cidProvNom(x.p.id)}</strong></td>
      <td class="num">${rhiNb(x.p.cs_mauvais)}</td><td class="num">${rhiNb(x.p.hd_mauvais)}</td>
      <td class="num">${x.hp}</td><td class="num"><strong>${rhiNb(x.n)}</strong></td>
      <td class="num">${rhiNb(x.n / totBes * 100, 1)}</td></tr>`).join("");

  return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">Analyse approfondie du parc sanitaire</div>
    <div class="ph-sub">Cohérence entre échelons d'une même province, concentration des structures en mauvais état, état du parc selon
      la taille du réseau et croisement au district. Source : ${M.source}.</div></div>
    <div class="content">
      ${card("Écart entre échelons d'une même province", "Part en bon état (%) des centres de santé et des hôpitaux de district, six provinces les plus divergentes", `
        <table class="dt"><thead><tr><th>Province</th><th class="rhi-r">Centres de santé</th>
          <th class="rhi-r">Hôpitaux de district</th><th class="rhi-r">Écart (points)</th>
          <th>Hôpital de province</th><th>Lecture</th></tr></thead>
        <tbody>${tblCoh}</tbody></table>
        <p class="rhi-note">Corrélation de rang de Spearman entre les deux parts, sur ${coh.length} provinces : ${rhiNb(rho, 2)}
          (1 : même classement aux deux échelons, 0 : aucun lien de rang).</p>`, "")}

      ${card("Concentration des structures en mauvais état", "Tous échelons confondus, dix provinces les plus concernées", `
        <table class="dt"><thead><tr><th>Province</th><th class="rhi-r">CS</th><th class="rhi-r">HD</th>
          <th class="rhi-r">HP</th><th class="rhi-r">Total</th><th class="rhi-r">Part du total (%)</th></tr></thead>
        <tbody>${tblBes}</tbody></table>
        <p class="rhi-note">${rhiNb(totBes)} structures en mauvais état ou endommagées. ${n80} provinces sur ${PR.length} en portent
          80 %, les cinq premières ${cidPct(part5)}. Un hôpital et un centre de santé comptent chacun pour une structure :
          le classement ne vaut pas estimation de coût.</p>`, "")}

      ${card("État du parc selon la taille du réseau", "Part pondérée de centres de santé en bon état, huit provinces au plus grand et au plus petit réseau", `
        <div class="ddx-stats">
          ${infraStat("Huit provinces au réseau le plus grand", rhiNb(gros.cs) + " CS", cidPct(gros.part) + " en bon état")}
          ${infraStat("Huit provinces au réseau le plus petit", rhiNb(petits.cs) + " CS", cidPct(petits.part) + " en bon état")}
          ${infraStat("Écart entre les deux groupes", rhiNb(gros.part - petits.part, 1) + " points", "grands réseaux moins petits réseaux")}
        </div>
        <div class="ddx-barres">
          ${dens.map(x => `<div class="ddx-l"><div class="ddx-l-n">${cidProvNom(x.p.id)}</div>
            <div class="ddx-l-b"><span class="${infraStClasse(x.part)}" style="width:${Math.max(2, Math.round(x.cs / dens[0].cs * 100))}%" title="${cidPctTexte(x.part)} en bon état"></span></div>
            <div class="ddx-l-v">${rhiNb(x.cs)}</div></div>`).join("")}
        </div>
        ${infraLegende("cs")}
        <p class="rhi-note">Longueur de la barre : nombre de centres de santé de la province. Couleur : part de ces centres en bon état.</p>`, "")}

      ${card("Hôpital de district et réseau de centres de santé", dsAp.length + " districts croisés · médiane de la part de CS en bon état : " + cidPct(medCs), `
        <div class="ddx-stats">
          ${infraStat("Hôpital en bon état, réseau à la médiane ou au-dessus", a11, "districts")}
          ${infraStat("Hôpital en bon état, réseau sous la médiane", a10, "districts")}
          ${infraStat("Hôpital en mauvais état, réseau à la médiane ou au-dessus", a01, "districts")}
          ${infraStat("Hôpital en mauvais état, réseau sous la médiane", a00, "districts")}
        </div>
        <p class="rhi-note">Coefficient phi du tableau deux par deux : ${rhiNb(phi, 2)} (0 : état de l'hôpital et état du réseau indépendants).</p>
        <table class="dt"><thead><tr><th>District</th><th>Province</th><th class="rhi-r">CS en bon état</th>
          <th class="rhi-r">Part (%)</th><th>Hôpital de district</th></tr></thead>
        <tbody>${pires.map(x => `<tr><td class="l"><strong>${x.d}</strong></td><td>${nomP[x.p] || x.p}</td>
          <td class="num">${rhiNb(x.b)} / ${rhiNb(x.t)}</td>
          <td class="num"><span class="pill ${infraRag(partCs(x))}">${rhiNb(partCs(x), 1)}</span></td>
          <td>mauvais état</td></tr>`).join("")}</tbody></table>`, "")}

      ${card("Périmètre et limites du relevé", "Comptes et écarts relevés au contrôle", `
        <div class="ddx-stats">
          ${infraStat("Districts dans la liste des centres de santé", rhiNb(M.n_districts_liste), dbl ? "dont un doublon (" + dbl.nom + ")" : "")}
          ${infraStat("Hôpitaux de district relevés", rhiNb(M.hd.total), "relevé des hôpitaux")}
          ${infraStat("Districts croisés entre les deux sources", rhiNb(CR.apparies), CR.flous != null ? "dont " + rhiNb(CR.flous) + " par rapprochement orthographique" : "")}
          ${infraStat("Centres de santé nommés", nom ? rhiNb(nom.bon + nom.mauvais) : "ND", "pour " + rhiNb(M.cs.total) + " comptés")}
          ${infraStat("États relevés", "deux", "bon ou mauvais, sans degré")}
        </div>
        ${ecarts.length ? `<p class="rhi-note"><strong>${ecarts.length === 1 ? "Un écart relevé" : rhiNb(ecarts.length) + " écarts relevés"} au contrôle, affichés sans correction.</strong></p>`
          + ecarts.map(e => `<p class="rhi-note">${e}</p>`).join("") : ""}`, "")}
      ${diemRecoupement()}
    </div>` };
};

/* Releve DIEM (bati) et inventaire de la chaine du froid (equipement) :
   deux collectes distinctes, posees cote a cote. */
function diemRecoupement() {
  if (typeof CCE === "undefined" || !CCE || !INFRA) return "";
  const M = INFRA.meta, C = CCE.meta;
  const parc = M.cs.total + M.hd.total + M.hp.total;
  const lignes = [
    ["Structures", rhiNb(parc) + " structures recensées", rhiNb(C.n_fosa) + " formations dotées d'au moins un appareil",
     "Rapport des deux comptes : " + cidPct(C.n_fosa / parc * 100) + " ; les listes ne sont pas rapprochées nom à nom"],
    ["Districts", rhiNb(M.n_districts_liste), rhiNb(C.n_districts), "Découpages différents, notamment à N'Djamena"],
    ["Version", "Relevé " + M.annee, C.version, "Collectes et années distinctes"],
    ["Unité décrite", "Le bâtiment et son état", "L'appareil et son état de marche", "Les deux états ne se déduisent pas l'un de l'autre"]
  ];
  return card("Parc bâti et inventaire de la chaîne du froid", "Relevé DIEM et inventaire national, côte à côte",
    '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr><th class="rhi-l">Dimension</th><th class="rhi-l">Relevé DIEM</th>'
    + '<th class="rhi-l">Inventaire chaîne du froid</th><th class="rhi-l">Lecture</th></tr></thead><tbody>'
    + lignes.map(l => '<tr>' + l.map(c => '<td class="rhi-l">' + c + '</td>').join("") + '</tr>').join("")
    + '</tbody></table></div>', "Source : " + String(C.source).replace(/analyse de gap/, "analyse des écarts") + ".");
}

VIEWS["diem-prov"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Lecture provinciale"];
  const tag = "Infrastructures sanitaires · DIEM";
  if (!INFRA) return rhiAttente(crumbs, tag, "État du parc par province", INFRA_ABSENT, "Relevé DIEM");
  const niv = INFRA_NIV[state.infraNiv] ? state.infraNiv : "cs";
  const onglets = `<div class="chc-tabs">${Object.keys(INFRA_NIV).map(k =>
    `<button class="chc-tab ${niv === k ? "on" : ""}" onclick="setInfraNiv('${k}')">${INFRA_NIV[k].lib}</button>`).join("")}</div>`;

  const tri = INFRA.provinces.slice().sort(niv === "hp"
    ? (a, b) => (a.hp_etat === b.hp_etat ? cidProvNom(a.id).localeCompare(cidProvNom(b.id)) : a.hp_etat === "bon" ? 1 : -1)
    : infraTriNd(p => infraPart(p, niv)));
  const lignes = tri.map(p => niv === "hp"
    ? `<tr><td class="l"><strong>${cidProvNom(p.id)}</strong></td><td>${p.hp_nom}</td>
        <td><span class="pill ${p.hp_etat === "bon" ? "green" : "orange"}">${infraEtatHp(p)}</span></td></tr>`
    : `<tr><td class="l"><strong>${cidProvNom(p.id)}</strong></td>
        <td class="num">${rhiNb(p[niv + "_bon"])}</td><td class="num">${rhiNb(p[niv + "_mauvais"])}</td><td class="num">${rhiNb(p[niv + "_total"])}</td>
        <td class="num"><span class="pill ${infraRag(infraPart(p, niv))}">${rhiNb(infraPart(p, niv), 1)}</span></td></tr>`).join("");
  const entete = niv === "hp"
    ? `<tr><th>Province</th><th>Hôpital</th><th>État</th></tr>`
    : `<tr><th>Province</th><th class="rhi-r">Bon état</th><th class="rhi-r">Mauvais état</th>
       <th class="rhi-r">Total</th><th class="rhi-r">Part en bon état (%)</th></tr>`;

  /* Districts : disponibles pour le seul echelon des centres de sante. */
  const partD = x => x.t ? x.b / x.t * 100 : null;
  const ds = INFRA.districts.slice().sort(infraTriNd(partD)).slice(0, 12);
  const nomP = {}; INFRA.provinces.forEach(p => { nomP[p.id] = cidProvNom(p.id); });

  return { crumbs, html: `<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">État du parc par province</div>
    <div class="ph-sub">Le parc à chaque échelon, province par province. Les hôpitaux de province sont relevés en état,
      les deux autres échelons en effectifs.</div></div>
    <div class="content">
      ${onglets}
      <div class="g-2-1">
        ${card("Carte du parc · " + INFRA_NIV[niv].lib, niv === "hp" ? "Un hôpital par province" : "Part des structures en bon état",
          infraCarte(niv) + infraLegende(niv), "Source : relevé DIEM " + INFRA.meta.annee + ".")}
        ${card("Classement · " + INFRA_NIV[niv].lib, niv === "hp" ? "Hôpitaux endommagés en tête" : "De la part en bon état la plus basse à la plus haute",
          `<div class="cid-table-defile"><table class="dt"><thead>${entete}</thead><tbody>${lignes}</tbody></table></div>`, "")}
      </div>
      ${niv === "cs" ? card("Districts les plus dégradés", "Douze districts dont la part de centres de santé en bon état est la plus basse", `
        <table class="dt"><thead><tr><th>District</th><th>Province</th><th class="rhi-r">Bon état</th>
          <th class="rhi-r">Total</th><th class="rhi-r">Part (%)</th></tr></thead>
        <tbody>${ds.map(x => `<tr><td class="l"><strong>${x.d}</strong></td><td>${nomP[x.p] || x.p}</td>
          <td class="num">${rhiNb(x.b)}</td><td class="num">${rhiNb(x.t)}</td>
          <td class="num"><span class="pill ${infraRag(partD(x))}">${rhiNb(partD(x), 1)}</span></td></tr>`).join("")}</tbody></table>`,
        "") : ""}
    </div>` };
};
