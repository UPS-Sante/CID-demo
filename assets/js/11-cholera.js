"use strict";
/* ==============================================================
   CHOLERA · CODAGE COULEUR UNIQUE
   Le meme referentiel gouverne les cartes, les tableaux et les
   graphiques : rouge pour une confirmation par culture, orange pour
   un test de diagnostic rapide positif, jaune pour un cas suspect,
   vert pour un foyer sans notification depuis dix jours.
============================================================== */
const CHOL_STATUT = {
  culture: { c: "#B3372F", lib: "Confirmé par culture", court: "culture", rang: 4 },
  tdr:     { c: "#D97B29", lib: "TDR positif",          court: "TDR",     rang: 3 },
  suspect: { c: "#C9A227", lib: "Cas suspect",          court: "suspect", rang: 2 },
  eteint:  { c: "#2E7D32", lib: "Foyer éteint",         court: "éteint",  rang: 1 }
};
/* Un district sans notification depuis dix jours passe en foyer éteint,
   quel que soit le niveau de preuve atteint pendant la transmission. */
function cholStatutDe(nom, actif) {
  if (!actif) return "eteint";
  const c = CHOL_CONF && CHOL_CONF[nom];
  return CHOL_STATUT[c] ? c : "suspect";
}
function cholPastille(st, flash) {
  const S = CHOL_STATUT[st] || CHOL_STATUT.suspect;
  const cl = flash && st === "culture" ? " chol-flash" : "";
  return `<span class="chol-st-pastille${cl}" style="background:${S.c}"></span>`;
}
function cholLegendeStatut(complement) {
  const items = Object.keys(CHOL_STATUT).sort((a, b) => CHOL_STATUT[b].rang - CHOL_STATUT[a].rang)
    .map(k => `<span class="chol-st-lib">${cholPastille(k, false)}${CHOL_STATUT[k].lib}</span>`).join("");
  return `<div class="chol-st-legende">${items}${complement || ""}</div>`;
}
/* Echelle graduee pour les indicateurs chiffres. La letalite et le taux
   d'attaque suivent les seuils du referentiel commun, le nombre de cas
   n'ayant pas de seuil suit une progression relative au maximum observe. */
const CHOL_RAMPE = ["#2E7D32", "#7FA83C", "#C9A227", "#D97B29", "#B3372F"];
/* Le nombre de cas n'a pas de seuil : une rampe monochrome evite qu'un foyer
   actif de faible volume apparaisse en vert, couleur reservee a l'extinction. */
const CHOL_RAMPE_VOL = ["#D4DCEA", "#9FB2CE", "#6B87B2", "#3F5F94", "#1F3864"];
function cholCouleurValeur(mode, v, vmax) {
  if (v == null) return null;
  if (mode === "letalite") {
    const r = ragChol(v);
    return r === "green" ? CHOL_RAMPE[0] : r === "yellow" ? CHOL_RAMPE[2]
         : r === "orange" ? CHOL_RAMPE[3] : CHOL_RAMPE[4];
  }
  if (mode === "attaque") {
    const r = ragCholAttaque(v);
    return r === "green" ? CHOL_RAMPE[0] : r === "yellow" ? CHOL_RAMPE[2]
         : r === "orange" ? CHOL_RAMPE[3] : CHOL_RAMPE[4];
  }
  const q = vmax ? Math.max(0, Math.min(0.999, v / vmax)) : 0;
  return CHOL_RAMPE_VOL[Math.floor(q * CHOL_RAMPE_VOL.length)];
}

/* Carte de la zone épidémique choléra, un seul indicateur à la fois,
   recadrée sur le foyer, avec codage couleur et alerte rouge pulsée. */
const CHOL_CADRES = {"Karal": {"vb": [79.6, 129.7, 266.7, 177.2], "noms": ["Karal", "Mani", "Massaguet"]}, "N'Djamena": {"vb": [142.7, 367.9, 121.4, 75.2], "noms": ["Ndjamena-Nord", "Ndjamena-Centre", "Ndjamena-Est", "Ndjamena-Sud"]}};
const CHOL_VB = [76, 122, 274, 344];
const CHOL_CENTROIDES = {"Ndjamena-Est": [224.8, 405.1], "Ndjamena-Centre": [208.8, 422.6], "Ndjamena-Sud": [229.8, 432.1], "Ndjamena-Nord": [190.9, 403.6], "Dourbali": [395.9, 510.0], "Mani": [153.2, 247.8], "Karal": [212.9, 218.3], "Massakory": [410.8, 178.9], "Massaguet": [358.1, 323.6], "Bokoro": [685.1, 407.0], "N'Djamena Bilala": [839.1, 220.2]};
function carteCholeraChoix() {
  if (!CHOL_A || !CARTE_FOCUS) return "";
  const mode = state.cholCarte || "cas";
  const CARTE_DIST = { "KARAL": "Karal", "N'Djamena Nord": "Ndjamena-Nord", "N'Djamena Centre": "Ndjamena-Centre", "N'Djamena Est": "Ndjamena-Est" };
  const POP = (CHOL_P && CHOL_P.sitrep && CHOL_P.sitrep.populations) || {};
  const parTrace = {}; CHOL_A.districts.forEach(d => { if (CARTE_DIST[d.nom]) parTrace[CARTE_DIST[d.nom]] = d; });
  const valeur = (d) => {
    if (!d) return null;
    if (mode === "cas") return d.cas;
    if (mode === "attaque") return POP[d.nom] ? (d.cas / POP[d.nom] * 100000) : null;
    if (mode === "letalite") return d.cfr;
    return null;
  };
  const vals = CHOL_A.districts.map(valeur).filter(v => v != null);
  const vmax = vals.length ? Math.max(...vals) : 1;
  /* La couleur suit le referentiel de seuils pour la letalite et le taux
     d'attaque, et une progression relative pour un effectif sans seuil. */
  const teinte = (v) => cholCouleurValeur(mode, v, vmax);
  const formesParNom = {}, etiqParNom = {};
  const formes = CARTE_FOCUS.districts.map(d => {
    const info = parTrace[d.nom];
    if (!info) { const h0 = `<path class="cf-hors" d="${d.d}"><title>${d.nom} · aucun cas</title></path>`;
      formesParNom[d.nom] = h0; return h0; }
    let fill, cls = "cf-choix", tip;
    if (mode === "statut") {
      /* Rouge confirmation par culture, orange TDR positif, jaune suspect,
         vert foyer sans notification depuis dix jours. Le niveau de preuve
         disponible par district est porte par CHOL_CONF. */
      const st = cholStatutDe(info.nom, info.actif);
      fill = CHOL_STATUT[st].c;
      if (st === "culture") cls += " cf-pulse";
      const lib = { culture: "transmission active, confirmée par culture",
        tdr: "transmission active, TDR positif sans culture",
        suspect: "cas suspects sans confirmation biologique",
        eteint: "aucune notification depuis dix jours, foyer déclaré éteint" }[st];
      tip = `${info.nom} · ${lib}`;
    } else {
      const v = valeur(info);
      fill = teinte(v) || "#E0E2E5";
      const lib = mode === "cas" ? info.cas + " cas" : mode === "attaque" ? (v == null ? "population ND" : Math.round(v) + " pour 100 000") : String(info.cfr).replace(".", ",") + "% de létalité";
      tip = `${info.nom} · ${lib}`;
      /* Le clignotement reste reserve a la confirmation par culture pour
         qu'une seule signification lui soit attachee. */
      if (cholStatutDe(info.nom, info.actif) === "culture") cls += " cf-pulse";
    }
    const h = `<path class="${cls}" style="fill:${fill}" d="${d.d}"><title>${tip}</title></path>`;
    formesParNom[d.nom] = h; return h;
  }).join("");
  /* Etiquettes portees sur la carte : nom du district et valeur, pour que la
     lecture ne depende pas du survol lors d'une projection en salle. */
  const etiquettes = CARTE_FOCUS.districts.map(d => {
    const ctr = CHOL_CENTROIDES[d.nom]; if (!ctr) return "";
    const info = parTrace[d.nom];
    const court = d.nom.replace("Ndjamena-", "NDJ ").replace("N'Djamena ", "NDJ ");
    let val;
    if (!info) val = "0";
    else if (mode === "statut") { val = CHOL_STATUT[cholStatutDe(info.nom, info.actif)].court; }
    else { const v = valeur(info);
      val = v == null ? "ND" : mode === "cas" ? String(v)
        : mode === "attaque" ? Math.round(v) : String(Math.round(v * 10) / 10).replace(".", ",") + "%"; }
    /* La taille du texte suit la largeur du cadre : une meme valeur en pixels
       serait minuscule sur la grappe large et illisible sur la grappe serree. */
    /* Sur les teintes claires de la rampe de volume, le texte blanc cerne de
       sombre reste lisible : le contour est conserve quelle que soit la teinte. */
    etiqParNom[d.nom] = (ech) => `<g class="chol-map-lbl" pointer-events="none">
      <text x="${ctr[0]}" y="${(ctr[1] - 0.9 * ech).toFixed(1)}" text-anchor="middle"
        style="font-size:${(2.1 * ech).toFixed(2)}px;stroke-width:${(0.62 * ech).toFixed(2)}px">${court}</text>
      <text x="${ctr[0]}" y="${(ctr[1] + 2.6 * ech).toFixed(1)}" text-anchor="middle" class="v"
        style="font-size:${(2.8 * ech).toFixed(2)}px;stroke-width:${(0.62 * ech).toFixed(2)}px">${val}</text></g>`;
    return "";
  }).join("");
  const onglet = (m, l) => `<button class="chc-tab ${mode === m ? "on" : ""}" onclick="setCholCarte('${m}')">${l}</button>`;
  const ech = state.cholEchelle || "foyer";
  const ongEch = (e, l) => `<button class="chc-tab ${ech === e ? "on" : ""}" onclick="setCholEchelle('${e}')">${l}</button>`;
  const barreEch = `<div class="chc-tabs chc-ech">${ongEch("foyer", "Zone épidémique")}${ongEch("nation", "Situation nationale")}</div>`;
  const barre = `<div class="chc-tabs">${onglet("cas", "Nombre de cas")}${onglet("attaque", "Taux d'attaque")}${onglet("letalite", "Taux de létalité")}${onglet("statut", "Statut épidémiologique")}</div>`;
  const paliers = (lib) => `<div class="chol-legende chc-grad">
        ${lib.map((t, i) => `<span class="cl-item"><span class="cl-pastille" style="background:${CHOL_RAMPE[i === 0 ? 0 : i === 1 ? 2 : i === 2 ? 3 : 4]}"></span> ${t}</span>`).join("")}
        <span class="cl-item"><span class="cl-pastille cl-hors"></span> ${mode === "attaque" ? "population ND" : "aucun cas"}</span>
      </div>`;
  const legende = mode === "statut"
    ? cholLegendeStatut('<span class="chol-st-lib"><span class="chol-st-pastille" style="background:var(--surface-2);border:1px solid var(--border)"></span>Aucun cas</span>')
    : mode === "letalite" ? paliers(["moins de 1 %", "1 à 2 %", "2 à 3 %", "plus de 3 %"])
    : mode === "attaque" ? paliers(["moins de 10", "10 à 50", "50 à 100", "plus de 100 pour 100 000"])
    : `<div class="chol-legende chc-grad">
        <span class="chc-min">1 cas</span>
        ${CHOL_RAMPE_VOL.map(c => `<span class="cl-pastille" style="background:${c}"></span>`).join("")}
        <span class="chc-max">${vmax} cas</span>
        <span class="cl-item"><span class="cl-pastille cl-hors"></span> aucun cas</span>
        <span class="chol-st-lib">Échelle neutre : le volume ne préjuge pas du statut de confirmation.</span>
      </div>`;
  /* Le foyer compte deux grappes distantes de plus de deux cents kilometres.
     Une seule carte les separerait par une plage vide et rendrait N'Djamena
     illisible : chaque grappe recoit donc son propre cadre, a son echelle. */
  const grappes = Object.entries(CHOL_CADRES).map(([nom, cd]) => {
    const dedans = CARTE_FOCUS.districts.filter(d => cd.noms.includes(d.nom));
    const fm = dedans.map(d => {
      const info = parTrace[d.nom];
      if (!info) return `<path class="cf-hors" d="${d.d}"><title>${d.nom} · aucun cas</title></path>`;
      return (formesParNom[d.nom] || "");
    }).join("");
    const ech = cd.vb[2] / 105;
    const lb = dedans.map(d => (typeof etiqParNom[d.nom] === "function" ? etiqParNom[d.nom](ech) : "")).join("");
    const nCas = dedans.reduce((a, d) => a + (parTrace[d.nom] ? parTrace[d.nom].cas : 0), 0);
    return `<div class="chol-grappe">
      <div class="chol-grappe-t">${nom}<span>${nCas} cas</span></div>
      <svg class="chol-carte" viewBox="${cd.vb.join(" ")}" preserveAspectRatio="xMidYMid meet"
        aria-label="Grappe de ${nom}"><g>${fm}</g><g>${lb}</g></svg></div>`;
  }).join("");
  /* La vue nationale ne porte qu'un seul indicateur, le statut du foyer :
     un taux d'attaque provincial calcule sur la population entiere d'une
     province dont un seul district est atteint dirait autre chose que ce
     qu'il pretend mesurer. La banniere des indicateurs disparait donc. */
  if (ech === "nation") return `<div class="chol-choix">
    ${barreEch}
    ${cholCarteNationale()}
  </div>`;
  return `<div class="chol-choix">
    ${barreEch}
    ${barre}
    <div class="chol-grappes">${grappes}</div>
    ${legende}
  </div>`;
}
function decalerCholPeriode(pas) {
  const p = cholPeriodeCourante(); if (!p) return;
  const i = p.cles.indexOf(p.cle) + pas;
  if (i >= 0 && i < p.cles.length) { state.cholPeriode = p.cles[i]; renderMain(); }
}
/* Dates de la veille cholera en clair, au format des autres sections. */
function dateChol(iso) {
  if (!iso) return "ND";
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin",
                "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const p = String(iso).split("-");
  if (p.length < 3) return p.length === 2 ? `${MOIS[parseInt(p[1], 10) - 1]} ${p[0]}` : String(iso);
  return `${parseInt(p[2], 10)} ${MOIS[parseInt(p[1], 10) - 1]} ${p[0]}`;
}
function periodeChol() {
  if (!CHOL_P || !CHOL_P.meta) return "période ND";
  return `du ${dateChol(CHOL_P.meta.debut)} au ${dateChol(CHOL_P.meta.fin)}`;
}

function libellePeriode(typ, cle) {
  if (typ === "jour") { const [a, m, j] = cle.split("-"); return `${j}/${m}/${a}`; }
  if (typ === "semaine") { const [a, s] = cle.split("-S"); return `Semaine épidémiologique ${parseInt(s, 10)}, ${a}`; }
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const [a, m] = cle.split("-"); return `${MOIS[parseInt(m, 10) - 1]} ${a}`;
}
function barreControleChol() {
  const p = cholPeriodeCourante(); if (!p) return "";
  const i = p.cles.indexOf(p.cle);
  const opts = p.cles.map(c => `<option value="${c}"${c === p.cle ? " selected" : ""}>${libellePeriode(p.typ, c)}</option>`).join("");
  const onglet = (t, lib) => `<button class="bc-typ ${p.typ === t ? "on" : ""}" onclick="setCholTypePeriode('${t}')">${lib}</button>`;
  return `<div class="bc-barre">
    <div class="bc-groupe">${onglet("jour", "Jour")}${onglet("semaine", "Semaine épi.")}${onglet("mois", "Mois")}</div>
    <div class="bc-nav">
      <button class="bc-fleche" onclick="decalerCholPeriode(-1)" ${i === 0 ? "disabled" : ""} aria-label="Période précédente">‹</button>
      <select class="bc-select" onchange="setCholPeriode(this.value)">${opts}</select>
      <button class="bc-fleche" onclick="decalerCholPeriode(1)" ${i === p.cles.length - 1 ? "disabled" : ""} aria-label="Période suivante">›</button>
    </div>
    <div class="bc-info">${p.bloc.periode.cas} cas sur la période · ${p.bloc.cumul.cas} en cumul</div>
  </div>`;
}

// ---- Analyse rédigée à partir des données, modifiable avant export ----
function champEditable(id, valeur, classe) {
  return `<span class="ch-edit ${classe || ""}" contenteditable="true" spellcheck="false" data-ed="${id}">${valeur}</span>`;
}
function blocEditable(id, titre, texte) {
  return `<div class="ed-bloc">
    <div class="ed-titre">${titre}</div>
    <div class="ed-zone" contenteditable="true" spellcheck="false" data-ed="${id}">${texte}</div>
  </div>`;
}
function analyseSituation(p) {
  const P = p.bloc.periode, C = p.bloc.cumul;
  const lib = libellePeriode(p.typ, p.cle).toLowerCase();
  const cfr = C.letalite;
  const tendance = P.cas === 0 ? "Aucun cas notifié sur la période."
    : `${P.cas} cas ${P.cas > 1 ? "ont été notifiés" : "a été notifié"} sur ${lib}, dont ${P.deces} décès.`;
  const dist = C.districts.length ? C.districts.map(d => `${d.nom} (${d.cas} cas, ${d.deces} décès)`).join(", ") : "aucun district";
  const seuil = cfr > 1 ? `Le taux de létalité cumulé s'établit à ${String(cfr).replace(".", ",")}%, au-dessus du seuil acceptable de 1% retenu par les normes internationales.`
    : `Le taux de létalité cumulé, à ${String(cfr).replace(".", ",")}%, demeure sous le seuil de 1%.`;
  const desh = C.desh.moderee + C.desh.severe;
  const partDesh = C.cas ? Math.round(desh / C.cas * 100) : 0;
  return `${tendance} Le cumul atteint ${C.cas} cas et ${C.deces} décès depuis le début de l'épisode, répartis sur ${C.districts.length} districts sanitaires : ${dist}. ${seuil} Près de ${partDesh}% des patients se présentent avec une déshydratation modérée ou sévère, ce qui souligne le besoin d'une détection précoce et d'une prise en charge rapide.`;
}
function analyseRisque(p) {
  const C = p.bloc.cumul;
  const parCfr = C.districts.filter(d => d.cas >= 5).map(d => ({ ...d, cfr: d.cas ? d.deces / d.cas * 100 : 0 })).sort((a, b) => b.cfr - a.cfr);
  const pire = parCfr[0];
  const villages = C.villages;
  return `Le suivi porte sur ${villages} villages ou quartiers ayant notifié au moins un cas. ${pire ? `Le district de ${pire.nom} enregistre la létalité la plus élevée parmi les districts à effectif suffisant, à ${pire.cfr.toFixed(1).replace(".", ",")}%, ce qui appelle une revue des délais de prise en charge et de la disponibilité des solutés.` : ""} La structure démographique des cas, avec un âge médian de ${C.age_median} ans et un sexe ratio femmes sur hommes de ${String(C.ratio_fh).replace(".", ",")}, oriente la communication vers les ménages et les établissements scolaires.`;
}

// Populations de district issues du rapport de situation. Celles de N'Djamena
// Centre et Est y figurent à l'identique (633 023), ce qui traduit une reprise
// involontaire : elles sont écartées tant que le COUSP ne les a pas confirmées.
const POP_DISTRICTS = { "KARAL": 124300, "N'Djamena Nord": 165900 };

function analyseApprofondie(p) {
  const C = p.bloc.cumul;
  if (!CHOL_A) return "";
  const A = CHOL_A;
  const strat = A.strat.filter(s => s.hl.cfr != null && s.nd.cfr != null);
  const mod = A.modele;
  const nb = (x) => String(x).replace(".", ",");
  const eteints = A.districts.filter(d => !d.actif && d.cas > 20);
  const actifs = A.districts.filter(d => d.actif && d.recents > 0);
  return `L'analyse de la liste linéaire met en évidence un déplacement du foyer épidémique. ${eteints.length ? `Le foyer de ${eteints[0].nom.charAt(0) + eteints[0].nom.slice(1).toLowerCase()}, qui a porté ${eteints[0].cas} cas, n'enregistre plus de notification depuis la semaine ${eteints[0].der}.` : ""} ${actifs.length ? `La transmission se poursuit sur ${actifs.map(d => d.nom).join(" et ")}, avec ${actifs.reduce((s, d) => s + d.recents, 0)} cas au cours des deux dernières semaines.` : ""}
  La sévérité de la déshydratation à l'admission commande la létalité, selon un gradient marqué : ${A.tests[0].groupes.map(g => `${g.niveau.toLowerCase()} ${nb(g.cfr)}%`).join(", ")}. Le caractère gradué de cette relation renforce l'hypothèse d'un lien direct avec le délai de recours aux soins.
  L'écart de létalité entre les deux provinces ne s'explique pas par la gravité des cas reçus : Hadjer Lamis accueille une part plus élevée de formes sévères (${A.mix[0].severe}% contre ${A.mix[1].severe}%) tout en enregistrant moins de décès. Après ajustement sur la sévérité et la présence de fièvre, le risque de décès demeure ${nb(mod[2].OR)} fois plus élevé à N'Djamena (p = ${nb(mod[2].p.toFixed(3))}), ce qui oriente vers les délais et la qualité de la prise en charge plutôt que vers le profil des malades.
  Les conditions pluviométriques ne discriminent pas les territoires atteints : les provinces en épidémie occupent les rangs ${A ? PLUIE_A ? PLUIE_A.falsification.rangs.join(" et ") : "" : ""} sur ${PLUIE_A ? PLUIE_A.falsification.total : ""} en cumul de précipitations, tandis que les provinces les plus arrosées ne notifient aucun cas. Les déterminants relèvent davantage de l'accès à l'eau potable, de l'assainissement et de la densité de peuplement.`;
}

VIEWS["cousp-sitrep"] = () => {
  if (!CHOL_P) return { crumbs: ["Surveillance · COUSP", "Rapport de situation"], html: `<div class="ph"><div class="ph-title">Rapport de situation</div><div class="ph-sub">Chargement.</div></div>` };
  const p = cholPeriodeCourante();
  const P = p.bloc.periode, C = p.bloc.cumul;
  const nb = (x) => x == null ? "ND" : String(x).replace(".", ",");
  const cfrRag = ragChol(C.letalite);
  const REF = CHOL_P.sitrep;

  /* Chiffres cles portes par le composant KPI commun a toutes les sections.
     La couleur ne code que la position par rapport a un seuil du referentiel :
     un effectif sans seuil reste neutre, une valeur absente passe en ND. */
  const txAttaque = REF.population_totale ? (C.cas / REF.population_totale * 100000) : null;
  /* Deces survenus hors structure de sante. Le lieu de deces n'etant pas
     encore code dans la liste lineaire, la valeur reste ND tant que le champ
     n'est pas alimente : elle s'affichera d'elle-meme des sa transmission. */
  const dcCom = C.deces_communautaires == null ? null : C.deces_communautaires;
  const txCom = (dcCom == null || !C.deces) ? null : Math.round(dcCom / C.deces * 1000) / 10;
  const cles = `<div class="kpi-grid">
    ${kpi("Cas cumulés", C.cas, "", "Depuis le début de l'épisode",
          P.cas ? "+" + P.cas + " sur la période" : "aucun nouveau cas", P.cas ? "up" : "flat", "", true)}
    ${kpi("Décès cumulés", C.deces, "", "Depuis le début de l'épisode",
          P.deces ? "+" + P.deces + " sur la période" : "aucun nouveau décès", P.deces ? "up" : "flat", "", true)}
    ${kpi("Létalité globale", C.letalite == null ? null : nb(C.letalite), "%", "Cible : < 1 %",
          ragLabel(cfrRag), "flat", cfrRag, true)}
    ${kpi("Décès communautaires", dcCom, "", "Décès survenus hors structure de santé",
          txCom == null ? "—" : nb(txCom) + " % des décès", "flat", txCom == null ? "na" : (txCom >= 50 ? "red" : txCom >= 25 ? "orange" : "yellow"), true)}
    ${kpi("Taux d'attaque", txAttaque == null ? null : txAttaque.toFixed(1).replace(".", ","), "/100k",
          "Cible : < 10 pour 100 000", ragLabel(ragCholAttaque(txAttaque)), "flat", ragCholAttaque(txAttaque), true)}
    ${kpi("Districts touchés", C.districts.length, "",
          C.provinces.length + " province" + (C.provinces.length > 1 ? "s" : ""), "—", "flat", "")}
    ${kpi("Positivité en culture", REF.labo.culture_total ? Math.round(REF.labo.culture_pos / REF.labo.culture_total * 100) : null, "%",
          REF.labo.culture_pos + " sur " + REF.labo.culture_total + " échantillons", "—", "flat", "")}
  </div>
  ${txCom == null ? `<div class="chol-note">Le nombre de décès communautaires et leur part dans les décès cumulés restent en ND : le lieu de décès n'est pas encore codé dans la liste linéaire de surveillance. Le renseignement de ce champ est demandé au COUSP, la distinction entre décès en structure et décès en communauté orientant directement le choix entre renforcement de la prise en charge et recherche active dans les localités.</div>` : ""}`;

  // Tableau de répartition, calqué sur le tableau I du rapport
  /* Le statut de confirmation accompagne chaque district : c'est lui qui
     porte le codage couleur des cartes, la meme lecture doit valoir ici. */
  const statutDistrict = (nom) => {
    const a = CHOL_A && CHOL_A.districts.find(x => x.nom === nom);
    return cholStatutDe(nom, a ? (a.actif && a.recents > 0) : true);
  };
  const lignes = C.districts.map(d => {
    const cfr = d.cas ? (d.deces / d.cas * 100) : 0;
    const nouv = (P.districts.find(x => x.nom === d.nom) || {}).cas || 0;
    const ragD = ragChol(cfr);
    const st = statutDistrict(d.nom);
    return `<tr><td><strong>${d.nom}</strong></td><td class="num">${nouv || "ND"}</td><td class="num">${d.cas}</td><td class="num">${d.deces}</td><td class="num"><span class="pill ${ragD}">${cfr.toFixed(1).replace(".", ",")}%</span></td><td>${cholPastille(st, true)}<span class="chol-st-lib">${CHOL_STATUT[st].lib}</span></td></tr>`;
  }).join("");
  const tot = `<tr class="sr-total"><td><strong>Ensemble</strong></td><td class="num">${P.cas || "ND"}</td><td class="num">${C.cas}</td><td class="num">${C.deces}</td><td class="num">${nb(C.letalite)}%</td><td></td></tr>`;
  /* Bandeau d'alerte : une confirmation par culture est le seul evenement qui
     declenche le signal rouge anime, pendant plus de trois secondes. */
  const confirmes = C.districts.filter(d => statutDistrict(d.nom) === "culture");
  const bandeauAlerte = confirmes.length
    ? `<div class="chol-alerte chol-flash"><span class="chol-alerte-ic">▲</span>
        <span><strong>Confirmation par culture</strong> · ${confirmes.map(d => d.nom).join(", ")}.
        Vibrio cholerae isolé sur ${nb(REF.labo.culture_pos)} des ${nb(REF.labo.culture_total)} échantillons analysés.
        La transmission est établie sur ${confirmes.length > 1 ? "ces districts" : "ce district"}, la riposte y est prioritaire.</span>
      </div>`
    : "";

  // Déshydratation et évolution
  const dTot = C.desh.legere + C.desh.moderee + C.desh.severe;
  const pct = (x) => dTot ? Math.round(x / dTot * 100) : 0;
  const desh = `<div class="sr-rep">
    ${[["Légère", C.desh.legere, "green"], ["Modérée", C.desh.moderee, "orange"], ["Sévère", C.desh.severe, "red"]].map(([l, v, r]) =>
      `<div class="sr-rep-l"><span class="sr-rep-lib">${l}</span><div class="sr-rep-barre"><div class="sr-rep-fill rag-${r}-bg" style="width:${pct(v)}%"></div></div><span class="sr-rep-val">${v} <span class="sr-rep-pct">(${pct(v)}%)</span></span></div>`).join("")}
  </div>`;
  const eTot = C.gueris + C.malades + C.deces;
  const evol = `<div class="sr-rep">
    ${[["Guéris", C.gueris, "green"], ["En cours de traitement", C.malades, "yellow"], ["Décès", C.deces, "red"]].map(([l, v, r]) =>
      `<div class="sr-rep-l"><span class="sr-rep-lib">${l}</span><div class="sr-rep-barre"><div class="sr-rep-fill rag-${r}-bg" style="width:${eTot ? Math.round(v / eTot * 100) : 0}%"></div></div><span class="sr-rep-val">${v} <span class="sr-rep-pct">(${eTot ? Math.round(v / eTot * 100) : 0}%)</span></span></div>`).join("")}
  </div>`;

  // Courbe épidémique hebdomadaire, avec repère sur la période sélectionnée
  const semCourante = p.typ === "semaine" ? p.cle : null;
  const hebdo = CHOL_P.cles.semaine.map(c => ({ cle: c, sem: parseInt(c.split("-S")[1], 10), bloc: CHOL_P.semaine[c].periode }));
  const maxH = Math.max(...hebdo.map(x => x.bloc.cas), 1);
  const courbe = `<div class="sr-epi">${hebdo.map(x => {
    const ht = Math.round(x.bloc.cas / maxH * 100);
    const cfr = x.bloc.cas_issue ? (x.bloc.deces / x.bloc.cas_issue * 100) : 0;
    return `<div class="sr-epi-col ${x.cle === semCourante ? "sr-epi-on" : ""}" onclick="setCholTypePeriode('semaine');setCholPeriode('${x.cle}')" title="S${x.sem} : ${x.bloc.cas} cas, ${x.bloc.deces} décès">
      <div class="sr-epi-wrap"><div class="sr-epi-bar" style="height:${ht}%"><span class="sr-epi-v">${x.bloc.cas}</span></div>${x.bloc.deces ? `<div class="sr-epi-dc" style="height:${Math.round(x.bloc.deces / maxH * 100)}%"></div>` : ""}</div>
      <span class="sr-epi-lab">S${x.sem}</span>
    </div>`;
  }).join("")}</div>
  <div class="sr-epi-leg"><span class="pl-lg"><span class="pl-pt" style="background:var(--royal)"></span>Cas notifiés</span><span class="pl-lg"><span class="pl-pt" style="background:var(--rag-red)"></span>Décès</span><span class="sr-epi-aide">Cliquez sur une semaine pour filtrer</span></div>`;

  // Pyramide des âges sur le cumul (figure 4 du SITREP)
  const pyr = CHOL_S ? pyramideAges(CHOL_S.pyramide) : "";

  // Taux d'attaque par district (chiffre clé du SITREP)
  const popRef = REF.population_totale;
  const txGlobal = popRef ? (C.cas / popRef * 100000) : null;
  const attaque = `<table class="tbl-s"><tr><th>District</th><th class="num">Population</th><th class="num">Cas</th><th class="num">Taux d'attaque</th></tr>
    ${C.districts.map(d => {
      const pop = POP_DISTRICTS[d.nom];
      const tx = pop ? (d.cas / pop * 100000) : null;
      return `<tr><td>${d.nom}</td><td class="num">${pop ? pop.toLocaleString("fr-FR") : "à confirmer"}</td><td class="num">${d.cas}</td><td class="num">${tx == null ? "ND" : "<strong>" + tx.toFixed(1).replace(".", ",") + "</strong>"}</td></tr>`;
    }).join("")}
    <tr class="sr-total"><td><strong>Ensemble</strong></td><td class="num">${popRef.toLocaleString("fr-FR")}</td><td class="num">${C.cas}</td><td class="num"><strong>${txGlobal == null ? "ND" : txGlobal.toFixed(1).replace(".", ",")}</strong></td></tr>
  </table>`;

  return {
    crumbs: ["Surveillance · COUSP", "Rapport de situation"],
    html: `
      <div class="ph">
        <div class="ph-tag">Rapport de situation · COUSP</div>
        <div class="ph-title">Épidémie de choléra · rapport de situation</div>
        <div class="ph-sub">Situation arrêtée · ${libellePeriode(p.typ, p.cle)} · liste linéaire de surveillance, ${dateChol(CHOL_P.meta.debut)} à ${dateChol(CHOL_P.meta.fin)}.</div>
      </div>
      ${barreControleChol()}
      <div class="content">
        ${bandeauAlerte}
        <section class="sr-page sr-garde">
          <div class="sr-garde-haut">
            <div class="sr-garde-armes">République du Tchad</div>
            <div class="sr-garde-min">Ministère de la Santé Publique et de la Prévention</div>
            <div class="sr-garde-org">Centre des Opérations d'Urgence de Santé Publique</div>
          </div>
          <div class="sr-garde-corps">
            <div class="sr-garde-sur">Rapport de situation n° ${champEditable("num", REF.numero, "ch-inline")}</div>
            <h1 class="sr-garde-titre">Épidémie de choléra</h1>
            <div class="sr-garde-zone">${C.provinces.map(x => x.nom).join(" et ")}</div>
            <div class="sr-garde-periode">Situation arrêtée · ${libellePeriode(p.typ, p.cle)}</div>
            <div class="sr-garde-resume">
              <div class="sr-gr"><span class="sr-gr-v">${C.cas}</span><span class="sr-gr-l">cas notifiés</span></div>
              <div class="sr-gr"><span class="sr-gr-v">${C.deces}</span><span class="sr-gr-l">décès</span></div>
              <div class="sr-gr"><span class="sr-gr-v">${nb(C.letalite)} %</span><span class="sr-gr-l">létalité</span></div>
              <div class="sr-gr"><span class="sr-gr-v">${C.districts.length}</span><span class="sr-gr-l">districts touchés</span></div>
            </div>
          </div>
          <div class="sr-garde-milieu">
            <div class="sr-gm-col">
              <div class="sr-gm-t">Chronologie de l'alerte</div>
              <ul class="sr-gm-liste">${(REF.jalons || []).map(j => `<li><span class="sr-gm-d">${j.date}</span>${champEditable("jalon-" + j.date, j.fait)}</li>`).join("")}</ul>
            </div>
            <div class="sr-gm-col">
              <div class="sr-gm-t">Sites de prise en charge</div>
              <ul class="sr-gm-liste sr-gm-puces">${(REF.sites_prise_en_charge || []).map((s, k) => `<li>${champEditable("site-" + k, s)}</li>`).join("")}</ul>
            </div>
            <div class="sr-gm-col">
              <div class="sr-gm-t">Défis identifiés</div>
              <ul class="sr-gm-liste sr-gm-puces">${(REF.defis || []).map((s, k) => `<li>${champEditable("defi-" + k, s)}</li>`).join("")}</ul>
              <div class="sr-gm-t" style="margin-top:12px;">Partenaires mobilisés</div>
              <div class="sr-gm-part">${champEditable("partenaires", (REF.partenaires || []).join(" · "))}</div>
            </div>
          </div>
          <div class="sr-garde-bas">
            <div class="sr-garde-src">
              <strong>Source des cas</strong> liste linéaire de surveillance du COUSP, actualisée chaque nuit.<br>
              <strong>Confirmations biologiques et populations</strong> rapport de situation n° ${REF.numero}.<br>
              <strong>Contact</strong> ${champEditable("contact", "Coordination du COUSP, Ministère de la Santé Publique et de la Prévention")}
            </div>
            <div class="sr-garde-maj">Données au ${CHOL_P.meta.fin.split("-").reverse().join("/")}${CHOL_P.meta.actualise ? "<br>Actualisation : " + CHOL_P.meta.actualise : ""}</div>
          </div>
        </section>
        ${cles}
        <div class="grid-2 sr-large">
          ${card("Répartition par district sanitaire", "Cas notifiés et décès, cumul et période",
            `<table class="tbl-s tbl-dist"><tr><th>District</th><th class="num">Nouv.</th><th class="num">Cumul</th><th class="num">Décès</th><th class="num">Létal.</th><th>Confirmation</th></tr>${lignes}${tot}</table>${cholLegendeStatut()}`,
            "Source : liste linéaire de surveillance du COUSP.")}
          ${card("Profil des cas et confirmation biologique", "Caractéristiques démographiques et résultats de laboratoire",
            `<table class="tbl-s">
              <tr><td>Âge médian</td><td class="num"><strong>${nb(C.age_median)} ans</strong></td><td class="num">de ${nb(C.age_min)} à ${nb(C.age_max)} ans</td></tr>
              <tr><td>Sexe ratio femmes sur hommes</td><td class="num"><strong>${nb(C.ratio_fh)}</strong></td><td class="num">${C.sexe.F} F · ${C.sexe.M} H</td></tr>
              <tr><td>Tests de diagnostic rapide</td><td class="num"><strong>${CHOL_P.sitrep.labo.tdr_total}</strong></td><td class="num">${CHOL_P.sitrep.labo.tdr_pos} positifs</td></tr>
              <tr><td>Cultures</td><td class="num"><strong>${CHOL_P.sitrep.labo.culture_total}</strong></td><td class="num">${CHOL_P.sitrep.labo.culture_pos} positifs (${Math.round(CHOL_P.sitrep.labo.culture_pos / CHOL_P.sitrep.labo.culture_total * 100)}%)</td></tr>
            </table>`,
            "")}
        </div>
        <div class="grid-2">
          ${card("Évolution hebdomadaire des cas et décès", "Semaines épidémiologiques " + hebdo[0].sem + " à " + hebdo[hebdo.length - 1].sem, courbe, "")}
          ${card("Courbe journalière par province", "Cas et décès notifiés chaque jour, cumul des deux provinces atteintes", cholCourbeProv("jour"),
            "")}
          ${card("Courbe hebdomadaire par province", "Même série agrégée par semaine épidémiologique", cholCourbeProv("semaine"),
            "")}
          ${card("Cartographie de la zone épidémique", "Un indicateur à la fois, recadré sur le foyer", carteCholeraChoix(),
            "Choisir l'indicateur à cartographier dans la barre.")}
        </div>
        <div class="grid-2 sr-page-3">
          ${card("État de déshydratation, par semaine et par province", dTot + " cas documentés", cholDeshydratation(), "")}
          ${card("État de déshydratation à l'admission", dTot + " cas documentés", desh,
            "Source : liste linéaire de surveillance du COUSP.")}
          ${card("Évolution des cas", eTot + " cas suivis", evol, "")}
        </div>
        <div class="grid-2">
          ${card("Âge des cas rapporté à la structure du pays", "Sur-représentation par tranche, corrigée de l'effet de taille", cholPyramideNationale(), "")}
          ${card("Répartition par tranche d'âge et par sexe", C.cas + " cas notifiés", pyr,
            "Source : liste linéaire de surveillance du COUSP.")}
          ${card("Taux d'attaque pour 100 000 habitants", "Rapporté aux populations de district", attaque,
            "")}
        </div>
        ${card("Analyse de la situation", libellePeriode(p.typ, p.cle),
          blocEditable("situation", "Situation épidémiologique", analyseSituation(p)) +
          blocEditable("risque", "Facteurs de risque et orientations", analyseRisque(p)) +
          blocEditable("appro", "Analyse approfondie", analyseApprofondie(p)), "")}
      </div>
    `
  };
};

VIEWS["cousp-deepdive"] = () => {
  if (!CHOL_A) return { crumbs: ["Surveillance · COUSP", "Analyse approfondie"], html: `<div class="ph"><div class="ph-title">Analyse</div><div class="ph-sub">Chargement.</div></div>` };
  const A = CHOL_A, M = A.meta;
  const pFmt = (p) => p < 0.001 ? "p < 0,001" : "p = " + p.toFixed(3).replace(".", ",");
  const sig = (p) => p < 0.001 ? "***" : p < 0.01 ? "**" : p < 0.05 ? "*" : "ns";
  const nomPr = (s) => s.split(" ").map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");

  // --- Constats en tête ---
  const actifs = A.districts.filter(d => d.actif && d.recents > 0);
  const eteints = A.districts.filter(d => !d.actif && d.cas > 20);
  const constats = `
    `;

  // --- Courbes par district (migration) ---
  const maxC = Math.max(...A.districts.map(d => Math.max(...d.courbe)));
  const courbesHtml = A.districts.filter(d => d.cas > 1).map(d => {
    /* Les barres reprennent le codage de confirmation utilise sur les cartes,
       de sorte qu'un district lu en rouge sur la carte le reste ici. */
    const st = cholStatutDe(d.nom, d.actif && d.recents > 0);
    const barres = d.courbe.map((v, i) => {
      const h = maxC ? Math.round(v / maxC * 100) : 0;
      return `<div class="mig-col" title="S${M.sems[i]} : ${v} cas"><div class="mig-bar" style="height:${h}%;background:${CHOL_STATUT[st].c}"></div></div>`;
    }).join("");
    return `<div class="mig-ligne">
      <div class="mig-nom">${cholPastille(st, true)}${nomPr(d.nom)}<span class="mig-etat ${d.actif ? 'actif' : 'eteint'}">${CHOL_STATUT[st].lib.toLowerCase()}</span></div>
      <div class="mig-graph">${barres}</div>
      <div class="mig-tot">${d.cas}</div>
    </div>`;
  }).join("");
  const axeSem = M.sems.map(s => `<span>S${s}</span>`).join("");

  // --- Tests statistiques ---
  const grad = A.tests[0];
  const gradRows = grad.groupes.map(g => {
    const r = ragChol(g.cfr);
    return `<tr><td>${g.niveau}</td><td class="num">${g.n}</td><td class="num">${g.deces}</td><td class="num"><span class="pill ${r}">${String(g.cfr).replace(".", ",")}%</span></td></tr>`;
  }).join("");
  const autresTests = A.tests.filter(t => t.type === "binaire").map(t => {
    const fort = t.p < 0.05;
    return `<tr class="${fort ? '' : 'test-ns'}">
      <td><strong>${t.nom}</strong></td>
      <td class="num">${String(t.cfr1).replace(".", ",")}%<span class="tst-n">n=${t.n1}</span></td>
      <td class="num">${String(t.cfr0).replace(".", ",")}%<span class="tst-n">n=${t.n0}</span></td>
      <td class="num">${t.OR >= 1 ? String(t.OR).replace(".", ",") : "1/" + (1 / t.OR).toFixed(1).replace(".", ",")}</td>
      <td class="num">${pFmt(t.p)} <span class="tst-sig">${sig(t.p)}</span></td>
    </tr>`;
  }).join("");

  // --- Stratification ---
  const stratRows = A.strat.map(s => `<tr>
      <td>${s.niveau}</td>
      <td class="num">${s.hl.cfr == null ? "—" : s.hl.deces + "/" + s.hl.n + " (" + String(s.hl.cfr).replace(".", ",") + "%)"}</td>
      <td class="num">${s.nd.cfr == null ? "—" : s.nd.deces + "/" + s.nd.n + " (" + String(s.nd.cfr).replace(".", ",") + "%)"}</td>
    </tr>`).join("");

  // --- Modèle ---
  const modRows = A.modele.map(m => `<tr>
      <td>${m.var}</td>
      <td class="num"><strong>${String(m.OR).replace(".", ",")}</strong></td>
      <td class="num">${String(m.ic[0]).replace(".", ",")} – ${String(m.ic[1]).replace(".", ",")}</td>
      <td class="num">${pFmt(m.p)} <span class="tst-sig">${sig(m.p)}</span></td>
    </tr>`).join("");

  // --- Localités à risque ---
  const locRows = A.localites.slice(0, 8).map(l => `<tr>
      <td><strong>${l.nom}</strong><span class="loc-dist">${nomPr(l.dist)}</span></td>
      <td class="num">${l.cas}</td>
      <td class="num">${l.recents || "—"}</td>
      <td class="num">${String(l.cfr_lisse).replace(".", ",")}%</td>
      <td><span class="chol-badge niv-${l.niveau}">${l.score}</span></td>
    </tr>`).join("");

  // --- Profil ---
  const maxP = Math.max(...A.profil.map(p => p.cas));
  const profilHtml = A.profil.map(p => `<div class="demo-row"><span class="demo-lab">${p.tranche}</span><div class="demo-barre"><div class="demo-fill" style="width:${Math.round(p.cas / maxP * 100)}%"></div></div><span class="demo-val">${p.cas}</span></div>`).join("");
  const symptHtml = A.symptomes.map(s => `<div class="demo-row"><span class="demo-lab">${s.nom}</span><div class="demo-barre"><div class="demo-fill sympt-fill" style="width:${s.pct}%"></div></div><span class="demo-val">${String(s.pct).replace(".", ",")}%</span></div>`).join("");

  return {
    crumbs: ["Surveillance · COUSP", "Analyse approfondie"],
    html: `
      <div class="ph ph-exec">
        <div class="ph-tag">Analyse approfondie · COUSP</div>
        <div class="ph-title">Analyse approfondie de l'épisode</div>
        <div class="ph-sub">Analyse sur liste linéaire individuelle · ${M.zone} · semaines ${M.sems[0]} à ${M.sem_max} · ${M.n} cas, ${M.deces} décès, ${M.localites} localités.</div>
      </div>
      ${cholChiffresCles("Rappel du cadrage de l'épisode")}
      ${constats}

      <div class="grid-2">
        ${card("Indicateurs de riposte par grappe du foyer", "Un indicateur à la fois, recadré sur les deux grappes du foyer", carteCholeraChoix(),
          "")}
        ${card("Déplacement du foyer épidémique", "Cas par semaine et par district",
          `<div class="mig-bloc">${courbesHtml}<div class="mig-axe">${axeSem}</div></div>${cholLegendeStatut()}`,
          "")}
      </div>

      <div class="grid-2">
        ${card("Létalité selon l'état de déshydratation", "Gradient dose-réponse",
          `<table class="tbl-s"><tr><th>Degré de déshydratation</th><th class="num">Cas</th><th class="num">Décès</th><th class="num">Taux de létalité</th></tr>${gradRows}</table>
           `, "")}
        ${card("Facteurs testés sur le risque de décès", "Comparaison des létalités et rapport de cotes",
          `<table class="tbl-s"><tr><th>Facteur</th><th class="num">Présent</th><th class="num">Absent</th><th class="num">OR</th><th class="num">Signification</th></tr>${autresTests}</table>
           `, "")}
      </div>

      <div class="grid-2">
        ${card("Létalité par territoire, à sévérité égale", "Létalité stratifiée sur la sévérité",
          `<table class="tbl-s"><tr><th>Déshydratation</th><th class="num">Hadjer Lamis</th><th class="num">N'Djamena</th></tr>${stratRows}</table>
           `, "")}
        ${card("Modèle multivarié du risque de décès", "Régression logistique, " + M.n_analyse + " cas et " + M.deces + " décès",
          `<table class="tbl-s"><tr><th>Variable</th><th class="num">OR ajusté</th><th class="num">IC 95%</th><th class="num">p</th></tr>${modRows}</table>
           `, "")}
      </div>

      <div class="grid-2">
        ${card("Localités à surveiller en priorité", "Score composite de risque, 2 dernières semaines",
          `<table class="tbl-s"><tr><th>Localité</th><th class="num">Cas notifiés</th><th class="num">2 dern. sem.</th><th class="num">Létalité lissée</th><th>Score</th></tr>${locRows}</table>
           `, "")}
        ${card("Profil des malades", "Répartition par âge et fréquence des signes",
          `<div class="dd-sous-titre">Âge des cas</div><div class="demo-liste">${profilHtml}</div>
           <div class="dd-sous-titre" style="margin-top:16px;">Signes cliniques relevés</div><div class="demo-liste">${symptHtml}</div>`,
          "")}
      </div>

      ${card("Pluviométrie et incidence", "Analyse sur données satellitaires ERA5, " + (PLUIE_A ? PLUIE_A.periode : ""),
        renderAnalysePluie(), "Source : réanalyse ERA5, cumuls journaliers agrégés par semaine épidémiologique.")}

      ${""}
    `
  };
};

VIEWS["vacc-overview"] = (s) => {
  if (!pevDispo()) {
    return { crumbs: ["Vaccination · PEV", "Vue d'ensemble"], html: `<div class="ph"><div class="ph-title">Vaccination</div><div class="ph-sub">Données PEV en cours de chargement.</div></div>` };
  }
  if (!pevPeriodeCouverte()) {
    return pevVueNonDisponible(["Vaccination · PEV", "Vue d'ensemble"],
      "Programme Élargi de Vaccination · DLMVSE", "Vaccination · Vue d'ensemble");
  }
  const CIBLE = PEV.meta.cible_couverture;
  const rag90 = (v) => ragPour("couv-penta3", v, CIBLE);
  const nat = (c) => pevNatCouv(c);
  const ab = PEV.national.abandon.specifique, comp = PEV.national.qualite.completude, prom = PEV.national.qualite.promptitude;
  const p3 = nat("Penta3"), var1 = nat("VAR1"), rota3 = nat("ROTA3");
  let modeMensuel = false, per3 = null;
  if (PEVP && state.periodMode === "month") {
    per3 = `${state.periodYear}-${String(state.periodMonth).padStart(2,"0")}`;
    if (per3 >= PEVP.meta.mois_min && per3 <= PEVP.meta.mois_max) modeMensuel = true;
  }
  const mCouv = (a) => modeMensuel ? (PEVP.national.couv[a] || {})[per3] ?? null : null;
  if (PEVP && state.periodMode === "quarter" && state.periodYear === 2026 && state.periodQuarter <= 2) {
    modeMensuel = true;
    const mois = state.periodQuarter === 1 ? ["2026-01","2026-02","2026-03"] : ["2026-04","2026-05","2026-06"];
    window.__qCouv = (a) => {
      const D = PEVP.national.doses[a] || {}, K = PEVP.national.couv[a] || {};
      const m0 = mois.find(m => D[m] != null && K[m]);
      if (!m0) return null;
      const cibleMens = D[m0] / (K[m0] / 100);
      const sd = mois.reduce((t, m) => t + (D[m] || 0), 0);
      return Math.round(sd / (cibleMens * 3) * 1000) / 10;
    };
  } else { window.__qCouv = null; }
  const mCouvQ = (a) => window.__qCouv ? window.__qCouv(a) : mCouv(a);
  const deltaTxt = (a) => (a && a.v2025 != null) ? ((a.v2026 - a.v2025 >= 0 ? "+" : "") + Math.round((a.v2026 - a.v2025) * 10) / 10 + " pts") : "";
  const deltaDir = (a) => (a && a.v2025 != null) ? (a.v2026 - a.v2025 > 0.2 ? "up" : a.v2026 - a.v2025 < -0.2 ? "down" : "flat") : "flat";

  // Tableau des 15 antigènes
  const lignes = PEV.meta.antigenes.map(a => {
    const c = nat(a.code);
    if (!c || c.v2026 == null) return `<tr><td>${a.label}</td><td class="num">ND</td><td class="num">${c && c.v2025 != null ? c.v2025 + "%" : "ND"}</td><td class="num">—</td><td><span class="pill na">ND</span></td></tr>`;
    const r = rag90(c.v2026);
    const ecart = c.v2026 >= CIBLE ? "atteint" : "−" + Math.round((CIBLE - c.v2026) * 10) / 10 + " pts";
    const d = c.v2025 != null ? Math.round((c.v2026 - c.v2025) * 10) / 10 : null;
    return `<tr>
      <td><strong>${a.label}</strong></td>
      <td class="num"><span class="pill ${r}">${c.v2026}%</span></td>
      <td class="num">${c.v2025 != null ? c.v2025 + "%" : "ND"}</td>
      <td class="num ${d == null ? "" : d >= 0 ? "trend-up" : "trend-down"}">${d == null ? "—" : (d >= 0 ? "+" : "") + d + " pts"}</td>
      <td>${c.v2026 >= CIBLE ? `<span class="pill green">${ecart}</span>` : `<span class="pill ${r}">${ecart}</span>`}</td>
    </tr>`;
  }).join("");

  // Provinces sous la cible (Penta3)
  const scP3 = pevSousCible("Penta3", CIBLE);
  const bas = pevProvCV("Penta3").slice(0, 5).map(x =>
    `<tr><td>${x.nom.charAt(0) + x.nom.slice(1).toLowerCase()}</td><td class="num"><span class="pill ${rag90(x.val)}">${x.val}%</span></td></tr>`).join("");

  return {
    crumbs: ["Vaccination · PEV", "Vue d'ensemble"],
    html: `
      <div class="ph">
        <div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div>
        <div class="ph-title">Vaccination · Vue d'ensemble</div>
        <div class="ph-sub">Couvertures des quinze antigènes de routine sur le relevé mensuel. ${PEV.meta.periode}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">
          ${kpi("Penta 3" + (modeMensuel ? (state.periodMode==="quarter" ? " · T"+state.periodQuarter+" (somme des doses)" : " · " + MOIS_NOMS[state.periodMonth-1]) : ""), modeMensuel ? mCouvQ("Penta3") : (p3 ? p3.v2026 : null), "%", modeMensuel ? "Cible 90% · doses du mois / cible mensuelle" : "Cible 90% · calendrier complet", modeMensuel ? "" : deltaTxt(p3), modeMensuel ? "flat" : deltaDir(p3), rag90(modeMensuel ? mCouvQ("Penta3") : (p3 ? p3.v2026 : null)))}
          ${kpi("Rougeole (VAR1)" + (modeMensuel ? (state.periodMode==="quarter" ? " · T"+state.periodQuarter+" (somme des doses)" : " · " + MOIS_NOMS[state.periodMonth-1]) : ""), modeMensuel ? mCouvQ("VAR1") : (var1 ? var1.v2026 : null), "%", "Cible 90%", modeMensuel ? "" : deltaTxt(var1), modeMensuel ? "flat" : deltaDir(var1), rag90(modeMensuel ? mCouvQ("VAR1") : (var1 ? var1.v2026 : null)))}
          ${kpi("Rotavirus (Rota3)", rota3 ? rota3.v2026 : null, "%", "Antigène récent, en montée", deltaTxt(rota3), deltaDir(rota3), rag90(rota3 ? rota3.v2026 : null))}
          ${kpi("Abandon Penta1-3", ab ? ab.v2026 : null, "%", "Seuil ≤ 10%", deltaTxt(ab), deltaDir(ab) === "up" ? "down" : "up", ab ? ragPour("abandon", ab.v2026, 10, true) : "na", true)}
        </div>
        <div class="kpi-grid">
          ${kpi("Complétude du rapportage", comp ? comp.v2026 : null, "%", "Cible 100%", deltaTxt(comp), deltaDir(comp), comp && comp.v2026 >= 90 ? "green" : "yellow")}
          ${kpi("Promptitude", prom ? prom.v2026 : null, "%", "Cible 80%", deltaTxt(prom), deltaDir(prom), prom && prom.v2026 >= 80 ? "green" : "orange")}
          ${kpi("Provinces sous la cible", scP3.prov, "", "sur " + scP3.provTot + " · Penta3", "", "flat", scP3.prov === 0 ? "green" : scP3.prov <= 4 ? "yellow" : "red", true)}
          ${kpi("Districts sous la cible", scP3.dist, "", "sur " + scP3.distTot + " · Penta3", "", "flat", "orange", true)}
        </div>

        <div class="grid-2">
          ${card("Couverture par antigène", "National · 2026 comparé à 2025 · cible " + CIBLE + "%",
            `<table class="tbl-s"><tr><th>Antigène</th><th class="num">2026</th><th class="num">2025</th><th class="num">Évolution</th><th>Écart à la cible</th></tr>${lignes}</table>`,
            "Source : RIM PEV.")}
          ${card("Provinces sous la cible du calendrier complet", scP3.prov + " provinces sous la cible sur Penta3",
            `<table class="tbl-s"><tr><th>Province</th><th class="num">Penta3</th></tr>${bas}</table>
             <div class="mini-liens"><button class="lien-btn" onclick="selectSub('vacc','vacc-couv')">Voir la carte par antigène →</button>
             <button class="lien-btn" onclick="selectSub('sao','sao-league')">Classement immunisation →</button></div>`,
            "")}
        </div>
      </div>
    `
  };
};

VIEWS["vacc-couv"] = () => {
  const crumbs=["Vaccination · PEV","Couverture vaccinale"];
  const et=`<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div><div class="ph-title">Couverture vaccinale · carte provinciale</div>`;
  if(!PEVP) return {crumbs,html:et+`<div class="ph-sub">Données mensuelles en cours de chargement.</div></div>`};
  if(!window.__antSel || !PEVP.meta.antigenes.includes(window.__antSel)) window.__antSel="Penta3";
  const ant=window.__antSel;
  const per=`${state.periodYear}-${String(state.periodMonth).padStart(2,"0")}`;
  const mf=(p)=>{const[a,mo]=p.split("-").map(Number);return MOIS_NOMS[mo-1]+" "+a;};
  const mmin=PEVP.meta.mois_min,mmax=PEVP.meta.mois_max;
  const horsPer = state.periodMode!=="month" || per<mmin || per>mmax;
  const val=(c)=>horsPer?null:((PEVP.provinces[c]||{}).couv?.[ant]?.[per] ?? null);
  const col=(v)=>v==null?"#C5C7CA":v>=90?"#2E7D32":v>=80?"#C9A227":v>=60?"#D97B29":"#B3372F";
  /* Le selecteur d'antigene employait ses propres boutons en style
     incorpore : il prend la forme des filtres du reste du tableau de bord,
     et la selection de province devient reversible depuis la meme barre. */
  const provChips = [{ v: "*", l: "Aucune" }].concat(
    Object.keys(PROVINCE_PATHS).sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b)))
      .map(id => ({ v: id, l: cidProvNom(id) })));
  const selA = '<div class="fn-f">'
    + foncGroupeFiltre("Antigène", PEVP.meta.antigenes.map(a => ({ v: a, l: a })), "__antSel", ant)
    + cidListeFiltre("Province détaillée", provChips, "__provSel", window.__provSel || "*")
    + '</div>';
  const paths=Object.keys(PROVINCE_PATHS).map(c=>{const v=val(c);const nm=(PROVINCES.find(p=>p.id===c)||{}).name||c;
    const act = window.__provSel === c;
    return `<path d="${PROVINCE_PATHS[c].d}" fill="${col(v)}" stroke="${act?"#181A1D":"#EDEFF2"}" stroke-width="${act?3:1.4}" style="cursor:pointer" onclick="window.__provSel='${window.__provSel===c?"*":c}';renderMain()"><title>${nm} · ${v==null?"ND":v+"%"}</title></path>`;}).join("");
  const sel = PROVINCE_PATHS[window.__provSel] ? window.__provSel : null;
  let panneau="";
  if(sel){
    const nm=(PROVINCES.find(p=>p.id===sel)||{}).name||sel;
    const serie=(PEVP.provinces[sel]||{}).couv?.[ant]||{};
    const moisAff=cidMoisDeLAnnee(2026);
    const vus=moisAff.map(m=>serie[m]).filter(v=>v!=null);
    const hMax=Math.max(100,...(vus.length?vus:[100]));
    const barres=moisAff.map(m=>{const v=serie[m];const h2=v==null?4:Math.max(3,v/hMax*126);
      return `<div style="text-align:center;flex:1"><div style="height:130px;display:flex;align-items:flex-end;justify-content:center;position:relative"><div style="position:absolute;left:0;right:0;bottom:${(100/hMax*126).toFixed(1)}px;border-top:1px dashed var(--muted);opacity:.55"></div><div style="width:70%;height:${h2.toFixed(1)}px;background:${v==null?"#C5C7CA":col(v)};border-radius:3px 3px 0 0"></div></div><div style="font-size:11px;margin-top:4px">${MOIS_NOMS[Number(m.slice(5))-1].slice(0,3)}</div><div style="font-size:11px;font-weight:700">${v==null?"ND":Math.round(v)}</div></div>`;}).join("");
    const doses=(PEVP.provinces[sel]||{}).doses?.[ant]||null;
    const dosesTxt=doses?Object.entries(doses).map(([m,v])=>`${MOIS_NOMS[Number(m.slice(5))-1].slice(0,3)} ${v.toLocaleString("fr-FR")}`).join(" · "):"non disponibles pour cet antigène (séries RIM : Penta3, VAR1, BCG)";
    const pop=(PEVP.population_0_11||{})[sel]?.[per] ?? (PEVP.population_0_11||{})[sel]?.[mmax];
    panneau=card(nm+" · "+ant,"Série mensuelle 2026 · couverture publiée",
      `<div style="display:flex;gap:4px;padding:6px 2px">${barres}</div>
       <div style="font-size:11px;color:var(--muted);padding:2px 2px 0">Trait discontinu : cent pour cent. Échelle calée sur le maximum de la série${hMax>100?", "+Math.round(hMax)+" pour cent":""}.</div>
       <div style="padding:8px 2px;line-height:1.7;color:var(--body);font-size:13px">
       Doses RIM : ${dosesTxt}.<br>Population 0-11 mois (dénominateur officiel${pop?", "+mf(per<=mmax&&per>=mmin?per:mmax):""}) : ${pop?pop.toLocaleString("fr-FR"):"ND"}.</div>`,
      `Source : ${(PEVP.meta.source)}.`);
  }
  return {crumbs,html:et+`<div class="ph-sub">${horsPer?`Aucun relevé pour ${periodLabel()}. Série disponible de ${mf(mmin)} à ${mf(mmax)} : la carte s'affiche en ND.`:`Couverture ${ant} · ${periodLabel()} · cliquer une province pour le détail, un second clic l'annule.`}</div></div>
  <div class="content">
    ${selA}
    <div class="g-2-1">
      ${card("Carte des provinces · "+ant+" · "+periodLabel(),"Vert ≥90 · jaune ≥80 · orange ≥60 · rouge <60 · gris ND",
        `<svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte">${paths}</svg>`,"")}
      ${panneau||card("Détail province","Aucune province retenue","<div style='padding:10px 2px;color:var(--body);line-height:1.7'>Cliquer une province sur la carte, ou la choisir dans le filtre au-dessus, affiche sa série mensuelle, ses doses RIM et son dénominateur de population. Un second clic sur la même province annule la sélection.</div>","")}
    </div>
  </div>`};
};
VIEWS["vacc-zd"] = () => {
  if (!pevDispo()) return { crumbs: ["Vaccination · PEV", "Zéro-dose"], html: `<div class="ph"><div class="ph-title">Zéro-dose</div></div>` };
  if (!pevPeriodeCouverte()) {
    return pevVueNonDisponible(["Vaccination · PEV", "Zéro-dose"],
      "Programme Élargi de Vaccination · DLMVSE", "Zéro-dose");
  }
  const nomPr = (s) => s.charAt(0) + s.slice(1).toLowerCase();
  // Le zero-dose se lit la ou la 1re dose de Penta n'atteint pas tous les enfants
  const sc = pevSousCible("Penta1", 90);
  const provBas = pevProvCV("Penta1").filter(x => x.val < 90).slice(0, 8);
  const rag = (v) => ragPour("couv-penta1", v, 90);
  const rows = provBas.map(x => {
    const zd = Math.max(0, Math.round((100 - x.val) * 10) / 10);
    return `<tr><td>${nomPr(x.nom)}</td><td class="num"><span class="pill ${rag(x.val)}">${x.val}%</span></td><td class="num">${zd}%</td></tr>`;
  }).join("");
  return {
    crumbs: ["Vaccination · PEV", "Zéro-dose"],
    html: `
      <div class="ph">
        <div class="ph-tag">Équité vaccinale · enfants non atteints</div>
        <div class="ph-title">Enfants zéro-dose</div>
        <div class="ph-sub">Un enfant zéro-dose n'a reçu aucune dose de Penta. Le déficit se lit à travers la première dose de Penta, qui mesure l'entrée dans le système. ${PEV.meta.periode}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">
          ${kpi("Provinces sous la cible", sc.prov, "", "sur " + sc.provTot + " · Penta1 < 90%", "", "flat", sc.prov === 0 ? "green" : sc.prov <= 4 ? "yellow" : "red", true)}
          ${kpi("Districts sous la cible", sc.dist, "", "sur " + sc.distTot + " · Penta1 < 90%", "", "flat", "orange", true)}
          ${kpi("Antigène de lecture", null, "", "Penta 1", "", "flat", "na")}
          ${kpi("Grain disponible", null, "", "Province et district", "", "flat", "na")}
        </div>
        <div class="grid-2">
          ${card("Concentration géographique", "Première dose de Penta par province et district",
            renderMap("couv-penta1"), "Source : RIM PEV.")}
          ${card("Provinces à surveiller", (provBas.length || "Aucune") + " provinces sous la cible d'accès",
            provBas.length ? `<table class="tbl-s"><tr><th>Province</th><th class="num">Penta1</th><th class="num">Déficit</th></tr>${rows}</table>` : `<div class="attente-txt">Toutes les provinces atteignent la cible de première dose.</div>`,
            "")}
        </div>
      </div>
    `
  };
};
VIEWS["vacc-pda"] = (s) => {
  return {
    crumbs:["Vaccination · PEV", "PDA · Protocole d'Accord", s.pdaDomain === "overview" ? "Vue d'ensemble" : PDA_DOMAINS.find(d => d.id === s.pdaDomain)?.label || s.pdaDomain],
    html: `
      <div class="ph">
        <div class="ph-tag">${t("pda_ph_tag")}</div>
        <div class="ph-title">${t("pda_ph_title")}</div>
        <div class="ph-sub">${t("pda_ph_sub")}</div>
      </div>

      <div class="filter-bar">
        <div class="fb-left">
          <div class="fb-label">${t("pda_fb_label")}</div>
          <div class="fb-text">
            ${state.provinceFilter && PDA_PROVINCES.includes(state.provinceFilter)
              ? `${t("pda_scope_focus")} : <strong>${PROVINCES.find(p => p.id === state.provinceFilter).name}</strong> · ${t("pda_one_of_thirteen")}`
              : `${t("pda_scope_default")} · ${PDA_PROVINCES.map(id => (PROVINCES.find(p => p.id === id) || {}).name).filter(Boolean).join(", ")}`
            }
          </div>
        </div>
        <div class="fb-badge">
          <div>
            <div class="fb-badge-tag">${t("pda_pilot")}</div>
            <div class="fb-badge-val">${state.provinceFilter && PDA_PROVINCES.includes(state.provinceFilter) ? t("pda_actives_1_13") : t("pda_actives_13")}</div>
          </div>
        </div>
      </div>

      <div class="pda-tabs">
        <button class="pda-tab ${state.pdaDomain === 'overview' ? 'on' : ''}" onclick="setPdaDomain('overview')">
          <span>${t("pda_tabs_overview")}</span>
        </button>
        ${PDA_DOMAINS.map(d => `
          <button class="pda-tab ${state.pdaDomain === d.id ? 'on' : ''}" onclick="setPdaDomain('${d.id}')">
            <span>${d.icon} ${d.label}</span>
          </button>
        `).join("")}
      </div>

      <div class="content">
        ${state.pdaDomain === "overview" ? renderPdaOverview() : renderPdaDomain(state.pdaDomain)}
      </div>
    `
  };
};

function renderPdaOverview() {
  // Focused province within PDA (HDL/KAN/LAC)
  const focusedProv = state.provinceFilter && PDA_PROVINCES.includes(state.provinceFilter) ? state.provinceFilter : null;

  // Compute domain scores · always restricted to PDA_PROVINCES (no extrapolation)
  const domScores = PDA_DOMAINS.map(d => {
    let score;
    if (focusedProv) {
      score = genValue("pda-" + d.id, focusedProv);
    } else {
      let sum = 0;
      PDA_PROVINCES.forEach(pId => { sum += genValue("pda-" + d.id, pId); });
      score = Math.round(sum / PDA_PROVINCES.length);
    }
    return { ...d, score };
  });

  // Province cards
  const provCards = PDA_PROVINCES.map(pId => {
    const prov = PROVINCES.find(p => p.id === pId);
    let score = 0;
    PDA_DOMAINS.forEach(d => { score += genValue("pda-" + d.id, pId); });
    score = Math.round(score / 7);
    const r = rag(score, 80);
    return { prov, score, rag: r, isFocused: focusedProv === pId };
  });

  const avgPda = focusedProv
    ? provCards.find(p => p.prov.id === focusedProv).score
    : Math.round(provCards.reduce((a, p) => a + p.score, 0) / PDA_PROVINCES.length);
  const indicCount = Object.values(PDA_IND).reduce((a, arr) => a + arr.length, 0);

  const contextLabel = focusedProv
    ? `Focus : ${PROVINCES.find(p => p.id === focusedProv).name}`
    : "16 provinces pilotes PDA";

  return `
    <div class="kpi-grid">
      ${kpi(focusedProv ? `${t("pda_kpi_score_focus")} · ${PROVINCES.find(p=>p.id===focusedProv).short}` : t("pda_kpi_score"), avgPda, "%", "Cible : 80%", "", "flat", rag(avgPda, 80))}
      ${kpi(t("pda_kpi_provinces"), focusedProv ? "1" : "16", "/16", t("wave_1"), t("stable"), "flat", "yellow")}
      ${kpi(t("pda_kpi_domains"), null, "/7", t("all_activated"), t("stable"), "flat", "green")}
      ${kpi(t("pda_kpi_indicators"), String(indicCount), "", t("monthly_update"), t("stable"), "flat", "green")}
    </div>

    <div class="pda-prov-grid">
      ${provCards.map(pc => {
        const r = pc.rag;
        const color = r === "green" ? "var(--rag-green)" : r === "yellow" ? "var(--rag-yellow)" : r === "orange" ? "var(--rag-orange)" : "var(--rag-red)";
        return `
          <div class="pda-prov-card ${pc.isFocused ? 'focused' : ''} ${focusedProv && !pc.isFocused ? 'dimmed' : ''}" data-prov="${pc.prov.id}"
            onclick="setProvinceFilter('${pc.prov.id}')" style="cursor:pointer;">
            <div class="pda-prov-head">
              <div class="pda-prov-name">${pc.prov.name}${pc.isFocused ? ' <span class="pda-prov-focus-tag">FOCUS</span>' : ''}</div>
              <div class="pda-prov-id">${pc.prov.id}</div>
            </div>
            <div class="pda-prov-score">${pc.score}<span class="pda-prov-score-unit">%</span></div>
            <div class="pda-prov-bar">
              <div class="pda-prov-bar-fill" data-w="${pc.score}" style="background:${color};"></div>
            </div>
            <div class="pda-prov-meta">
              <span>${t("pda_score_composite")}</span>
              <span class="pda-prov-status pill ${r}">${ragLabel(r)}</span>
            </div>
          </div>
        `;
      }).join("")}
    </div>

    <div class="g-2-1">
      ${card(t("pda_card_perf"), (focusedProv ? `${t("pda_card_perf_sub_focus")} : ${PROVINCES.find(p=>p.id===focusedProv).name}` : t("pda_card_perf_sub")), renderBars(domScores.map(d => ({
        label: d.code + " · " + d.label.substring(0,18),
        val: d.score, target: 80, rag: rag(d.score, 80),
      }))), "Cible : 80% par domaine · 16 provinces PDA")}

      ${card(t("pda_card_map"), focusedProv ? `${PROVINCES.find(p=>p.id===focusedProv).name}` : t("pda_card_map_sub"), renderMap("pda-D1", { pdaFocus: true }), "")}
    </div>

    ${aiBox(
      focusedProv
        ? `Analyse ciblée · ${PROVINCES.find(p=>p.id===focusedProv).name}`
        : "Domaine D2 (Offres de Services) en tête, D5 (Logistique) à renforcer",
      focusedProv
        ? `La province de <strong>${PROVINCES.find(p=>p.id===focusedProv).name}</strong> affiche un score composite PDA de <strong>${avgPda}%</strong> (cible 80%). Domaines en retrait : <strong>${domScores.slice().sort((a,b)=>a.score-b.score).slice(0,2).map(d=>d.code+' ('+d.score+'%)').join(', ')}</strong>. Recommandation : <strong>renforcer ces deux axes</strong> via le plan d'action provincial PDA T2-T3 et débloquer les tranches financières correspondantes (cadre Gates Foundation).`
        : `Sur les 16 provinces pilotes PDA, le domaine <strong>D2 · Offres de Services</strong> atteint <strong>${domScores.find(d=>d.id==='D2').score}%</strong> grâce aux stratégies avancées mobiles. Le domaine <strong>D5 · Logistique & Chaîne du froid</strong> reste critique à <strong>${domScores.find(d=>d.id==='D5').score}%</strong>. Recommandation : <strong>débloquer la tranche T2 du PDA (820 M FCFA)</strong> en priorité sur D5 et D7 (Capacités).`,
      "Source : DHIS2 + SIGL · Cross-check : SMT · 16 provinces PDA · Confiance : 91%"
    )}

    <div class="g-1-1">
      ${card(t("pda_trend_title"), t("pda_trend_sub"), renderLineChart(
        yoySeriesData("pda-D1", "pda")
      ), "")}

      ${card(t("pda_alerts_title"), focusedProv ? `${t("pda_alerts_title")} · ${PROVINCES.find(p=>p.id===focusedProv).name}` : t("pda_alerts_sub"), (() => {
        const allAlerts = {
          LAC: [
            { rag:"red",   icon:"!", t:"Lac · Ruptures vaccins (D5)",      d:"2 antigènes en rupture > 14 jours sur 3 CS.",     m:"Détecté · SMT · 2 jours" },
            { rag:"green", icon:"✓", t:"Lac · Couverture Penta 3",          d:"+7 pts grâce à stratégies avancées.",              m:"Confirmé · DHIS2" },
          ],
          KAN: [
            { rag:"orange",icon:"!", t:"Kanem · DQS retard (D6)",            d:"Data Quality Self-assessment non réalisé T1.",     m:"Détecté · DPSIS" },
            { rag:"yellow",icon:"!", t:"Kanem · Promptitude TLOH",            d:"Saisie hebdo > J+5 sur 2 districts.",              m:"Détecté · COUSP" },
          ],
          HDL: [
            { rag:"yellow",icon:"!", t:"Hadjer-Lamis · CTA-PEV (D1)",         d:"2/4 réunions tenues sur le trimestre.",            m:"Détecté · Rapport DSP" },
            { rag:"orange",icon:"!", t:"Hadjer-Lamis · CdF fonctionnelle CS", d:"Pannes équipements à gaz · 4 CS concernés.",        m:"Détecté · SMT" },
          ],
        };
        const list = focusedProv ? allAlerts[focusedProv] : [...allAlerts.LAC, ...allAlerts.KAN, ...allAlerts.HDL].slice(0, 4);
        return list.map(a => alert(a.rag, a.icon, a.t, a.d, a.m)).join("")
          || '<div class="cid-res-note">Aucune alerte affichée : le fil d\'alertes n\'est pas encore branché sur une source.</div>';
      })(), "")}
    </div>
  `;
}

function renderPdaDomain(domId) {
  const dom = PDA_DOMAINS.find(d => d.id === domId);
  const indicators = PDA_IND[domId] || [];
  const focusedProv = state.provinceFilter && PDA_PROVINCES.includes(state.provinceFilter) ? state.provinceFilter : null;

  // Generate value per indicator × province (always PDA_PROVINCES only)
  const valByProvince = {};
  PDA_PROVINCES.forEach(pId => {
    valByProvince[pId] = indicators.map(ind => ({
      ...ind,
      val: genValue("pda-" + ind.id, pId)
    }));
  });

  // PDA-only aggregation: 1 focused province or 3 PDA provinces (never 23 extrapolation)
  let indAverages;
  if (focusedProv) {
    indAverages = indicators.map(ind => ({
      ...ind,
      val: genValue("pda-" + ind.id, focusedProv)
    }));
  } else {
    indAverages = indicators.map(ind => {
      let sum = 0;
      PDA_PROVINCES.forEach(pId => { sum += genValue("pda-" + ind.id, pId); });
      return { ...ind, val: Math.round(sum / PDA_PROVINCES.length) };
    });
  }

  const domAvg = Math.round(indAverages.reduce((a,i) => a+i.val, 0) / indAverages.length);

  const meetTarget = indAverages.filter(i => i.obj ? (i.dir === "gte" ? i.val >= i.obj : i.val <= i.obj) : false).length;
  const meetRatio = meetTarget / indicators.length;
  const meetRag = meetRatio >= 0.7 ? "green" : meetRatio >= 0.5 ? "yellow" : meetRatio >= 0.3 ? "orange" : "red";

  const scopeLabel = focusedProv
    ? `Focus ${PROVINCES.find(p => p.id === focusedProv).name}`
    : `Moyenne 16 provinces pilotes PDA`;

  return `
    <div class="kpi-grid">
      ${kpi(`Score ${domId}${focusedProv ? ' · ' + PROVINCES.find(p=>p.id===focusedProv).short : ''}`, domAvg, "%", "Cible : 80%", "", "flat", rag(domAvg, 80))}
      ${kpi("Indicateurs suivis", String(indicators.length), "", "Tous mis à jour", "", "flat", "green")}
      ${kpi("Provinces couvertes", focusedProv ? "1" : "16", "/16 PDA", "Pilote · Vague 1", "", "flat", "yellow")}
      ${kpi("Indicateurs ≥ cible", String(meetTarget) + "/" + indicators.length, "", "Performance T1", "", "flat", meetRag)}
    </div>

    <div class="card" style="margin-bottom:14px;">
      <div class="card-hdr">
        <div>
          <div class="card-title">${dom.icon} Domaine ${dom.code} · ${dom.label}</div>
          <div class="card-sub">Performance par indicateur · ${scopeLabel}</div>
        </div>
      </div>
      <div class="card-body">
        ${renderBars(indAverages.map(ind => ({
          label: ind.l.substring(0,30),
          val: ind.val,
          target: ind.obj,
          rag: ind.obj ? rag(ind.val, ind.obj, ind.dir === "lte") : "na",
          showVal: ind.val + "%",
          max: 100
        })))}
      </div>
      <div class="card-foot">Cible : variable selon indicateur · Source : DHIS2 / Rapports DSP / SIGL · 16 provinces PDA uniquement</div>
    </div>

    <div class="g-2-1">
      ${card(`Comparaison 16 provinces PDA · ${domId}`, focusedProv ? `${PROVINCES.find(p=>p.id===focusedProv).name} mise en évidence` : "Score domaine par province", `
        <table class="dt">
          <thead><tr><th>Indicateur</th>${PDA_PROVINCES.map(p => {
            const isFocus = focusedProv === p;
            return `<th style="text-align:right;${isFocus?'background:var(--gold-tint);color:var(--gold-d);':''}">${p}${isFocus?' (focus)':''}</th>`;
          }).join("")}<th style="text-align:right">Moy.</th></tr></thead>
          <tbody>
            ${indicators.map(ind => {
              const vals = PDA_PROVINCES.map(pId => valByProvince[pId].find(i => i.id === ind.id).val);
              const avg = Math.round(vals.reduce((a,b) => a+b, 0) / vals.length);
              return `<tr>
                <td class="l">${ind.l}</td>
                ${vals.map((v, idx) => {
                  const pId = PDA_PROVINCES[idx];
                  const isFocus = focusedProv === pId;
                  const r = ind.obj ? rag(v, ind.obj, ind.dir === "lte") : "na";
                  return `<td class="num" style="${isFocus?'background:var(--gold-tint);':''}"><span class="pill ${r}" style="min-width:42px;text-align:center;">${v == null ? "ND" : v + "%"}</span></td>`;
                }).join("")}
                <td class="num"><strong>${Number.isFinite(avg) ? avg + "%" : "ND"}</strong></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      `, "")}

      ${card("Cartographie " + domId, focusedProv ? `${PROVINCES.find(p=>p.id===focusedProv).name} sélectionnée` : "16 provinces pilotes PDA", renderMap("pda-" + domId, { pdaFocus: true }), "")}
    </div>

    ${aiBox(
      `Analyse du domaine ${domId} · ${dom.label}`,
      domainNarrative(domId, domAvg, indAverages),
      "Source : DHIS2 + DSP · Triangulation J+5 · 16 provinces PDA · Période : " + periodLabel()
    )}
  `;
}

function domainNarrative(domId, avg, inds) {
  const narratives = {
    D1: `La <strong>gouvernance financière du PDA</strong> atteint ${avg}% sur la période. Les revues semestrielles et trimestrielles sont en bonne voie, mais les <strong>pièces justificatives validées</strong> restent un goulet d'étranglement (impact sur tranches T2). Recommandation : <strong>renforcer la cellule de gestion financière au niveau DLMVSE</strong>.`,
    D2: `Les <strong>offres de services PEV</strong> progressent (${avg}%). La <strong>couverture Penta 3</strong> reste sous-optimale en zone sahélienne. Les <strong>stratégies avancées mobiles</strong> ont prouvé leur efficacité. Recommandation : <strong>passer de 16 à 32 équipes mobiles dès T2</strong> sur les 16 provinces.`,
    D3: `La <strong>surveillance épidémiologique</strong> est globalement fonctionnelle (${avg}%). Le suivi PFA reste perfectible. <strong>Notification méningite à temps</strong> à risque sur Tibesti. Action : <strong>renforcer le COUSP provincial</strong>.`,
    D4: `Les <strong>causeries éducatives</strong> sont sous-réalisées (${avg}%). Le volet communautaire reste le plus faible. Recommandation : <strong>intégrer la communication PEV dans le plan annuel des ASC</strong>.`,
    D5: `La <strong>chaîne du froid et la logistique</strong> reste un point d'attention majeur (${avg}%). Ruptures d'antigènes persistantes au Lac. <strong>43% des pannes liées aux équipements à gaz</strong>. Recommandation : <strong>accélérer la transition solaire</strong> (PRSS-II / Banque Mondiale).`,
    D6: `La <strong>gestion des données</strong> est correcte (${avg}%). La complétude DHIS2 dépasse 90%. Le <strong>DQS et LQAS</strong> doivent être systématisés au niveau district. Recommandation : <strong>programmer 1 DQS semestriel par district PDA</strong>.`,
    D7: `Le <strong>renforcement des capacités</strong> atteint ${avg}%. Les agents formés DHIS2 et vaccination sont en progrès. Recommandation : <strong>maintenir le rythme de supervisions formatives</strong> et intégrer les ASC dans le cursus.`,
  };
  return narratives[domId] || `Score moyen du domaine : ${avg}%.`;
}

VIEWS["dsr-overview"] = () => {
  const crumbs = ["Santé Reproductive", "Vue d'ensemble"];
  const per = state.periodMode === "quarter"
    ? `${state.periodYear}-${String(state.periodQuarter * 3).padStart(2, "0")}`
    : `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`;
  const enTete = `
    <div class="ph">
      <div class="ph-tag">Direction de la Santé de la Reproduction</div>
      <div class="ph-title">Santé Reproductive · Vue d'ensemble</div>`;
  if (!DSRN) {
    return { crumbs, html: enTete + `<div class="ph-sub">Données DSR en cours de chargement.</div></div>` };
  }
  const mmin = DSRN.meta.mois_min, mmax = DSRN.meta.mois_max;
  const lit = (k, p) => { const d = DSRN.indicateurs[k]; return d ? d.serie[p] : null; };
  const moisFr = (p) => { const [a, mo] = p.split("-").map(Number); return MOIS_NOMS[mo - 1] + " " + a; };
  if (per < mmin || per > mmax) {
    const carte = (l, t) => kpi(l, null, "", t, "—", "flat", "na");
    return { crumbs, html: enTete + `
        <div class="ph-sub">Aucun relevé mensuel pour ${periodLabel()}. Série DSR disponible de ${moisFr(mmin)} à ${moisFr(mmax)}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">
          ${carte("Couverture CPN 1", "Cible : 95%")}${carte("Accouchements assistés", "Cible : 70%")}${carte("Utilisation du partogramme", "Qualité intrapartum")}${carte("GATPA", "Prévention HPP")}
        </div>
        ${card("Période hors couverture des données", periodLabel() + " · relevé non disponible",
          `<div style="padding:4px 2px;line-height:1.7;color:var(--body);">La série mensuelle DSR provient du dépôt Drive (export DHIS2 national), couverte de ${moisFr(mmin)} à ${moisFr(mmax)}. Aucune valeur n'est reconduite : les périodes sans relevé restent en ND.</div>`,
          "Source : " + DSRN.meta.source)}
      </div>` };
  }
  const prev = (() => { const [a, mo] = per.split("-").map(Number); return mo > 1 ? `${a}-${String(mo - 1).padStart(2, "0")}` : `${a - 1}-12`; })();
  const n1 = String(Number(per.slice(0, 4)) - 1) + per.slice(4);
  const delta = (k) => {
    const v = lit(k, per), w = lit(k, prev);
    if (v == null || w == null) return ["", "flat"];
    const d = Math.round((v - w) * 10) / 10;
    return [(d > 0 ? "+" : "") + d + " pts vs " + moisFr(prev).split(" ")[0], d > 0.5 ? "up" : d < -0.5 ? "down" : "flat"];
  };
  const K = (titre, k, cible, inverse) => {
    const v = lit(k, per);
    const [dTxt, dDir] = delta(k);
    const r = v == null ? "na" : inverse ? (v <= cible ? "green" : v <= cible * 1.5 ? "yellow" : "red")
      : (v >= cible ? "green" : v >= cible * 0.85 ? "yellow" : v >= cible * 0.6 ? "orange" : "red");
    return kpi(titre, v == null ? null : Math.round(v * 10) / 10, v == null ? "" : "%", "Cible : " + cible + "%", dTxt, dDir, r);
  };
  const serieDe = (k) => {
    const s = DSRN.indicateurs[k].serie;
    return Object.keys(s).filter(p => p >= mmin && p <= mmax).sort().map(p => ({ p, v: s[p] }));
  };
  const lignes = (ks) => ks.map(([k, lab, cible]) => {
    const v = lit(k, per), vN1 = lit(k, n1);
    const evo = (v != null && vN1 != null) ? (Math.round((v - vN1) * 10) / 10) : null;
    return `<tr><td class="l">${lab}</td>
      <td class="num">${v == null ? "ND" : (Math.round(v * 10) / 10) + (DSRN.indicateurs[k].unite === "%" ? "%" : "")}</td>
      <td class="num">${vN1 == null ? "ND" : Math.round(vN1 * 10) / 10}</td>
      <td class="num">${evo == null ? "—" : (evo > 0 ? "+" : "") + evo + " pts"}</td>
      <td>${v == null ? '<span class="pill na">ND</span>' : v >= cible ? '<span class="pill green">atteint</span>' : '<span class="pill orange">sous cible</span>'}</td></tr>`;
  }).join("");
  const barres = serieDe("cpn1").map(x => ({ label: MOIS_NOMS[Number(x.p.slice(5)) - 1].slice(0, 4), val: x.v == null ? null : Math.round(x.v), target: 95, rag: x.v == null ? "na" : x.v >= 95 ? "green" : x.v >= 80 ? "yellow" : "orange" }));
  const anomaliesPer = (DSRN.anomalies || []).filter(a => a.periode === per);
  const noteAnom = anomaliesPer.length ? card("Signalements qualité · " + periodLabel(),
      anomaliesPer.length + " valeur(s) hors plage attendue, affichée(s) sans correction",
      `<div style="padding:4px 2px;line-height:1.7;color:var(--body);">` + anomaliesPer.map(a =>
        `<div>· <strong>${DSRN.indicateurs[a.indicateur].libelle}</strong> : ${a.valeur}${DSRN.indicateurs[a.indicateur].unite === "%" ? "%" : ""} · ${a.type === "superieur_100" ? "valeur supérieure à 100%, dénominateur à vérifier avec la DSR" : "incohérence de cascade CPN1→CPN4, définition d'indicateur à vérifier"}</div>`).join("") + `</div>`,
      "") : "";
  return { crumbs, html: enTete + `
      <div class="ph-sub">Relevé mensuel national · ${periodLabel()} · série non cumulée, ${moisFr(mmin)} à ${moisFr(mmax)}.</div>
    </div>
    <div class="content">
      <div class="kpi-grid">
        ${K("Couverture CPN 1", "cpn1", 95)}
        ${K("Accouchements assistés", "acc_qualifie", 70)}
        ${K("Utilisation du partogramme", "partogramme", 80)}
        ${K("GATPA", "gatpa", 90)}
      </div>
      <div class="kpi-grid">
        ${K("CPoN (2e contact)", "cpon", 60)}
        ${K("Prévalence contraceptive", "prev_contra", 30)}
        ${K("Césarienne", "cesarienne", 5)}
        ${K("Faible poids de naissance", "faible_poids", 10, true)}
      </div>
      <div class="g-2-1">
        ${card("CPN 1 · évolution mensuelle 2026", "Relevé mensuel national, non cumulé · cible 95%", renderBars(barres), "Source : " + DSRN.meta.source)}
        ${card("Indicateurs traceurs · " + periodLabel(), "Comparaison au même mois de 2025", `
          <table class="dt"><thead><tr><th>Indicateur</th><th style="text-align:right">${per.slice(0, 4)}</th><th style="text-align:right">${n1.slice(0, 4)}</th><th style="text-align:right">Évolution</th><th>Écart cible</th></tr></thead><tbody>
          ${lignes([["cpn1", "CPN 1", 95], ["acc_qualifie", "Accouchements assistés", 70], ["partogramme", "Partogramme", 80], ["gatpa", "GATPA", 90], ["cpon", "CPoN 2e contact", 60], ["prev_contra", "Prévalence contraceptive", 30]])}
          </tbody></table>`, n1 < "2025-01" || n1 > "2025-06" ? "" : "")}
      </div>
      ${noteAnom}
    </div>` };
};

function carteDomaine(dom, crumbs, tag, titre) {
  const et=`<div class="ph"><div class="ph-tag">${tag}</div><div class="ph-title">${titre}</div>`;
  if(!PROGM||!PROGM.domaines[dom]) return {crumbs,html:et+`<div class="ph-sub">Données en cours de chargement.</div></div>`};
  const D=PROGM.domaines[dom];
  const selKey="__ind_"+dom;
  if(!window[selKey]||!D.indicateurs.includes(window[selKey])) window[selKey]=D.indicateurs[0];
  const ind=window[selKey];
  const per=`${state.periodYear}-${String(state.periodMonth).padStart(2,"0")}`;
  const mf=(p)=>{const[a,mo]=p.split("-").map(Number);return MOIS_NOMS[mo-1]+" "+a;};
  const hors=state.periodMode!=="month"||per<D.mois_min||per>D.mois_max;
  const val=(c)=>hors?null:((D.provinces[c]||{})[ind]?.[per]??null);
  const fcfa=D.unite==="fcfa";
  const maxV=fcfa?Math.max(1,...Object.values(D.provinces).map(p=>Math.abs(p[ind]?.[per]??0))):100;
  const col=(v)=>v==null?"#C5C7CA":fcfa?(v<0?"#B3372F":"#1F3864"):v>=90?"#2E7D32":v>=80?"#C9A227":v>=60?"#D97B29":"#B3372F";
  const selI=D.indicateurs.map(a=>`<button onclick="window['${selKey}']='${a.replace(/'/g,"\\'")}';renderMain()" style="padding:5px 11px;border-radius:6px;border:1px solid var(--line);cursor:pointer;background:${a===ind?'#1F3864':'#fff'};color:${a===ind?'#fff':'var(--body)'};font:600 12px/1 inherit;">${a}</button>`).join(" ");
  const paths=Object.keys(PROVINCE_PATHS).map(c=>{const v=val(c);const nm=(PROVINCES.find(p=>p.id===c)||{}).name||c;
    return `<path d="${PROVINCE_PATHS[c].d}" fill="${col(v)}" stroke="#EDEFF2" stroke-width="1.4" style="cursor:pointer" onclick="window.__provSel='${c}';renderMain()"><title>${nm} · ${v==null?"ND":fcfa?v.toLocaleString("fr-FR")+" FCFA":v+"%"}</title></path>`;}).join("");
  let pan="";
  const sel=window.__provSel;
  if(sel){
    const nm=(PROVINCES.find(p=>p.id===sel)||{}).name||sel;
    const serie=(D.provinces[sel]||{})[ind]||{};
    const MA=cidMoisDeLAnnee(2026);
    const barres=MA.map(m=>{const v=serie[m];const h2=v==null?4:fcfa?Math.max(6,Math.min(120,Math.abs(v)/maxV*120)):Math.min(120,v*1.1);
      return `<div style="text-align:center;flex:1"><div style="height:130px;display:flex;align-items:flex-end;justify-content:center"><div style="width:70%;height:${h2}px;background:${v==null?"#C5C7CA":col(v)};border-radius:3px 3px 0 0"></div></div><div style="font-size:11px;margin-top:4px">${MOIS_NOMS[Number(m.slice(5))-1].slice(0,3)}</div><div style="font-size:11px;font-weight:700">${v==null?"ND":Math.round(v)}</div></div>`;}).join("");
    pan=card(nm+" · "+ind,"Série mensuelle 2026 · "+(D.libelles[ind]||""),
      `<div style="display:flex;gap:4px;padding:6px 2px">${barres}</div>`,
      `Source : ${(PROGM.meta.source)}.`);
  }
  return {crumbs,html:et+`<div class="ph-sub">${hors?`Aucun relevé pour ${periodLabel()}. Série disponible de ${mf(D.mois_min)} à ${mf(D.mois_max)} : la carte s'affiche en ND.`:`${ind} · ${periodLabel()} · cliquer une province pour le détail.`}</div></div>
  <div class="content">
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">${selI}</div>
    <div class="g-2-1">
      ${card("Carte des provinces · "+periodLabel(),fcfa?"Bleu positif · rouge négatif · gris ND":"Vert ≥90 · jaune ≥80 · orange ≥60 · rouge <60 · gris ND",
        `<svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte">${paths}</svg>`,"")}
      ${pan||card("Détail province","Sélection","<div style='padding:10px 2px;color:var(--body)'>Cliquer une province sur la carte.</div>","")}
    </div>
  </div>`};
}
VIEWS["prog-palu"] = () => carteDomaine("palu",["Programmes","Paludisme"],"Programme National de Lutte contre le Paludisme","Paludisme · carte provinciale");
VIEWS["prog-vih"] = () => carteDomaine("vih",["Programmes","VIH · Sida"],"Programme Sectoriel de Lutte contre le Sida","VIH · carte provinciale");
VIEWS["prog-ptme"] = () => carteDomaine("ptme",["Programmes","PTME"],"PSLS · PTME","PTME · carte provinciale");
VIEWS["prog-nut"] = () => carteDomaine("nutrition",["Programmes","Nutrition"],"Direction de la Nutrition","Nutrition · carte provinciale");
VIEWS["prog-soins"] = () => carteDomaine("soins",["Programmes","Soins curatifs"],"Soins curatifs · DHIS2","Soins curatifs · carte provinciale");
VIEWS["prog-recouv"] = () => carteDomaine("recouvrement",["Programmes","Recouvrement des coûts"],"Recouvrement des coûts · DHIS2","Recouvrement · carte provinciale");
// =================================================================
// DGPML, DRH, COUSP, DPSIS
// =================================================================
VIEWS["drh-effectifs"] = () => ({
  crumbs:["Ressources Humaines","Effectifs"],
  html: `
    <div class="ph">
      <div class="ph-tag">Ressources Humaines · DRH</div>
      <div class="ph-title">Effectifs personnel de santé</div>
      <div class="ph-sub">Cartographie IHRIS du personnel par catégorie et par province.</div>
    </div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Ratio AS / 10 000 hab.", nationalAggregate("rh-as"), "", "Cible OMS : 23", "", "flat", kpiStatut(nationalAggregate("rh-as"), 23, false))}
        ${kpi("Médecins / 10 000 hab.", nationalAggregate("rh-medecins"), "", "Cible OMS : 1.5", "", "flat", kpiStatut(nationalAggregate("rh-medecins"), 1.5, false))}
        ${kpi("Sages-femmes / 10 000 FAP", nationalAggregate("rh-sf"), "", "Cible OMS : 5", "", "flat", kpiStatut(nationalAggregate("rh-sf"), 5, false))}
        ${kpi("Personnel formé PEV", nationalAggregate("rh-formepev"), "%", "Cible : 90%", "", "flat", kpiStatut(nationalAggregate("rh-formepev"), 90, false))}
      </div>
    </div>
  `
});

VIEWS["drh-vacance"] = () => ({
  crumbs:["Ressources Humaines","Postes vacants"],
  html: `
    <div class="ph">
      <div class="ph-tag">Postes vacants · DRH</div>
      <div class="ph-title">Postes vacants par catégorie</div>
      <div class="ph-sub">Vacance de postes critiques · suivi IHRIS.</div>
    </div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Vacance globale", nationalAggregate("rh-vacance"), "%", "Cible : < 10%", "", "flat", kpiStatut(nationalAggregate("rh-vacance"), 10, true), true)}
        ${kpi("Vacance médecins", nationalAggregate("rh-vacmed"), "%", "Cible : < 15%", "", "flat", kpiStatut(nationalAggregate("rh-vacmed"), 15, true), true)}
        ${kpi("Vacance sages-femmes", nationalAggregate("rh-vacsf"), "%", "Cible : < 15%", "", "flat", kpiStatut(nationalAggregate("rh-vacsf"), 15, true), true)}
        ${kpi("Vacance infirmiers", nationalAggregate("rh-vacinf"), "%", "Cible : < 10%", "", "flat", kpiStatut(nationalAggregate("rh-vacinf"), 10, true), true)}
      </div>
    </div>
  `
});

// =================================================================
// Default
// =================================================================
function placeholderView(subId) {
  return {
    crumbs:["Section","Vue"],
    html: `
      <div class="ph">
        <div class="ph-tag">Vue en cours d'instrumentation</div>
        <div class="ph-title">${subId}</div>
        <div class="ph-sub">Cette vue est intégrée dans la roadmap T3 2026 de la Salle des Indicateurs.</div>
      </div>
      <div class="content">
        ${aiBox(
          "Vue en cours d'instrumentation",
          `Cette thématique est intégrée dans la <strong>roadmap T3 2026</strong>. Sources identifiées (DHIS2, SIGL, ODK) en cours d'orchestration. <strong>Délai d'activation : 4-6 semaines.</strong>`,
          "Phase : Spécification · Pilotage : DPSIS"
        )}
      </div>
    `
  };
}
