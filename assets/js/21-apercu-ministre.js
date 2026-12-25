"use strict";
/* ==============================================================
   TABLEAU DE BORD DU MINISTRE
   Six indicateurs, chacun lu sur sa source chargee, avec sa cible
   (seuils_rag.json ou cible declaree dans CID_CIBLES), son mois de
   reference et sa variation. Situation tiree du moteur d'alertes.
============================================================== */

/* Mois hors de l'intervalle de Tukey (Q1 - 1,5 EI ; Q3 + 1,5 EI) des
   douze derniers mois renseignes : signale, jamais retire. */
function tvMoisAtypique(valeurs, v) {
  const st = cidStat(valeurs);
  if (v == null || !st || st.n < 6) return false;
  return v > st.borneHaute || v < st.borneBasse;
}
/* Variation signee ; "pt" s'accorde (pts au-dela de 1). dec : decimales,
   les memes que la valeur affichee. */
function tvDelta(v, prec, unite, dec = 1) {
  if (v == null || prec == null) return { txt: "ND", sens: "flat" };
  const d = v - prec;
  const u = unite === "pt" && Math.abs(d) >= 2 ? "pts" : unite;
  return { txt: cidNbSigne(d, dec) + (u ? "\u00a0" + u : ""), sens: d > 0 ? "up" : d < 0 ? "down" : "flat" };
}

VIEWS["min-overview"] = () => {
  const crumbs = ["Aperçu ministériel"];

  /* Fraicheur des sources chargees */
  const sources = [
    { l: "PEV · RIM", ok: !!(PEV && PEV.provinces), p: PEV && PEV.meta ? PEV.meta.mois_max : null },
    { l: "DSR", ok: !!DSRN, p: DSRN ? DSRN.meta.mois_max : null },
    { l: "DPSIS", ok: !!DPSISQ, p: DPSISQ ? DPSISQ.meta.derniere_periode_couverte : null },
    { l: "Surveillance", ok: !!SURV, p: cidSurvPeriode() },
    { l: "DGPML", ok: !!DPML, p: DPML ? DPML.meta.stocks_mois_max : null },
    { l: "COUSP", ok: !!(CHOL_P && CHOL_P.meta), p: CHOL_P && CHOL_P.meta ? CHOL_P.meta.fin : null },
  ];
  const ticker = sources.map(s => `<span class="cid-src ${s.ok ? "ok" : "off"}">${s.l}<em>${s.ok ? (s.p ? cidMois(String(s.p).slice(0, 7)) : "ND") : "non chargée"}</em></span>`).join("");

  const bandeau = `
    <div class="ck2-hero">
      <div class="ck2-hero-l">
        <div class="ck2-hero-kicker">UPS-Santé · Ministère de la Santé Publique et de la Prévention</div>
        <div class="ck2-hero-titre">Tableau de bord du Ministre</div>
        <div class="ck2-srcs">${dateMinistre()} · Dernier mois par source : ${ticker}</div>
        <div class="tv-avis">Environnement de démonstration : certaines valeurs sont simulées et n'ont pas de valeur officielle.</div>
      </div>
      <div class="ck2-counts">
        <div class="ck2-count"><div class="ck2-count-val">${cidNb(PROVINCES.length)}</div><div class="ck2-count-lib">provinces</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${FOSAR ? cidNb(FOSAR.meta.n_districts) : "ND"}</div><div class="ck2-count-lib">districts</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${FOSAR ? cidNb(FOSAR.meta.n_fosa) : "ND"}</div><div class="ck2-count-lib">formations sanitaires</div></div>
      </div>
    </div>`;

  /* ---- indicateurs ---- */
  const kpis = [];

  /* Couverture Penta 3, cumul RIM de l'annee en cours contre la meme periode de l'annee precedente */
  (() => {
    const c = typeof pevDispo === "function" && pevDispo() ? pevNatCouv("Penta3") : null;
    const serie = PEVP && PEVP.national && PEVP.national.couv ? PEVP.national.couv.Penta3 || {} : {};
    const d = tvDelta(c ? c.v2026 : null, c ? c.v2025 : null, "pt");
    kpis.push({
      label: "Couverture Penta 3", cat: "Vaccination · DLMVSE", v: c ? c.v2026 : null, taux: true, unite: "%",
      st: cidStatut("penta3", c ? c.v2026 : null), cible: "Seuil vert " + cidPctTexte(cidCible("penta3"), 0),
      delta: d.txt + (c && c.v2025 != null ? " sur 2025" : ""), sens: d.sens,
      source: "RIM PEV · " + (PEV && PEV.meta ? PEV.meta.periode : "ND"),
      spark: cidSerieN(serie, PEV && PEV.meta ? PEV.meta.mois_max : CID_PLAFOND, 12), lien: ["vacc", "vacc-couv"]
    });
  })();

  /* Sante maternelle, releve national DSR (serie mensuelle brute) */
  const kDSR = (code, lib, cle, taux, unite) => {
    const ind = DSRN ? DSRN.indicateurs[code] : null;
    const d = ind ? cidDerniere(ind.serie, DSRN.meta.mois_max) : { p: null, v: null };
    const prec = d.p ? ind.serie[cidPrec(d.p)] : null;
    const fen = ind && d.p ? cidSerieN(ind.serie, d.p, 12) : [];
    const dl = tvDelta(d.v, prec, taux ? "pt" : "", taux || Math.abs(d.v) < 1000 ? 1 : 0);
    const c = CID_CIBLES[cle];
    kpis.push({
      label: lib, cat: "Santé maternelle · DSR", v: d.v, taux, unite,
      st: cidStatut(cle, d.v), cible: cidCible(cle) == null ? "Aucune cible nationale" : (c.inverse ? "Cible ≤ " : "Seuil vert ") + (taux ? cidCibleTexte(cidCible(cle)) : cidNb(cidCible(cle)) + "\u00a0" + unite),
      delta: dl.txt + (prec != null ? " sur un mois" : ""), sens: dl.sens, inverse: !!c.inverse,
      atypique: tvMoisAtypique(fen.filter(x => x != null), d.v),
      source: "DSR · " + cidMois(d.p), spark: fen, lien: ["dsr", "dsr-mat"]
    });
  };
  kDSR("cpn1", "Couverture CPN 1", "cpn1", true, "%");
  kDSR("mort_mat_hosp", "Mortalité maternelle hospitalière", "mortMat", false, "pour\u00a0100\u202f000");

  /* Completude du rapportage RMA, valeur nationale de la source */
  (() => {
    const serie = {};
    if (DPSISQ) Object.keys(DPSISQ.valeurs).forEach(p => {
      const u = (DPSISQ.valeurs[p]["National"] || {}).rma_global;
      if (u && u.comp != null) serie[p] = u.comp;
    });
    const d = DPSISQ ? cidDerniere(serie, DPSISQ.meta.derniere_periode_couverte) : { p: null, v: null };
    const fen = d.p ? cidSerieN(serie, d.p, 12) : [];
    const dl = tvDelta(d.v, d.p ? serie[cidPrec(d.p)] : null, "pt");
    kpis.push({
      label: "Complétude du rapportage RMA", cat: "Rapportage · DPSIS", v: d.v, taux: true, unite: "%",
      st: cidStatut("compRMA", d.v), cible: "Seuil vert " + cidPctTexte(cidCible("compRMA"), 0),
      delta: dl.txt + (dl.txt !== "ND" ? " sur un mois" : ""), sens: dl.sens,
      atypique: tvMoisAtypique(fen.filter(x => x != null), d.v),
      source: "DPSIS · " + cidMois(d.p), spark: fen, lien: ["dpsis", "dpsis-comp"]
    });
  })();

  /* Rougeole, taux d'attaque national : aucun seuil defini */
  (() => {
    const serie = {};
    const per = cidSurvPeriode();
    if (SURV) Object.keys(SURV.valeurs).forEach(p => {
      const u = (SURV.valeurs[p]["National"] || {}).rougeole;
      if (u && u.att != null) serie[p] = u.att;
    });
    const d = SURV ? cidDerniere(serie, per) : { p: null, v: null };
    const fen = d.p ? cidSerieN(serie, d.p, 12) : [];
    const dl = tvDelta(d.v, d.p ? serie[cidPrec(d.p)] : null, "");
    kpis.push({
      label: "Rougeole · taux d'attaque", cat: "Surveillance · IDS", v: d.v, taux: false, unite: "pour\u00a0100\u202f000",
      st: "na", cible: "Aucun seuil défini", delta: dl.txt + (dl.txt !== "ND" ? " sur un mois" : ""), sens: dl.sens, inverse: true,
      atypique: tvMoisAtypique(fen.filter(x => x != null), d.v),
      source: "IDS · " + cidMois(d.p), spark: fen, lien: ["vacc", "vacc-surv"]
    });
  })();

  /* Stock national du traceur amoxicilline adulte : aucun seuil defini */
  (() => {
    const serie = DPML ? (DPML.stocks.trac_amox_ad || {})["National"] || {} : {};
    const d = cidDerniere(serie, DPML ? DPML.meta.stocks_mois_max : null);
    const prec = d.p ? serie[cidPrec(d.p)] : null;
    const var_ = d.v != null && prec != null && prec > 0 ? (d.v - prec) / prec * 100 : null;
    kpis.push({
      label: "Stock d'amoxicilline adulte", cat: "Logistique · DGPML", v: d.v, taux: false, unite: "unités",
      st: "na", cible: "Aucun seuil défini",
      delta: var_ == null ? "ND" : cidNbSigne(var_, 0) + "\u00a0% sur un mois", sens: var_ == null ? "flat" : var_ > 0 ? "up" : var_ < 0 ? "down" : "flat",
      source: "DGPML · " + cidMois(d.p), spark: d.p ? cidSerieN(serie, d.p, 12) : [], lien: ["dpml", "dpml-dispo"]
    });
  })();

  const tuile = (o) => {
    const val = o.v == null ? "ND" : o.taux ? cidPct(o.v, 1) : cidNb(o.v, o.v >= 1000 || Number.isInteger(o.v) ? 0 : 1);
    const unite = o.v == null || o.taux ? "" : `<span class="tv-unite">${o.unite}</span>`;
    const bon = o.sens === "flat" ? "" : ((o.sens === "up") !== !!o.inverse ? " tv-favorable" : " tv-defavorable");
    return `<button type="button" class="tv-tuile" onclick="selectSub('${o.lien[0]}','${o.lien[1]}')">
      <span class="tv-tuile-tete"><span class="tv-tuile-lib">${o.label}</span><span class="tv-statut tv-st-${o.st}">${o.st === "na" ? "Sans statut" : cidLibStatut(o.st)}</span></span>
      <span class="tv-tuile-cat">${o.cat}</span>
      <span class="tv-tuile-mid"><span class="tv-val">${val}${unite}</span><span class="tv-spark">${miniSpark(o.spark || [], PAL.accentMoyen)}</span></span>
      ${o.atypique ? `<span class="tv-drapeau">Mois atypique sur douze mois : à vérifier avec la source</span>` : ""}
      <span class="tv-tuile-pied"><span>${o.cible}</span><span class="tv-delta${bon}">${o.delta}</span></span>
      <span class="tv-tuile-src">${o.source}</span>
    </button>`;
  };

  /* ---- situation : alertes rouges et orange du registre ---- */
  const A = cidAlertes();
  const nNiv = n => A.filter(a => a.niv === n).length;
  const prioritaires = A.filter(a => a.niv !== "jaune").slice(0, 4);
  const situation = `
    <div class="tv-situation">
      <div class="tv-situation-tete">
        <h2 class="tv-h2">Situation</h2>
        <span class="tv-compte">${nNiv("rouge")} alerte${nNiv("rouge") > 1 ? "s" : ""} rouge${nNiv("rouge") > 1 ? "s" : ""} · ${nNiv("orange")} orange · ${nNiv("jaune")} jaune${nNiv("jaune") > 1 ? "s" : ""}</span>
        <button type="button" class="cid-lien" onclick="selectSub('explor','explor-alert')">Registre complet des alertes</button>
      </div>
      ${prioritaires.length ? `<ul class="tv-situation-liste">${prioritaires.map(a => `<li><button type="button" class="tv-al" onclick="selectSub('${a.prog}','${a.sub}')">${cidPastille(a.niv)}<span><strong>${cidEsc(a.txt)}</strong> <span class="tv-al-det">${cidEsc(a.det)}</span></span></button></li>`).join("")}</ul>`
        : `<p class="tv-vide">Aucune alerte rouge ou orange sur les sources chargées.</p>`}
    </div>`;

  const grille = `<div class="tv-grille">${kpis.map(tuile).join("")}</div>`;

  /* ---- riposte cholera : liste lineaire COUSP ---- */
  const chol = CHOL_P && CHOL_P.global ? CHOL_P.global : null;
  const carteFoyers = typeof renderCarteCholera === "function" ? renderCarteCholera() : "";
  /* courbe hebdomadaire et letalite tirees de la liste lineaire, comme dans les vues COUSP */
  const semK = (CHOL_P && CHOL_P.cles && Array.isArray(CHOL_P.cles.semaine) ? CHOL_P.cles.semaine : [])
    .filter(k => CHOL_P.semaine[k] && CHOL_P.semaine[k].periode && CHOL_P.semaine[k].periode.cas != null);
  const cbG = semK.map(k => CHOL_P.semaine[k].periode.cas);
  const semL = semK.map(k => k.replace(/^\d{4}-S/, ""));
  const cholLet = chol ? cholLetalite(chol.deces, chol.cas) : null;
  const cMax = cbG.length ? Math.max(...cbG) : 0;
  const picI = cbG.indexOf(cMax);
  /* histogramme en grille HTML : chaque barre et son libelle de semaine
     partagent la meme colonne, a toute largeur */
  const cholCourbe = cbG.length && cMax ? (() => {
    const resume = cbG.map((v, i) => `S${semL[i]} ${cidNb(v)} cas`).join(", ");
    return `<div class="tv-chol-histo" style="grid-template-columns:repeat(${cbG.length},minmax(0,1fr))" role="img" aria-label="Cas hebdomadaires de choléra : ${resume}">` + cbG.map((v, i) =>
      `<div class="tv-chol-col" title="S${semL[i]} : ${cidNb(v)} cas"><div class="tv-chol-zone"><span class="tv-chol-barre${i === picI ? " tv-chol-pic" : ""}" style="height:${(v / cMax * 100).toFixed(1)}%"></span></div><span class="tv-chol-sem num-tab" aria-hidden="true">S${semL[i]}</span></div>`
    ).join("") + `</div>`;
  })() : "";
  const stCholLet = chol ? cidStatut("cholLet", cholLet) : "na";
  const provsChol = chol && chol.provinces ? chol.provinces.map(p => cidEsc(cidNomProvince(p.nom))).join(" et ") : "";
  const bandeChol = chol ? `
    <div class="tv-chol">
      <div class="tv-chol-txt">
        <h2 class="tv-h2">Choléra${provsChol ? " · " + provsChol : ""}</h2>
        <div class="tv-chol-sous">Liste linéaire COUSP du ${CHOL_P.meta ? cidDate(CHOL_P.meta.debut) + " au " + cidDate(CHOL_P.meta.fin) : "ND"}</div>
        ${cholCourbe ? `<div class="tv-chol-courbe-t">Cas hebdomadaires, pic de ${cidNb(cMax)} cas en semaine ${semL[picI] || "ND"}</div>${cholCourbe}` : ""}
        <dl class="tv-chol-stats">
          <div><dt>Cas cumulés</dt><dd>${cidNb(chol.cas)}</dd></div>
          <div><dt>Décès</dt><dd>${cidNb(chol.deces)}</dd></div>
          <div><dt>Létalité</dt><dd class="tv-st-${stCholLet}" title="Décès rapportés aux cas notifiés">${cidPct(cholLet, 1)}</dd></div>
          <div><dt>Guéris</dt><dd>${cidNb(chol.gueris)}</dd></div>
          <div><dt>En traitement</dt><dd>${cidNb(chol.malades)}</dd></div>
        </dl>
        <button type="button" class="cid-lien" onclick="selectSub('cousp','cousp-sitrep')">Ouvrir la riposte</button>
      </div>
      ${carteFoyers ? `<div class="ck2-surv-carte" onclick="selectSub('cousp','cousp-alert')">
        <div class="tv-chol-carte-t">Districts ayant notifié des cas</div>
        ${carteFoyers}
      </div>` : ""}
    </div>` : "";

  /* ---- comite de pilotage : statuts tels que saisis au registre ---- */
  const stLib = { fait: "Réalisé", en_cours: "En cours", a_lancer: "À lancer", en_retard: "En retard" };
  const decs = COPIL && Array.isArray(COPIL.decisions) ? COPIL.decisions : [];
  const moisJour = (() => { const n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0"); })();
  const depassee = d => d.echeance && String(d.echeance).slice(0, 7) < moisJour && d.statut !== "fait";
  const nRetard = decs.filter(d => d.statut === "en_retard").length;
  const nDep = decs.filter(depassee).length;
  const copil = `
    <div class="tv-copil">
      <div class="tv-situation-tete">
        <h2 class="tv-h2">Comité de pilotage · décisions et mise en œuvre</h2>
        <span class="tv-compte">${decs.length} recommandation${decs.length > 1 ? "s" : ""}${nDep ? ` · ${nDep} à échéance dépassée à ce jour${nRetard ? `, dont ${nRetard} marquée${nRetard > 1 ? "s" : ""} en retard au registre` : ""}` : nRetard ? ` · ${nRetard} marquée${nRetard > 1 ? "s" : ""} en retard au registre` : ""}</span>
      </div>
      ${decs.length ? `<table class="tv-copil-table"><thead><tr><th>Recommandation</th><th>Direction</th><th>Échéance</th><th>Statut au registre</th></tr></thead><tbody>
        ${decs.map(d => `<tr><td>${cidEsc(d.recommandation)}</td><td>${cidEsc(d.direction || "ND")}</td>
          <td>${d.echeance ? cidMois(String(d.echeance).slice(0, 7)) : "ND"}${depassee(d) ? ` <span class="tv-drapeau">dépassée</span>` : ""}</td>
          <td class="tv-copil-${cidEsc(d.statut)}">${cidEsc(stLib[d.statut] || d.statut || "ND")}</td></tr>`).join("")}
      </tbody></table>` : `<p class="tv-vide">Registre à alimenter à partir des relevés du comité de pilotage.</p>`}
    </div>`;

  return { crumbs, html: `<div class="ck2-wrap tv-ck">${bandeau}${situation}${grille}<div class="tv-bas">${bandeChol}${copil}</div></div>` };
};
