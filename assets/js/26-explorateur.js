"use strict";
/* ==============================================================
   EXPLORATEUR : comparateur, registre d'alertes, recherche,
   maladies sous surveillance, analyse approfondie.
============================================================== */

/* Valeur d'un indicateur du catalogue : taux avec mention hors bornes, sinon nombre. */
function tvValInd(ind, v, html) {
  if (v == null) return "ND";
  if (ind.unite === "%") return html === false ? cidPctTexte(v, 1) : cidPct(v, 1);
  return cidNb(v, Number.isInteger(v) ? 0 : 1);
}

VIEWS["explor-comp"] = () => {
  const crumbs = ["Explorateur & alertes", "Comparateur de provinces"];
  const cat = cidCat();
  const et = `<div class="ph"><div class="ph-tag">Explorateur · CID</div><div class="ph-title">Comparateur de provinces</div>`;
  if (!cat.length) return { crumbs, html: et + `<div class="ph-sub">Catalogue en cours de chargement.</div></div>` };
  if (!window.__cmpInd || !cat.some(c => c.id === window.__cmpInd)) window.__cmpInd = cat.some(c => c.id === "dsr:cpn1") ? "dsr:cpn1" : cat[0].id;
  const ind = cat.find(c => c.id === window.__cmpInd);
  if (!Array.isArray(window.__cmpProvs)) window.__cmpProvs = ["NDJ", "LOO", "OUA"];
  const provs = window.__cmpProvs;
  const anPlafond = Number(String(CID_PLAFOND).slice(0, 4));
  const annees = [String(anPlafond), String(anPlafond - 1)];
  const annee = annees.indexOf(window.__cmpAn) >= 0 ? window.__cmpAn : annees[0];
  const zoom = /^\d{2}$/.test(window.__cmpMois || "") ? window.__cmpMois : null;

  const groupes = {};
  cat.forEach(c => { (groupes[c.dom] = groupes[c.dom] || []).push(c); });
  const options = Object.keys(groupes).map(g =>
    `<optgroup label="${cidEsc(g)}">` + groupes[g].map(c => `<option value="${cidEsc(c.id)}" ${c.id === ind.id ? "selected" : ""}>${cidEsc(c.libelle)}</option>`).join("") + `</optgroup>`
  ).join("");

  const provChips = PROVINCES.map(p =>
    `<button type="button" class="cid-chip mini ${provs.includes(p.id) ? "on" : ""}" aria-pressed="${provs.includes(p.id)}" title="${cidEsc(p.name)}" onclick="(function(){const a=window.__cmpProvs;const i=a.indexOf('${p.id}');if(i>=0)a.splice(i,1);else{if(a.length>=4)a.shift();a.push('${p.id}');}renderMain();})()">${cidEsc(p.short)}</button>`
  ).join("");

  const couleurs = [PAL.serie1, PAL.serie2, PAL.serie4, PAL.encre];
  const series = provs.map((id, i) => ({
    name: cidProvNom(id), color: couleurs[i % 4], style: "solid",
    data: cidAnnee(ind.serie(id) || {}, Number(annee))
  }));
  if (ind.natDispo) {
    const nat = ind.serie(null);
    if (nat) series.push({ name: "National", color: PAL.serie3, style: "dash", data: cidAnnee(nat, Number(annee)) });
  }
  const aDonnees = series.some(s => s.data.some(v => v != null));

  const lignesTable = provs.map(id => {
    const s = ind.serie(id) || {};
    return `<tr><td class="l">${cidProvNom(id)}</td>` + Array.from({ length: 12 }, (_, m) => {
      const p = `${annee}-${String(m + 1).padStart(2, "0")}`;
      return `<td class="num">${tvValInd(ind, s[p])}</td>`;
    }).join("") + `</tr>`;
  }).join("");

  window.__cidCSV["comparateur"] = {
    entetes: ["indicateur", "unite", "province", "periode", "valeur"],
    lignes: provs.flatMap(id => {
      const s = ind.serie(id) || {};
      return Object.keys(s).sort().map(p => [ind.libelle, ind.unite, cidProvNom(id), p, s[p]]);
    })
  };

  let zoomHTML = "";
  if (zoom) {
    const p = `${annee}-${zoom}`;
    const toutes = PROVINCES.map(pr => ({ id: pr.id, v: (ind.serie(pr.id) || {})[p] }))
      .filter(x => x.v != null).sort((a, b) => b.v - a.v);
    zoomHTML = card("Classement de " + cidMois(p), cidNb(toutes.length) + " provinces renseignées sur " + PROVINCES.length + ", ordre décroissant · " + cidEsc(ind.libelle), toutes.length ? `
      <div class="cid-table-defile"><table class="dt"><thead><tr><th>Rang</th><th>Province</th><th class="tv-num">${cidEsc(ind.unite)}</th></tr></thead>
      <tbody>${toutes.map((x, i) => `<tr><td>${i + 1}</td><td class="l">${cidProvNom(x.id)}</td><td class="num">${tvValInd(ind, x.v)}</td></tr>`).join("")}</tbody></table></div>`
      : '<div class="cid-res-note">Aucune province renseignée pour ce mois.</div>', "");
  }

  return { crumbs, html: et + `<div class="ph-sub">Jusqu'à quatre provinces sur une série mensuelle, avec la valeur nationale quand la source la porte. Le classement mensuel porte sur les ${PROVINCES.length} provinces.</div></div>
    <div class="content">
      <div class="cid-outils">
        <select class="cid-select" aria-label="Indicateur" onchange="window.__cmpInd=this.value;window.__cmpMois=null;renderMain()">${options}</select>
        ${cidChips(annees.map(a => ({ v: a, l: a })), "__cmpAn", annee)}
      </div>
      <div class="cid-provs">${provChips}</div>
      ${card(cidEsc(ind.libelle) + " · " + annee, "Source : " + cidEsc(ind.src) + " · unité : " + cidEsc(ind.unite),
        aDonnees ? renderLineChart(series) : '<div class="cid-res-note">Aucune valeur pour cette année sur les provinces choisies.</div>', "")}
      ${cidChips([{ v: "", l: "Sans classement" }].concat(Array.from({ length: 12 }, (_, m) => ({ v: String(m + 1).padStart(2, "0"), l: CID_MOIS_C[m] }))), "__cmpMois", zoom || "")}
      ${zoomHTML}
      ${card("Valeurs mensuelles · " + annee, "ND pour toute valeur absente de la source", `
        <div class="cid-table-defile"><table class="dt"><thead><tr><th>Province</th>${CID_MOIS_C.map(m => `<th class="tv-num">${m}</th>`).join("")}</tr></thead>
        <tbody>${lignesTable}</tbody></table></div>
        <div class="tv-actions">${cidBoutonCSV("comparateur", "comparateur_cid.csv")}</div>`, "")}
    </div>` };
};

/* ==============================================================
   EXPLORATEUR : registre des alertes et regles
============================================================== */
VIEWS["explor-alert"] = () => {
  const crumbs = ["Explorateur & alertes", "Alertes actives"];
  const A = cidAlertes().map(a => Object.assign({ age: cidAlAge(a) }, a));
  const doms = ["toutes"].concat(Array.from(new Set(A.map(a => a.dom))));
  const filtre = doms.indexOf(window.__alFiltre) >= 0 ? window.__alFiltre : "toutes";
  const visibles = filtre === "toutes" ? A : A.filter(a => a.dom === filtre);
  const compte = n => A.filter(a => a.niv === n).length;
  const evaluees = CID_REGLES.filter(r => r.dispo());
  window.__cidCSV["alertes"] = {
    entetes: ["niveau", "domaine", "regle", "alerte", "detail", "periode", "age_mois"],
    lignes: A.map(a => [a.niv, a.dom, a.regle, a.txt, a.det, a.periode, a.age])
  };

  const items = visibles.map(a => `
    <div class="cid-al-carte ${a.niv}">
      <div class="cid-al-carte-tete">${cidPastille(a.niv)}<span class="cid-al-dom">${cidEsc(a.dom)}</span><span class="cid-al-per">${a.periode ? cidMoisC(String(a.periode).slice(0, 7)) + (a.age != null ? ", relevé de " + a.age + " mois" : "") : "sans période"}</span></div>
      <div class="cid-al-titre">${cidEsc(a.txt)}</div>
      <div class="cid-al-det">${cidEsc(a.det)}</div>
      <button type="button" class="cid-lien" onclick="selectSub('${a.prog}','${a.sub}')">ouvrir la vue de détail</button>
    </div>`).join("");

  const nAl = id => A.filter(a => a.regle === id).length;
  const lignesRegles = CID_REGLES.map(r => `<tr><td class="l">${cidEsc(r.dom)}</td><td class="l">${cidEsc(r.lib)}</td><td class="l">${cidEsc(r.seuil())}</td>
    <td>${r.dispo() ? "évaluée" : "source non chargée"}</td><td class="num">${r.dispo() ? nAl(r.id) : "ND"}</td></tr>`).join("");

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Alertes · CID</div><div class="ph-title">Registre des alertes actives</div>
    <div class="ph-sub">Alertes recalculées à chaque ouverture à partir des valeurs présentes dans les sources. L'âge indique l'ancienneté du relevé qui fonde l'alerte à la date du jour.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Alertes rouges", compte("rouge"), "", "statut rouge selon le seuil de la règle", "", "flat", compte("rouge") ? "red" : "")}
        ${kpi("Alertes orange", compte("orange"), "", "statut orange selon le seuil de la règle", "", "flat", compte("orange") ? "orange" : "")}
        ${kpi("Alertes jaunes", compte("jaune"), "", "statut jaune ou défaut de continuité de la donnée", "", "flat", compte("jaune") ? "yellow" : "")}
        ${kpi("Règles évaluées", evaluees.length, "", "sur " + CID_REGLES.length + " règles, selon les sources chargées", "", "flat", "")}
      </div>
      ${cidChips(doms.map(d => ({ v: d, l: d === "toutes" ? "Tous les domaines" : d })), "__alFiltre", filtre)}
      <div class="cid-al-grille">${items || '<div class="cid-res-note">Aucune alerte sur ce filtre.</div>'}</div>
      <div class="tv-actions">${cidBoutonCSV("alertes", "alertes_cid.csv")}</div>
      ${card("Règles du moteur d'alertes", "Seuil et source de chaque règle", `
        <div class="cid-table-defile"><table class="dt"><thead><tr><th>Domaine</th><th>Règle</th><th>Seuil</th><th>État</th><th class="tv-num">Alertes</th></tr></thead>
        <tbody>${lignesRegles}</tbody></table></div>`, "")}
    </div>` };
};

/* ==============================================================
   EXPLORATEUR : recherche transversale et export
============================================================== */
VIEWS["explor-rech"] = () => {
  const crumbs = ["Explorateur & alertes", "Recherche & export"];
  const q = String(window.__rechQ || "").trim();
  const cat = cidCat();
  let indicateurs = [];
  const fosa = [];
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
  window.__cidCSV["recherche"] = { entetes: ["type", "domaine_ou_province", "libelle", "unite_ou_district", "source"], lignes:
    indicateurs.map(c => ["indicateur", c.dom, c.libelle, c.unite, c.src]).concat(fosa.map(f => ["fosa", f[0], f[2], f[1], FOSAR.meta.source])) };

  const lignesInd = indicateurs.map(c => `<tr><td class="l">${cidEsc(c.libelle)}</td><td>${cidEsc(c.dom)}</td><td>${cidEsc(c.unite)}</td>
    <td><button type="button" class="cid-lien" onclick="window.__cmpInd=${cidEsc(JSON.stringify(c.id))};selectSub('explor','explor-comp')">comparer les provinces</button></td></tr>`).join("");
  const lignesFosa = fosa.slice(0, 60).map(f => `<tr><td>${cidEsc(f[0])}</td><td>${cidEsc(f[1])}</td><td class="l">${cidEsc(f[2])}</td></tr>`).join("");

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Recherche · CID</div><div class="ph-title">Recherche transversale</div>
    <div class="ph-sub">Une recherche couvre le catalogue des indicateurs chargés et le répertoire des ${FOSAR ? cidNb(FOSAR.meta.n_fosa) : "ND"} formations sanitaires, avec export CSV des résultats.</div></div>
    <div class="content">
      <div class="cid-recherche large">
        <input id="cid-rech-q" class="cid-input" type="search" aria-label="Rechercher un indicateur ou une formation sanitaire" placeholder="Indicateur, maladie, produit, FOSA, district" value="${cidEsc(q)}"
          onkeydown="if(event.key==='Enter'){window.__rechQ=this.value;renderMain();}">
        <button type="button" class="cid-btn-csv" onclick="window.__rechQ=document.getElementById('cid-rech-q').value;renderMain()">Rechercher</button>
      </div>
      ${q.length < 2 ? '<div class="cid-res-note">Saisir au moins deux caractères. Exemples : rougeole, oxytocine, complétude, Karal.</div>' : `
        ${card("Indicateurs · " + cidNb(indicateurs.length) + " résultat" + (indicateurs.length > 1 ? "s" : "") + (indicateurs.length === 40 ? ", limités aux 40 premiers" : ""), "Chaque résultat s'ouvre dans le comparateur de provinces", indicateurs.length ? `
          <table class="dt"><thead><tr><th>Indicateur</th><th>Domaine</th><th>Unité</th><th><span class="tv-sr">Action</span></th></tr></thead><tbody>${lignesInd}</tbody></table>` : '<div class="cid-res-note">Aucun indicateur ne répond à cette recherche.</div>', "")}
        ${card("Formations sanitaires · " + cidNb(fosa.length) + " résultat" + (fosa.length > 1 ? "s" : ""), fosa.length > 60 ? "60 affichés, export complet disponible" : "", fosa.length ? `
          <div class="cid-table-defile"><table class="dt"><thead><tr><th>Province</th><th>District</th><th>Formation sanitaire</th></tr></thead><tbody>${lignesFosa}</tbody></table></div>` : '<div class="cid-res-note">Aucune formation sanitaire ne répond à cette recherche.</div>', "")}
        <div class="tv-actions">${cidBoutonCSV("recherche", "recherche_cid.csv")}</div>`}
    </div>` };
};

/* ==============================================================
   SURVEILLANCE · REPARTITION PROVINCIALE DES MALADIES SOUS SURVEILLANCE
   L'export ne porte que des taux pour 100 000 habitants : la carte
   montre une intensite rapportee a la population, pas un nombre de cas.
============================================================== */
const MDO_LISTE = [
  { c: "rougeole", l: "Rougeole" },
  { c: "meningite", l: "Méningite" },
  { c: "diphterie", l: "Diphtérie" },
  { c: "pfa", l: "PFA · polio" },
  { c: "fievre jaune", l: "Fièvre jaune" },
  { c: "tnn", l: "Tétanos néonatal" }
];
/* Aucun cas : vert pale ; intensite croissante sur l'accent. */
function mdoRampe() { return [PAL.okPale, PAL.accentPale, PAL.accentClair, PAL.accentMoyen, PAL.accent]; }
function setMdo(c) { state.mdo = c; renderMain(); }
function mdoCoul(v, vmax) {
  const R = mdoRampe();
  if (v == null) return PAL.nd;
  if (v <= 0) return R[0];
  const q = vmax ? Math.min(0.999, v / vmax) : 0;
  return R[Math.min(R.length - 1, 1 + Math.floor(q * (R.length - 1)))];
}

VIEWS["explor-mdo"] = () => {
  const crumbs = ["Explorateur & alertes", "Maladies sous surveillance"];
  const et = `<div class="ph"><div class="ph-tag">Surveillance intégrée · CID</div>
    <div class="ph-title">Répartition provinciale des maladies sous surveillance</div>`;
  if (!SURV) return { crumbs, html: et + `<div class="ph-sub">Relevé de surveillance en cours de chargement.</div></div>` };
  const code = MDO_LISTE.some(x => x.c === state.mdo) ? state.mdo : "rougeole";
  const M = MDO_LISTE.find(x => x.c === code);
  const attOuInc = o => o ? (o.att != null ? o.att : (o.inc != null ? o.inc : null)) : null;

  /* Dernier mois complet ; a defaut, dernier mois present a cette date ou avant. */
  const cible = cidSurvPeriode();
  const per = SURV.valeurs[cible] ? cible : Object.keys(SURV.valeurs).filter(p => !cible || p <= cible).sort().pop();
  const V = SURV.valeurs[per] || {};
  const nat = (V["National"] || {})[code] || {};
  const lig = PROVINCES.map(p => {
    const o = (V[PROV_CANON[p.id]] || {})[code];
    return { id: p.id, nom: p.name, att: attOuInc(o), let: o ? (o.let == null ? null : o.let) : null };
  });
  const avec = lig.filter(x => x.att != null);
  const touch = avec.filter(x => x.att > 0).sort((a, b) => b.att - a.att);
  const vmax = avec.length ? Math.max(0.0001, ...avec.map(x => x.att)) : 0.0001;
  const abs = lig.filter(x => x.att == null);

  /* Serie nationale sur les douze derniers mois disponibles. */
  const pers = Object.keys(SURV.valeurs).filter(p => p <= per).sort().slice(-12);
  const serie = pers.map(p => attOuInc(((SURV.valeurs[p] || {})["National"] || {})[code]));
  const smax = Math.max(0.0001, ...serie.filter(x => x != null));
  const CW = 680, CH = 84, PL = 34, PB = 15, bw = (CW - PL - 4) / Math.max(1, serie.length);
  let cg = "";
  for (let k = 0; k <= 2; k++) { const yy = 4 + (CH - PB - 4) * (1 - k / 2);
    cg += `<line x1="${PL}" y1="${yy.toFixed(1)}" x2="${CW - 4}" y2="${yy.toFixed(1)}" stroke="${PAL.traitLeger}" stroke-width=".8"/>
      <text x="${PL - 4}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="${PAL.discret}">${cidNb(smax * k / 2, 1)}</text>`; }
  serie.forEach((v, k) => {
    if (v != null) { const h = (CH - PB - 4) * v / smax;
      cg += `<rect x="${(PL + k * bw + bw * .16).toFixed(1)}" y="${(CH - PB - h).toFixed(1)}" width="${(bw * .68).toFixed(1)}"
        height="${h.toFixed(1)}" fill="${mdoCoul(v, smax)}"><title>${cidMois(pers[k])} : ${cidNb(v, 1)} pour 100 000</title></rect>`; }
    if (k % 2 === 0 || k === serie.length - 1)
      cg += `<text x="${(PL + k * bw + bw * .5).toFixed(1)}" y="${CH - 4}" text-anchor="middle" font-size="9" fill="${PAL.discret}">${cidMoisC(pers[k]).split(" ")[0]}</text>`;
  });

  const paths = PROVINCES.map(p => {
    const geo = PROVINCE_PATHS[p.id]; if (!geo) return "";
    const o = lig.find(x => x.id === p.id);
    return `<path d="${geo.d}" fill="${mdoCoul(o.att, vmax)}" stroke="${PAL.surface}" stroke-width="1.2"
      ><title>${cidEsc(p.name + " · " + (o.att == null ? "aucun relevé" : cidNb(o.att, 1) + " pour 100 000" + (o.let != null ? ", létalité " + cidPctTexte(o.let, 1) : "")))}</title></path>`;
  }).join("");
  const lab = PROVINCES.map(p => {
    const geo = PROVINCE_PATHS[p.id], o = lig.find(x => x.id === p.id);
    if (!geo || o.att == null || o.att <= 0) return "";
    return `<text x="${geo.cx}" y="${geo.cy + 4}" text-anchor="middle" class="tv-mdo-lbl${o.att >= vmax * 0.45 ? " fort" : ""}" pointer-events="none">${cidNb(o.att, 1)}</text>`;
  }).join("");

  const onglets = MDO_LISTE.map(m =>
    `<button type="button" class="chc-tab ${code === m.c ? "on" : ""}" aria-pressed="${code === m.c}" onclick="setMdo('${m.c}')">${m.l}</button>`).join("");

  const R = mdoRampe();
  const q = [0.25, 0.5, 0.75, 1].map(x => vmax * x);
  const legende = `<div class="chol-st-legende">
    <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${R[0]}"></span>Aucun cas notifié</span>
    ${q.map((v, i) => `<span class="chol-st-lib"><span class="chol-st-pastille" style="background:${R[i + 1]}"></span>jusqu'à ${cidNb(v, 1)}</span>`).join("")}
    <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${PAL.nd}"></span>Province sans relevé</span></div>`;

  return { crumbs, html: et + `<div class="ph-sub">Six maladies à potentiel épidémique ou évitables par la vaccination, province par province.
      La source ne porte que des taux pour 100 000 habitants, sans effectif de cas.</div></div>
    <div class="content">
      <div class="chc-tabs">${onglets}</div>
      <div class="chol-nat-cadre tv-mt">
        <div class="cn-tete">
          <div class="cn-titre">${M.l} · ${cidMois(per)}<span>Surveillance intégrée des maladies · relevé DHIS2</span></div>
          <div class="cn-kpis">
            ${[["Taux d'attaque national", attOuInc(nat) == null ? "ND" : cidNb(attOuInc(nat), 1), "pour 100 000 habitants"],
               ["Létalité nationale", nat.let != null ? cidPctTexte(nat.let, 1) : "ND", nat.let != null ? "parmi les cas notifiés" : "non renseignée ce mois"],
               ["Provinces ayant notifié", touch.length + " sur " + avec.length, abs.length ? abs.length + " sans relevé" : "toutes renseignées"],
               ["Taux le plus élevé", touch.length ? touch[0].nom : "aucune province", touch.length ? cidNb(touch[0].att, 1) + " pour 100 000" : "aucun cas notifié"],
               ["Effectifs de cas", "ND", "absents de l'export, taux seuls"]
              ].map(([l, v, d]) => `<div class="cn-k"><div class="cn-k-l">${l}</div><div class="cn-k-v">${v}</div><div class="cn-k-d">${d}</div></div>`).join("")}
          </div>
        </div>
        <div class="cn-corps">
          <div class="cn-carte"><svg viewBox="${MAP_VIEWBOX}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte du taux par province">${paths}${lab}</svg></div>
          <div class="cn-droite">
            <div class="cn-bloc">
              <div class="cn-bloc-t">Provinces ayant notifié<span class="cn-bloc-s">taux pour 100 000, ordre décroissant, cinq premières</span></div>
              <table class="cn-tbl"><thead><tr><th>Province</th><th>Taux</th><th>Létalité</th></tr></thead>
              <tbody>${touch.slice(0, 5).map(x => `<tr>
                <td class="l">${x.nom}</td>
                <td class="cn-b"><div class="cn-bar"><span style="width:${(x.att / vmax * 100).toFixed(0)}%;background:${mdoCoul(x.att, vmax)}"></span></div><span>${cidNb(x.att, 1)}</span></td>
                <td class="num">${x.let == null ? "ND" : cidPctTexte(x.let, 1)}</td></tr>`).join("")
                || `<tr><td colspan="3" class="l">Aucune province n'a notifié de cas sur la période.</td></tr>`}</tbody></table>
            </div>
            <div class="cn-bloc">
              <div class="cn-bloc-t">Évolution nationale<span class="cn-bloc-s">douze derniers mois, taux pour 100 000</span></div>
              <svg viewBox="0 0 ${CW} ${CH}" class="tv-svg" role="img" aria-label="Évolution nationale sur douze mois">${cg}</svg>
            </div>
          </div>
        </div>
        <div class="cn-pied">
          ${legende}
          <span class="cn-src">Source : ${cidEsc(SURV.meta.source)}, ${cidMois(per)}</span>
        </div>
      </div>
    </div>` };
};

/* ==============================================================
   EXPLORATEUR : analyse approfondie
   Structure du registre d'alertes (nature, niveau de reponse,
   fraicheur) et dispersion d'un indicateur entre provinces.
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

  const part = n => A.length ? cidPct(n / A.length * 100, 0) : "ND";
  const nQual = (AN.parNat.qualite || []).length, nPerf = (AN.parNat.performance || []).length;
  const anciennes = A.filter(a => a.age != null && a.age >= 3);
  const sansPer = A.filter(a => a.age == null);

  /* Cellules separees par un espace : le texte de la ligne ne colle pas l'effectif a la part. */
  const ligne = (l, d, n) => `<tr><td class="l"><strong>${l}</strong><div class="dsr-o">${d}</div></td>
    <td class="num">${n}</td>
    <td class="num">${part(n)}</td></tr>`;
  const ligneNature = ligne("Écart à une cible", "Relève d'une décision de programme.", nPerf)
    + ligne("Qualité de la donnée", "Relève d'une reprise avec la source.", nQual);

  const libRep = { cabinet: ["Cabinet du Ministre", "Arbitrage ou saisine."], direction: ["Direction ou programme", "Correction par la direction qui tient la source ou le programme."], province: ["Niveau provincial", "Action sur des provinces nommées."] };
  const ligneRep = Object.keys(libRep).filter(k => (AN.parRep[k] || []).length)
    .map(k => ligne(libRep[k][0], libRep[k][1], AN.parRep[k].length)).join("");

  const nivSt = { rouge: "red", orange: "orange", jaune: "yellow" };
  const domTri = Object.keys(AN.parDom).sort((a, b) => AN.parDom[b].length - AN.parDom[a].length);
  const barreDom = domTri.map(d => {
    const l = AN.parDom[d], mx = AN.parDom[domTri[0]].length;
    const seg = niv => { const n = l.filter(x => x.niv === niv).length; return n ? `<span style="flex:${n};background:${palStatut(nivSt[niv])}" title="${n} ${niv}"></span>` : ""; };
    return `<div class="ddx-dom">
      <div class="ddx-dom-n">${cidEsc(d)}</div>
      <div class="ddx-dom-b" style="width:${Math.round(l.length / mx * 100)}%">${seg("rouge")}${seg("orange")}${seg("jaune")}</div>
      <div class="ddx-dom-v">${l.length}</div>
    </div>`;
  }).join("");

  /* --- dispersion inter-provinciale --- */
  /* Indicateurs portant une serie provinciale (le releve DSR national n'en a pas). */
  const dispo = cat.filter(c => c.id.indexOf("dsrn:") !== 0);
  const liste = dispo.length ? dispo : cat;
  if (!window.__ddInd || !liste.some(c => c.id === window.__ddInd))
    window.__ddInd = liste.some(c => c.id === "dsr:cpn1") ? "dsr:cpn1" : liste[0].id;
  const ind = liste.find(c => c.id === window.__ddInd);
  const grp = {};
  liste.forEach(c => { (grp[c.dom] = grp[c.dom] || []).push(c); });
  const sel = Object.keys(grp).map(g => `<optgroup label="${cidEsc(g)}">` +
    grp[g].map(c => `<option value="${cidEsc(c.id)}" ${c.id === ind.id ? "selected" : ""}>${cidEsc(c.libelle)}</option>`).join("") +
    `</optgroup>`).join("");

  const cp = ind ? cidCoupeProv(ind) : null;
  const taux = ind && ind.unite === "%";
  let dispHTML = '<div class="cid-res-note">Aucune province renseignée pour cet indicateur.</div>';
  let lectureDisp = "";
  if (cp && cp.st) {
    const st = cp.st;
    const atyp = cp.vals.filter(x => x.v > st.borneHaute || x.v < st.borneBasse);
    const horsB = taux ? cp.vals.filter(x => x.v > 100) : [];
    const rapport = st.min > 0 ? st.max / st.min : null;
    const f = x => cidNb(x, 1);
    const uEcart = taux ? "points" : ind.unite;
    /* Concentration : n'a de sens que pour un effectif, pas pour un taux. */
    const effectif = ind.unite === "unités";
    const total = cp.vals.reduce((a, x) => a + x.v, 0);
    const nQuart = Math.max(1, Math.round(cp.vals.length / 4));
    const partQuart = effectif && total ? cp.vals.slice(0, nQuart).reduce((a, x) => a + x.v, 0) / total * 100 : null;

    const stats = [["Provinces renseignées", cp.vals.length + " sur " + PROVINCES.length, cp.manquantes ? cp.manquantes + " en ND" : "couverture complète"],
       ["Médiane", taux ? cidPct(st.med, 1) : f(st.med) + " " + ind.unite, "moitié des provinces au-dessus"],
       ["Écart interquartile", f(st.ei) + " " + uEcart, "étendue de la moitié centrale"],
       ["Coefficient de variation", st.cv == null ? "ND" : cidPct(st.cv, 1, { sansBorne: true }), "écart type rapporté à la moyenne"],
       ["Rapport extrême", rapport == null ? "ND" : f(rapport) + " fois", cidProvNom(cp.vals[0].id) + " sur " + cidProvNom(cp.vals[cp.vals.length - 1].id)]];
    if (effectif) stats.push(["Part du quart le plus haut", cidPct(partQuart, 1), nQuart + " provinces sur " + cp.vals.length]);
    if (taux) stats.push(["Valeurs hors bornes", horsB.length, horsB.length ? "taux supérieurs à cent pour cent, inclus dans le calcul" : "aucune"]);

    dispHTML = `
      <div class="ddx-stats">
        ${stats.map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
      </div>
      <div class="ddx-barres">
        ${cp.vals.map(x => {
          const w = st.max > 0 ? Math.max(2, Math.round(Math.max(0, x.v) / st.max * 100)) : 2;
          const hb = taux && x.v > 100, at = x.v > st.borneHaute || x.v < st.borneBasse;
          return `<div class="ddx-l"><div class="ddx-l-n">${x.nom}</div>
            <div class="ddx-l-b"><span style="width:${w}%;background:${at ? PAL.critique : hb ? PAL.accentClair : PAL.accent}"></span></div>
            <div class="ddx-l-v">${taux ? cidPct(x.v, 1) : f(x.v)}</div></div>`;
        }).join("")}
      </div>
      <div class="fn-lg"><span><i style="background:${PAL.critique}"></i>hors de l'intervalle de Tukey (Q1 − 1,5 EI ; Q3 + 1,5 EI)</span>${taux ? `<span><i style="background:${PAL.accentClair}"></i>hors bornes, au-delà de cent pour cent</span>` : ""}<span><i style="background:${PAL.accent}"></i>autres provinces</span></div>`;

    lectureDisp = `Coupe de ${cidMois(cp.periode)}, dernier mois où au moins la moitié des provinces est renseignée.
      ${atyp.length ? `Hors de l'intervalle de Tukey : ${atyp.map(x => x.nom).join(", ")}, à vérifier avec la source.` : "Aucune province hors de l'intervalle de Tukey."}
      ${horsB.length ? `Hors bornes : ${horsB.map(x => x.nom).join(", ")}, dénominateur à revoir.` : ""}
      ${cp.stDebut && cp.stDebut.cv != null && st.cv != null ? `Coefficient de variation : ${cidPctTexte(cp.stDebut.cv, 1)} en ${cidMois(cp.debut)}, ${cidPctTexte(st.cv, 1)} en ${cidMois(cp.periode)}.` : ""}`;
  }

  /* --- fraicheur des releves --- */
  const fraicheur = `
    <div class="ddx-stats">
      ${[["Alertes actives", A.length, "règles évaluées sur les valeurs présentes"],
         ["Relevé de moins de trois mois", A.length - anciennes.length - sansPer.length, "à la date du jour"],
         ["Relevé de trois mois ou plus", anciennes.length, anciennes.length ? "informent sur le passé" : "aucune"],
         ["Sans période de référence", sansPer.length, sansPer.length ? "à rattacher à un relevé daté" : "aucune"]
        ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
    </div>
    ${anciennes.length ? `<ul class="tv-liste">${anciennes.map(a => `<li>${cidEsc(a.txt)} (${cidMoisC(String(a.periode).slice(0, 7))}, ${a.age} mois)</li>`).join("")}</ul>` : ""}`;

  return { crumbs, html: et + `<div class="ph-sub">${A.length} alerte${A.length > 1 ? "s" : ""} au registre et ${cat.length} indicateurs au catalogue : répartition des alertes par nature, niveau de traitement et fraîcheur, puis dispersion d'un indicateur entre provinces.</div></div>
    <div class="content">
      ${card("Alertes par nature", "Nature déclarée par chaque règle", `
        <table class="dt"><thead><tr><th>Nature</th><th class="tv-num">Alertes</th><th class="tv-num">Part</th></tr></thead>
        <tbody>${ligneNature}</tbody></table>`, "")}
      ${card("Niveau de traitement des alertes", "Niveau déclaré par chaque règle", `
        <table class="dt"><thead><tr><th>Niveau</th><th class="tv-num">Alertes</th><th class="tv-num">Part</th></tr></thead>
        <tbody>${ligneRep}</tbody></table>`, "")}
      ${card("Alertes par domaine", "Empilées par niveau d'alerte. Un domaine absent peut n'avoir aucune règle évaluable faute de source chargée.", `
        <div class="ddx-doms">${barreDom}</div>
        <div class="chol-st-legende">
          <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${PAL.critique}"></span>Rouge</span>
          <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${PAL.vigilance}"></span>Orange</span>
          <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${PAL.attention}"></span>Jaune</span>
        </div>`, "")}
      ${card("Fraîcheur des relevés", "Ancienneté du relevé qui fonde chaque alerte", fraicheur, "")}
      <div class="cid-outils">
        <select class="cid-select" aria-label="Indicateur analysé" onchange="setExplDdInd(this.value)">${sel}</select>
      </div>
      ${card("Écart entre provinces", ind ? cidEsc(ind.libelle) + " · unité " + cidEsc(ind.unite) + " · source " + cidEsc(ind.src) : "",
        dispHTML + (lectureDisp ? `<p class="cid-res-note">${lectureDisp}</p>` : ""), "")}
    </div>` };
};
