"use strict";
/* ==============================================================
   VUES : registre commun et premieres vues (classement, vaccination,
   veille cholera).
============================================================== */
const VIEWS = {};

/* Couleur d'une couverture : au-dela de 100 % la valeur est hors bornes et
   ne prend pas la couleur d'une reussite. */
function vcRagCouv(v, ragFn) {
  if (v == null || !Number.isFinite(Number(v))) return "na";
  return Number(v) > 100 ? "na" : ragFn(Number(v));
}

/* Courbe miniature (cartes du tableau de bord du Ministre et de la DSR). */
function miniSpark(data, color = PAL.accent) {
  data = (data || []).filter(v => Number.isFinite(v));
  if (data.length < 2) return '';
  const w = 140, h = 32;
  const max = Math.max(...data) * 1.08, min = Math.min(...data) * 0.92;
  const range = max - min || 1, xStep = w / (data.length - 1);
  const points = data.map((v, i) => `${(i * xStep).toFixed(1)},${(h - ((v - min) / range) * h).toFixed(1)}`);
  const lastY = h - ((data[data.length - 1] - min) / range) * h;
  return `
    <svg class="mini-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <polyline class="spark-line" points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="spark-dot" cx="${((data.length - 1) * xStep).toFixed(1)}" cy="${lastY.toFixed(1)}" r="2.8" fill="${color}"/>
    </svg>
  `;
}

VIEWS["sao-league"] = () => {
  const tab = state.saoTab || "im";
  /* Une valeur signalee (†) n'a pas de score ni de couleur de reussite. */
  const pastille = (sc, an) => `<span class="pill ${an ? "na" : saoRagDeScore(sc)} sao-sc">${sc == null ? "ND" : sc}</span>`;
  const nomPropre = (s) => { const p = PROVINCES.find(x => x.id === s); return p ? p.name : pevNomAffiche(s); };
  const idProv = (s) => PROVINCES.some(x => x.id === s) ? s : pevIdProvince(s);

  const rendreClassement = (lignes, colonnes, sousTitre, note, reference) => {
    let rangCourant = 0, ipiPrec = null, clePrec, vus = 0;
    const rangs = lignes.map(l => {
      if (l.ipi == null) return { ...l, rang: null };
      vus++; if (l.ipi !== ipiPrec || l.cle !== clePrec) { rangCourant = vus; ipiPrec = l.ipi; clePrec = l.cle; }
      return { ...l, rang: rangCourant };
    });
    const enTete = colonnes.map(c => `<th class="num" title="${c.sous || ''}">${c.nom}</th>`).join("");
    const nbParRang = {};
    rangs.forEach(l => { if (l.rang != null) nbParRang[l.rang] = (nbParRang[l.rang] || 0) + 1; });
    let nbAVerifier = 0;
    const ligne = (l, ref) => {
      const tier = saoTier(l.ipi);
      const pda = !ref && PDA_PROVINCES.includes(idProv(l.nom));
      const cellules = colonnes.map(c => {
        const d = l.details.find(x => x.def.code === c.code);
        const an = d && d.anomalie;
        if (an && !ref) nbAVerifier++;
        return `<td class="num"${an ? ` title="${an.motif}"` : ""}>${pastille(d ? d.score : null, an)}<span class="sao-val">${d && d.val != null ? cidNbTypo(d.val, 1) + (an ? "\u00a0†" : "") : an ? "ND\u00a0†" : ""}</span></td>`;
      }).join("");
      const exAequo = !ref && l.rang != null && nbParRang[l.rang] > 1;
      return `<tr${ref ? ' class="sao-ref"' : ""}>
        <td class="sao-rang"${exAequo ? ' title="Ex æquo"' : ""}>${ref ? "réf." : l.rang == null ? "ND" : l.rang + (exAequo ? "\u00a0=" : "")}</td>
        <td>${ref ? "<em>" + nomPropre(l.nom) + " · référence nationale</em>" : (pda ? "* " : "") + nomPropre(l.nom)}</td>
        ${cellules}
        <td class="num sao-total">${l.N ? l.total + " / " + (l.N * 3) : "ND"}</td>
        <td class="num"><strong>${l.ipi == null ? "ND" : cidNb(l.ipi, 1) + "\u00a0%"}</strong></td>
        <td><span class="pill ${tier}">${saoTierLabel(tier)}</span></td>
      </tr>`;
    };
    const corps = rangs.map(l => ligne(l, false)).join("") + (reference ? ligne(reference, true) : "");
    if (nbAVerifier) note = (note ? note + " " : "") + `Source : contrôle de vraisemblance du CID, ${nbAVerifier} valeurs marquées † à vérifier (couverture au-dessus de 100\u00a0%, zéro-dose non mesurable, abandon négatif) ; ces indicateurs ne sont pas notés.`;
    const nbClasses = rangs.filter(l => l.ipi != null).length;
    return card(sousTitre.titre, `${nbClasses} provinces classées · ${sousTitre.sous}`,
      `<div class="sao-defile"><table class="tbl-s sao-table">
        <tr><th class="sao-rang">Rang</th><th>Province</th>${enTete}<th class="num">Score</th><th class="num">IPI</th><th>Performance</th></tr>
        ${corps}
      </table></div>
      <div class="vc-note">Rang suivi de « = » : ex æquo. * : province PDA. † : valeur à vérifier, non notée. Score : somme des notes sur le maximum atteignable. IPI : ce score rapporté au maximum, en pourcentage ; ND quand moins des trois quarts des indicateurs sont notés.</div>`, note);
  };

  const imCols = imIndicateurs().map(d => ({ code: d.code, nom: d.nom, sous: d.sous }));
  const contenuIm = pevDispo()
    ? rendreClassement(imClassement("province"), imCols,
        { titre: "Classement vaccinal", sous: PEV.meta.periode },
        `Source : RIM PEV, DLMVSE.`,
        pevLigneNationale() ? imEvalue(pevLigneNationale()) : null)
    : card("Classement vaccinal", "Données PEV en attente", `<div class="sao-vide"><div class="sao-vide-txt">Les données de couverture vaccinale ne sont pas encore chargées.</div></div>`, "");

  const spCols = SAO.indicateurs.map(d => ({ code: d.code, nom: d.id + " · " + saoT(d.libelle_fr, d.libelle_en, d.libelle_ar), sous: d.source }));
  const spLignes = saoClassement().map(l => ({
    nom: l.provId, ipi: l.ipi, total: l.total, N: l.N,
    details: l.details.map(d => ({ def: { code: d.def.code }, val: d.val, score: d.score }))
  }));
  const contenuSp = rendreClassement(spLignes, spCols,
    { titre: "Classement santé publique", sous: "Tous programmes · " + periodLabel() },
    `Vue transversale : vaccination, logistique et surveillance.${SAO.en_attente.length ? " D'autres programmes rejoindront le panier quand leurs sources seront branchées." : ""}`);

  const regle = (d, dec) => dec ? `3 si ≤ ${d.seuils.vert} · 2 si ≤ ${d.seuils.jaune} · 1 sinon` : `3 si ≥ ${d.seuils.vert} · 2 si ≥ ${d.seuils.jaune} · 1 sinon`;
  const methIm = imIndicateurs().map(d => `<tr><td><strong>${d.nom}</strong></td><td>${d.sous}</td><td>${regle(d, d.sens !== "croissant")}</td></tr>`).join("");
  const methSp = SAO.indicateurs.map(d => `<tr><td><strong>${d.id}</strong></td><td>${saoT(d.libelle_fr, d.libelle_en, d.libelle_ar)} · ${d.source}</td><td>${regle(d, d.sens === "decroissant")}</td></tr>`).join("");
  const methodo = card("Méthodologie", "Inspirée du classement vaccinal infranational de l'OMS AFRO",
    `<div class="sao-methodo-note">
      <p><strong>Vaccination.</strong> Classement fondé sur ${imIndicateurs().length} indicateurs vaccinaux issus du RIM, chacun noté de 1 à 3.</p>
      <table class="tbl-s"><tr><th>Indicateur</th><th>Définition</th><th>Règle de score</th></tr>${methIm}</table>
      <p class="vc-mt"><strong>Santé publique.</strong> Panier transversal à tous les programmes, même barème.</p>
      <table class="tbl-s"><tr><th>Indicateur</th><th>Source</th><th>Règle de score</th></tr>${methSp}</table>
      <p class="vc-mt">Indice IPI : somme des scores rapportée au maximum atteignable sur les indicateurs notés ; il n'est calculé que si au moins les trois quarts des indicateurs sont notés, sinon la province est en ND. Un indicateur absent ou non mesurable n'est pas noté : abandon négatif, zéro-dose quand Penta1 dépasse 100\u00a0%. Une couverture supérieure à 100\u00a0% n'est pas notée (hors bornes, dénominateur à revoir) et porte le signe †. Les seuils de Penta3 et de l'abandon sont ceux du bouton Seuils. La ligne nationale sert de référence et n'est pas classée. À indice égal, l'abandon le plus faible passe devant ; à abandon égal, les provinces partagent le même rang. Paliers :
        <span class="pill green">${saoTierLabel("green")} ≥ ${SAO.paliers.eleve}\u00a0%</span>
        <span class="pill yellow">${saoTierLabel("yellow")} de ${SAO.paliers.modere} à moins de ${SAO.paliers.eleve}\u00a0%</span>
        <span class="pill red">${saoTierLabel("red")} &lt; ${SAO.paliers.modere}\u00a0%</span>
      </p>
    </div>`, "");

  const contenu = tab === "im" ? contenuIm : tab === "sp" ? contenuSp : methodo;
  const onglet = (id, lib, meta) => `<button class="exec-tab ${tab === id ? 'on' : ''}" aria-pressed="${tab === id}" onclick="setSaoTab('${id}')">
      <div class="et-text"><div class="et-label">${lib}</div><div class="et-meta">${meta}</div></div></button>`;
  return {
    crumbs: ["Défi santé Sao", "Classement des provinces", tab === "im" ? "Vaccination" : tab === "sp" ? "Santé publique" : "Méthodologie"],
    html: `
      <div class="ph ph-exec">
        <div class="ph-tag">Classement de performance</div>
        <div class="ph-title">Défi santé Sao</div>
        <div class="ph-sub">Classement des provinces sur le modèle du classement vaccinal infranational de l'OMS AFRO, en deux volets : la performance vaccinale, puis la santé publique tous programmes.</div>
      </div>
      <div class="exec-tabs sao-tabs">
        ${onglet("im", "Vaccination", pevDispo() ? pevProvinces().length + " provinces" : "PEV")}
        ${onglet("sp", "Santé publique", SAO.indicateurs.length + " indicateurs")}
        ${onglet("meth", "Méthodologie", "Barème")}
      </div>
      <div class="content">${contenu}</div>
    `
  };
};

/* Vue en attente de source, avec renvoi vers la page la plus proche. */
const ATTENTE_REPLI = {
  "Vaccin antipaludique": [["vacc-couv", "Couverture vaccinale"], ["vacc-deepdive", "Analyse approfondie"]],
};
function vueEnAttente(titre, crumb, source, desc) {
  const repli = ATTENTE_REPLI[crumb] || [];
  return {
    crumbs: ["Vaccination · PEV", crumb],
    html: `
      <div class="ph"><div class="ph-tag">En attente de source</div><div class="ph-title">${titre}</div><div class="ph-sub">${desc}</div></div>
      <div class="content"><div class="attente-carte">
        <div class="attente-corps">
          <div class="attente-titre">Cette vue attend sa source de données</div>
          <div class="attente-txt">Le relevé mensuel du PEV ne couvre pas ce domaine. Les indicateurs seront alimentés dès le branchement de ${source}.</div>
          ${repli.length ? `<div class="attente-repli">En attendant, l'information la plus proche se trouve ici :
            ${repli.map(r => `<button class="cid-rail-sb" onclick="selectSub('vacc','${r[0]}')">${r[1]} →</button>`).join("")}</div>` : ""}
        </div>
      </div></div>`
  };
}

/* Mois "AAAA-MM" de la periode choisie (dernier mois du trimestre). */
function vcMoisPeriode() {
  return state.periodMode === "quarter"
    ? `${state.periodYear}-${String(state.periodQuarter * 3).padStart(2, "0")}`
    : `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`;
}
function vcMoisPrec(per) { const [a, mo] = per.split("-").map(Number); return mo > 1 ? `${a}-${String(mo - 1).padStart(2, "0")}` : `${a - 1}-12`; }
function vcMoisLib(per) { const [a, mo] = per.split("-").map(Number); return MOIS_NOMS[mo - 1] + " " + a; }
/* Evolution relative en pour cent, ND si une valeur manque ou si la
   reference est nulle. */
function vcEvol(v, w) { return v != null && w != null && w !== 0 ? (v - w) / w * 100 : null; }
function vcEvolTxt(e) { return e == null ? "ND" : cidNbSigne(e, 1) + "\u00a0%"; }

VIEWS["vacc-intrants"] = () => {
  const crumbs = ["Vaccination · PEV", "Vaccins & intrants"];
  const et = `<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div><div class="ph-title">Vaccins & intrants</div>`;
  if (!PEVM) return { crumbs, html: et + `<div class="ph-sub">Données en cours de chargement.</div></div>` };
  const per = vcMoisPeriode(), prev = vcMoisPrec(per);
  if (per < PEVM.meta.mois_min || per > PEVM.meta.mois_max) {
    return { crumbs, html: et + `<div class="ph-sub">Aucun relevé pour ${periodLabel()}. Série disponible de ${vcMoisLib(PEVM.meta.mois_min)} à ${vcMoisLib(PEVM.meta.mois_max)}.</div></div>
      <div class="content">${card("Période hors couverture des données", periodLabel() + " · relevé non disponible",
      `<div class="vc-texte">Les doses administrées et les stocks proviennent du relevé mensuel de supervision PEV. Aucune valeur n'est reconduite hors de la période couverte.</div>`,
      "Source : " + cidSourceLisible(PEVM.meta.source))}</div>` };
  }
  const kv = (t, k) => {
    const v = PEVM.vaccines[k][per], e = vcEvol(v, PEVM.vaccines[k][prev]);
    return kpi(t, v == null ? null : cidNb(v), "", "Enfants vaccinés · " + periodLabel(),
      e == null ? "" : vcEvolTxt(e) + " sur un mois", e == null ? "flat" : e > 1 ? "up" : e < -1 ? "down" : "flat", "");
  };
  const rows = Object.keys(PEVM.stock_fin).map(k => {
    const v = PEVM.stock_fin[k][per], w = PEVM.stock_fin[k][prev];
    return `<tr><td class="l">${k}</td><td class="num">${cidNb(v)}</td><td class="num">${cidNb(w)}</td><td class="num">${vcEvolTxt(vcEvol(v, w))}</td></tr>`;
  }).join("");
  let detail = "";
  if (PEVM.provinces) {
    const cles = Object.keys(PEVM.provinces);
    const penta = c => { const v = PEVM.provinces[c].vac_Penta; return v ? v[per] : null; };
    /* Tri decroissant, provinces sans valeur en fin de liste. */
    const tri = cles.slice().sort((a, b) => (penta(b) == null) - (penta(a) == null) || (penta(b) || 0) - (penta(a) || 0));
    const nRap = cles.filter(c => penta(c) != null).length;
    const f = o => cidNb(o ? o[per] : null);
    detail = card("Détail provincial · enfants vaccinés Pentavalent · " + periodLabel(), `${nRap} provinces rapportantes sur ${cles.length}`,
      `<table class="dt"><thead><tr><th>Province</th><th class="num">Penta</th><th class="num">BCG</th><th class="num">Stock Penta fin de mois</th></tr></thead><tbody>` +
      tri.map(c => { const p = PEVM.provinces[c];
        return `<tr><td class="l">${cidProvNom(c)}</td><td class="num">${f(p.vac_Penta)}</td><td class="num">${f(p.vac_BCG)}</td><td class="num">${f(p.st_Penta)}</td></tr>`; }).join("") + `</tbody></table>`,
      "Source : " + cidSourceLisible(PEVM.meta.source));
  }
  return { crumbs, html: et + `<div class="ph-sub">Relevé mensuel national · ${periodLabel()} · série non cumulée, ${vcMoisLib(PEVM.meta.mois_min)} à ${vcMoisLib(PEVM.meta.mois_max)}.</div></div>
    <div class="content">
      <div class="kpi-grid">${kv("Pentavalent", "Penta")}${kv("BCG", "BCG")}${kv("MenA", "MenA")}${kv("Td", "TD")}</div>
      ${detail}
      ${card("Stocks de fin de mois par vaccin · " + periodLabel(), "Comparaison au mois précédent",
        `<table class="dt"><thead><tr><th>Vaccin</th><th class="num">${periodLabel()}</th><th class="num">${vcMoisLib(prev)}</th><th class="num">Évolution</th></tr></thead><tbody>${rows}</tbody></table>`,
        `Source : ${cidSourceLisible(PEVM.meta.source)}`)}
    </div>` };
};

/* Inventaire national de la chaine du froid (cce_inventaire.json). La
   lecture detaillee est dans la section Infrastructures sanitaires. */
VIEWS["vacc-cold"] = function () {
  const crumbs = ["Programme Élargi de Vaccination", "Chaîne du froid"];
  const et = '<div class="ph"><div class="ph-tag">Chaîne du froid · DLMVSE</div><div class="ph-title">Fonctionnalité de la chaîne du froid</div>';
  if (!CCE) return { crumbs, html: et + '<div class="ph-sub">Inventaire en cours de chargement.</div></div>' };
  const M = CCE.meta, N = CCE.national;
  const hs = p => p.part_hs == null ? -Infinity : p.part_hs;
  const pire = CCE.provinces.slice().sort((a, b) => hs(b) - hs(a)).slice(0, 5);
  return { crumbs, html: et
    + `<div class="ph-sub">${cidNb(M.n_equipements)} appareils recensés dans ${cidNb(M.n_fosa)} formations sanitaires. ${cidPctTexte(N.part_fonct)} fonctionnent sans réserve, ${cidPctTexte(N.part_hs)} sont à l'arrêt pour panne. La lecture détaillée du parc se trouve dans la section Infrastructures sanitaires, sous Chaîne du froid.</div></div>`
    + '<div class="content"><div class="kpi-grid">'
    + kpi("Appareils recensés", cidNb(M.n_equipements), "", cidNb(M.n_districts) + " districts couverts", "", "flat", "", true)
    + kpi("En bon état de marche", cidNb(N.part_fonct, 1), "%", cidNb(N.mb) + " appareils", "", "flat", "", true)
    + kpi("Hors service", cidNb(N.part_hs, 1), "%", cidNb(N.ar) + " appareils à l'arrêt pour panne", "", "flat", "", true)
    + kpi("Capacité positive", cidNb(N.cap5), "L", "Volume installé à +5 °C", "", "flat", "", true)
    + '</div>'
    + card("Les cinq provinces où la panne est la plus fréquente",
        "Part des appareils à l'arrêt sur l'ensemble des appareils recensés dans la province",
        '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr><th>Province</th><th>Appareils</th><th>À l\'arrêt</th><th>Part</th><th>Formations dotées</th><th>Couverture du parc</th></tr></thead><tbody>'
        + pire.map(p => `<tr><td class="l">${cidProvNom(p.id)}</td><td>${cidNb(p.n)}</td><td>${cidNb(p.ar)}</td><td>${cidPct(p.part_hs)}</td><td>${cidNb(p.fosa)}</td><td>${cidPct(p.couv_parc)}</td></tr>`).join("")
        + '</tbody></table></div>',
        "Source : " + cidSourceLisible(M.source) + " · " + M.version + ".")
    + '</div>' };
};

/* Vaccin antipaludique : couvertures par district du RIM (pev_data.json). */
VIEWS["vacc-palu"] = () => {
  if (!pevDispo() || !PEV.palu || !PEV.palu.length) {
    return vueEnAttente("Vaccin antipaludique", "Vaccin antipaludique", "<strong>le relevé du vaccin antipaludique</strong>", "Couverture des quatre doses dans les districts éligibles.");
  }
  const palu = PEV.palu;
  /* Le releve ne donne que des taux par district : la moyenne est non
     ponderee et les taux hors bornes en sont exclus. */
  const moy = k => { const v = palu.map(p => p[k]).filter(x => x != null && x <= 100); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const doses = [1, 2, 3, 4].map(n => ({ n, lib: n === 1 ? "1re dose" : n + "e dose", v: moy("palu" + n) }));
  const nHors = palu.filter(p => [1, 2, 3, 4].some(n => p["palu" + n] > 100)).length;
  const provs = [...new Set(palu.map(p => p.province))];
  const rag90 = v => vcRagCouv(v, x => x >= 90 ? "green" : x >= 70 ? "yellow" : x >= 50 ? "orange" : "red");
  const d4 = d => d.palu4 == null ? Infinity : d.palu4;
  const lignes = palu.slice().sort((a, b) => d4(a) - d4(b)).map(d => {
    const cell = v => `<td class="num">${v == null ? "ND" : `<span class="pill ${rag90(v)}">${cidPct(v)}</span>`}</td>`;
    return `<tr><td>${cholNomAffiche(d.nom)}</td><td>${pevNomAffiche(d.province)}</td>${cell(d.palu1)}${cell(d.palu2)}${cell(d.palu3)}${cell(d.palu4)}</tr>`;
  }).join("");
  const sousMoy = `Moyenne non pondérée des districts${nHors ? `, hors taux supérieurs à 100\u00a0% (${nHors} district${nHors > 1 ? "s" : ""} concerné${nHors > 1 ? "s" : ""})` : ""}`;
  return {
    crumbs: ["Vaccination · PEV", "Vaccin antipaludique"],
    html: `
      <div class="ph">
        <div class="ph-tag">Vaccin antipaludique · R21 / RTS,S</div>
        <div class="ph-title">Vaccin antipaludique : montée en charge</div>
        <div class="ph-sub">${palu.length} districts éligibles répartis sur ${provs.length} provinces. Schéma à quatre doses. ${PEV.meta.periode}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">
          ${doses.map(d => kpi(d.lib, d.v == null ? null : cidNb(d.v, 1), "%", d.n === 1 ? "Entrée dans le schéma" : d.n === 4 ? "Schéma complet" : "", "", "flat", rag90(d.v))).join("")}
        </div>
        <div class="vc-note">${sousMoy}.</div>
        <div class="grid-2">
          ${card("Complétude du schéma", "De la première à la quatrième dose · " + sousMoy.toLowerCase(),
            `<div class="palu-funnel">${doses.map(d => `
                <div class="palu-etage">
                  <span class="palu-lib">${d.lib}</span>
                  <div class="palu-barre"><div class="palu-fill rag-${rag90(d.v)}-bg" style="width:${d.v == null ? 0 : d.v.toFixed(1)}%"></div></div>
                  <span class="palu-val">${cidPct(d.v)}</span>
                </div>`).join("")}</div>`,
            "Source : RIM PEV, feuille vaccin antipaludique.")}
          ${card("Couverture par district", palu.length + " districts éligibles, triés par schéma complet",
            `<div class="sao-defile"><table class="tbl-s"><tr><th>District</th><th>Province</th><th class="num">Dose 1</th><th class="num">Dose 2</th><th class="num">Dose 3</th><th class="num">Dose 4</th></tr>${lignes}</table></div>`,
            "")}
        </div>
      </div>
    `
  };
};

/* Chiffres cles de l'episode, communs aux vues de la section cholera : cas
   et deces cumules, letalite recalculee, deces communautaires. */
function cholChiffresCles(p) {
  p = p || cholPeriodeDerniere();
  if (!p) return "";
  const C = p.bloc.cumul;
  const cfr = cholLetalite(C.deces, C.cas), r = ragChol(cfr);
  const dcCom = C.deces_communautaires == null ? null : C.deces_communautaires;
  const au = `Au ${dateChol(p.fin)}`;
  return `<div class="kpi-grid">
    ${kpi("Cas cumulés", C.cas, "", au, "", "flat", "", true)}
    ${kpi("Décès cumulés", C.deces, "", au, "", "flat", "", true)}
    ${kpi("Létalité", cfr == null ? null : cidNb(cfr, 1), "%", "Décès / cas notifiés · cible : moins de 1 %", ragLabel(r), "flat", r, true)}
    ${kpi("Décès communautaires", dcCom, "", dcCom == null ? "Lieu de décès non codé dans la liste linéaire" : "Décès hors structure de santé",
          dcCom == null ? "" : cidPctTexte(cholPart(dcCom, C.deces)) + " des décès", "flat", "", true)}
  </div>`;
}

VIEWS["cousp-surv"] = () => {
  const crumbs = ["Surveillance · COUSP", "Riposte au choléra"];
  if (!CHOL_P) return { crumbs, html: `<div class="ph"><div class="ph-title">Riposte au choléra</div><div class="ph-sub">Liste linéaire en cours de chargement.</div></div>` };
  const p = cholPeriodeDerniere(), C = p.bloc.cumul;
  const LB = (CHOL_P.sitrep && CHOL_P.sitrep.labo) || {};
  const hosp = cholDispo() ? CHOLERA.global.hospitalises : null;
  const sansIssue = C.cas - C.cas_issue;

  /* Letalite glissante sur trois semaines, recalculee depuis les cas et les
     deces hebdomadaires de la liste lineaire. */
  const sems = CHOL_P.cles.semaine.map(c => ({ sem: parseInt(c.split("-S")[1], 10), cas: CHOL_P.semaine[c].periode.cas, deces: CHOL_P.semaine[c].periode.deces }));
  const gliss = sems.map((s, i) => {
    const f = sems.slice(Math.max(0, i - 2), i + 1);
    return { sem: s.sem, cfr: cholLetalite(f.reduce((a, x) => a + x.deces, 0), f.reduce((a, x) => a + x.cas, 0)) };
  });
  const der = gliss[gliss.length - 1], prec = gliss[gliss.length - 2];
  const delta = der && prec && der.cfr != null && prec.cfr != null ? der.cfr - prec.cfr : null;
  const sD = sems[sems.length - 1], sP = sems[sems.length - 2];
  const sens = (a, b) => a > b ? "var-hausse" : a < b ? "var-baisse" : "var-stable";
  const blocCfr = der ? `<div class="cfr-bloc">
      <div class="cfr-principal">
        <div class="cfr-lib">Létalité glissante</div>
        <div class="cfr-chiffre"><span class="cfr-val rag-${ragChol(der.cfr)}-txt">${cidNb(der.cfr, 1)}</span><span class="cfr-unite">%</span></div>
        <div class="cfr-sous">semaines ${Math.max(sems[0].sem, der.sem - 2)} à ${der.sem}</div>
      </div>
      <div class="cfr-courbe">
        <div class="cfr-courbe-tete"><span>Évolution hebdomadaire</span><span class="cfr-courbe-seuil">ligne : seuil d'alerte de 1 %</span></div>
        <div class="cfr-spark-wrap">${sparkLetalite(gliss, 300, 46)}</div>
        <div class="cfr-axe"><span>S${sems[0].sem}</span><span>S${der.sem}</span></div>
      </div>
      <div class="cfr-variations">
        <div class="cfr-var"><span class="cfr-var-lib">Depuis la semaine précédente</span>
          <span class="cfr-var-val ${delta == null ? "" : sens(delta, 0)}">${delta == null ? "ND" : cidPts(delta)}</span></div>
        <div class="cfr-var"><span class="cfr-var-lib">Létalité cumulée</span>
          <span class="cfr-var-val">${cidPct(cholLetalite(C.deces, C.cas))}</span></div>
        ${sP ? `<div class="cfr-var"><span class="cfr-var-lib">Cas notifiés, S${sP.sem} puis S${sD.sem}</span>
          <span class="cfr-var-val ${sens(sD.cas, sP.cas)}">${cidNb(sP.cas)} puis ${cidNb(sD.cas)}</span></div>` : ""}
      </div>
    </div>` : "";

  const maxH = Math.max(1, ...sems.map(x => x.cas));
  const courbe = sems.map(x => `<div class="epi-col"><div class="epi-bar-wrap"><div class="epi-bar" style="height:${(x.cas / maxH * 100).toFixed(1)}%"><span class="epi-val">${cidNb(x.cas)}</span></div></div><div class="epi-lab">S${x.sem}</div></div>`).join("");
  const provRows = C.provinces.map(o => { const cfr = cholLetalite(o.deces, o.cas);
    return `<tr><td><strong>${cidNomProvince(o.nom)}</strong></td><td class="num">${cidNb(o.cas)}</td><td class="num">${cidNb(o.deces)}</td><td class="num"><span class="pill ${ragChol(cfr)}">${cidPct(cfr)}</span></td></tr>`; }).join("");
  const ligne = (l, n, part) => `<tr><td>${l}</td><td class="num">${cidNb(n)}</td><td class="num">${part}</td></tr>`;

  return {
    crumbs,
    html: `
      <div class="ph">
        <div class="ph-tag">Riposte au choléra · COUSP</div>
        <div class="ph-title">Riposte au choléra</div>
        <div class="ph-sub">Liste linéaire de surveillance · ${cholListe(C.provinces.map(x => cidNomProvince(x.nom)))} · situation au ${dateChol(p.fin)}. ${cholMentionPeriode()}</div>
      </div>
      <div class="content">
        ${cholChiffresCles(p)}
        <div class="kpi-grid">
          ${kpi("Cultures positives", LB.culture_pos, "", LB.culture_total != null ? "sur " + cidNb(LB.culture_total) + " échantillons (rapport n° " + CHOL_P.sitrep.numero + ")" : "rapport de situation non chargé", "", "flat", "", true)}
          ${kpi("Tests rapides positifs", LB.tdr_pos, "", LB.tdr_total != null ? "sur " + cidNb(LB.tdr_total) + " tests (rapport n° " + CHOL_P.sitrep.numero + ")" : "rapport de situation non chargé", "", "flat", "", true)}
          ${kpi("Cas hospitalisés", hosp, "", cidPctTexte(cholPart(hosp, C.cas), 0) + " des cas notifiés", "", "flat", "", true)}
          ${kpi("Sortis guéris", C.gueris, "", cidPctTexte(cholPart(C.gueris, C.cas), 0) + " des cas notifiés", "", "flat", "", true)}
        </div>
        ${blocCfr}
        <div class="grid-2">
          ${card("Courbe épidémique", "Cas notifiés par semaine épidémiologique", `<div class="epi-chart">${courbe}</div>`, "")}
          ${card("Répartition géographique", "Cas notifiés et létalité par province",
            `<table class="tbl-s"><tr><th>Province</th><th class="num">Cas notifiés</th><th class="num">Décès</th><th class="num">Létalité</th></tr>${provRows}</table>`, "")}
        </div>
        <div class="grid-2">
          ${card("Structure démographique des cas", "Pyramide des âges, " + cidNb(C.cas) + " cas notifiés",
            CHOL_S ? pyramideAges(CHOL_S.pyramide) : `<div class="vc-note">Pyramide des âges non chargée.</div>`, "")}
          ${card("Prise en charge", "Suivi des cas notifiés",
            `<table class="tbl-s">
              <tr><th>Indicateur</th><th class="num">Effectif</th><th class="num">Part</th></tr>
              ${ligne("Cas hospitalisés", hosp, cidPct(cholPart(hosp, C.cas), 0) + " des cas")}
              ${ligne("Tests rapides positifs", LB.tdr_pos, cidPct(cholPart(LB.tdr_pos, LB.tdr_total), 0) + " des tests")}
              ${ligne("Cultures positives", LB.culture_pos, cidPct(cholPart(LB.culture_pos, LB.culture_total), 0) + " des cultures")}
              ${ligne("Sortis guéris", C.gueris, cidPct(cholPart(C.gueris, C.cas), 0) + " des cas")}
              ${ligne("En cours de traitement", C.malades, cidPct(cholPart(C.malades, C.cas), 0) + " des cas")}
              ${ligne("Décès", C.deces, cidPct(cholLetalite(C.deces, C.cas)) + " des cas")}
              ${ligne("Issue non renseignée", sansIssue, cidPct(cholPart(sansIssue, C.cas), 0) + " des cas")}
            </table>`,
            "Source : liste linéaire de surveillance du COUSP ; hospitalisations : synthèse de la liste linéaire ; examens : rapport de situation.")}
        </div>
      </div>
    `
  };
};

VIEWS["cousp-alert"] = () => {
  const crumbs = ["Surveillance · COUSP", "Foyers actifs"];
  if (!CHOL_P) return { crumbs, html: `<div class="ph"><div class="ph-title">Foyers actifs de choléra</div><div class="ph-sub">Liste linéaire en cours de chargement.</div></div>` };
  const p = cholPeriodeDerniere();
  const etat = cholEtatDistricts(p).sort((a, b) => b.cas - a.cas);
  const actifs = etat.filter(d => d.actif);
  const rows = etat.map((d, i) => `<tr><td class="sao-rang">${i + 1}</td><td><strong>${cholNomAffiche(d.nom)}</strong></td>
      <td class="num">${cidNb(d.cas)}</td><td class="num">${cidNb(d.deces)}</td>
      <td class="num"><span class="pill ${ragChol(d.cfr)}">${cidPct(d.cfr)}</span></td>
      <td class="num">${cidNb(d.recents)}</td><td>${dateChol(d.dernier)}</td>
      <td>${cholPastille(d.statut)}<span class="chol-st-lib">${CHOL_STATUT[d.statut].lib}</span></td></tr>`).join("");
  const critiques = actifs.filter(d => ragChol(d.cfr) === "red");
  const sR = (SEUILS.par_metrique && SEUILS.par_metrique["chol-letalite"]) || SEUILS_COUSP["chol-letalite"];
  return {
    crumbs,
    html: `
      <div class="ph">
        <div class="ph-tag">Foyers actifs · COUSP</div>
        <div class="ph-title">Foyers actifs de choléra</div>
        <div class="ph-sub">${cholPluriel(actifs.length, "district actif", "districts actifs")} sur ${etat.length} touchés au ${dateChol(p.fin)}. ${cholMentionPeriode()}</div>
      </div>
      <div class="content">
        ${critiques.length ? `<div class="chol-alerte" role="status"><span class="chol-alerte-ic" aria-hidden="true">▲</span> <span>Létalité supérieure à ${cidNb(sR.orange)} % dans ${critiques.length > 1 ? "des districts encore actifs" : "un district encore actif"} : ${cholListe(critiques.map(d => `${cholNomAffiche(d.nom)} (${cidPctTexte(d.cfr)}, ${cidNb(d.deces)} décès pour ${cidNb(d.cas)} cas)`))}.</span></div>` : ""}
        ${card("Districts touchés", etat.length + " districts, classés par nombre de cas notifiés",
          `<table class="tbl-s"><tr><th class="sao-rang">Rang</th><th>District</th><th class="num">Cas</th><th class="num">Décès</th><th class="num">Létalité</th><th class="num">Cas ${cholLibRecents(p)}</th><th>Dernier cas</th><th>Statut</th></tr>${rows}</table>${cholLegendeStatut()}${CHOL_DEF_LETALITE}`,
          "Source : liste linéaire de surveillance du COUSP.")}
      </div>
    `
  };
};

/* Courbe de letalite et ligne du seuil d'alerte a 1 %. */
function sparkLetalite(serie, w, hh) {
  w = w || 200; hh = hh || 46;
  const pts = serie.filter(p => p.cfr != null);
  if (pts.length < 2) return "";
  const maxV = Math.max(...pts.map(p => p.cfr), 2);
  const x = i => (i / (pts.length - 1)) * (w - 2) + 1;
  const y = v => hh - 3 - (v / maxV) * (hh - 8);
  const ligne = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.cfr).toFixed(1)}`).join(" ");
  const ySeuil = y(1), dernier = pts[pts.length - 1];
  return `<svg class="spark-let" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" role="img" aria-label="Létalité glissante, de ${cidPctTexte(pts[0].cfr)} à ${cidPctTexte(dernier.cfr)}">
    <line class="spark-seuil" x1="1" y1="${ySeuil.toFixed(1)}" x2="${w - 1}" y2="${ySeuil.toFixed(1)}"></line>
    <polyline class="spark-ligne" points="${ligne}"></polyline>
    <circle class="spark-pt" cx="${x(pts.length - 1).toFixed(1)}" cy="${y(dernier.cfr).toFixed(1)}" r="2.6"></circle>
  </svg>`;
}
/* Pyramide des ages des cas, hommes a gauche, femmes a droite. */
function pyramideAges(pyr) {
  const maxV = Math.max(1, ...pyr.map(p => Math.max(p.H, p.F)));
  const lignes = pyr.slice().reverse().map(p => `
    <div class="pyr-ligne">
      <div class="pyr-cote pyr-g"><div class="pyr-bar pyr-h" style="width:${(p.H / maxV * 100).toFixed(0)}%" title="${cholPluriel(p.H, "homme", "hommes")}"></div><span class="pyr-n">${cidNb(p.H)}</span></div>
      <div class="pyr-lab">${p.tranche}</div>
      <div class="pyr-cote pyr-d"><div class="pyr-bar pyr-f" style="width:${(p.F / maxV * 100).toFixed(0)}%" title="${cholPluriel(p.F, "femme", "femmes")}"></div><span class="pyr-n">${cidNb(p.F)}</span></div>
    </div>`).join("");
  return `<div class="pyr-bloc">
    <div class="pyr-entete"><span class="pyr-lg">Masculin</span><span class="pyr-lc">Tranche d'âge</span><span class="pyr-ld">Féminin</span></div>
    ${lignes}
  </div>`;
}

/* Carte des foyers du tableau de bord du Ministre (21-apercu-ministre.js) :
   statut de chaque district a la fin de la serie. */
function renderCarteCholera() {
  if (!CHOL_P || !CARTE_FOCUS) return "";
  const p = cholPeriodeDerniere(), parTrace = {};
  cholEtatDistricts(p).forEach(d => { if (CHOL_TRACE[d.nom]) parTrace[CHOL_TRACE[d.nom]] = d; });
  const F = CARTE_FOCUS;
  const formes = F.districts.map(d => {
    const info = parTrace[d.nom], nomA = cholNomAffiche(d.nom);
    if (!info) return `<path class="cf-hors" d="${d.d}"><title>${nomA} : aucun cas notifié</title></path>`;
    return `<path class="cf-dist" fill="${CHOL_STATUT[info.statut].c}" d="${d.d}"><title>${nomA} : ${cidNb(info.cas)} cas notifiés, ${cidNb(info.deces)} décès, létalité ${cidPctTexte(info.cfr)}, ${cholLibStatut(info.statut)}${info.actif ? ", " + cidNb(info.recents) + " cas en " + cholLibRecents(p) : ""}</title></path>`;
  }).join("");
  /* foyers actifs : point sur la carte, nom et cas recents listes dessous
     (les districts de N'Djamena sont trop proches pour une etiquette) */
  const actifs = F.districts.filter(d => parTrace[d.nom] && parTrace[d.nom].actif && parTrace[d.nom].recents > 0);
  const reperes = actifs.map(d => {
    const c = cholCentroide(d); if (!c) return "";
    return `<circle class="cf-coeur" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="9"></circle>`;
  }).join("");
  const liste = actifs.length ? `<ul class="vc-foyers">${actifs.map(d => `<li><span class="vc-foyer-pt" aria-hidden="true"></span>${cidEsc(cholNomAffiche(d.nom))} : ${cholPluriel(parTrace[d.nom].recents, "cas", "cas")} en ${cholLibRecents(p)}</li>`).join("")}</ul>` : "";
  return `
    <div class="chol-carte-wrap">
      <svg class="chol-carte" viewBox="0 0 ${F.w} ${F.h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte de la zone épidémique au ${dateChol(p.fin)}">
        <g>${formes}</g><g>${reperes}</g>
      </svg>
      ${liste}
      ${cholLegendeStatut(CHOL_LEG_AUCUN)}
    </div>`;
}

/* Association entre pluviometrie et incidence (pluie_analyse.json). */
function renderAnalysePluie() {
  if (!PLUIE_A) return "";
  const A = PLUIE_A;
  const signif = A.provinces.filter(p => p.p < 0.05);
  const sensOpposes = A.provinces.length === 2 && Math.sign(A.provinces[0].rho) !== Math.sign(A.provinces[1].rho);
  const rMin = A.r_min_detectable && A.r_min_detectable["n" + A.n_semaines];
  const verdict = `<div class="pl-verdict">
    <div class="pl-verdict-t">${signif.length ? "Association significative pour " + cholListe(signif.map(p => cidNomProvince(p.nom))) : "Aucune association démontrée"}</div>
    <div class="pl-verdict-c">Sur les ${A.n_semaines} semaines où pluviométrie et cas se recouvrent, ${signif.length ? cholPluriel(signif.length, "corrélation atteint", "corrélations atteignent") : "aucune corrélation n'atteint"} le seuil de signification de 5 %.${rMin ? ` Avec ${A.n_semaines} semaines, seule une corrélation d'au moins ${cidNb(rMin, 2)} serait détectable.` : ""}${sensOpposes ? " Les coefficients des deux provinces sont de signe opposé : elles ne se regroupent pas." : ""}</div>
  </div>`;
  const provRows = A.provinces.map(p => `<tr>
      <td><strong>${cidNomProvince(p.nom)}</strong></td>
      <td class="num">${cidNbSigne(p.rho, 3)}</td>
      <td class="num">${cidNb(p.p, 3)}</td>
      <td><span class="pill ${p.p < 0.05 ? "green" : "na"}">${p.p < 0.05 ? "significatif" : "non significatif"}</span></td>
    </tr>`).join("");
  const series = A.series.map(s => {
    const maxP = Math.max(...s.pluie, 1), maxC = Math.max(...s.cas, 1);
    const cols = s.sems.map((sem, i) => `
      <div class="pl-col" title="S${sem} : ${cidNb(s.pluie[i], 1)} mm, ${cidNb(s.cas[i])} cas">
        <div class="pl-paire">
          <div class="pl-b pl-pluie" style="height:${Math.max(2, s.pluie[i] / maxP * 100).toFixed(1)}%"></div>
          <div class="pl-b pl-cas" style="height:${Math.max(2, s.cas[i] / maxC * 100).toFixed(1)}%"></div>
        </div>
        <span class="pl-sem">S${sem}</span>
      </div>`).join("");
    return `<div class="pl-serie"><div class="pl-serie-t">${cidNomProvince(s.province)}</div><div class="pl-graph">${cols}</div></div>`;
  }).join("");
  const cl = A.classement, maxMM = Math.max(1, ...cl.map(c => c.mm));
  const barres = cl.map((c, i) => `<div class="pl-rang ${c.touchee ? "pl-touchee" : ""}">
      <span class="pl-rang-n">${i + 1}</span>
      <span class="pl-rang-nom">${cidNomProvince(c.nom)}</span>
      <div class="pl-rang-barre"><div class="pl-rang-fill" style="width:${(c.mm / maxMM * 100).toFixed(0)}%"></div></div>
      <span class="pl-rang-mm">${cidNb(c.mm)}</span>
      ${c.touchee ? '<span class="pl-rang-tag">épidémie</span>' : ""}
    </div>`).join("");
  return `
    ${verdict}
    <div class="pl-cols">
      <div>
        <div class="dd-sous-titre">Corrélation entre cumul hebdomadaire de pluie et cas notifiés</div>
        <table class="tbl-s"><tr><th>Province</th><th class="num">Coefficient</th><th class="num">p</th><th>Conclusion</th></tr>${provRows}</table>
      </div>
      <div>
        <div class="dd-sous-titre">Pluie et cas, semaine par semaine (échelles propres à chaque série)</div>
        ${series}
        <div class="pl-legende"><span class="pl-lg"><span class="pl-pt pl-pluie"></span>Cumul de pluie</span><span class="pl-lg"><span class="pl-pt pl-cas"></span>Cas notifiés</span></div>
      </div>
    </div>
    <div class="dd-sous-titre vc-mt">Les provinces les plus arrosées sont-elles les plus touchées ? Cumul de pluie en millimètres${A.falsification ? `, rangs des provinces atteintes : p = ${cidNb(A.falsification.p, 3)}` : ""}</div>
    <div class="pl-classement">${barres}</div>
  `;
}

// ---- Barre de controle temporelle : jour, semaine epidemiologique, mois ----
function cholPeriodeCourante() {
  if (!CHOL_P) return null;
  const typ = state.cholTypePeriode || "semaine";
  const cles = CHOL_P.cles[typ];
  const cle = state.cholPeriode && cles.includes(state.cholPeriode) ? state.cholPeriode : cles[cles.length - 1];
  return { typ, cle, cles, bloc: CHOL_P[typ][cle], fin: cholFinPeriode(typ, cle) };
}
function setCholTypePeriode(typ) {
  state.cholTypePeriode = typ;
  state.cholPeriode = CHOL_P.cles[typ][CHOL_P.cles[typ].length - 1];
  renderMain();
}
function setCholPeriode(cle) { state.cholPeriode = cle; renderMain(); }
function setCholCarte(mode) { state.cholCarte = mode; renderMain(); }
/* Echelle de lecture : le foyer (districts atteints) ou le pays (provinces). */
function setCholEchelle(e) { state.cholEchelle = e; renderMain(); }

/* Provinces de la liste lineaire vers les identifiants de la carte nationale.
   Un nom non reconnu est signale plutot qu'ignore. */
const CHOL_PROV_ID = {
  "Hadjer Lamis": "HDL", "Hadjer-Lamis": "HDL", "N'Djamena": "NDJ", "Ndjamena": "NDJ",
  "Lac": "LAC", "Chari Baguirmi": "CBG", "Chari-Baguirmi": "CBG", "Mayo Kebbi Est": "MKE",
  "Mayo Kebbi Ouest": "MKO", "Logone Occidental": "LOO", "Logone Oriental": "LOE",
  "Moyen Chari": "MCH", "Mandoul": "MAN", "Tandjile": "TAN", "Tandjilé": "TAN",
  "Ouaddai": "OUA", "Ouaddaï": "OUA", "Sila": "SIL", "Salamat": "SAL", "Guera": "GUE",
  "Guéra": "GUE", "Batha": "BAT", "Kanem": "KAN", "Barh El Gazal": "BAR",
  "Wadi Fira": "WAD", "Borkou": "BRK", "Tibesti": "TIB", "Ennedi Est": "EES", "Ennedi Ouest": "EOU"
};
/* Etat de chaque province a la fin de la periode, agrege depuis ses districts.
   Le statut retenu est le plus eleve de ses districts. */
function cholProvinces(p) {
  const out = {}, inconnues = [];
  cholEtatDistricts(p).forEach(d => {
    const id = CHOL_PROV_ID[d.prov];
    if (!id) { const n = d.prov || d.nom; if (inconnues.indexOf(n) < 0) inconnues.push(n); return; }
    const o = out[id] || (out[id] = { id, nom: cidNomProvince(d.prov), cas: 0, deces: 0, districts: [], recents: 0, statut: "eteint" });
    o.cas += d.cas; o.deces += d.deces; o.recents += d.recents;
    o.districts.push(d);
    if (CHOL_STATUT[d.statut].rang > CHOL_STATUT[o.statut].rang) o.statut = d.statut;
  });
  Object.values(out).forEach(o => { o.cfr = cholLetalite(o.deces, o.cas); });
  return { par: out, inconnues };
}

/* Adjacence des provinces, calculee une fois depuis les traces : deux
   provinces sont voisines si leurs contours partagent au moins trois sommets. */
let CHOL_ADJ = null;
function cholAdjacence() {
  if (CHOL_ADJ) return CHOL_ADJ;
  const TOL = 1.2, cle = {}, som = {};
  PROVINCES.forEach(p => {
    const g = PROVINCE_PATHS[p.id]; if (!g) return;
    const pts = [], re = /([\d.]+),([\d.]+)/g; let m;
    while ((m = re.exec(g.d))) pts.push([Math.round(m[1] / TOL), Math.round(m[2] / TOL)]);
    som[p.id] = pts;
  });
  Object.keys(som).forEach(id => { cle[id] = new Set(som[id].map(q => q[0] + ":" + q[1])); });
  const adj = {}; Object.keys(som).forEach(id => { adj[id] = []; });
  const ids = Object.keys(som);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i], b = ids[j]; let n = 0;
    for (const q of som[b]) {
      let ok = false;
      for (let dx = -1; dx <= 1 && !ok; dx++) for (let dy = -1; dy <= 1 && !ok; dy++)
        if (cle[a].has((q[0] + dx) + ":" + (q[1] + dy))) ok = true;
      if (ok && ++n >= 3) break;
    }
    if (n >= 3) { adj[a].push(b); adj[b].push(a); }
  }
  return (CHOL_ADJ = adj);
}

/* Carte nationale : provinces colorees par le statut de leur foyer. Une
   province sans notification reste grise (aucun cas n'est pas un foyer
   eteint) ; une province limitrophe d'un foyer est cernee en pointille. */
function cholCarteNationale(p) {
  p = p || cholPeriodeCourante();
  const A = cholProvinces(p), par = A.par;
  const adj = cholAdjacence();
  const POP = (CHOL_P.sitrep && CHOL_P.sitrep.populations) || {};
  const touch = Object.values(par).filter(o => PROVINCE_PATHS[o.id])
    .sort((a, b) => PROVINCE_PATHS[a.id].cy - PROVINCE_PATHS[b.id].cy);
  const actifs = touch.filter(o => o.statut !== "eteint");
  const totCas = touch.reduce((a, o) => a + o.cas, 0);
  const totDec = touch.reduce((a, o) => a + o.deces, 0);
  const totRec = touch.reduce((a, o) => a + o.recents, 0);
  const nDist = touch.reduce((a, o) => a + o.districts.length, 0);
  const nDistActifs = touch.reduce((a, o) => a + o.districts.filter(d => d.actif).length, 0);
  const popConnue = touch.reduce((a, o) => a + o.districts.reduce((b, d) => b + (POP[d.nom] || 0), 0), 0);
  const nPop = touch.reduce((a, o) => a + o.districts.filter(d => POP[d.nom]).length, 0);
  const idsTouch = touch.map(o => o.id), vigil = [];
  touch.forEach(o => (adj[o.id] || []).forEach(v => { if (idsTouch.indexOf(v) < 0 && vigil.indexOf(v) < 0) vigil.push(v); }));

  const paths = PROVINCES.map(pv => {
    const geo = PROVINCE_PATHS[pv.id]; if (!geo) return "";
    const o = par[pv.id];
    if (!o) {
      const v = vigil.indexOf(pv.id) >= 0;
      return `<path d="${geo.d}" fill="${v ? PAL.ndPale : PAL.surface2}" stroke="${v ? PAL.attention : PAL.surface}" stroke-width="${v ? 1.6 : 1}"${v ? ' stroke-dasharray="5 3"' : ""}><title>${pv.name} : aucun cas notifié${v ? ", limitrophe d'une province touchée" : ""}</title></path>`;
    }
    return `<path d="${geo.d}" fill="${CHOL_STATUT[o.statut].c}" stroke="${PAL.surface}" stroke-width="1.4"><title>${pv.name} : ${cidNb(o.cas)} cas, ${cidNb(o.deces)} décès, létalité ${cidPctTexte(o.cfr)}, ${cholLibStatut(o.statut)}</title></path>`;
  }).join("");
  const cmax = Math.max(1, ...touch.map(o => o.cas));
  const yBase = touch.length ? touch.reduce((a, o) => a + PROVINCE_PATHS[o.id].cy, 0) / touch.length : 0;
  const marq = touch.map((o, i) => {
    const geo = PROVINCE_PATHS[o.id];
    const pv = PROVINCES.find(x => x.id === o.id) || { short: o.nom };
    const c = CHOL_STATUT[o.statut].c, r = 10 + 14 * Math.sqrt(o.cas / cmax);
    const lx = 440, ly = yBase + (i - (touch.length - 1) / 2) * 76;
    return `<g pointer-events="none">
      <line x1="${geo.cx}" y1="${geo.cy}" x2="${lx - 8}" y2="${ly}" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3"/>
      <circle cx="${geo.cx}" cy="${geo.cy}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".26" stroke="${c}" stroke-width="2.6"/>
      <circle cx="${geo.cx}" cy="${geo.cy}" r="3.6" fill="${c}" stroke="${PAL.surface}" stroke-width="1.3"/>
      <text x="${lx}" y="${ly - 8}" font-size="22" font-weight="700" fill="${PAL.encre}">${pv.short}</text>
      <text x="${lx}" y="${ly + 16}" font-size="20" font-weight="700" fill="${PAL.encre}">${cidNb(o.cas)} cas · ${cidNb(o.deces)} décès</text>
      <text x="${lx}" y="${ly + 38}" font-size="19" fill="${PAL.discret}">${cholLibStatut(o.statut)}</text>
    </g>`;
  }).join("");

  const barre = (v, tot, st) => `<span class="vc-st-bg-${st}" style="width:${tot ? (v / tot * 100).toFixed(1) : 0}%"></span>`;
  const poids = touch.slice().sort((a, b) => b.cas - a.cas).map(o => `<tr>
      <td class="l">${cholPastille(o.statut)}<strong>${o.nom}</strong></td>
      <td class="cn-b"><div class="cn-bar">${barre(o.cas, totCas, o.statut)}</div><span>${cidNb(o.cas)}</span></td>
      <td class="cn-b"><div class="cn-bar">${barre(o.deces, totDec, o.statut)}</div><span>${cidNb(o.deces)}</span></td>
      <td class="num"><span class="pill ${ragChol(o.cfr)}">${cidPct(o.cfr)}</span></td>
      <td class="num">${cidNb(o.recents)}</td></tr>`).join("");

  /* Courbe hebdomadaire par province jusqu'a la periode affichee, depuis la
     serie de notification du rapport de situation. */
  const semFin = cholSemaineISO(p.fin);
  const semCles = CHOL_P.cles.semaine.filter(c => c <= semFin);
  const serie = semCles.map(c => {
    const o = {}; (CHOL_P.semaine[c].periode.provinces || []).forEach(x => { const id = CHOL_PROV_ID[x.nom]; if (id) o[id] = (o[id] || 0) + x.cas; });
    return o;
  });
  const ordreProv = touch.map(o => o.id);
  const totSem = serie.map(o => ordreProv.reduce((a, id) => a + (o[id] || 0), 0));
  const picVal = Math.max(1, ...totSem), kPic = totSem.indexOf(Math.max(...totSem));
  const ech = cidGraduations(0, picVal, 3), pmax = ech.max;
  const CW = 420, CH = 130, CPL = 34, CPB = 20;
  const bw = (CW - CPL - 4) / Math.max(1, semCles.length);
  let cg = "";
  ech.ticks.forEach(t => { const yy = 4 + (CH - CPB - 4) * (1 - t / pmax);
    cg += `<line x1="${CPL}" y1="${yy.toFixed(1)}" x2="${CW - 4}" y2="${yy.toFixed(1)}" stroke="${PAL.traitLeger}" stroke-width=".8"/>
      <text x="${CPL - 4}" y="${(yy + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${PAL.discret}">${cidNb(t)}</text>`; });
  semCles.forEach((c, k) => {
    const sm = parseInt(c.split("-S")[1], 10);
    let y0 = CH - CPB;
    ordreProv.forEach(id => {
      const v = serie[k][id] || 0; if (!v) return;
      const h = (CH - CPB - 4) * v / pmax; y0 -= h;
      cg += `<rect x="${(CPL + k * bw + bw * .16).toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${CHOL_STATUT[par[id].statut].c}"><title>S${sm} · ${par[id].nom} : ${cidNb(v)} cas</title></rect>`;
    });
    if (k % 2 === 0 || k === semCles.length - 1)
      cg += `<text x="${(CPL + k * bw + bw * .5).toFixed(1)}" y="${CH - 5}" text-anchor="middle" font-size="11" fill="${PAL.discret}">S${sm}</text>`;
  });
  const sPic = semCles[kPic] ? parseInt(semCles[kPic].split("-S")[1], 10) : null;

  const kpis = [["Cas cumulés", cidNb(totCas), cholPluriel(touch.length, "province", "provinces") + " sur " + PROVINCES.length],
    ["Décès cumulés", cidNb(totDec), "létalité " + cidPctTexte(cholLetalite(totDec, totCas))],
    ["Districts touchés", cidNb(nDist), nDistActifs ? cholPluriel(nDistActifs, "actif", "actifs") : "aucun actif"],
    ["Cas " + cholLibRecents(p), cidNb(totRec), totRec ? "transmission en cours" : "aucun cas récent"],
    ["Population connue des districts touchés", nPop ? cidNb(popConnue) : "ND", nPop ? `${nPop} district${nPop > 1 ? "s" : ""} sur ${nDist}` : "populations non transmises"]];
  return `<div class="chol-nat-cadre">
    <div class="cn-tete">
      <div class="cn-titre">Choléra : situation nationale<span>au ${dateChol(p.fin)}</span></div>
      <div class="cn-kpis">${kpis.map(([l, v, d]) => `<div class="cn-k"><div class="cn-k-l">${l}</div><div class="cn-k-v">${v}</div><div class="cn-k-d">${d}</div></div>`).join("")}</div>
    </div>
    <div class="cn-corps">
      <div class="cn-carte">
        <svg viewBox="0 0 700 946.5" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte nationale des provinces touchées">${paths}${marq}</svg>
      </div>
      <div class="cn-droite">
        <div class="cn-bloc">
          <div class="cn-bloc-t">Poids de chaque province dans l'épisode</div>
          <table class="cn-tbl"><thead><tr><th>Province</th><th>Cas</th><th>Décès</th><th>Létalité</th><th>${cholLibRecents(p)}</th></tr></thead>
          <tbody>${poids}</tbody></table>
        </div>
        <div class="cn-bloc">
          <div class="cn-bloc-t">Courbe épidémique par province${semCles.length ? `<span class="cn-bloc-s">semaines ${parseInt(semCles[0].split("-S")[1], 10)} à ${parseInt(semFin.split("-S")[1], 10)}${sPic ? `, pic de ${cidNb(picVal)} cas en S${sPic}` : ""}</span>` : ""}</div>
          <svg viewBox="0 0 ${CW} ${CH}" class="vc-svg-plein" role="img" aria-label="Cas hebdomadaires par province">${cg}</svg>
        </div>
      </div>
    </div>
    <div class="cn-pied">
      ${cholLegendeStatut(CHOL_LEG_AUCUN + '<span class="chol-st-lib"><span class="chol-st-pastille vc-st-limitrophe" aria-hidden="true"></span>Limitrophe d\'une province touchée</span>')}
      <span class="cn-src">Liste linéaire de surveillance du COUSP, données au ${dateChol(CHOL_P.meta.fin)}${A.inconnues.length ? " · à signaler : " + A.inconnues.join(", ") + " non rattaché à une province" : ""}</span>
    </div>
    ${cholNotePreuve(p)}
  </div>`;
}
