"use strict";
/* ==============================================================
   DGPML : ruptures declarees par les FOSA
============================================================== */
VIEWS["dpml-rupt"] = () => {
  const crumbs = ["Logistique · Intrants", "Ruptures de stock"];
  const et = `<div class="ph"><div class="ph-tag">Ruptures de stock · DGPML</div><div class="ph-title">FOSA en rupture de stock</div>`;
  if (!DPML) return { crumbs, html: et + `<div class="ph-sub">Données DGPML en cours de chargement.</div></div>` };
  const rp = DPML.ruptures_produits;
  if (!window.__ruptProd || !rp.some(p => p.code === window.__ruptProd)) window.__ruptProd = rp[0].code;
  const prod = rp.find(p => p.code === window.__ruptProd);
  const derP = DPML.meta.ruptures_mois_max;
  const r = DPML.ruptures[prod.code] || {};
  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const s = r[PROV_CANON[id]];
    valProv[id] = s && s[derP] != null ? s[derP] : null;
  });
  const natS = r["National"] || {};
  const natV = natS[derP] != null ? natS[derP] : null;
  const tries = Object.keys(valProv).filter(id => valProv[id] != null).sort((a, b) => valProv[b] - valProv[a]).slice(0, 8);

  return { crumbs, html: et + `<div class="ph-sub">Part des formations sanitaires ayant déclaré une rupture dans le mois. L'indicateur n'est plus renseigné dans DHIS2 depuis janvier 2026 : dernier relevé ${cidMois(derP)}.</div></div>
    <div class="content">
      <div class="cid-bandeau-avert">◷ Indicateur éteint depuis janvier 2026. Les valeurs ci-dessous datent de ${cidMois(derP)} et servent de référence en attendant la reprise de la saisie, à organiser avec la DGPML.</div>
      ${cidChips(rp.map(p => ({ v: p.code, l: p.libelle })), "__ruptProd", prod.code)}
      <div class="kpi-grid">
        ${kpi("FOSA en rupture · national", natV, "%", prod.libelle + " · " + cidMois(derP), "", "flat", natV == null ? "na" : natV <= 5 ? "green" : natV <= 15 ? "yellow" : natV <= 25 ? "orange" : "red")}
        ${kpi("Provinces au delà de 25%", Object.values(valProv).filter(v => v != null && v > 25).length, "", "au dernier relevé", "", "flat", Object.values(valProv).some(v => v != null && v > 25) ? "orange" : "green")}
        ${kpi("Dernier relevé", cidMois(derP), "", "série disponible depuis janvier 2024", "", "flat", "yellow")}
        ${kpi("Cible", "≤ 5", "%", "de FOSA en rupture dans le mois", "", "flat", "na")}
      </div>
      <div class="g-2-1">
        ${card("FOSA en rupture par province · " + cidMois(derP), "Vert ≤ 5 · jaune ≤ 15 · orange ≤ 25 · rouge au delà · gris sans relevé pour le mois",
          cidCarte(valProv, { couleur: v => v == null ? "#C5C7CA" : v <= 5 ? "#2E7D32" : v <= 15 ? "#C9A227" : v <= 25 ? "#D97B29" : "#B3372F" }), "Source : " + DPML.meta.source)}
        ${card("Provinces les plus touchées", prod.libelle + " · " + cidMois(derP), renderBars(tries.map(id => ({
          label: cidProvNom(id), val: valProv[id], target: 5, rag: valProv[id] <= 5 ? "green" : valProv[id] <= 25 ? "orange" : "red", showVal: valProv[id] + "%"
        }))), "")}
      </div>
      ${card("Série nationale 2024 et 2025", prod.libelle + " · part de FOSA en rupture", renderLineChart([
        { name: "2025", data: cidAnnee(natS, 2025), color: "#8C4038", style: "solid" },
        { name: "2024", data: cidAnnee(natS, 2024), color: "#989A9D", style: "dash" },
      ]), "")}
    </div>` };
};

VIEWS["dpml-perim"] = () => ({
  crumbs: ["Logistique · Intrants", "Péremption"],
  html: `
    <div class="ph"><div class="ph-tag">En attente de source</div><div class="ph-title">Péremption des produits</div>
    <div class="ph-sub">Valeur et volume des produits périmés par niveau de la chaîne d'approvisionnement.</div></div>
    <div class="content"><div class="attente-carte">
      <div class="attente-ic">◷</div>
      <div class="attente-corps">
        <div class="attente-titre">Cette vue attend sa source de données</div>
        <div class="attente-txt">L'export DGPML actuel ne porte que les stocks de fin de mois et les ruptures déclarées. Le suivi des péremptions sera branché dès qu'un extrait SIGL dédié sera déposé dans le Drive.</div>
      </div>
    </div></div>`
});

/* ==============================================================
   PEV : surveillance des maladies evitables par la vaccination
============================================================== */
VIEWS["vacc-surv"] = () => {
  const crumbs = ["Vaccination · PEV", "Surveillance épidémio."];
  const et = `<div class="ph"><div class="ph-tag">Surveillance des MEV · IDS</div><div class="ph-title">Maladies évitables par la vaccination</div>`;
  if (!SURV) return { crumbs, html: et + `<div class="ph-sub">Données de surveillance en cours de chargement.</div></div>` };
  const MEV = [["rougeole", "Rougeole"], ["pfa", "PFA · polio"], ["tnn", "Tétanos néonatal"], ["diphterie", "Diphtérie"], ["fievre jaune", "Fièvre jaune"], ["meningite", "Méningite"]]
    .filter(([c]) => SURV.maladies.some(m => m.code === c));
  if (!window.__survMal || !MEV.some(([c]) => c === window.__survMal)) window.__survMal = "rougeole";
  const mal = window.__survMal;
  const malDef = SURV.maladies.find(m => m.code === mal);
  const plafond = SURV.meta.derniere_periode_partielle ? cidPrec(SURV.meta.derniere_periode_couverte) : SURV.meta.derniere_periode_couverte;

  const serieNat = (code, champ) => {
    const s = {};
    Object.keys(SURV.valeurs).forEach(p => {
      const u = ((SURV.valeurs[p] || {})["National"] || {})[code];
      if (u && u[champ] != null) s[p] = u[champ];
    });
    return s;
  };
  const att = serieNat(mal, "att"), inc = serieNat(mal, "inc");
  const sAtt = Object.keys(att).length ? att : inc;
  const dAtt = cidDerniere(sAtt, plafond);
  const sLet = serieNat(mal, "let");
  const dLet = cidDerniere(sLet, plafond);

  const perAff = dAtt.p || plafond;
  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const u = ((SURV.valeurs[perAff] || {})[PROV_CANON[id]] || {})[mal];
    valProv[id] = u ? (u.att != null ? u.att : (u.inc != null ? u.inc : null)) : null;
  });
  const touchees = Object.values(valProv).filter(v => v != null && v > 0).length;
  const pic = Math.max(0, ...cidSerieN(sAtt, perAff, 12).filter(v => v != null));

  const maxProv = Math.max(0.001, ...Object.values(valProv).filter(v => v != null));
  const lgnMDO = MEV.map(([c, l]) => {
    const a = cidDerniere(Object.keys(serieNat(c, "att")).length ? serieNat(c, "att") : serieNat(c, "inc"), plafond);
    const le = cidDerniere(serieNat(c, "let"), plafond);
    return `<tr><td class="l">${l}</td>
      <td class="num">${a.v == null ? "ND" : a.v}</td>
      <td class="num">${le.v == null ? "ND" : le.v + "%"}</td>
      <td>${a.p ? cidMoisC(a.p) : "ND"}</td>
      <td>${a.v == null ? '<span class="pill na">ND</span>' : a.v === 0 ? '<span class="pill green">nul</span>' : le.v != null && le.v > 0 ? '<span class="pill red">décès notifiés</span>' : '<span class="pill yellow">cas notifiés</span>'}</td></tr>`;
  }).join("");

  return { crumbs, html: et + `<div class="ph-sub">Taux d'attaque et létalité issus de la surveillance intégrée, dernier mois complet ${cidMois(plafond)}${SURV.meta.derniere_periode_partielle ? " · " + cidMois(SURV.meta.derniere_periode_couverte) + " en cours de consolidation, écarté de l'affichage" : ""}. Wadi Fira est absente de l'export et reste en ND.</div></div>
    <div class="content">
      ${cidChips(MEV.map(([v, l]) => ({ v, l })), "__survMal", mal)}
      <div class="kpi-grid">
        ${kpi(malDef.libelle + " · taux d'attaque", dAtt.v, "/100k", "national · " + (dAtt.p ? cidMois(dAtt.p) : "ND"), "", "flat", dAtt.v == null ? "na" : dAtt.v === 0 ? "green" : "orange")}
        ${kpi("Létalité", dLet.v, "%", dLet.p ? "national · " + cidMois(dLet.p) : "non calculée dans la source", "", "flat", dLet.v == null ? "na" : dLet.v === 0 ? "green" : "red", true)}
        ${kpi("Provinces avec cas", touchees, "/ 22", cidMois(perAff), "", "flat", touchees === 0 ? "green" : touchees <= 4 ? "yellow" : "orange")}
        ${kpi("Pic sur douze mois", pic, "/100k", "taux d'attaque national", "", "flat", "na")}
      </div>
      <div class="g-2-1">
        ${card("Taux d'attaque par province · " + cidMois(perAff), "Teinte selon l'intensité relative du mois · gris ND",
          cidCarte(valProv, {
            couleur: v => v == null ? "#C5C7CA" : v === 0 ? "#E6F0E7" : v < maxProv * 0.34 ? "#E8C9A0" : v < maxProv * 0.67 ? "#D97B29" : "#B3372F",
            format: v => v == null ? "ND" : v + " /100 000"
          }), "Source : " + SURV.meta.source)}
        ${card("Série nationale · taux d'attaque et létalité", malDef.libelle + " · douze derniers mois", renderLineChart([
          { name: "Taux d'attaque", data: cidSerieN(sAtt, perAff, 12), color: "#8C4038", style: "solid" },
          { name: "Létalité %", data: cidSerieN(sLet, perAff, 12), color: "#1F3864", style: "dash" },
        ], { labels: (() => { const l = []; let p = perAff; for (let i = 0; i < 12; i++) { l.unshift(cidMoisC(p).split(" ")[0]); p = cidPrec(p); } return l; })() }), "")}
      </div>
      ${card("Tableau des MEV · dernier relevé", "Taux d'attaque national, létalité et période du dernier relevé", `
        <table class="dt"><thead><tr><th>Maladie</th><th style="text-align:right">Taux d'attaque /100k</th><th style="text-align:right">Létalité</th><th>Relevé</th><th>Lecture</th></tr></thead>
        <tbody>${lgnMDO}</tbody></table>`,
        "")}
    </div>` };
};
