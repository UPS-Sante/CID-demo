"use strict";
/* ==============================================================
   Outils communs aux vues PEV et DGPML (fichiers 24 a 33).
============================================================== */

/* Echelle sequentielle en quatre classes sur la valeur maximale
   observee : sert aux cartes d'intensite sans cible sourcee. */
function pevEchelleSeq(valeurs) {
  const vs = Object.values(valeurs).filter(v => v != null && v > 0);
  const max = vs.length ? Math.max(...vs) : 0;
  const teintes = [PAL.accentPale, PAL.accentClair, PAL.accentMoyen, PAL.accent];
  const couleur = v => v == null ? PAL.ndPale : v <= 0 || !max ? PAL.surface2 : teintes[Math.min(3, Math.floor(v / max * 4))];
  const bornes = [0, 0.25, 0.5, 0.75, 1].map(f => f * max);
  return { couleur, bornes, teintes, max };
}
/* Legende d'une echelle sequentielle, valeurs formatees par fmt. */
function pevLegendeSeq(ech, fmt, libZero) {
  const cases = ech.teintes.map((t, i) => `<span><i class="pev-sw" style="background:${t}"></i>${fmt(ech.bornes[i])} à ${fmt(ech.bornes[i + 1])}</span>`);
  return `<div class="pd-leg">${libZero ? `<span><i class="pev-sw" style="background:${PAL.surface2}"></i>${libZero}</span>` : ""}${cases.join("")}<span><i class="pev-sw" style="background:${PAL.ndPale}"></i>ND</span></div>`;
}
/* Etat d'un jeu charge par cidJSON : null tant qu'il charge, false s'il
   est absent ou illisible (cidJSON consigne alors la cause en console). */
function pevEtatChargement(jeu, fichier) {
  return jeu === false ? `Jeu de données ${fichier} indisponible : ND.` : "Chargement des données en cours.";
}
/* Mois en toutes lettres au fil d'une phrase (minuscule initiale). */
function pevMoisPhrase(p) {
  const s = cidMois(p);
  return s === "ND" ? s : s.charAt(0).toLowerCase() + s.slice(1);
}
/* Pastille de legende */
function pevSw(couleur, lib) {
  return `<span><i class="pev-sw" style="background:${couleur}"></i>${lib}</span>`;
}

/* ==============================================================
   DGPML : ruptures declarees par les FOSA
============================================================== */
VIEWS["dpml-rupt"] = () => {
  const crumbs = ["Logistique · Intrants", "Ruptures de stock"];
  const et = `<div class="ph"><div class="ph-tag">Ruptures de stock · DGPML</div><div class="ph-title">FOSA en rupture de stock</div>`;
  if (!DPML) return { crumbs, html: et + `<div class="ph-sub">Données DGPML en cours de chargement.</div></div>` };
  const rp = DPML.ruptures_produits || [];
  if (!rp.length) return { crumbs, html: et + `<div class="ph-sub">ND : l'export DGPML ne porte aucun produit suivi en rupture.</div></div>` };
  if (!window.__ruptProd || !rp.some(p => p.code === window.__ruptProd)) window.__ruptProd = rp[0].code;
  const prod = rp.find(p => p.code === window.__ruptProd);
  const M = DPML.meta;
  const derP = M.ruptures_mois_max;
  const r = DPML.ruptures[prod.code] || {};
  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const s = r[PROV_CANON[id]];
    valProv[id] = s && s[derP] != null ? s[derP] : null;
  });
  const natS = r["National"] || {};
  const natV = natS[derP] != null ? natS[derP] : null;
  const renseignees = Object.keys(valProv).filter(id => valProv[id] != null);
  const tries = renseignees.slice().sort((a, b) => valProv[b] - valProv[a]).slice(0, 8);
  const anDer = Number(String(derP).slice(0, 4));
  const absentes = (M.provinces_absentes || []).join(", ");
  const ech = pevEchelleSeq(valProv);
  const fmtP = v => cidPctTexte(v, 1);

  return { crumbs, html: et + `<div class="ph-sub">Part des formations sanitaires ayant déclaré une rupture dans le mois, ${prod.libelle}. ${M.ruptures_note || ""}${absentes ? ` Province absente de l'export : ${absentes}.` : ""}</div></div>
    <div class="content">
      <div class="cid-bandeau-avert">Série arrêtée en ${pevMoisPhrase(derP)}. Les valeurs servent de référence en attendant la reprise de la saisie, à organiser avec la DGPML.</div>
      ${cidChips(rp.map(p => ({ v: p.code, l: p.libelle })), "__ruptProd", prod.code)}
      <div class="kpi-grid">
        ${kpi("FOSA en rupture, national", cidNb(natV, 1), "%", cidMois(derP), "", "flat", "na")}
        ${kpi("Province la plus touchée", tries.length ? cidNb(valProv[tries[0]], 1) : "ND", "%", tries.length ? cidProvNom(tries[0]) : "aucune province renseignée", "", "flat", "na")}
        ${kpi("Provinces renseignées", renseignees.length, " sur " + Object.keys(PROV_CANON).length, cidMois(derP), "", "flat", "na")}
        ${kpi("Dernier relevé", cidMois(derP), "", "série depuis " + pevMoisPhrase(M.ruptures_mois_min), "", "flat", "na")}
      </div>
      <div class="g-2-1">
        ${card("FOSA en rupture par province, " + pevMoisPhrase(derP), "Intensité relative au maximum du mois ; aucune cible n'est fixée par la source",
          cidCarte(valProv, { couleur: ech.couleur, format: v => v == null ? "ND" : fmtP(v) }) + pevLegendeSeq(ech, v => cidNb(v, 0) + " %"), "Source : " + M.source)}
        ${card("Provinces les plus touchées", prod.libelle + ", " + pevMoisPhrase(derP), renderBars(tries.map(id => ({
          label: cidProvNom(id), val: valProv[id], rag: "navy", showVal: cidPct(valProv[id], 1)
        }))), "")}
      </div>
      ${card(`Série nationale ${anDer - 1} et ${anDer}`, prod.libelle + ", part de FOSA en rupture (%)", renderLineChart([
        { name: String(anDer), data: cidAnnee(natS, anDer), color: PAL.serie1, style: "solid" },
        { name: String(anDer - 1), data: cidAnnee(natS, anDer - 1), color: PAL.serie3, style: "dashed" },
      ]), "")}
    </div>` };
};

/* ==============================================================
   PEV : surveillance des maladies evitables par la vaccination
============================================================== */
VIEWS["vacc-surv"] = () => {
  const crumbs = ["Vaccination · PEV", "Surveillance épidémio."];
  const et = `<div class="ph"><div class="ph-tag">Surveillance des MEV · IDS</div><div class="ph-title">Maladies évitables par la vaccination</div>`;
  if (!SURV) return { crumbs, html: et + `<div class="ph-sub">Données de surveillance en cours de chargement.</div></div>` };
  const MEV = [["rougeole", "Rougeole"], ["pfa", "PFA (polio)"], ["tnn", "Tétanos néonatal"], ["diphterie", "Diphtérie"], ["fievre jaune", "Fièvre jaune"], ["meningite", "Méningite"]]
    .filter(([c]) => SURV.maladies.some(m => m.code === c));
  if (!MEV.length) return { crumbs, html: et + `<div class="ph-sub">ND : aucune maladie évitable par la vaccination dans l'export de surveillance.</div></div>` };
  if (!window.__survMal || !MEV.some(([c]) => c === window.__survMal)) window.__survMal = MEV[0][0];
  const mal = window.__survMal;
  const malDef = SURV.maladies.find(m => m.code === mal);
  const SM = SURV.meta;
  const plafond = SM.derniere_periode_partielle ? cidPrec(SM.derniere_periode_couverte) : SM.derniere_periode_couverte;

  const serieNat = (code, champ) => {
    const s = {};
    Object.keys(SURV.valeurs).forEach(p => {
      const u = ((SURV.valeurs[p] || {})["National"] || {})[code];
      if (u && u[champ] != null) s[p] = u[champ];
    });
    return s;
  };
  /* Taux d'attaque, a defaut l'incidence quand la source ne porte que celle-ci. */
  const serieAtt = code => { const a = serieNat(code, "att"); return Object.keys(a).length ? a : serieNat(code, "inc"); };
  const sAtt = serieAtt(mal);
  const dAtt = cidDerniere(sAtt, plafond);
  const sLet = serieNat(mal, "let");
  const dLet = cidDerniere(sLet, plafond);

  const perAff = dAtt.p || plafond;
  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const u = ((SURV.valeurs[perAff] || {})[PROV_CANON[id]] || {})[mal];
    valProv[id] = u ? (u.att != null ? u.att : (u.inc != null ? u.inc : null)) : null;
  });
  const renseignees = Object.values(valProv).filter(v => v != null);
  const touchees = renseignees.filter(v => v > 0).length;
  const douze = cidSerieN(sAtt, perAff, 12).filter(v => v != null);
  const pic = douze.length ? Math.max(...douze) : null;
  const absentes = (SM.provinces_absentes || []).join(", ");
  const ech = pevEchelleSeq(valProv);
  const fmtT = v => cidNb(v, 1);

  const lgnMDO = MEV.map(([c, l]) => {
    const a = cidDerniere(serieAtt(c), plafond);
    const le = cidDerniere(serieNat(c, "let"), plafond);
    const lecture = a.v == null ? '<span class="pill na">ND</span>'
      : a.v === 0 ? '<span class="pill green">aucun cas</span>'
      : le.v != null && le.v > 0 ? '<span class="pill red">décès notifiés</span>' : '<span class="pill yellow">cas notifiés</span>';
    return `<tr><td class="l">${l}</td>
      <td class="num">${fmtT(a.v)}</td>
      <td class="num">${cidPct(le.v, 1)}</td>
      <td>${a.p ? cidMoisC(a.p) : "ND"}</td>
      <td>${lecture}</td></tr>`;
  }).join("");
  const etiq = (() => { const l = []; let p = perAff; for (let i = 0; i < 12; i++) { l.unshift(cidMoisC(p).split(" ")[0]); p = cidPrec(p); } return l; })();

  return { crumbs, html: et + `<div class="ph-sub">Taux d'attaque (pour 100 000 habitants) et létalité issus de la surveillance intégrée, dernier mois complet : ${pevMoisPhrase(plafond)}.${absentes ? ` Province absente de l'export, en ND : ${absentes}.` : ""}</div></div>
    <div class="content">
      ${cidChips(MEV.map(([v, l]) => ({ v, l })), "__survMal", mal)}
      <div class="kpi-grid">
        ${kpi(malDef.libelle + ", taux d'attaque", fmtT(dAtt.v), " pour 100 000", "national, " + (dAtt.p ? pevMoisPhrase(dAtt.p) : "ND"), "", "flat", dAtt.v == null ? "na" : dAtt.v === 0 ? "green" : "orange")}
        ${kpi("Létalité", cidNb(dLet.v, 1), "%", dLet.p ? "national, " + pevMoisPhrase(dLet.p) : "non calculée dans la source", "", "flat", dLet.v == null ? "na" : dLet.v === 0 ? "green" : "red", true)}
        ${kpi("Provinces avec cas", renseignees.length ? touchees : "ND", " sur " + renseignees.length + " renseignées", cidMois(perAff), "", "flat", !renseignees.length ? "na" : touchees === 0 ? "green" : "orange")}
        ${kpi("Pic sur douze mois", fmtT(pic), " pour 100 000", "taux d'attaque national", "", "flat", "na")}
      </div>
      <div class="g-2-1">
        ${card("Taux d'attaque par province, " + pevMoisPhrase(perAff), "Pour 100 000 habitants, intensité relative au maximum du mois",
          cidCarte(valProv, { couleur: ech.couleur, format: v => v == null ? "ND" : fmtT(v) }) + pevLegendeSeq(ech, v => cidNb(v, 1), "Aucun cas"), "Source : " + SM.source)}
        ${card("Série nationale", malDef.libelle + ", douze derniers mois",
          renderLineChart([{ name: "Taux d'attaque pour 100 000", data: cidSerieN(sAtt, perAff, 12), color: PAL.serie1, style: "solid" }], { labels: etiq })
          + renderLineChart([{ name: "Létalité (%)", data: cidSerieN(sLet, perAff, 12), color: PAL.serie2, style: "solid" }], { labels: etiq }), "")}
      </div>
      ${card("Tableau des MEV, dernier relevé", "Taux d'attaque national, létalité et période du dernier relevé", `
        <table class="dt"><thead><tr><th>Maladie</th><th class="pev-num">Taux d'attaque pour 100 000</th><th class="pev-num">Létalité</th><th>Relevé</th><th>Lecture</th></tr></thead>
        <tbody>${lgnMDO}</tbody></table>`,
        "")}
    </div>` };
};
