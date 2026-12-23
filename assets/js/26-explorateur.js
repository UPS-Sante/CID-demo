"use strict";
/* ==============================================================
   EXPLORATEUR : comparateur de provinces avec zoom mensuel
============================================================== */
VIEWS["explor-comp"] = () => {
  const crumbs = ["Explorateur & alertes", "Comparateur de provinces"];
  const cat = cidCat();
  const et = `<div class="ph"><div class="ph-tag">Explorateur · CID</div><div class="ph-title">Comparateur de provinces</div>`;
  if (!cat.length) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };
  if (!window.__cmpInd || !cat.some(c => c.id === window.__cmpInd)) window.__cmpInd = cat.some(c => c.id === "dsr:cpn1") ? "dsr:cpn1" : cat[0].id;
  const ind = cat.find(c => c.id === window.__cmpInd);
  if (!window.__cmpProvs) window.__cmpProvs = ["NDJ", "LOO", "OUA"];
  const provs = window.__cmpProvs;
  const annee = window.__cmpAn || "2026";
  const zoom = window.__cmpMois || null;

  const groupes = {};
  cat.forEach(c => { (groupes[c.dom] = groupes[c.dom] || []).push(c); });
  const options = Object.keys(groupes).map(g =>
    `<optgroup label="${g}">` + groupes[g].map(c => `<option value="${c.id}" ${c.id === ind.id ? "selected" : ""}>${c.libelle}</option>`).join("") + `</optgroup>`
  ).join("");

  const provChips = PROVINCES.map(p =>
    `<button class="cid-chip mini ${provs.includes(p.id) ? "on" : ""}" onclick="(function(){const a=window.__cmpProvs;const i=a.indexOf('${p.id}');if(i>=0)a.splice(i,1);else{if(a.length>=4)a.shift();a.push('${p.id}');}renderMain();})()">${p.short}</button>`
  ).join("");

  const PALETTE = ["#1F3864", "#B4913C", "#8C4A5E", "#2E6B3F"];
  const series = provs.map((id, i) => ({
    name: cidProvNom(id), color: PALETTE[i % 4], style: "solid",
    data: cidAnnee(ind.serie(id) || {}, Number(annee))
  }));
  if (ind.natDispo) {
    const nat = ind.serie(null);
    if (nat) series.push({ name: "National", color: "#6E7073", style: "dash", data: cidAnnee(nat, Number(annee)) });
  }
  const aDonnees = series.some(s => s.data.some(v => v != null));

  const lignesTable = provs.map(id => {
    const s = ind.serie(id) || {};
    return `<tr><td class="l">${cidProvNom(id)}</td>` + Array.from({ length: 12 }, (_, m) => {
      const p = `${annee}-${String(m + 1).padStart(2, "0")}`;
      return `<td class="num">${s[p] == null ? "ND" : cidFmtNb(Math.round(s[p] * 10) / 10)}</td>`;
    }).join("") + `</tr>`;
  }).join("");

  window.__cidCSV["comparateur"] = {
    entetes: ["indicateur", "province", "periode", "valeur"],
    lignes: provs.flatMap(id => {
      const s = ind.serie(id) || {};
      return Object.keys(s).sort().map(p => [ind.libelle, cidProvNom(id), p, s[p]]);
    })
  };

  let zoomHTML = "";
  if (zoom) {
    const p = `${annee}-${zoom}`;
    const toutes = PROVINCES.map(pr => ({ id: pr.id, v: (ind.serie(pr.id) || {})[p] != null ? (ind.serie(pr.id) || {})[p] : null }))
      .filter(x => x.v != null).sort((a, b) => b.v - a.v);
    zoomHTML = card("Zoom · " + cidMois(p), toutes.length + " provinces renseignées, classement décroissant · " + ind.libelle, toutes.length ? `
      <div class="cid-table-defile"><table class="dt"><thead><tr><th>Rang</th><th>Province</th><th style="text-align:right">${ind.unite}</th></tr></thead>
      <tbody>${toutes.map((x, i) => `<tr><td>${i + 1}</td><td class="l">${cidProvNom(x.id)}</td><td class="num">${cidFmtNb(Math.round(x.v * 10) / 10)}</td></tr>`).join("")}</tbody></table></div>`
      : '<div class="cid-res-note">Aucune province renseignée pour ce mois.</div>', "");
  }

  return { crumbs, html: et + `<div class="ph-sub">Jusqu'à quatre provinces superposées sur une série mensuelle, avec la référence nationale quand la source la porte. Le zoom mensuel classe les 23 provinces sur le mois choisi.</div></div>
    <div class="content">
      <div class="cid-outils">
        <select class="cid-select" onchange="window.__cmpInd=this.value;window.__cmpMois=null;renderMain()">${options}</select>
        ${cidChips([{ v: "2026", l: "2026" }, { v: "2025", l: "2025" }], "__cmpAn", annee)}
      </div>
      <div class="cid-provs">${provChips}</div>
      ${card(ind.libelle + " · " + annee, "Source : " + ind.src + " · unité : " + ind.unite,
        aDonnees ? renderLineChart(series) : '<div class="cid-res-note">Aucune valeur pour cette année sur les provinces choisies. La couverture varie selon la source.</div>', "")}
      ${cidChips([{ v: "", l: "sans zoom" }].concat(Array.from({ length: 12 }, (_, m) => ({ v: String(m + 1).padStart(2, "0"), l: CID_MOIS_C[m] }))), "__cmpMois", zoom || "")}
      ${zoomHTML}
      ${card("Valeurs mensuelles · " + annee, "ND pour toute valeur absente de la source", `
        <div class="cid-table-defile"><table class="dt"><thead><tr><th>Province</th>${CID_MOIS_C.map(m => `<th style="text-align:right">${m}</th>`).join("")}</tr></thead>
        <tbody>${lignesTable}</tbody></table></div>
        <div style="margin-top:10px">${cidBoutonCSV("comparateur", "comparateur_cid.csv")}</div>`, "")}
    </div>` };
};

/* ==============================================================
   EXPLORATEUR : registre des alertes
============================================================== */
VIEWS["explor-alert"] = () => {
  const crumbs = ["Explorateur & alertes", "Alertes actives"];
  const A = cidAlertes();
  const filtre = window.__alFiltre || "toutes";
  const doms = ["toutes"].concat(Array.from(new Set(A.map(a => a.dom))));
  const visibles = filtre === "toutes" ? A : A.filter(a => a.dom === filtre);
  const compte = { rouge: A.filter(a => a.niv === "rouge").length, orange: A.filter(a => a.niv === "orange").length, jaune: A.filter(a => a.niv === "jaune").length };
  window.__cidCSV["alertes"] = { entetes: ["niveau", "domaine", "alerte", "detail", "periode"], lignes: A.map(a => [a.niv, a.dom, a.txt, a.det, a.periode || ""]) };

  const items = visibles.map(a => `
    <div class="cid-al-carte ${a.niv}">
      <div class="cid-al-carte-tete">${cidPastille(a.niv)}<span class="cid-al-dom">${a.dom}</span><span class="cid-al-per">${a.periode ? cidMoisC(String(a.periode).slice(0, 7)) : ""}</span></div>
      <div class="cid-al-titre">${a.txt}</div>
      <div class="cid-al-det">${a.det}</div>
      <button class="cid-lien" onclick="selectSub('${a.prog}','${a.sub}')">ouvrir la vue de détail</button>
    </div>`).join("");

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Alertes · CID</div><div class="ph-title">Registre des alertes actives</div>
    <div class="ph-sub">Chaque alerte est recalculée à l'ouverture du tableau de bord depuis les valeurs présentes dans les sources, avec sa règle, sa période de référence et sa vue de détail. Aucune alerte n'est saisie à la main.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Alertes rouges", compte.rouge, "", "seuil critique franchi", "", "flat", compte.rouge ? "red" : "green")}
        ${kpi("Alertes orange", compte.orange, "", "écart marqué à la cible", "", "flat", compte.orange ? "orange" : "green")}
        ${kpi("Signaux jaunes", compte.jaune, "", "qualité ou continuité des données", "", "flat", compte.jaune ? "yellow" : "green")}
        ${kpi("Règles évaluées", 12, "", "sur les sources chargées", "", "flat", "na")}
      </div>
      ${cidChips(doms.map(d => ({ v: d, l: d })), "__alFiltre", filtre)}
      <div class="cid-al-grille">${items || '<div class="cid-res-note">Aucune alerte sur ce filtre.</div>'}</div>
      <div style="margin-top:12px">${cidBoutonCSV("alertes", "alertes_cid.csv")}</div>
    </div>` };
};

/* ==============================================================
   EXPLORATEUR : recherche transversale et export
============================================================== */
VIEWS["explor-rech"] = () => {
  const crumbs = ["Explorateur & alertes", "Recherche & export"];
  const q = (window.__rechQ || "").trim();
  const cat = cidCat();
  let indicateurs = [], fosa = [];
  if (q.length >= 2) {
    const qn = q.toLowerCase();
    indicateurs = cat.filter(c => (c.libelle + " " + c.dom + " " + c.src).toLowerCase().includes(qn)).slice(0, 40);
    if (FOSAR) {
      Object.keys(FOSAR.provinces).forEach(prov => {
        const ds = FOSAR.provinces[prov].districts;
        Object.keys(ds).forEach(dist => ds[dist].forEach(f => {
          if (f.toLowerCase().includes(qn) || dist.toLowerCase().includes(qn)) fosa.push([prov, dist, f]);
        }));
      });
    }
  }
  window.__cidCSV["recherche"] = { entetes: ["type", "domaine_ou_province", "libelle", "complement"], lignes:
    indicateurs.map(c => ["indicateur", c.dom, c.libelle, c.src]).concat(fosa.map(f => ["fosa", f[0], f[2], f[1]])) };

  const lignesInd = indicateurs.map(c => `<tr><td class="l">${c.libelle}</td><td>${c.dom}</td><td>${c.unite}</td>
    <td><button class="cid-lien" onclick="window.__cmpInd='${c.id}';selectSub('explor','explor-comp')">comparer →</button></td></tr>`).join("");
  const lignesFosa = fosa.slice(0, 60).map(f => `<tr><td>${f[0]}</td><td>${f[1]}</td><td class="l">${f[2]}</td></tr>`).join("");

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Recherche · CID</div><div class="ph-title">Recherche transversale</div>
    <div class="ph-sub">Une seule recherche couvre le catalogue des indicateurs branchés et le répertoire des ${FOSAR ? cidFmtNb(FOSAR.meta.n_fosa) : ""} formations sanitaires, avec export CSV des résultats.</div></div>
    <div class="content">
      <div class="cid-recherche large">
        <input id="cid-rech-q" class="cid-input" type="text" placeholder="Indicateur, maladie, produit, FOSA, district…" value="${q.replace(/"/g, "&quot;")}"
          onkeydown="if(event.key==='Enter'){window.__rechQ=this.value;renderMain();}">
        <button class="cid-btn-csv" onclick="window.__rechQ=document.getElementById('cid-rech-q').value;renderMain()">Rechercher</button>
      </div>
      ${q.length < 2 ? '<div class="cid-res-note">Saisir au moins deux caractères. Exemples : rougeole, oxytocine, complétude, Karal.</div>' : `
        ${card("Indicateurs · " + indicateurs.length + " résultat" + (indicateurs.length > 1 ? "s" : ""), "Chaque résultat s'ouvre dans le comparateur de provinces", indicateurs.length ? `
          <table class="dt"><thead><tr><th>Indicateur</th><th>Domaine</th><th>Unité</th><th></th></tr></thead><tbody>${lignesInd}</tbody></table>` : '<div class="cid-res-note">Aucun indicateur ne répond à cette recherche.</div>', "")}
        ${card("Formations sanitaires · " + cidFmtNb(fosa.length) + " résultat" + (fosa.length > 1 ? "s" : ""), fosa.length > 60 ? "60 affichés, export complet disponible" : "", fosa.length ? `
          <div class="cid-table-defile"><table class="dt"><thead><tr><th>Province</th><th>District</th><th>Formation sanitaire</th></tr></thead><tbody>${lignesFosa}</tbody></table></div>` : '<div class="cid-res-note">Aucune formation sanitaire ne répond à cette recherche.</div>', "")}
        <div>${cidBoutonCSV("recherche", "recherche_cid.csv")}</div>`}
    </div>` };
};

/* ==============================================================
   SURVEILLANCE · CARTE NATIONALE DES MALADIES A POTENTIEL EPIDEMIQUE
   Repartition provinciale des maladies suivies par le comite
   technique national. L'export ne porte que des taux : la carte
   montre donc une intensite rapportee a la population et non un
   nombre de cas, ce qu'elle dit explicitement.
============================================================== */
const MDO_LISTE = [
  { c: "rougeole",     l: "Rougeole",   det: "Maladie évitable par la vaccination, surveillance cas par cas" },
  { c: "meningite",    l: "Méningite",  det: "Potentiel épidémique en saison sèche, ceinture méningitique" },
  { c: "diphterie",    l: "Diphtérie",  det: "Résurgence liée aux poches de sous-vaccination" },
  { c: "pfa",          l: "PFA · polio", det: "La paralysie flasque aiguë est l'indicateur de surveillance de la poliomyélite" },
  { c: "fievre jaune", l: "Fièvre jaune", det: "Surveillance par cas suspect avec confirmation biologique" },
  { c: "tnn",          l: "Tétanos néonatal", det: "Indicateur de la protection des femmes en âge de procréer" }
];
const MDO_RAMPE = ["#E4E6E9", "#E3C98A", "#D97B29", "#B3372F", "#7C2018"];
function setMdo(c) { state.mdo = c; renderMain(); }
function mdoCoul(v, vmax) {
  if (v == null) return "var(--surface-2)";
  if (v <= 0) return "#E9F0E7";
  const q = vmax ? Math.min(0.999, v / vmax) : 0;
  return MDO_RAMPE[Math.min(MDO_RAMPE.length - 1, 1 + Math.floor(q * (MDO_RAMPE.length - 1)))];
}

VIEWS["explor-mdo"] = () => {
  const crumbs = ["Explorateur & alertes", "Maladies sous surveillance"];
  const et = `<div class="ph"><div class="ph-tag">Surveillance intégrée · CID</div>
    <div class="ph-title">Répartition provinciale des maladies sous surveillance</div>`;
  if (!SURV) return { crumbs, html: et + `<div class="ph-sub">Relevé de surveillance en cours de chargement.</div></div>` };
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const code = state.mdo || "rougeole";
  const M = MDO_LISTE.find(x => x.c === code) || MDO_LISTE[0];

  /* La coupe porte sur le dernier mois complet, un mois incomplet
     sous-estimant tout taux. Le mois partiel n'est ecarte que s'il est
     effectivement present : le chargeur peut l'avoir deja retire, et
     reculer alors d'un cran ferait perdre un mois de donnee. */
  const dispo = Object.keys(SURV.valeurs).sort();
  const dernier = dispo[dispo.length - 1];
  const per = (SURV.meta.derniere_periode_partielle && dernier === SURV.meta.derniere_periode_couverte && dispo.length > 1)
    ? dispo[dispo.length - 2] : dernier;
  const V = SURV.valeurs[per] || {};
  const nat = (V["National"] || {})[code] || {};
  const lig = PROVINCES.map(p => {
    const u = V[PROV_CANON[p.id]];
    const o = u ? u[code] : null;
    return { id: p.id, nom: p.name, att: o ? (o.att != null ? o.att : o.inc) : null, let: o ? o.let : null };
  });
  const avec = lig.filter(x => x.att != null);
  const touch = avec.filter(x => x.att > 0).sort((a, b) => b.att - a.att);
  const vmax = Math.max(0.0001, ...avec.map(x => x.att));
  const abs = lig.filter(x => x.att == null);

  /* Serie nationale sur les douze derniers mois disponibles. */
  const pers = Object.keys(SURV.valeurs).filter(p => p <= per).sort().slice(-12);
  const serie = pers.map(p => {
    const o = ((SURV.valeurs[p] || {})["National"] || {})[code] || {};
    return o.att != null ? o.att : (o.inc != null ? o.inc : null);
  });
  const smax = Math.max(0.0001, ...serie.filter(x => x != null));
  const CW = 680, CH = 84, PL = 34, PB = 15, bw = (CW - PL - 4) / Math.max(1, serie.length);
  let cg = "";
  for (let k = 0; k <= 2; k++) { const yy = 4 + (CH - PB - 4) * (1 - k / 2);
    cg += `<line x1="${PL}" y1="${yy.toFixed(1)}" x2="${CW - 4}" y2="${yy.toFixed(1)}" stroke="#DEE0E3" stroke-width=".8"/>
      <text x="${PL - 4}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#6E7073">${d1(smax * k / 2)}</text>`; }
  serie.forEach((v, k) => {
    if (v != null) { const h = (CH - PB - 4) * v / smax;
      cg += `<rect x="${(PL + k * bw + bw * .16).toFixed(1)}" y="${(CH - PB - h).toFixed(1)}" width="${(bw * .68).toFixed(1)}"
        height="${h.toFixed(1)}" fill="${mdoCoul(v, smax)}" rx=".8"><title>${cidMois(pers[k])} : ${d1(v)} pour 100 000</title></rect>`; }
    if (k % 2 === 0 || k === serie.length - 1)
      cg += `<text x="${(PL + k * bw + bw * .5).toFixed(1)}" y="${CH - 4}" text-anchor="middle" font-size="9" fill="#6E7073">${cidMoisC(pers[k]).split(" ")[0]}</text>`;
  });

  const paths = PROVINCES.map(p => {
    const geo = PROVINCE_PATHS[p.id]; if (!geo) return "";
    const o = lig.find(x => x.id === p.id);
    const c = mdoCoul(o.att, vmax);
    return `<path d="${geo.d}" fill="${c}" stroke="#fff" stroke-width="1.2"
      ><title>${p.name} · ${o.att == null ? "aucun relevé" : d1(o.att) + " pour 100 000" + (o.let != null ? ", létalité " + d1(o.let) + "%" : "")}</title></path>`;
  }).join("");
  const lab = PROVINCES.map(p => {
    const geo = PROVINCE_PATHS[p.id], o = lig.find(x => x.id === p.id);
    if (!geo || o.att == null || o.att <= 0) return "";
    const fort = o.att >= vmax * 0.45;
    return `<text x="${geo.cx}" y="${geo.cy + 4}" text-anchor="middle" font-size="13" font-weight="700"
      fill="${fort ? "#fff" : "#1F3864"}" style="paint-order:stroke;stroke:${fort ? "rgba(0,0,0,.3)" : "rgba(255,255,255,.85)"};stroke-width:2.6px"
      pointer-events="none">${d1(o.att)}</text>`;
  }).join("");

  const onglets = MDO_LISTE.map(m =>
    `<button class="chc-tab ${code === m.c ? "on" : ""}" onclick="setMdo('${m.c}')">${m.l}</button>`).join("");

  const q = [0.25, 0.5, 0.75, 1].map(x => vmax * x);
  const legende = `<div class="chol-st-legende">
    <span class="chol-st-lib"><span class="chol-st-pastille" style="background:#E9F0E7"></span>Aucun cas notifié</span>
    ${q.map((v, i) => `<span class="chol-st-lib"><span class="chol-st-pastille" style="background:${MDO_RAMPE[i + 1]}"></span>${i === 0 ? "jusqu'à " : "jusqu'à "}${d1(v)}</span>`).join("")}
    <span class="chol-st-lib"><span class="chol-st-pastille" style="background:var(--surface-2)"></span>Province sans relevé</span></div>`;

  return { crumbs, html: et + `<div class="ph-sub">Les six maladies suivies par le comité technique national, province par province.
      La source ne porte que des taux : la carte montre une intensité rapportée à la population et non un nombre de cas.</div></div>
    <div class="content">
      <div class="chc-tabs">${onglets}</div>
      <div class="chol-nat-cadre" style="margin-top:12px">
        <div class="cn-tete">
          <div class="cn-titre">${M.l} · ${cidMois(per)}<span>Surveillance intégrée des maladies · relevé DHIS2</span></div>
          <div class="cn-kpis">
            ${[["Taux d'attaque national", d1(nat.att != null ? nat.att : nat.inc) + " /100k", "pour 100 000 habitants"],
               ["Létalité nationale", nat.let != null ? d1(nat.let) + " %" : "ND", nat.let != null ? "parmi les cas notifiés" : "non renseignée ce mois"],
               ["Provinces ayant notifié", touch.length + " / " + avec.length, abs.length ? abs.length + " sans relevé" : "toutes renseignées"],
               ["Province la plus atteinte", touch.length ? touch[0].nom : "aucune", touch.length ? d1(touch[0].att) + " pour 100 000" : "aucun cas notifié"],
               ["Effectifs de cas", "ND", "absents de l'export, taux seuls"]
              ].map(([l, v, d]) => `<div class="cn-k"><div class="cn-k-l">${l}</div><div class="cn-k-v">${v}</div><div class="cn-k-d">${d}</div></div>`).join("")}
          </div>
        </div>
        <div class="cn-corps">
          <div class="cn-carte"><svg viewBox="0 0 620 946.5" preserveAspectRatio="xMidYMid meet">${paths}${lab}</svg></div>
          <div class="cn-droite">
            <div class="cn-bloc">
              <div class="cn-bloc-t">Provinces ayant notifié<span class="cn-bloc-s">taux pour 100 000, ordre décroissant</span></div>
              <table class="cn-tbl"><thead><tr><th>Province</th><th>Taux</th><th>Létalité</th></tr></thead>
              <tbody>${(touch.length ? touch.slice(0, 5) : []).map(x => `<tr>
                <td class="l">${x.nom}</td>
                <td class="cn-b"><div class="cn-bar"><span style="width:${(x.att / vmax * 100).toFixed(0)}%;background:${mdoCoul(x.att, vmax)}"></span></div><span>${d1(x.att)}</span></td>
                <td class="num">${x.let == null ? "ND" : d1(x.let) + " %"}</td></tr>`).join("")
                || `<tr><td colspan="3" class="l">Aucune province n'a notifié de cas sur la période.</td></tr>`}</tbody></table>
            </div>
            <div class="cn-bloc">
              <div class="cn-bloc-t">Évolution nationale<span class="cn-bloc-s">douze derniers mois, taux pour 100 000</span></div>
              <svg viewBox="0 0 ${CW} ${CH}" style="width:100%;height:auto;display:block">${cg}</svg>
            </div>
            
          </div>
        </div>
        <div class="cn-pied">
          ${legende}
          <span class="cn-src">Surveillance intégrée des maladies · export DHIS2, ${cidMois(per)}</span>
        </div>
      </div>
    </div>` };
};

/* ==============================================================
   EXPLORATEUR : analyse approfondie
   Le comparateur et le registre montrent. Cette vue interprete :
   de quoi le systeme se plaint, ou la reponse se decide, et ce que
   l'ecart entre provinces dit du pilotage d'un indicateur.
============================================================== */
function setExplDdInd(v) { window.__ddInd = v; renderMain(); }

VIEWS["explor-dd"] = () => {
  const crumbs = ["Explorateur & alertes", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Analyse approfondie · Explorateur</div>
    <div class="ph-title">Analyse approfondie des alertes et des écarts</div>`;
  const cat = cidCat();
  const AN = cidAlAnalyse();
  const A = AN.A;
  if (!A.length && !cat.length)
    return { crumbs, html: et + `<div class="ph-sub">Sources en cours de chargement.</div></div>` };

  const pc = (x, t) => t ? Math.round(x / t * 100) : 0;
  const nQual = (AN.parNat.qualite || []).length, nPerf = (AN.parNat.performance || []).length;
  const anciennes = A.filter(a => a.age != null && a.age >= 3);
  const sansPer = A.filter(a => a.age == null);

  /* --- Volet 1 : anatomie du registre --- */
  const ligneNature = [
    ["Écart à une cible", nPerf, "Une décision de programme : cible, ciblage, allocation."],
    ["Qualité de la donnée", nQual, "Une reprise avec la source : variable éteinte, valeur hors bornes, rapportage incomplet."]
  ].map(([l, n, d]) => `<tr><td class="l"><strong>${l}</strong><div class="dsr-o">${d}</div></td>
    <td class="num">${n}</td><td class="num">${pc(n, A.length)}%</td></tr>`).join("");

  const ordreRep = ["cabinet", "direction", "province"];
  const libRep = { cabinet: "Cabinet du Ministre", direction: "Direction ou programme", province: "Niveau provincial" };
  const detRep = {
    cabinet: "Arbitrage ou saisine : l'écart dépasse ce qu'une direction peut corriger seule.",
    direction: "Correction technique par la direction qui tient la source ou le programme.",
    province: "Action de terrain sur des provinces nommées, avec appui de la direction."
  };
  const ligneRep = ordreRep.filter(k => (AN.parRep[k] || []).length).map(k => {
    const n = (AN.parRep[k] || []).length;
    return `<tr><td class="l"><strong>${libRep[k]}</strong><div class="dsr-o">${detRep[k]}</div></td>
      <td class="num">${n}</td><td class="num">${pc(n, A.length)}%</td></tr>`;
  }).join("");

  const domTri = Object.keys(AN.parDom).sort((a, b) => AN.parDom[b].length - AN.parDom[a].length);
  const barreDom = domTri.map(d => {
    const l = AN.parDom[d], mx = AN.parDom[domTri[0]].length;
    const r = l.filter(x => x.niv === "rouge").length, o = l.filter(x => x.niv === "orange").length, j = l.filter(x => x.niv === "jaune").length;
    const seg = (n, c) => n ? `<span style="flex:${n};background:${c}"></span>` : "";
    return `<div class="ddx-dom">
      <div class="ddx-dom-n">${d}</div>
      <div class="ddx-dom-b" style="width:${Math.round(l.length / mx * 100)}%">
        ${seg(r, "#B3372F")}${seg(o, "#D97B29")}${seg(j, "#C9A227")}</div>
      <div class="ddx-dom-v">${l.length}</div>
    </div>`;
  }).join("");

  /* --- Volet 2 : dispersion inter-provinciale --- */
  const provIndex = cat.filter(c => !c.natDispo || c.id.indexOf("dsr:") === 0 || c.id.indexOf("pev:") === 0);
  const dispo = provIndex.length ? provIndex : cat;
  if (!window.__ddInd || !dispo.some(c => c.id === window.__ddInd))
    window.__ddInd = dispo.some(c => c.id === "dsr:cpn1") ? "dsr:cpn1" : dispo[0].id;
  const ind = dispo.find(c => c.id === window.__ddInd);
  const grp = {};
  dispo.forEach(c => { (grp[c.dom] = grp[c.dom] || []).push(c); });
  const sel = Object.keys(grp).map(g => `<optgroup label="${g}">` +
    grp[g].map(c => `<option value="${c.id}" ${c.id === ind.id ? "selected" : ""}>${c.libelle}</option>`).join("") +
    `</optgroup>`).join("");

  const cp = ind ? cidCoupeProv(ind) : null;
  let dispHTML = '<div class="cid-res-note">Aucune province renseignée pour cet indicateur.</div>';
  let lectureDisp = "";
  if (cp && cp.st) {
    const st = cp.st;
    const atyp = cp.vals.filter(x => x.v > st.borneHaute || x.v < st.borneBasse);
    const rapport = st.min > 0 ? (st.max / st.min) : null;
    /* Part du premier quart des provinces dans le total : mesure la
       concentration quand l'indicateur est un effectif ou un deficit. */
    const total = cp.vals.reduce((a, x) => a + x.v, 0);
    const nQuart = Math.max(1, Math.round(cp.vals.length / 4));
    const partQuart = total ? cp.vals.slice(0, nQuart).reduce((a, x) => a + x.v, 0) / total * 100 : null;
    const sens = cp.stDebut && cp.stDebut.cv != null && st.cv != null
      ? (st.cv > cp.stDebut.cv + 2 ? "creuse" : st.cv < cp.stDebut.cv - 2 ? "resserre" : "stable") : null;
    const f = (x) => x == null ? "ND" : cidFmtNb(Math.round(x * 10) / 10);

    dispHTML = `
      <div class="ddx-stats">
        ${[["Provinces renseignées", cp.vals.length + " sur " + PROVINCES.length, cp.manquantes ? cp.manquantes + " en ND" : "couverture complète"],
           ["Médiane", f(st.med) + " " + ind.unite, "moitié des provinces au-dessus"],
           ["Écart interquartile", f(st.ei) + " " + ind.unite, "amplitude du milieu de distribution"],
           ["Coefficient de variation", f(st.cv) + " %", "dispersion rapportée au niveau moyen"],
           ["Rapport extrême", rapport == null ? "ND" : f(rapport) + " ×", cidProvNom(cp.vals[0].id) + " sur " + cidProvNom(cp.vals[cp.vals.length - 1].id)],
           ["Part du quart le plus haut", partQuart == null ? "ND" : f(partQuart) + " %", nQuart + " provinces sur " + cp.vals.length]
          ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
      </div>
      <div class="ddx-barres">
        ${cp.vals.map(x => {
          const w = st.max ? Math.max(2, Math.round(x.v / st.max * 100)) : 2;
          const hors = x.v > st.borneHaute || x.v < st.borneBasse;
          return `<div class="ddx-l"><div class="ddx-l-n">${x.nom}</div>
            <div class="ddx-l-b"><span style="width:${w}%;background:${hors ? "#B3372F" : "#1F3864"}"></span></div>
            <div class="ddx-l-v">${f(x.v)}</div></div>`;
        }).join("")}
      </div>`;

    lectureDisp = `Coupe de ${cidMois(cp.periode)}, retenue parce qu'au moins la moitié des provinces y est renseignée.
      ${atyp.length ? `${atyp.length} province${atyp.length > 1 ? "s sortent" : " sort"} de l'intervalle habituel de la distribution : ${atyp.map(x => x.nom).join(", ")}.
        Un point atypique appelle une vérification de la donnée avant toute lecture de performance.` : "Aucune province ne sort de l'intervalle habituel de la distribution."}
      ${sens === "creuse" ? " L'écart entre provinces se creuse depuis " + cidMois(cp.debut) + " : sans ciblage explicite, la moyenne nationale progressera sans que les provinces les plus basses bougent."
        : sens === "resserre" ? " L'écart entre provinces se resserre depuis " + cidMois(cp.debut) + "."
        : sens === "stable" ? " L'écart entre provinces reste stable sur la période." : ""}
      ${cp.manquantes ? ` ${cp.manquantes} province${cp.manquantes > 1 ? "s restent" : " reste"} en ND : la dispersion est mesurée sur les provinces renseignées, elle n'est pas extrapolée.` : ""}`;
  }

  /* --- Volet 3 : sur quoi le jugement repose --- */
  const fraicheur = `
    <div class="ddx-stats">
      ${[["Alertes actives", A.length, "règles évaluées sur les seules valeurs présentes"],
         ["Fondées sur un relevé de moins de trois mois", A.length - anciennes.length - sansPer.length, "lecture du présent"],
         ["Fondées sur un relevé de trois mois ou plus", anciennes.length, anciennes.length ? "informent sur le passé" : "aucune"],
         ["Sans période de référence", sansPer.length, sansPer.length ? "à rattacher à un relevé daté" : "aucune"]
        ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
    </div>
    ${anciennes.length ? `<div class="cid-res-note">Alerte${anciennes.length > 1 ? "s" : ""} sur relevé ancien :
      ${anciennes.map(a => `${a.txt} (${cidMoisC(String(a.periode).slice(0, 7))}, ${a.age} mois)`).join(" · ")}.
      Elles restent affichées : une donnée qui cesse d'arriver est elle-même un signal.</div>` : ""}`;

  return { crumbs, html: et + `<div class="ph-sub">Le registre compte ${A.length} alerte${A.length > 1 ? "s" : ""} et le catalogue ${cat.length} indicateurs branchés.
      Cette vue ne les liste pas : elle en tire la structure, pour que la réponse s'adresse au bon niveau et porte sur le bon objet.</div></div>
    <div class="content">
      ${card("Alertes par nature", "Répartition des alertes selon leur nature", `
        <table class="dt"><thead><tr><th>Nature</th><th style="text-align:right">Alertes</th><th style="text-align:right">Part</th></tr></thead>
        <tbody>${ligneNature}</tbody></table>`,
        nQual > nPerf
          ? ""
          : "")}

      ${card("Niveau de traitement des alertes", "Niveau auquel chaque alerte peut être traitée", `
        <table class="dt"><thead><tr><th>Niveau</th><th style="text-align:right">Alertes</th><th style="text-align:right">Part</th></tr></thead>
        <tbody>${ligneRep}</tbody></table>`,
        "")}

      ${card("Alertes par domaine", "Alertes par domaine, empilées par niveau de gravité", `
        <div class="ddx-doms">${barreDom}</div>
        <div class="chol-st-legende">
          <span class="chol-st-lib"><span class="chol-st-pastille" style="background:#B3372F"></span>Seuil critique franchi</span>
          <span class="chol-st-lib"><span class="chol-st-pastille" style="background:#D97B29"></span>Écart marqué à la cible</span>
          <span class="chol-st-lib"><span class="chol-st-pastille" style="background:#C9A227"></span>Qualité ou continuité des données</span>
        </div>`,
        `${(domTri.length ? domTri[0] + " concentre le plus d'alertes. " : "")}Un domaine qui n'apparaît pas ici n'est pas pour autant au vert : il peut n'avoir aucune règle évaluable faute de source branchée.`)}

      ${card("Fraîcheur des relevés", "Fraîcheur des relevés qui fondent les alertes", fraicheur,
        "")}

      <div class="cid-outils" style="margin-top:6px">
        <select class="cid-select" onchange="setExplDdInd(this.value)">${sel}</select>
      </div>
      ${card("Écart entre provinces", ind ? ind.libelle + " · unité " + ind.unite + " · source " + ind.src : "",
        dispHTML, lectureDisp)}
    </div>` };
};
