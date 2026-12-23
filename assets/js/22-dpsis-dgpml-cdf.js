"use strict";
/* ==============================================================
   DPSIS : completude et promptitude sur releve reel
============================================================== */
VIEWS["dpsis-comp"] = () => {
  const crumbs = ["Système d'Information", "Complétude & promptitude"];
  const et = `<div class="ph"><div class="ph-tag">Rapportage de routine · DPSIS</div><div class="ph-title">Complétude et promptitude du rapportage</div>`;
  if (!DPSISQ) return { crumbs, html: et + `<div class="ph-sub">Données DPSIS en cours de chargement.</div></div>` };
  const derP = DPSISQ.meta.derniere_periode_couverte;
  let per = cidPerCourante();
  const hors = state.periodMode !== "month" || per < "2026-01" || per > derP;
  const perAff = hors ? derP : per;
  const nat = (DPSISQ.valeurs[perAff] || {})["National"] || {};
  const lireN = (sys, ch) => nat[sys] && nat[sys][ch] != null ? nat[sys][ch] : null;
  const volNat = (DPSISQ.volumes[perAff] || {})["National"] || null;
  const sommeVol = (cle) => {
    if (volNat && volNat[cle] != null) return volNat[cle];
    let s = 0, vu = false;
    Object.keys(PROV_CANON).forEach(id => {
      const u = (DPSISQ.volumes[perAff] || {})[PROV_CANON[id]];
      if (u && u[cle] != null) { s += u[cle]; vu = true; }
    });
    return vu ? s : null;
  };
  const csA = sommeVol("cs_attendus"), csS = sommeVol("cs_saisis"), hA = sommeVol("hdhp_attendus"), hS = sommeVol("hdhp_saisis");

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
    const u = (DPSISQ.valeurs[perAff] || {})[PROV_CANON[id]];
    valProv[id] = u && u.rma_global && u.rma_global.comp != null ? Math.round(u.rma_global.comp) : null;
  });
  const pires = Object.keys(valProv).filter(id => valProv[id] != null).sort((a, b) => valProv[a] - valProv[b]).slice(0, 8);

  const lgnSys = [["rma_cs", "Centres de santé"], ["rma_hdhp", "Hôpitaux HD et HP"], ["rma_hn", "Hôpitaux nationaux"], ["ids", "Surveillance IDS"], ["vih", "Sites VIH"]].map(([sys, lib]) => {
    const c = lireN(sys, "comp"), p = lireN(sys, "promp");
    const sysDef = DPSISQ.systemes.find(s => s.code === sys) || {};
    const sous = Object.keys(PROV_CANON).filter(id => {
      const u = (DPSISQ.valeurs[perAff] || {})[PROV_CANON[id]];
      return u && u[sys] && u[sys].comp != null && u[sys].comp < 95;
    }).length;
    return `<tr><td class="l">${lib}<div class="cid-sous-lib">${sysDef.perimetre || ""}</div></td>
      <td class="num">${c == null ? "ND" : Math.round(c) + "%"}</td>
      <td class="num">${p == null ? "ND" : Math.round(p) + "%"}</td>
      <td class="num">${sous} / 23</td>
      <td>${c == null ? '<span class="pill na">ND</span>' : `<span class="pill ${pevRag(c, 95)}">${ragLabel(pevRag(c, 95))}</span>`}</td></tr>`;
  }).join("");

  const anomP = (DPSISQ.anomalies || []).filter(a => a.periode === perAff);
  const cs = DPSISQ.carte_sanitaire || {};
  const sommeCS = cle => Object.values(cs).reduce((s, x) => s + (x[cle] || 0), 0);

  return { crumbs, html: et + `<div class="ph-sub">${hors ? `Aucun relevé pour ${periodLabel()} : affichage du dernier mois couvert, ${cidMois(derP)}.` : `Relevé de ${cidMois(perAff)} · série disponible de janvier 2020 à ${cidMois(derP)}.`}</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Complétude RMA globale", lireN("rma_global", "comp") == null ? null : Math.round(lireN("rma_global", "comp")), "%", "Cible : 95% · " + cidMois(perAff), "", "flat", pevRag(lireN("rma_global", "comp"), 95))}
        ${kpi("Promptitude RMA globale", lireN("rma_global", "promp") == null ? null : Math.round(lireN("rma_global", "promp")), "%", "Cible : 90% · " + cidMois(perAff), "", "flat", pevRag(lireN("rma_global", "promp"), 90))}
        ${kpi("Rapports CS saisis", csS == null ? null : cidFmtNb(csS), "", csA == null ? "Attendus ND" : "sur " + cidFmtNb(csA) + " attendus", "", "flat", csS != null && csA ? pevRag(csS / csA * 100, 95) : "na")}
        ${kpi("Rapports HD et HP saisis", hS == null ? null : cidFmtNb(hS), "", hA == null ? "Attendus ND" : "sur " + cidFmtNb(hA) + " attendus", "", "flat", hS != null && hA ? pevRag(hS / hA * 100, 95) : "na")}
      </div>
      <div class="g-2-1">
        ${card("Complétude RMA · 2026 contre 2025", "Série nationale mensuelle, cible 95%", renderLineChart([
          { name: "2026", data: serieNat("comp", 2026), color: "#1F3864", style: "solid" },
          { name: "2025", data: serieNat("comp", 2025), color: "#989A9D", style: "dash" },
        ]), "Source : " + DPSISQ.meta.source)}
        ${card("Promptitude RMA · 2026 contre 2025", "Série nationale mensuelle, cible 90%", renderLineChart([
          { name: "2026", data: serieNat("promp", 2026), color: "#856722", style: "solid" },
          { name: "2025", data: serieNat("promp", 2025), color: "#989A9D", style: "dash" },
        ]), "")}
      </div>
      <div class="g-2-1">
        ${card("Complétude RMA par province · " + cidMois(perAff), "Vert ≥ 95 · jaune ≥ 90 · orange ≥ 80 · rouge en deçà · gris ND",
          cidCarte(valProv, { couleur: v => v == null ? "#C5C7CA" : v >= 95 ? "#2E7D32" : v >= 90 ? "#C9A227" : v >= 80 ? "#D97B29" : "#B3372F" }), "")}
        ${card("Provinces à renforcer", "Huit complétudes les plus basses · " + cidMois(perAff), renderBars(pires.map(id => ({
          label: cidProvNom(id), val: valProv[id], target: 95, rag: pevRag(valProv[id], 95), showVal: valProv[id] + "%"
        }))), "")}
      </div>
      ${card("Rapportage par périmètre · " + cidMois(perAff), "Complétude, promptitude et provinces sous la cible de 95%", `
        <table class="dt"><thead><tr><th>Périmètre</th><th style="text-align:right">Complétude</th><th style="text-align:right">Promptitude</th><th style="text-align:right">Provinces &lt; 95%</th><th>État</th></tr></thead>
        <tbody>${lgnSys}</tbody></table>`,
        "")}
      ${anomP.length ? card("Signalements qualité · " + cidMois(perAff), anomP.length + " valeur(s) hors bornes, affichée(s) sans correction",
        `<div class="cid-anom-liste">` + anomP.slice(0, 8).map(a => `<div>· <strong>${a.unite}</strong> · ${a.systeme}${a.valeur != null ? " : " + a.valeur : ""}, ${a.detail}</div>`).join("") + (anomP.length > 8 ? `<div>… et ${anomP.length - 8} autres, visibles dans la vue Qualité des données.</div>` : "") + `</div>`,
        "") : ""}
      ${card("Carte sanitaire de référence", "Dénominateurs du relevé DPSIS", `
        <div class="cid-strip">
          <div class="cid-strip-item"><div class="cid-strip-val">${cidFmtNb(sommeCS("districts"))}</div><div class="cid-strip-lib">districts</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidFmtNb(sommeCS("hopitaux_district"))}</div><div class="cid-strip-lib">hôpitaux de district</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidFmtNb(sommeCS("hopitaux_provinciaux"))}</div><div class="cid-strip-lib">hôpitaux provinciaux</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidFmtNb(sommeCS("hopitaux_nationaux"))}</div><div class="cid-strip-lib">hôpitaux nationaux</div></div>
          <div class="cid-strip-item"><div class="cid-strip-val">${cidFmtNb(sommeCS("centres_sante_pev"))}</div><div class="cid-strip-lib">centres de santé PEV</div></div>
          <button class="cid-btn-csv" onclick="selectSub('dpsis','dpsis-carte')">Ouvrir le répertoire →</button>
        </div>`, "")}
    </div>` };
};

/* ==============================================================
   DPSIS : qualite des donnees, centre des signalements
============================================================== */
VIEWS["dpsis-qual"] = () => {
  const crumbs = ["Système d'Information", "Qualité des données"];
  const jeux = [
    { l: "DPSIS · complétude et promptitude", a: DPSISQ ? DPSISQ.anomalies : null, vue: ["dpsis", "dpsis-comp"] },
    { l: "DSR · relevé national", a: DSRN ? DSRN.anomalies : null, vue: ["dsr", "dsr-overview"] },
    { l: "DSR · relevé provincial", a: DSRP ? DSRP.anomalies : null, vue: ["dsr", "dsr-mat"] },
    { l: "Surveillance intégrée IDS", a: SURV ? SURV.anomalies : null, vue: ["vacc", "vacc-surv"] },
    { l: "DGPML · stocks", a: DPML ? DPML.anomalies : null, vue: ["dpml", "dpml-dispo"] },
    { l: "PEV · couvertures mensuelles", a: PEVP ? PEVP.anomalies : null, vue: ["vacc", "vacc-couv"] },
    { l: "Référentiel des zones de responsabilité", a: STDS ? STDS.anomalies : null, vue: ["dpsis", "dpsis-carte"] },
  ];
  const total = jeux.reduce((s, j) => s + (j.a ? j.a.length : 0), 0);
  const charges = jeux.filter(j => j.a != null).length;
  const sup100 = jeux.reduce((s, j) => s + (j.a || []).filter(a => String(a.type || "").includes("100") || String(a.type || "").includes("hors_bornes")).length, 0);
  const negatifs = jeux.reduce((s, j) => s + (j.a || []).filter(a => String(a.type || "").includes("negati")).length, 0);

  const lignesJeux = jeux.map(j => `<tr>
    <td class="l">${j.l}</td>
    <td class="num">${j.a == null ? "ND" : j.a.length}</td>
    <td>${j.a == null ? '<span class="pill na">non chargé</span>' : j.a.length === 0 ? '<span class="pill green">aucun signalement</span>' : `<span class="pill ${j.a.length > 50 ? "orange" : "yellow"}">${j.a.length} signalement${j.a.length > 1 ? "s" : ""}</span>`}</td>
    <td><button class="cid-lien" onclick="selectSub('${j.vue[0]}','${j.vue[1]}')">ouvrir la vue</button></td></tr>`).join("");

  const tout = [];
  jeux.forEach(j => (j.a || []).forEach(a => tout.push({
    jeu: j.l, type: a.type || "", periode: a.periode || "", unite: a.unite || a.province || "",
    detail: a.detail || a.indicateur || a.produit || a.systeme || a.maladie || "", valeur: a.valeur != null ? a.valeur : ""
  })));
  tout.sort((a, b) => String(b.periode).localeCompare(String(a.periode)));
  window.__cidCSV["qualite"] = {
    entetes: ["jeu", "type", "periode", "unite", "detail", "valeur"],
    lignes: tout.map(x => [x.jeu, x.type, x.periode, x.unite, x.detail, x.valeur])
  };
  const lignesDetail = tout.slice(0, 30).map(x => `<tr>
    <td class="l" style="max-width:230px">${x.jeu}</td><td>${x.type}</td><td>${x.periode}</td>
    <td>${x.unite}</td><td>${x.detail}</td><td class="num">${x.valeur}</td></tr>`).join("");

  const corrections = STDS && STDS.meta ? STDS.meta.corrections : null;

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Qualité des données · DPSIS</div><div class="ph-title">Centre des signalements qualité</div>
    <div class="ph-sub">Toute valeur hors bornes est affichée telle que transmise et consignée ici, jamais corrigée ni masquée. Ce registre alimente le dialogue avec les directions productrices.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Signalements ouverts", total, "", charges + " jeux de données contrôlés", "", "flat", total ? "orange" : "green")}
        ${kpi("Taux hors bornes", sup100, "", "complétudes ou taux au delà de 100%", "", "flat", sup100 ? "yellow" : "green")}
        ${kpi("Valeurs négatives", negatifs, "", "stocks ou effectifs sous zéro", "", "flat", negatifs ? "yellow" : "green")}
        ${kpi("Corrections référentiel ZR", corrections, "", "rapprochements 2024 vers 2025 documentés", "", "flat", corrections != null ? "green" : "na")}
      </div>
      ${card("Signalements par jeu de données", "État au dernier chargement du tableau de bord", `
        <table class="dt"><thead><tr><th>Jeu de données</th><th style="text-align:right">Signalements</th><th>État</th><th></th></tr></thead>
        <tbody>${lignesJeux}</tbody></table>`, "")}
      ${card("Derniers signalements", "Trente entrées les plus récentes · export complet disponible", `
        <div class="cid-table-defile"><table class="dt"><thead><tr><th>Jeu</th><th>Type</th><th>Période</th><th>Unité</th><th>Détail</th><th style="text-align:right">Valeur</th></tr></thead>
        <tbody>${lignesDetail || '<tr><td colspan="6" class="l">Aucun signalement.</td></tr>'}</tbody></table></div>
        <div style="margin-top:10px">${cidBoutonCSV("qualite", "signalements_qualite_cid.csv")}</div>`,
        "")}
    </div>` };
};

/* ==============================================================
   DPSIS : carte sanitaire et repertoire des formations sanitaires
============================================================== */
VIEWS["dpsis-carte"] = () => {
  const crumbs = ["Système d'Information", "Carte sanitaire · Répertoire"];
  const et = `<div class="ph"><div class="ph-tag">Carte sanitaire · DPSIS</div><div class="ph-title">Répertoire national des formations sanitaires</div>`;
  if (!FOSAR) return { crumbs, html: et + `<div class="ph-sub">Répertoire en cours de chargement.</div></div>` };
  const q = (window.__fosaQ || "").trim();
  const provSel = window.__fosaProv || null;

  const nFosa = {};
  Object.keys(PROV_CANON).forEach(id => {
    const p = FOSAR.provinces[PROV_CANON[id]];
    nFosa[id] = p ? p.n_fosa : null;
  });

  let resultats = [];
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
  const lignes = resultats.slice(0, 200).map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="l">${r[2]}</td></tr>`).join("");

  const std24 = STDS && STDS.annees && STDS.annees["2024"] ? STDS.annees["2024"].national : null;

  return { crumbs, html: et + `<div class="ph-sub">${cidFmtNb(FOSAR.meta.n_fosa)} formations sanitaires rattachées à ${FOSAR.meta.n_districts} districts et 23 délégations provinciales. Recherche plein texte et export CSV.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Formations sanitaires", cidFmtNb(FOSAR.meta.n_fosa), "", "répertoire DPSIS", "", "flat", "green")}
        ${kpi("Districts sanitaires", FOSAR.meta.n_districts, "", "présents dans le répertoire", "", "flat", "green")}
        ${kpi("Zones de responsabilité", std24 ? cidFmtNb(std24.zr) : null, "", "référentiel ZR 2024", "", "flat", std24 ? "green" : "na")}
        ${kpi("Population de référence", std24 ? cidFmtNb(std24.pop) : null, "", "référentiel ZR 2024 · cible 0-11 mois " + (std24 ? cidFmtNb(std24.cible) : "ND"), "", "flat", std24 ? "green" : "na")}
      </div>
      <div class="g-2-1">
        ${card("Formations sanitaires par province", "Cliquer une province pour restreindre le répertoire · teinte selon le volume",
          cidCarte(nFosa, { couleur: cidEchelleVolume(nFosa), format: v => v == null ? "ND" : cidFmtNb(v) + " FOSA", clic: "cidFosaClic" }), "Source : " + FOSAR.meta.source)}
        ${card("Recherche dans le répertoire", provSel ? "Province : " + cidProvNom(provSel) + " · cliquer à nouveau la carte pour changer" : "Toutes provinces", `
          <div class="cid-recherche">
            <input id="cid-fosa-q" class="cid-input" type="text" placeholder="Nom de FOSA, district ou province…" value="${q.replace(/"/g, "&quot;")}"
              onkeydown="if(event.key==='Enter'){window.__fosaQ=this.value;renderMain();}">
            <button class="cid-btn-csv" onclick="window.__fosaQ=document.getElementById('cid-fosa-q').value;renderMain()">Rechercher</button>
            ${provSel ? `<button class="cid-btn-csv" onclick="window.__fosaProv=null;renderMain()">Retirer le filtre</button>` : ""}
          </div>
          ${q.length >= 2 || provSel ? `
            <div class="cid-res-note">${cidFmtNb(nRes)} résultat${nRes > 1 ? "s" : ""}${nRes > 200 ? ", 200 affichés, export complet disponible" : ""}</div>
            <div class="cid-table-defile"><table class="dt"><thead><tr><th>Province</th><th>District</th><th>Formation sanitaire</th></tr></thead>
            <tbody>${lignes || '<tr><td colspan="3" class="l">Aucun résultat.</td></tr>'}</tbody></table></div>
            <div style="margin-top:10px">${cidBoutonCSV("fosa", "repertoire_fosa.csv")}</div>`
          : `<div class="cid-res-note">Saisir au moins deux caractères, ou cliquer une province sur la carte.</div>`}`, "")}
      </div>
    </div>` };
};
function cidFosaClic(id) { window.__fosaProv = id; renderMain(); }

/* ==============================================================
   DGPML : stocks de fin de mois
============================================================== */
/* ==============================================================
   CHAINE DU FROID · INVENTAIRE NATIONAL DES EQUIPEMENTS
   Releve descendant a l'appareil : 2 757 equipements, leur formation
   sanitaire, leur district, leur etat, leur source d'energie, leur
   annee d'installation, leur capacite et leur annee de remplacement
   prevue. Source : outil OMS d'inventaire et d'analyse de gap,
   version finale du 26 mars 2026 sur le releve 2024.
   Le parc froid est un equipement : il se lit avec le parc bati de la
   DIEM, non a cote. C'est pourquoi il entre dans cette section et non
   dans celle du programme de vaccination, qui en est l'usager.
============================================================== */
let CCE = null;
cidJSON("cce_inventaire.json")
  .then(j => { CCE = j; if (String(state.sub).indexOf("diem") === 0) renderMain(); }).catch(() => {});

const CDF_VUES = { carte: "Carte", tableau: "Tableau", croise: "Croisement" };
function cdfSel() {
  return {
    vue: window.__cdfVue || "carte",
    mes: window.__cdfMes || "part_hs",
    prov: window.__cdfProv || "*"
  };
}
/* Trois lectures d'un meme parc. La panne dit ce qui ne fonctionne pas
   aujourd'hui, la couverture dit ce qui n'a jamais ete equipe : ce sont
   deux manques differents et ils n'appellent pas la meme reponse. */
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
  if (v == null || !b.length) return "#C6C8CB";
  let k = 0; while (k < b.length && v >= b[k]) k++;
  return INFRA_PAL[sens > 0 ? k : 4 - k];
}

VIEWS["diem-cdf"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Chaîne du froid"];
  const et = '<div class="ph"><div class="ph-tag">Chaîne du froid · DIEM et DLMVSE</div>'
    + '<div class="ph-title">État du parc froid</div>';
  if (!CCE) return { crumbs: crumbs, html: et + '<div class="ph-sub">Inventaire en cours de chargement.</div></div>' };

  const S = cdfSel(), M = CCE.meta, N = CCE.national;
  const def = CDF_MESURES.filter(x => x.c === S.mes)[0];
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const d2 = x => x == null ? "ND" : String(Math.round(x * 100) / 100).replace(".", ",");
  const fmt = (v, u) => v == null ? "ND" : (u === "" ? d2(v) : d1(v) + (u === "%" ? " %" : " " + u));

  const bornes = cdfBornes(S.mes);
  const vals = {}; CCE.provinces.forEach(p => { vals[p.id] = cdfVal(p, S.mes); });
  const dispo = CCE.provinces.map(p => vals[p.id]).filter(x => x != null).sort((a, b) => a - b);
  const med = dispo.length ? dispo[Math.floor(dispo.length / 2)] : null;

  const barre = '<div class="fn-f">'
    + cidListeFiltre("Mesure", CDF_MESURES.map(x => ({ v: x.c, l: x.l })), "__cdfMes", S.mes)
    + cidListeFiltre("Province", [{ v: "*", l: "Toutes" }].concat(
        CCE.provinces.slice().sort((a, b) => cidProvNom(a.id).localeCompare(cidProvNom(b.id)))
          .map(p => ({ v: p.id, l: cidProvNom(p.id) }))), "__cdfProv", S.prov)
    + '</div>'
    + '<div class="si-bascule">' + Object.keys(CDF_VUES).map(function (k) {
        return '<button class="si-bt' + (k === S.vue ? " on" : "")
          + '" onclick="window.__cdfVue=\'' + k + '\';renderMain()">' + CDF_VUES[k] + '</button>';
      }).join("") + '</div>';

  const legende = bornes.length ? '<div class="fn-lg">'
    + ["cinquième le moins favorable", "deuxième cinquième", "cinquième médian", "quatrième cinquième", "cinquième le plus favorable"]
      .map(function (l, k) { return '<span><i style="background:'
        + INFRA_PAL[def.sens > 0 ? k : 4 - k] + '"></i>' + l + '</span>'; }).join("")
    + '</div>' : "";

  let corps = "", sousTitre = "", note = "";
  const sel = S.prov === "*" ? null : CCE.provinces.filter(p => p.id === S.prov)[0];

  if (S.vue === "carte") {
    const paths = Object.keys(PROVINCE_PATHS).map(function (id) {
      const v = vals[id];
      return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + cdfCoul(v, bornes, def.sens)
        + '" stroke="' + (S.prov === id ? "#181A1D" : "#EDEFF2") + '" stroke-width="' + (S.prov === id ? 3 : 1.4) + '"'
        + ' style="cursor:pointer" onclick="window.__cdfProv=\'' + (S.prov === id ? "*" : id) + '\';renderMain()">'
        + '<title>' + cidProvNom(id) + ' · ' + fmt(v, def.u) + '</title></path>';
    }).join("");
    const lab = Object.keys(PROVINCE_PATHS).map(function (id) {
      const c = CID_CENTROIDES[id]; if (!c || vals[id] == null) return "";
      const nom = cidProvNom(id).replace(/^(Mayo[- ]Kebbi|Logone|Ennedi)[- ](.)\S*/, "$1-$2.");
      return '<g class="cid-map-lbl" pointer-events="none"><text x="' + c[0] + '" y="' + (c[1] - 5)
        + '" text-anchor="middle">' + nom + '</text><text x="' + c[0] + '" y="' + (c[1] + 10)
        + '" text-anchor="middle" class="v">' + (def.u === "" ? d2(vals[id]) : d1(vals[id])) + '</text></g>';
    }).join("");
    corps = '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte">' + paths + lab + '</svg>' + legende;
    sousTitre = def.sub + " · unité : " + (def.u || "appareils");
    note = "Cliquer une province la retient pour les autres lectures ; un second clic la relâche.";
  }

  if (S.vue === "tableau") {
    const L = CCE.provinces.slice().sort((a, b) => (cdfVal(b, S.mes) == null ? -1e9 : cdfVal(b, S.mes)) - (cdfVal(a, S.mes) == null ? -1e9 : cdfVal(a, S.mes)));
    corps = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
      + '<th>Province</th><th>Appareils</th><th>Marche bien</th><th>Réparation</th><th>Panne</th>'
      + '<th>Formations dotées</th><th>Parc DIEM</th><th>Couverture</th><th>Âge moyen</th><th>Capacité +5 °C</th></tr></thead><tbody>'
      + L.map(function (p) {
          const on = S.prov === p.id;
          return '<tr' + (on ? ' style="background:var(--royal-tint)"' : "") + '>'
            + '<td style="text-align:left;cursor:pointer" onclick="window.__cdfProv=\'' + (on ? "*" : p.id) + '\';renderMain()">'
            + cidProvNom(p.id) + '</td>'
            + '<td>' + nb(p.n) + '</td><td>' + nb(p.mb) + '</td><td>' + nb(p.mr) + '</td>'
            + '<td>' + nb(p.ar) + (p.ar ? ' <span style="color:var(--muted)">(' + d1(p.part_hs) + ' %)</span>' : "") + '</td>'
            + '<td>' + nb(p.fosa) + '</td><td>' + nb(p.parc) + '</td><td>' + d1(p.couv_parc) + ' %</td>'
            + '<td>' + d1(p.age_moy) + '</td><td>' + nb(p.cap5) + ' L</td></tr>';
        }).join("")
      + '</tbody></table></div>';
    sousTitre = "Les vingt-trois provinces, classées sur la mesure retenue";
    note = "Le parc DIEM est le nombre de structures relevées par la direction des infrastructures : "
      + "centres de santé, hôpitaux de district et hôpital de province. La couverture rapporte les formations "
      + "dotées d'au moins un appareil à ce parc.";
  }

  if (S.vue === "croise") {
    /* Deux manques, un seul graphique. L'axe horizontal porte ce qui n'a
       jamais ete equipe, l'axe vertical ce qui l'a ete et ne marche plus.
       Une province peut etre mal placee sur l'un et bien sur l'autre :
       c'est precisement ce que la lecture doit rendre visible. */
    const W = 860, H = 380, mx = 62, my = 34;
    const X = CCE.provinces.map(p => p.couv_parc).filter(x => x != null);
    const Y = CCE.provinces.map(p => p.part_hs).filter(x => x != null);
    const x0 = Math.floor(Math.min.apply(null, X) / 5) * 5, x1 = Math.ceil(Math.max.apply(null, X) / 5) * 5;
    const y1 = Math.ceil(Math.max.apply(null, Y) / 2) * 2;
    const px = v => mx + (v - x0) / (x1 - x0) * (W - mx - 26);
    const py = v => H - my - v / y1 * (H - my - 26);
    const medX = X.slice().sort((a, b) => a - b)[Math.floor(X.length / 2)];
    const medY = Y.slice().sort((a, b) => a - b)[Math.floor(Y.length / 2)];
    const pts = CCE.provinces.filter(p => p.couv_parc != null && p.part_hs != null).map(function (p) {
      const on = S.prov === p.id;
      const crit = p.couv_parc < medX && p.part_hs > medY;
      const nom = cidProvNom(p.id).replace(/^(Mayo[- ]Kebbi|Logone|Ennedi)[- ](.)\S*/, "$1-$2.");
      return '<g style="cursor:pointer" onclick="window.__cdfProv=\'' + (on ? "*" : p.id) + '\';renderMain()">'
        + '<circle cx="' + px(p.couv_parc).toFixed(1) + '" cy="' + py(p.part_hs).toFixed(1) + '" r="' + (on ? 8 : 5.5)
        + '" fill="' + (crit ? "#B3372F" : "#4B6A8A") + '" fill-opacity="' + (on ? 1 : .78)
        + '" stroke="#EDEFF2" stroke-width="1.4"><title>' + cidProvNom(p.id) + ' · couverture '
        + d1(p.couv_parc) + ' % · hors service ' + d1(p.part_hs) + ' %</title></circle>'
        + ((crit || on) ? '<text x="' + (px(p.couv_parc) + 9).toFixed(1) + '" y="' + (py(p.part_hs) + 3.5).toFixed(1)
          + '" font-size="10" fill="var(--ink)">' + nom + '</text>' : "")
        + '</g>';
    }).join("");
    const grille = [0, .25, .5, .75, 1].map(function (f) {
      const v = y1 * f;
      return '<line x1="' + mx + '" y1="' + py(v).toFixed(1) + '" x2="' + (W - 26) + '" y2="' + py(v).toFixed(1)
        + '" stroke="var(--border-2)" stroke-width="1"/>'
        + '<text x="' + (mx - 8) + '" y="' + (py(v) + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--muted)">'
        + d1(v) + ' %</text>';
    }).join("");
    const axeX = [x0, (x0 + x1) / 2, x1].map(function (v) {
      return '<text x="' + px(v).toFixed(1) + '" y="' + (H - my + 16) + '" text-anchor="middle" font-size="10" fill="var(--muted)">'
        + d1(v) + ' %</text>';
    }).join("");
    corps = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">' + grille
      + '<line x1="' + px(medX).toFixed(1) + '" y1="20" x2="' + px(medX).toFixed(1) + '" y2="' + (H - my)
      + '" stroke="var(--border-2)" stroke-dasharray="4 3"/>'
      + '<line x1="' + mx + '" y1="' + py(medY).toFixed(1) + '" x2="' + (W - 26) + '" y2="' + py(medY).toFixed(1)
      + '" stroke="var(--border-2)" stroke-dasharray="4 3"/>'
      + pts + axeX
      + '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="10.5" fill="var(--muted)">'
      + 'Couverture du parc de structures</text>'
      + '<text x="14" y="16" font-size="10.5" fill="var(--muted)">Part hors service</text></svg>'
      + '<div class="fn-lg"><span><i style="background:#B3372F"></i>sous la médiane sur la couverture et au-dessus sur la panne</span>'
      + '<span><i style="background:#4B6A8A"></i>autres provinces</span></div>';
    sousTitre = "Ce qui n'a jamais été équipé, contre ce qui l'a été et ne marche plus";
    note = "Les deux traits marquent les médianes. Le quart supérieur gauche réunit les provinces qui cumulent "
      + "un parc peu couvert et une panne fréquente : elles appellent à la fois une dotation et un appui à l'entretien.";
  }

  const critiques = CCE.provinces.filter(p => p.couv_parc != null && p.part_hs != null)
    .filter(function (p) {
      const X = CCE.provinces.map(q => q.couv_parc).filter(x => x != null).sort((a, b) => a - b);
      const Y = CCE.provinces.map(q => q.part_hs).filter(x => x != null).sort((a, b) => a - b);
      return p.couv_parc < X[Math.floor(X.length / 2)] && p.part_hs > Y[Math.floor(Y.length / 2)];
    });

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">' + nb(M.n_equipements) + ' appareils recensés dans '
      + nb(M.n_fosa) + ' formations sanitaires et ' + nb(M.n_districts) + ' districts. '
      + d1(N.part_fonct) + ' % marchent sans réserve, ' + d1(N.part_hs) + ' % sont à l\'arrêt pour panne. '
      + 'Relevé ' + M.version.replace("VF du ", "arrêté au ") + '.</div></div>'
      + '<div class="content">'
      + '<div class="kpi-grid">'
      + kpi("Appareils recensés", nb(M.n_equipements), "", nb(M.hors_province) + " dépôts centraux et sous-nationaux tenus à part", "—", "flat", "", true)
      + kpi("Formations dotées", nb(M.n_fosa), "", d1(N.fosa / 2762 * 100) + " % du parc relevé par la DIEM", "—", "flat", "orange", true)
      + kpi("Hors service", d1(N.part_hs), " %", nb(N.ar) + " appareils à l'arrêt pour panne", "—", "flat", N.part_hs > 5 ? "orange" : "green", true)
      + kpi("Alimentés en solaire", d1(N.solaire / M.n_equipements * 100), " %", nb(N.solaire) + " appareils sur " + nb(M.n_equipements), "—", "flat", "green", true)
      + '</div>'
      + card(sel ? cidProvNom(sel.id) + " · " + def.l : def.l, sousTitre, barre + corps, note)
      + (sel ? card(cidProvNom(sel.id) + " · détail du parc froid",
          nb(sel.n) + " appareils dans " + nb(sel.fosa) + " formations et " + nb(sel.districts) + " districts",
          '<div class="kpi-grid">'
          + kpi("Marche bien", nb(sel.mb), "", d1(sel.part_fonct) + " % des appareils", "—", "flat", "", true)
          + kpi("Arrêt pour panne", nb(sel.ar), "", d1(sel.part_hs) + " % des appareils", "—", "flat", sel.part_hs > 8 ? "red" : "orange", true)
          + kpi("Couverture du parc", d1(sel.couv_parc), " %", nb(sel.fosa) + " formations dotées sur " + nb(sel.parc), "—", "flat", "orange", true)
          + kpi("Âge moyen", d1(sel.age_moy), " ans", nb(sel.a_remplacer) + " appareils portés à remplacer", "—", "flat", "", true)
          + '</div>',
          "") : "")
      + ""
      + '</div>'
  };
};

VIEWS["diem-cdf-renouv"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Vieillissement et renouvellement"];
  const et = '<div class="ph"><div class="ph-tag">Chaîne du froid · renouvellement du parc</div>'
    + '<div class="ph-title">Vieillissement et renouvellement du parc froid</div>';
  if (!CCE) return { crumbs: crumbs, html: et + '<div class="ph-sub">Inventaire en cours de chargement.</div></div>' };

  const M = CCE.meta, N = CCE.national;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");

  /* Calendrier de remplacement porte par le releve lui-meme : chaque
     appareil a une annee de mise au rebut prevue, deduite de sa duree de
     vie technique et de son annee d'installation. */
  /* La fenetre va jusqu'a 2040 et regroupe la queue : couper plus tot
     masquerait le pic, qui tombe apres 2036 et porte la majorite du parc. */
  const BORNE = 2040;
  const CAL = CCE.calendrier.filter(c => c.annee >= 2024 && c.annee <= BORNE).slice();
  const queue = CCE.calendrier.filter(c => c.annee > BORNE).reduce((a, c) => a + c.n, 0);
  if (queue) CAL.push({ annee: "au-delà", n: queue });
  const maxN = Math.max.apply(null, CAL.map(c => c.n));
  const pic = CAL.slice().sort((a, b) => b.n - a.n)[0];
  const W = 860, H = 300, mx = 48, my = 40;
  const bw = (W - mx - 24) / CAL.length;
  const barres = CAL.map(function (c, i) {
    const h = c.n / maxN * (H - my - 26);
    const x = mx + i * bw, y = H - my - h;
    const echu = c.annee <= 2026;
    return '<rect x="' + (x + bw * .16).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * .68).toFixed(1)
      + '" height="' + h.toFixed(1) + '" fill="' + (echu ? "#B3372F" : "#4B6A8A") + '" rx="2">'
      + '<title>' + c.annee + ' · ' + c.n + ' appareils</title></rect>'
      + '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" font-size="10" fill="var(--ink)">'
      + c.n + '</text>'
      + '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - my + 16) + '" text-anchor="middle" font-size="10" fill="var(--muted)">'
      + c.annee + '</text>';
  }).join("");

  const AE = CCE.age_etat;
  const ecart = AE[2].age_moy - AE[0].age_moy;

  const FIN = CCE.financement;
  const totFin = FIN.reduce((a, b) => a + b.n, 0);
  const barreFin = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th>Source de financement</th><th>Appareils</th><th>Part</th><th></th></tr></thead><tbody>'
    + FIN.map(function (f) {
        return '<tr><td style="text-align:left">' + f.src + '</td><td>' + nb(f.n) + '</td>'
          + '<td>' + d1(f.n / M.n_equipements * 100) + ' %</td>'
          + '<td style="width:34%"><div style="height:9px;border-radius:3px;background:'
          + (f.src === "Non renseigné" ? "#C6C8CB" : "#4B6A8A") + ';width:'
          + (f.n / FIN[0].n * 100).toFixed(1) + '%"></div></td></tr>';
      }).join("")
    + '</tbody></table></div>';

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">Chaque appareil porte une année de remplacement prévue, déduite de sa durée '
      + 'de vie technique et de son année d\'installation. ' + nb(CCE.en_retard) + ' appareils ont déjà dépassé la leur. '
      + 'L\'âge moyen du parc est de ' + d1(N.age_moy) + ' ans.</div></div>'
      + '<div class="content">'
      + '<div class="kpi-grid">'
      + kpi("Remplacements échus", nb(CCE.en_retard), "", "Année de remplacement prévue atteinte ou dépassée", "—", "flat", "red", true)
      + kpi("Âge moyen du parc", d1(N.age_moy), " ans", "Médiane d'installation en 2022", "—", "flat", "green", true)
      + kpi("Maintenance annuelle", nb(N.maint), " $", "Estimation portée par l'outil d'inventaire", "—", "flat", "", true)
      + kpi("Énergie annuelle", nb(N.cout_energie), " $", "Estimation portée par l'outil d'inventaire", "—", "flat", "", true)
      + '</div>'
      + card("Calendrier de remplacement",
          "Nombre d'appareils atteignant leur année de mise au rebut prévue",
          '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">' + barres + '</svg>'
          + '<div class="fn-lg"><span><i style="background:#B3372F"></i>échéance déjà atteinte</span>'
          + '<span><i style="background:#4B6A8A"></i>échéance à venir</span></div>',
          "")
      + card("Âge des appareils selon l'état de fonctionnement",
          "Âge moyen selon l'état de fonctionnement",
          '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
          + '<th>État</th><th>Appareils</th><th>Âge moyen</th><th>Âge médian</th><th>Plus de dix ans</th></tr></thead><tbody>'
          + AE.map(function (a) {
              return '<tr><td style="text-align:left">' + a.lib + '</td><td>' + nb(a.n) + '</td>'
                + '<td>' + d1(a.age_moy) + ' ans</td><td>' + d1(a.age_med) + ' ans</td>'
                + '<td>' + d1(a.part_plus10) + ' %</td></tr>';
            }).join("")
          + '</tbody></table></div>'
          + '',
          "")
      + card("Financement du parc en place", "Source de financement déclarée à l'inventaire", barreFin,
          "")
      + '</div>'
  };
};
