"use strict";
/* ==============================================================
   APERCU MINISTERIEL : tableau de bord 10 KPI sur sources reelles
============================================================== */
VIEWS["min-overview"] = () => {
  const crumbs = ["Cabinet du Ministre", "Tableau de bord"];
  const nav = (prog, sub) => `onclick="selectSub('${prog}','${sub}')"`;

  /* fraicheur des sources reellement chargees */
  const sources = [
    { l: "PEV · RIM", ok: !!(PEV && PEV.provinces), p: PEV && PEV.meta ? PEV.meta.mois_max : null },
    { l: "DSR", ok: !!DSRN, p: DSRN ? DSRN.meta.mois_max : null },
    { l: "DPSIS", ok: !!DPSISQ, p: DPSISQ ? DPSISQ.meta.derniere_periode_couverte : null },
    { l: "Surveillance", ok: !!SURV, p: SURV ? (SURV.meta.derniere_periode_partielle ? cidPrec(SURV.meta.derniere_periode_couverte) : SURV.meta.derniere_periode_couverte) : null },
    { l: "DGPML", ok: !!DPML, p: DPML ? DPML.meta.stocks_mois_max : null },
    { l: "COUSP", ok: !!(CHOL_P && CHOL_P.meta), p: CHOL_P && CHOL_P.meta ? CHOL_P.meta.fin : null },
  ];
  const nSources = sources.filter(s => s.ok).length;
  const ticker = sources.map(s => `<span class="cid-src ${s.ok ? "ok" : "off"}">${s.l}<em>${s.ok ? (s.p ? cidMoisC(String(s.p).slice(0, 7)) : "à jour") : "en attente"}</em></span>`).join("");

  const bandeau = `
    <div class="ck2-hero">
      <div class="ck2-hero-l">
        <div class="ck2-hero-kicker">Delivery Unit · Ministère de la Santé Publique et de la Prévention</div>
        <div class="ck2-hero-titre">Tableau de bord du Ministre</div>
        <div class="ck2-srcs">◷ ${dateMinistre()} &nbsp;·&nbsp; ${ticker}</div>
      </div>
      <div class="ck2-counts">
        <div class="ck2-count"><div class="ck2-count-val">23</div><div class="ck2-count-lib">provinces</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${FOSAR ? cidFmtNb(FOSAR.meta.n_districts) : "ND"}</div><div class="ck2-count-lib">districts</div></div>
        <div class="ck2-count"><div class="ck2-count-val">${FOSAR ? cidFmtNb(FOSAR.meta.n_fosa) : "ND"}</div><div class="ck2-count-lib">formations</div></div>
      </div>
    </div>`;

  /* les dix indicateurs du cockpit, chacun sur sa source */
  const kpis = [];
  const pousseKpi = (o) => kpis.push(o);

  /* 1 et 2 : couvertures vaccinales cumulées RIM */
  if (typeof pevDispo === "function" && pevDispo()) {
    const cible = PEV.meta.cible_couverture;
    [["Penta3", "Couverture Penta 3", 1]].forEach(([ag, lib, n]) => {
      const c = pevNatCouv(ag);
      const spark = PEVP && PEVP.national && PEVP.national.couv && PEVP.national.couv[ag]
        ? Object.keys(PEVP.national.couv[ag]).sort().map(p => PEVP.national.couv[ag][p]) : [];
      const delta = c && c.v2025 != null ? Math.round((c.v2026 - c.v2025) * 10) / 10 : null;
      pousseKpi({
        n: String(n).padStart(2, "0"), label: lib, category: "Vaccination · DLMVSE",
        value: c ? c.v2026 : null, unit: "%", target: cible + "%",
        trend: delta == null ? "—" : (delta >= 0 ? "+" : "") + delta + " pts", trendDir: delta == null ? "flat" : delta >= 0 ? "up" : "down",
        rag: pevRag(c ? c.v2026 : null, cible), source: "RIM PEV · cumul " + cidMois(PEV.meta.mois_max),
        sparkData: spark, sparkColor: "#1F3864", action: null
      });
    });
  } else { pousseKpi({ n: "01", label: "Couverture Penta 3", category: "Vaccination", value: null, unit: "%", target: "90%", trend: "—", trendDir: "flat", rag: "na", source: "RIM PEV", sparkData: [] }); }

  /* 3 a 5 : sante maternelle, releve national DSR */
  const kDSR = (n, code, lib, cible, inverse, unite) => {
    const ind = DSRN ? DSRN.indicateurs[code] : null;
    const d = ind ? cidDerniere(ind.serie, DSRN.meta.mois_max) : { p: null, v: null };
    const prec = d.p && ind ? ind.serie[cidPrec(d.p)] : null;
    const delta = d.v != null && prec != null ? Math.round((d.v - prec) * 10) / 10 : null;
    const bon = delta == null ? null : (inverse ? delta <= 0 : delta >= 0);
    pousseKpi({
      n: String(n).padStart(2, "0"), label: lib, category: "Santé maternelle · DSR",
      value: d.v == null ? null : Math.round(d.v * 10) / 10, unit: unite || "%",
      target: (inverse ? "≤ " : "") + cible + (unite || "%"),
      trend: delta == null ? "—" : (delta >= 0 ? "+" : "") + delta, trendDir: delta == null ? "flat" : bon ? "up" : "down",
      rag: d.v == null ? "na" : inverse ? (d.v <= cible ? "green" : d.v <= cible * 1.5 ? "orange" : "red") : pevRag(d.v, cible),
      source: "DSR · " + (d.p ? cidMois(d.p) : "ND"),
      sparkData: ind ? Object.keys(ind.serie).sort().map(p => ind.serie[p]).filter(v => v != null) : [],
      sparkColor: inverse ? "#8C4A5E" : "#3E6E78"
    });
  };
  kDSR(2, "cpn1", "Couverture CPN 1", 95, false);
  kDSR(3, "mort_mat_hosp", "Mortalité maternelle hospitalière", 700, true, "/100k");

  /* 6 et 7 : completude et promptitude du rapportage RMA */
  const kSI = (n, ch, lib, cible) => {
    let serie = {}, d = { p: null, v: null };
    if (DPSISQ) {
      Object.keys(DPSISQ.valeurs).forEach(p => {
        const u = DPSISQ.valeurs[p]["National"];
        if (u && u.rma_global && u.rma_global[ch] != null) serie[p] = u.rma_global[ch];
      });
      d = cidDerniere(serie, DPSISQ.meta.derniere_periode_couverte);
    }
    const prec = d.p ? serie[cidPrec(d.p)] : null;
    const delta = d.v != null && prec != null ? Math.round((d.v - prec) * 10) / 10 : null;
    pousseKpi({
      n: String(n).padStart(2, "0"), label: lib, category: "Rapportage · DPSIS",
      value: d.v == null ? null : Math.round(d.v), unit: "%", target: cible + "%",
      trend: delta == null ? "—" : (delta >= 0 ? "+" : "") + delta + " pts", trendDir: delta == null ? "flat" : delta >= 0 ? "up" : "down",
      rag: pevRag(d.v, cible), source: "DPSIS · " + (d.p ? cidMois(d.p) : "ND"),
      sparkData: cidSerieN(serie, d.p || CID_PLAFOND, 12), sparkColor: "#1F3864"
    });
  };
  kSI(4, "comp", "Complétude du rapportage RMA", 95);

  /* 8 : rougeole, taux d'attaque national */
  (() => {
    let serie = {}, d = { p: null, v: null };
    if (SURV) {
      const plafond = SURV.meta.derniere_periode_partielle ? cidPrec(SURV.meta.derniere_periode_couverte) : SURV.meta.derniere_periode_couverte;
      Object.keys(SURV.valeurs).forEach(p => {
        const u = (SURV.valeurs[p]["National"] || {})["rougeole"];
        if (u && u.att != null) serie[p] = u.att;
      });
      d = cidDerniere(serie, plafond);
    }
    pousseKpi({
      n: "05", label: "Rougeole · taux d'attaque", category: "Surveillance · IDS",
      value: d.v, unit: "/100k", target: "vigilance",
      trend: "—", trendDir: "flat",
      rag: d.v == null ? "na" : d.v === 0 ? "green" : d.v < 2 ? "yellow" : "orange",
      source: "IDS · " + (d.p ? cidMois(d.p) : "ND"),
      sparkData: cidSerieN(serie, d.p || CID_PLAFOND, 12), sparkColor: "#8C4038"
    });
  })();

  /* 9 : stock national du traceur amoxicilline */
  (() => {
    const serie = DPML ? (DPML.stocks.trac_amox_ad || {})["National"] || {} : {};
    const d = cidDerniere(serie, DPML ? DPML.meta.stocks_mois_max : null);
    const prec = d.p ? serie[cidPrec(d.p)] : null;
    const delta = d.v != null && prec != null && prec > 0 ? Math.round((d.v - prec) / prec * 100) : null;
    pousseKpi({
      n: "06", label: "Stock amoxicilline adulte", category: "Logistique · DGPML",
      value: d.v == null ? null : Math.round(d.v / 1000), unit: "k unités", target: "suivi",
      trend: delta == null ? "—" : (delta >= 0 ? "+" : "") + delta + "%", trendDir: delta == null ? "flat" : delta >= 0 ? "up" : "down",
      rag: d.v == null ? "na" : delta != null && delta <= -20 ? "orange" : "green",
      source: "DGPML · " + (d.p ? cidMois(d.p) : "ND"),
      sparkData: cidSerieN(serie, d.p || CID_PLAFOND, 12).map(v => v == null ? null : v / 1000), sparkColor: "#856722"
    });
  })();

  /* rendu compact premium : tuile par indicateur */
  const ragCol = { green: "#2E7D32", yellow: "#C9A227", orange: "#D97B29", red: "#B3372F", na: "#989A9D" };
  const ckTile = (o) => {
    const col = ragCol[o.rag] || ragCol.na;
    const red = o.rag === "red";
    const ndv = (o.value == null || String(o.value).includes("NaN"));
    const val = ndv ? "ND" : o.value;
    const tgt = /[%a-zA-Zé\u2264\u2265\/]/.test(String(o.target)) ? o.target : o.target + (o.unit || "");
    return `<div class="ck2-tile${red ? " ck2-red" : ""}" style="--rc:${col}">
      <div class="ck2-top">
        <span></span>
        <span class="ck2-stat" style="color:${col}">${red ? '<span class="ck2-dot"></span>' : ''}${ragLabel(o.rag)}</span>
      </div>
      <div class="ck2-label">${o.label}</div>
      <div class="ck2-cat">${o.category}</div>
      <div class="ck2-mid">
        <div class="ck2-val">${val}${ndv ? '' : `<span class="ck2-unit">${o.unit}</span>`}</div>
        <div class="ck2-spark">${miniSpark(o.sparkData || [], red ? "#B3372F" : (o.sparkColor || "#1F3864"))}</div>
      </div>
      <div class="ck2-foot">
        <span class="ck2-target">Cible ${tgt}</span>
        <span class="ck2-delta ${o.trendDir}">${o.trend}</span>
      </div>
    </div>`;
  };

  const nRouge = kpis.filter(o => o.rag === "red").length;
  const nOrange = kpis.filter(o => o.rag === "orange").length;
  const nVert = kpis.filter(o => o.rag === "green").length;
  const chol = CHOL_P && CHOL_P.global ? CHOL_P.global : null;

  /* ---- Bannière d'insights : lecture synthétique tirée des valeurs réelles ---- */
  const kget = f => kpis.find(k => k.label.indexOf(f) >= 0) || {};
  const cpn = kget("CPN 1"), mm = kget("Mortalité"), comp = kget("Complétude"), penta = kget("Penta"), amox = kget("amoxicilline");
  const ins = [];
  if (chol && chol.letalite > 1)
    ins.push({ n: "red", t: "Choléra actif", d: `Létalité ${chol.letalite}% au-dessus du seuil de 1%, ${chol.cas} cas et ${chol.deces} décès cumulés.` });
  if ((cpn.value != null && cpn.value < 80) || (mm.value != null && mm.value > 700))
    ins.push({ n: "orange", t: "Santé maternelle sous tension", d: `CPN 1 à ${cpn.value}%${mm.value != null ? `, mortalité hospitalière à ${mm.value}/100k` : ""}, en deçà des repères.` });
  if (comp.value != null && comp.value < 90)
    ins.push({ n: "orange", t: "Fiabilité des données", d: `Complétude du rapportage RMA à ${comp.value}%, sous la cible de 95% : lecture à consolider.` });
  if (amox.value != null && amox.trendDir === "down")
    ins.push({ n: "orange", t: "Tension logistique", d: `Stock national d'amoxicilline en repli, réapprovisionnement à surveiller avec la DGPML.` });
  if (penta.value != null && penta.rag === "green")
    ins.push({ n: "green", t: "Immunisation au niveau", d: `Couverture Penta 3 à ${penta.value}%, au-dessus de la cible nationale.` });
  const insBanniere = `
    <div class="ck2-ins">
      <div class="ck2-ins-tete">
        <div class="ck2-ins-titre">Situation</div>
        <div class="ck2-ins-badges">
          ${nRouge ? `<span class="ck2-badge-rouge"><span class="ck2-dot"></span>${nRouge} au rouge</span>` : `<span class="ck2-badge-vert">Aucun au rouge</span>`}
          ${nOrange ? `<span class="ck2-badge-orange">${nOrange} sous surveillance</span>` : ""}
          ${nVert ? `<span class="ck2-badge-vert">${nVert} au vert</span>` : ""}
        </div>
      </div>
      <div class="ck2-ins-liste">
        ${ins.slice(0, 3).map(i => `<div class="ck2-ins-item n-${i.n}"><div class="ck2-ins-item-t">${i.t}</div><div class="ck2-ins-item-d">${i.d}</div></div>`).join("")}
      </div>
    </div>`;

  /* ---- Grille des six indicateurs ---- */
  const grille = `<div class="ck2-grid">${kpis.map(ckTile).join("")}</div>`;

  /* liens de deep dive appliques aux tuiles dans l'ordre */
  const liens = [["vacc", "vacc-couv"], ["dsr", "dsr-mat"], ["dsr", "dsr-mat"], ["dpsis", "dpsis-comp"], ["vacc", "vacc-surv"], ["dpml", "dpml-dispo"]];
  setTimeout(() => {
    document.querySelectorAll(".ck2-grid .ck2-tile").forEach((el, i) => {
      if (!liens[i]) return;
      el.classList.add("cid-cliquable");
      el.onclick = () => selectSub(liens[i][0], liens[i][1]);
    });
  }, 0);

  /* ---- Bannière riposte choléra : texte et stats à gauche, carte des foyers à droite ---- */
  const carteFoyers = (typeof renderCarteCholera === "function") ? renderCarteCholera() : "";
  const cbG = (CHOL_A && Array.isArray(CHOL_A.courbe_globale)) ? CHOL_A.courbe_globale : [];
  const semL = (CHOL_A && CHOL_A.meta && Array.isArray(CHOL_A.meta.sems)) ? CHOL_A.meta.sems : [];
  const cMax = cbG.length ? Math.max(...cbG) : 0;
  const picI = cbG.indexOf(cMax);
  const cholCourbe = cbG.length ? (() => {
    const W = 300, H = 56, g = 4, n = cbG.length, bw = (W - g * (n - 1)) / n;
    const bars = cbG.map((v, i) => {
      const bh = cMax ? (v / cMax) * (H - 3) : 0; const x = i * (bw + g); const est = i === picI;
      return `<rect class="chol-bar" x="${x.toFixed(1)}" y="${(H - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${est ? "#FFD9A8" : "rgba(255,255,255,.5)"}"><title>S${semL[i] || ""} : ${v} cas</title></rect>`;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="chol-mini">${bars}</svg>`;
  })() : "";
  const gueris = (CHOL_P && CHOL_P.global) ? CHOL_P.global.gueris : null;
  const malades = (CHOL_P && CHOL_P.global) ? CHOL_P.global.malades : null;

  const bandeChol = chol ? `
    <div class="ck2-surv" onclick="selectSub('cousp','cousp-sitrep')" role="link" tabindex="0">
      <div class="ck2-surv-txt">
        <div class="ck2-surv-haut">
          <span class="ck2-surv-tag"><span class="ck2-dot"></span>Riposte · Épisode en cours</span>
          <div class="ck2-surv-titre">Choléra · Hadjer Lamis et N'Djamena</div>
          <div class="ck2-surv-sous">Liste linéaire COUSP au ${CHOL_P.meta ? CHOL_P.meta.fin : "—"}</div>
        </div>
        ${cholCourbe ? `<div class="ck2-surv-courbe">
          <div class="ck2-surv-courbe-t">Cas hebdomadaires${cMax ? ` · pic ${cMax} à S${semL[picI]}` : ""}</div>
          ${cholCourbe}
          <div class="ck2-surv-courbe-x"><span>S${semL[0]}</span><span>S${semL[semL.length - 1]}</span></div>
        </div>` : ""}
        <div class="ck2-surv-bas">
          <div class="ck2-surv-stats">
            <div class="ck2-surv-stat"><div class="cs2-val">${chol.cas}</div><div class="cs2-lib">cas cumulés</div></div>
            <div class="ck2-surv-stat"><div class="cs2-val">${chol.deces}</div><div class="cs2-lib">décès</div></div>
            <div class="ck2-surv-stat"><div class="cs2-val cs2-alerte">${chol.letalite}%</div><div class="cs2-lib">létalité</div></div>
            ${gueris != null ? `<div class="ck2-surv-stat"><div class="cs2-val">${gueris}</div><div class="cs2-lib">guéris</div></div>` : ""}
            ${malades != null ? `<div class="ck2-surv-stat"><div class="cs2-val">${malades}</div><div class="cs2-lib">en traitement</div></div>` : ""}
          </div>
          <span class="ck2-surv-lien">Voir la riposte</span>
        </div>
      </div>
      ${carteFoyers ? `<div class="ck2-surv-carte" onclick="event.stopPropagation();selectSub('cousp','cousp-alert')">
        <div class="ck2-surv-carte-t">Foyers actifs · zone épidémique</div>
        ${carteFoyers}
      </div>` : ""}
    </div>` : "";

  /* ---- Bannière du comité de pilotage : relevé de décisions et mise en œuvre ---- */
  const stLib = { fait: "Réalisé", en_cours: "En cours", a_lancer: "À lancer", en_retard: "En retard" };
  const stCls = { fait: "s-fait", en_cours: "s-encours", a_lancer: "s-alancer", en_retard: "s-retard" };
  const decs = (COPIL && Array.isArray(COPIL.decisions)) ? COPIL.decisions : [];
  const nRetard = decs.filter(d => d.statut === "en_retard").length;
  const moisCourt = (p) => { if (!p) return ""; const [a, m] = String(p).split("-"); const M = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]; return m ? M[parseInt(m, 10) - 1] + " " + a.slice(2) : a; };
  const copilBanniere = `
    <div class="copil">
      <div class="copil-tete">
        <div>
          <div class="copil-kicker">Comité de pilotage</div>
          <div class="copil-titre">Relevé de décisions et mise en œuvre</div>
        </div>
        <div class="copil-resume">${decs.length} recommandation${decs.length > 1 ? "s" : ""} suivie${decs.length > 1 ? "s" : ""}${nRetard ? ` · <span class="copil-retard">${nRetard} en retard</span>` : ""}</div>
      </div>
      ${decs.length ? `<div class="copil-liste">
        ${decs.map(d => `
          <div class="copil-item">
            <span class="copil-barre ${stCls[d.statut] || ""}"></span>
            <div class="copil-main">
              <div class="copil-reco">${d.recommandation}</div>
              <div class="copil-meta">${d.direction || ""}${d.echeance ? " · échéance " + moisCourt(d.echeance) : ""}</div>
            </div>
            <span class="copil-chip ${stCls[d.statut] || ""}">${stLib[d.statut] || d.statut || ""}</span>
          </div>`).join("")}
      </div>` : `<div class="copil-vide">Registre à alimenter à partir des relevés du comité de pilotage.</div>`}
    </div>`;

  const basRangee = `<div class="ck2-bas">${bandeChol}${copilBanniere}</div>`;

  return { crumbs, html: `<div class="ck2-wrap${ckAnim ? " ck2-anim" : ""}">${bandeau}${insBanniere}${grille}${basRangee}</div>` };
};
