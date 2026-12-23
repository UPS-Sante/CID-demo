"use strict";
/* ==============================================================
   VIEWS
============================================================== */
const VIEWS = {};

// =================================================================
// APERÇU MINISTÉRIEL · Tableau de bord 10 KPI clés
// =================================================================

// Mini sparkline for executive KPI
function miniSpark(data, color = "#1F3864") {
  data = (data || []).filter(v => Number.isFinite(v));
  if (data.length < 2) return '';
  const w = 140, h = 32;
  const max = Math.max(...data) * 1.08;
  const min = Math.min(...data) * 0.92;
  const range = max - min || 1;
  const xStep = w / (data.length - 1);
  const points = data.map((v, i) => {
    const x = i * xStep;
    const y = h - ((v - min) / range) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePts = points.join(" ");
  const areaPts = points.join(" ") + ` ${w},${h} 0,${h}`;
  const lastX = (data.length - 1) * xStep;
  const lastY = h - ((data[data.length - 1] - min) / range) * h;
  return `
    <svg class="mini-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polygon points="${areaPts}" fill="${color}" opacity="0.08"/>
      <polyline class="spark-line" points="${linePts}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline class="spark-runner" points="${linePts}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="spark-dot" cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="2.8" fill="${color}" stroke="white" stroke-width="1.2"/>
    </svg>
  `;
}

// Executive KPI card
function kpiExec(opts) {
  let { n, label, category, value, unit, target, trend, trendDir, rag, source, sparkData, sparkColor, action } = opts;
  if (value == null || String(value).includes("NaN")) { value = "ND"; trend = "—"; trendDir = "flat"; rag = "na"; }
  return `
    <div class="kpi-exec rag-${rag}">
      <div class="kpe-head">
        <div class="kpe-num">${n}</div>
        <div class="kpe-title">
          <div class="kpe-label">${label}</div>
          <div class="kpe-cat">${category}</div>
        </div>
        <span class="pill ${rag} kpe-status">${ragLabel(rag)}</span>
      </div>
      <div class="kpe-body">
        <div class="kpe-value-block">
          <div class="kpe-value">
            <span class="kpe-num-big">${value}</span>
            <span class="kpe-unit">${unit}</span>
          </div>
          <div class="kpe-meta">
            <span class="kpe-target">${t("target")} : <strong>${/[%a-zA-Zé\u2264\u2265\/]/.test(String(target)) ? target : target + (unit || "")}</strong></span>
            <span class="kpe-trend ${trendDir}">${trend} <span class="kpe-trend-lbl">${t("trend_vs")}</span></span>
          </div>
        </div>
        <div class="kpe-spark-block">
          ${miniSpark(sparkData || [], sparkColor || "#1F3864")}
          <div class="kpe-spark-lbl">${t("twelve_months")}</div>
        </div>
      </div>
      ${action ? `<div class="kpe-action"><span>${action}</span></div>` : ''}
      <div class="kpe-source">${t("source")} : ${source}</div>
    </div>
  `;
}

VIEWS["sao-league"] = () => {
  const tab = state.saoTab || "im";
  const pastille = (sc) => `<span class="pill ${saoRagDeScore(sc)} sao-sc">${sc == null ? "ND" : sc}</span>`;
  const nomPropre = (s) => { const p = PROVINCES.find(x => x.id === s); return p ? p.name : pevNomAffiche(s); };
  const idProv = (s) => PROVINCES.some(x => x.id === s) ? s : pevIdProvince(s);
  const pct = (v) => fmt(v) + "\u00a0%";

  // ---- Rendu générique d'un classement (immunisation ou santé publique) ----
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
      const pda = !ref && typeof PDA_PROVINCES !== "undefined" && PDA_PROVINCES.includes(idProv(l.nom));
      const cellules = colonnes.map(c => {
        const d = l.details.find(x => x.def.code === c.code);
        const an = d && d.anomalie;
        if (an && !ref) nbAVerifier++;
        return `<td class="num"${an ? ` title="${an.motif}"` : ""}>${pastille(d ? d.score : null)}<span class="sao-val">${d && d.val != null ? fmt(d.val) + (an ? "\u00a0†" : "") : ""}</span></td>`;
      }).join("");
      const exAequo = !ref && l.rang != null && nbParRang[l.rang] > 1;
      return `<tr${ref ? ' class="sao-ref"' : ""}>
        <td class="sao-rang"${exAequo ? ' title="Ex æquo"' : ""}>${ref || l.rang == null ? "—" : l.rang + (exAequo ? "\u00a0=" : "")}</td>
        <td>${ref ? "<em>" + nomPropre(l.nom) + " · référence nationale</em>" : (pda ? "* " : "") + nomPropre(l.nom)}</td>
        ${cellules}
        <td class="num sao-total">${l.N ? l.total + " / " + (l.N * 3) : "—"}</td>
        <td class="num"><strong>${l.ipi == null ? "ND" : pct(l.ipi)}</strong></td>
        <td><span class="pill ${tier}">${saoTierLabel(tier)}</span></td>
      </tr>`;
    };
    const corps = rangs.map(l => ligne(l, false)).join("") + (reference ? ligne(reference, true) : "");
    if (nbAVerifier) note = (note ? note + " " : "") + `Source : contrôle de vraisemblance du CID, ${nbAVerifier} valeurs marquées † à vérifier (couverture au-dessus de 100\u00a0%, zéro-dose non mesurable, abandon négatif).`;
    const nbClasses = rangs.filter(l => l.ipi != null).length;
    return card(sousTitre.titre, `${nbClasses} provinces classées · ${sousTitre.sous}`,
      `<div class="sao-defile"><table class="tbl-s sao-table">
        <tr><th class="sao-rang">Rang</th><th>Province</th>${enTete}<th class="num">Score</th><th class="num">IPI</th><th>Performance</th></tr>
        ${corps}
      </table></div>`, note);
  };

  // ---- Section IMMUNISATION (données PEV réelles) ----
  const imCols = imIndicateurs().map(d => ({ code: d.code, nom: d.nom, sous: d.sous }));
  const contenuIm = pevDispo()
    ? rendreClassement(imClassement("province"), imCols,
        { titre: "Classement immunisation", sous: PEV.meta.periode },
        `Source : RIM PEV, DLMVSE. Un astérisque signale une province PDA, le signe = un rang ex æquo.`,
        pevLigneNationale() ? imEvalue(pevLigneNationale()) : null)
    : card("Classement immunisation", "Données PEV en attente", `<div class="sao-vide"><div class="sao-vide-txt">Les données de couverture vaccinale ne sont pas encore chargées.</div></div>`, "");

  // ---- Section SANTÉ PUBLIQUE (tous programmes, moteur multi-sources) ----
  const spCols = SAO.indicateurs.map(d => ({ code: d.code, nom: d.id + " · " + saoT(d.libelle_fr, d.libelle_en, d.libelle_ar), sous: d.source }));
  const spLignes = saoClassement().map(l => ({
    nom: l.provId, ipi: l.ipi, total: l.total, N: l.N,
    details: l.details.map(d => ({ def: { code: d.def.code }, val: d.val, score: d.score }))
  }));
  const contenuSp = rendreClassement(spLignes, spCols,
    { titre: "Classement santé publique", sous: "Tous programmes · " + periodLabel() },
    `Vue transversale intégrant vaccination, logistique et surveillance. ${SAO.en_attente.length ? "D'autres programmes rejoindront le panier à mesure que leurs sources seront branchées." : ""}`);

  // ---- Méthodologie ----
  const methIm = imIndicateurs().map(d => {
    const regle = d.sens === "croissant" ? `3 si ≥ ${d.seuils.vert} · 2 si ≥ ${d.seuils.jaune} · 1 sinon` : `3 si ≤ ${d.seuils.vert} · 2 si ≤ ${d.seuils.jaune} · 1 sinon`;
    return `<tr><td><strong>${d.nom}</strong></td><td>${d.sous}</td><td>${regle}</td></tr>`;
  }).join("");
  const methSp = SAO.indicateurs.map(d => {
    const regle = d.sens === "decroissant" ? `3 si ≤ ${d.seuils.vert} · 2 si ≤ ${d.seuils.jaune} · 1 sinon` : `3 si ≥ ${d.seuils.vert} · 2 si ≥ ${d.seuils.jaune} · 1 sinon`;
    return `<tr><td><strong>${d.id}</strong></td><td>${saoT(d.libelle_fr, d.libelle_en, d.libelle_ar)} · ${d.source}</td><td>${regle}</td></tr>`;
  }).join("");
  const methodo = card("Méthodologie", "Inspirée de l'Immunization League Table · OMS AFRO",
    `<div class="sao-methodo-note">
      <p><strong>Immunisation.</strong> Classement fondé sur quatre indicateurs vaccinaux issus du RIM, chacun noté de 1 à 3.</p>
      <table class="tbl-s"><tr><th>Indicateur</th><th>Définition</th><th>Règle de score</th></tr>${methIm}</table>
      <p style="margin-top:14px;"><strong>Santé publique.</strong> Panier transversal à tous les programmes, même barème.</p>
      <table class="tbl-s"><tr><th>Indicateur</th><th>Source</th><th>Règle de score</th></tr>${methSp}</table>
      <p style="margin-top:14px;">Indice IPI = somme des scores rapportée au maximum atteignable sur les indicateurs notés. Un indicateur absent ou non mesurable n'est pas noté : abandon négatif, zéro-dose quand Penta1 dépasse 100\u00a0%. Une couverture supérieure à 100\u00a0% reste notée et porte le signe †. Les seuils de Penta3 et de l'abandon sont ceux du bouton Seuils. La ligne nationale sert de référence et n'est pas classée. À indice égal, l'abandon le plus faible passe devant ; à abandon égal, les provinces partagent le même rang. Paliers :
        <span class="pill green">${saoTierLabel("green")} ≥ ${SAO.paliers.eleve}%</span>
        <span class="pill yellow">${saoTierLabel("yellow")} ${SAO.paliers.modere}–${SAO.paliers.eleve - 1}%</span>
        <span class="pill red">${saoTierLabel("red")} &lt; ${SAO.paliers.modere}%</span>
      </p>
    </div>`, "");

  const contenu = tab === "im" ? contenuIm : tab === "sp" ? contenuSp : methodo;
  const ongletMeta = { im: pevDispo() ? pevProvinces().length + " provinces" : "PEV", sp: SAO.indicateurs.length + " indicateurs", meth: "Barème" };

  return {
    crumbs: ["Sao Health Challenge", tab === "im" ? "Immunisation" : tab === "sp" ? "Santé publique" : "Méthodologie"],
    html: `
      <div class="ph ph-exec">
        <div class="ph-tag">Classement de performance</div>
        <div class="ph-title">Sao Health Challenge</div>
        <div class="ph-sub">Classement des provinces sur le modèle de l'Immunization League Table de l'OMS, en deux volets : la performance vaccinale, puis la santé publique tous programmes.</div>
      </div>
      <div class="exec-tabs sao-tabs">
        <button class="exec-tab ${tab === 'im' ? 'on' : ''}" onclick="setSaoTab('im')">
          <div class="et-text"><div class="et-label">Immunisation</div><div class="et-meta">${ongletMeta.im}</div></div>
        </button>
        <button class="exec-tab ${tab === 'sp' ? 'on' : ''}" onclick="setSaoTab('sp')">
          <div class="et-text"><div class="et-label">Santé publique</div><div class="et-meta">Tous programmes</div></div>
        </button>
        <button class="exec-tab ${tab === 'meth' ? 'on' : ''}" onclick="setSaoTab('meth')">
          <div class="et-text"><div class="et-label">Méthodologie</div><div class="et-meta">${ongletMeta.meth}</div></div>
        </button>
      </div>
      <div class="content">${contenu}</div>
    `
  };
};

// ---- Etat generique : vue en attente de source ----
/* Pages de repli proposees quand une source manque : la plus proche du
   domaine attendu, pour que la visite ne s'arrete pas sur une impasse. */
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
        <div class="attente-ic">◷</div>
        <div class="attente-corps">
          <div class="attente-titre">Cette vue attend sa source de données</div>
          <div class="attente-txt">Le relevé mensuel du PEV ne couvre pas ce domaine. Les indicateurs seront alimentés dès le branchement de ${source}.</div>
          ${repli.length ? `<div class="attente-repli">En attendant, l'information la plus proche se trouve ici :
            ${repli.map(r => `<button class="cid-rail-sb" onclick="selectSub('vacc','${r[0]}')">${r[1]} →</button>`).join("")}</div>` : ""}
        </div>
      </div></div>`
  };
}
VIEWS["vacc-intrants"] = () => {
  const crumbs=["Vaccination · PEV","Vaccins & intrants"];
  const et=`<div class="ph"><div class="ph-tag">Programme Élargi de Vaccination · DLMVSE</div><div class="ph-title">Vaccins & intrants</div>`;
  if(!PEVM) return {crumbs,html:et+`<div class="ph-sub">Données en cours de chargement.</div></div>`};
  const per = state.periodMode==="quarter" ? `${state.periodYear}-${String(state.periodQuarter*3).padStart(2,"0")}` : `${state.periodYear}-${String(state.periodMonth).padStart(2,"0")}`;
  const mf=(p)=>{const[a,mo]=p.split("-").map(Number);return MOIS_NOMS[mo-1]+" "+a;};
  if(per<PEVM.meta.mois_min||per>PEVM.meta.mois_max){
    return {crumbs,html:et+`<div class="ph-sub">Aucun relevé pour ${periodLabel()}. Série disponible de ${mf(PEVM.meta.mois_min)} à ${mf(PEVM.meta.mois_max)}.</div></div>
      <div class="content">${card("Période hors couverture des données",periodLabel()+" · relevé non disponible",
      `<div style="padding:4px 2px;line-height:1.7;color:var(--body);">Les doses administrées et stocks proviennent du relevé mensuel de supervision PEV (dépôt Drive). Aucune valeur n'est reconduite hors période couverte.</div>`,
      "Source : "+PEVM.meta.source)}</div>`};
  }
  const prev=(()=>{const[a,mo]=per.split("-").map(Number);return mo>1?`${a}-${String(mo-1).padStart(2,"0")}`:`${a-1}-12`;})();
  const kv=(t,k)=>{const v=PEVM.vaccines[k][per],w=PEVM.vaccines[k][prev];
    const d=(v!=null&&w!=null)?Math.round((v-w)/w*1000)/10:null;
    return kpi(t,v==null?null:v.toLocaleString("fr-FR"),"", "Enfants vaccinés · "+periodLabel(), d==null?"":(d>0?"+":"")+d+"% vs mois préc.", d==null?"flat":d>1?"up":d<-1?"down":"flat", v==null?"na":"green");};
  const rows=Object.keys(PEVM.stock_fin).map(k=>{const v=PEVM.stock_fin[k][per],w=PEVM.stock_fin[k][prev];
    const evo=(v!=null&&w!=null)?Math.round((v-w)/w*1000)/10:null;
    return `<tr><td class="l">${k}</td><td class="num">${v==null?"ND":v.toLocaleString("fr-FR")}</td><td class="num">${w==null?"ND":w.toLocaleString("fr-FR")}</td><td class="num">${evo==null?"—":(evo>0?"+":"")+evo+"%"}</td></tr>`;}).join("");
  return {crumbs,html:et+`<div class="ph-sub">Relevé mensuel national · ${periodLabel()} · série non cumulée, ${mf(PEVM.meta.mois_min)} à ${mf(PEVM.meta.mois_max)}.</div></div>
    <div class="content">
      <div class="kpi-grid">${kv("Pentavalent","Penta")}${kv("BCG","BCG")}${kv("MenA","MenA")}${kv("Td","TD")}</div>
      ${(PEVM.provinces ? card("Détail provincial · enfants vaccinés Pentavalent · "+periodLabel(),"Vingt-trois provinces rapportantes",
        `<table class="dt"><thead><tr><th>Province</th><th style="text-align:right">Penta</th><th style="text-align:right">BCG</th><th style="text-align:right">Stock Penta fin de mois</th></tr></thead><tbody>`+
        Object.keys(PEVM.provinces).sort((a,b)=>(PEVM.provinces[b].vac_Penta?.[per]||0)-(PEVM.provinces[a].vac_Penta?.[per]||0)).map(c=>{
          const p=PEVM.provinces[c], nm=(PROVINCES.find(x=>x.id===c)||{}).name||c;
          const f=(o)=>{const v=o?.[per];return v==null?"ND":v.toLocaleString("fr-FR");};
          return `<tr><td class="l">${nm}</td><td class="num">${f(p.vac_Penta)}</td><td class="num">${f(p.vac_BCG)}</td><td class="num">${f(p.st_Penta)}</td></tr>`;}).join("")+`</tbody></table>`,
        "Source : "+PEVM.meta.source) : "")}
      ${card("Stocks de fin de mois par vaccin · "+periodLabel(),"Comparaison au mois précédent",
        `<table class="dt"><thead><tr><th>Vaccin</th><th style="text-align:right">${periodLabel()}</th><th style="text-align:right">Mois préc.</th><th style="text-align:right">Évolution</th></tr></thead><tbody>${rows}</tbody></table>`,
        `Source : ${(PEVM.meta.source)}`)}
    </div>`};
};

/* L'inventaire national des equipements de la chaine du froid est en place
   et instruit dans la section Infrastructures, ou le parc froid se lit avec
   le parc bati. Cette page renvoie a cette lecture plutot que d'en tenir
   une seconde, qui divergerait a la premiere mise a jour. */
VIEWS["vacc-cold"] = function () {
  const crumbs = ["Programme Élargi de Vaccination", "Chaîne du froid"];
  const et = '<div class="ph"><div class="ph-tag">Chaîne du froid · DLMVSE</div>'
    + '<div class="ph-title">Fonctionnalité de la chaîne du froid</div>';
  if (!CCE) return { crumbs: crumbs, html: et + '<div class="ph-sub">Inventaire en cours de chargement.</div></div>' };
  const M = CCE.meta, N = CCE.national;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const pire = CCE.provinces.slice().sort((a, b) => b.part_hs - a.part_hs).slice(0, 5);
  return { crumbs: crumbs, html: et
    + '<div class="ph-sub">' + nb(M.n_equipements) + ' appareils recensés dans ' + nb(M.n_fosa)
    + ' formations sanitaires. ' + d1(N.part_fonct) + ' % marchent sans réserve, ' + d1(N.part_hs)
    + ' % sont à l\'arrêt pour panne.</div></div>'
    + '<div class="content">'
    + '<div class="kpi-grid">'
    + kpi("Appareils recensés", nb(M.n_equipements), "", nb(M.n_districts) + " districts couverts", "—", "flat", "", true)
    + kpi("En bon état de marche", d1(N.part_fonct), " %", nb(N.mb) + " appareils", "—", "flat", "green", true)
    + kpi("Hors service", d1(N.part_hs), " %", nb(N.ar) + " appareils à l'arrêt pour panne", "—", "flat", N.part_hs > 5 ? "orange" : "green", true)
    + kpi("Capacité positive", nb(N.cap5), " L", "Volume installé à +5 °C", "—", "flat", "", true)
    + '</div>'
    + card("Les cinq provinces où la panne est la plus fréquente",
        "Part des appareils à l'arrêt, sur l'ensemble des appareils recensés dans la province",
        '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr><th>Province</th><th>Appareils</th>'
        + '<th>À l\'arrêt</th><th>Part</th><th>Formations dotées</th><th>Couverture du parc</th></tr></thead><tbody>'
        + pire.map(function (p) { return '<tr><td style="text-align:left">' + cidProvNom(p.id) + '</td>'
            + '<td>' + nb(p.n) + '</td><td>' + nb(p.ar) + '</td><td>' + d1(p.part_hs) + ' %</td>'
            + '<td>' + nb(p.fosa) + '</td><td>' + d1(p.couv_parc) + ' %</td></tr>'; }).join("")
        + '</tbody></table></div>',
        "Source : " + M.source + " · " + M.version + ".")
    + aiBox("Où se lit le parc froid",
        "L'inventaire est instruit dans la section Infrastructures sanitaires, sous Chaîne du froid : le parc froid "
        + "y est un équipement et se lit avec le parc bâti. Deux pages y répondent, l'état du parc et son "
        + "renouvellement. Cette page en donne l'essentiel du point de vue du programme, sans en tenir une seconde "
        + "lecture qui divergerait à la première mise à jour.",
        "Renvoi de lecture")
    + '</div>' };
};
VIEWS["vacc-coord"] = () => vueEnAttente("Coordination", "Coordination", "<strong>les instances de coordination du PEV</strong>", "Réunions de coordination, financement et engagements des partenaires.");

// ---- Vue VACCIN ANTIPALUDIQUE (donnees RIM reelles) ----
VIEWS["vacc-palu"] = () => {
  if (!pevDispo() || !PEV.palu || !PEV.palu.length) {
    return vueEnAttente("Vaccin antipaludique", "Vaccin antipaludique", "<strong>le relevé du vaccin antipaludique</strong>", "Couverture des quatre doses dans les districts éligibles.");
  }
  const palu = PEV.palu;
  const moy = (k) => { const v = palu.map(p => p[k]).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; };
  const p1 = moy("palu1"), p2 = moy("palu2"), p3 = moy("palu3"), p4 = moy("palu4");
  const chute = (p1 != null && p4 != null) ? Math.round((p1 - p4) * 10) / 10 : null;
  const provs = [...new Set(palu.map(p => p.province))];
  const nomPr = (s) => s.charAt(0) + s.slice(1).toLowerCase();
  const rag90 = (v) => v == null ? "na" : v >= 90 ? "green" : v >= 70 ? "yellow" : v >= 50 ? "orange" : "red";

  const lignes = palu.slice().sort((a, b) => (a.palu4 == null ? -1 : a.palu4) - (b.palu4 == null ? -1 : b.palu4)).map(d => {
    const cell = (v) => `<td class="num">${v == null ? "ND" : `<span class="pill ${rag90(v)}">${v}%</span>`}</td>`;
    return `<tr><td>${nomPr(d.nom)}</td><td>${nomPr(d.province)}</td>${cell(d.palu1)}${cell(d.palu2)}${cell(d.palu3)}${cell(d.palu4)}</tr>`;
  }).join("");

  return {
    crumbs: ["Vaccination · PEV", "Vaccin antipaludique"],
    html: `
      <div class="ph">
        <div class="ph-tag">Vaccin antipaludique · R21 / RTS,S</div>
        <div class="ph-title">Vaccin antipaludique · montée en charge</div>
        <div class="ph-sub">Déployé dans ${palu.length} districts éligibles répartis sur ${provs.length} provinces à forte transmission. Schéma à quatre doses. ${PEV.meta.periode}.</div>
      </div>
      <div class="content">
        <div class="kpi-grid">
          ${kpi("1re dose", p1, "%", "Entrée dans le schéma", "", "flat", rag90(p1))}
          ${kpi("2e dose", p2, "%", "", "", "flat", rag90(p2))}
          ${kpi("3e dose", p3, "%", "", "", "flat", rag90(p3))}
          ${kpi("4e dose", p4, "%", "Schéma complet", "", "flat", rag90(p4))}
        </div>
        <div class="grid-2">
          ${card("Complétude du schéma", "De la première à la quatrième dose",
            `<div class="palu-funnel">
              ${[["1re", p1], ["2e", p2], ["3e", p3], ["4e", p4]].map(([lib, v]) => `
                <div class="palu-etage">
                  <span class="palu-lib">${lib} dose</span>
                  <div class="palu-barre"><div class="palu-fill rag-${rag90(v)}-bg" style="width:${v == null ? 0 : Math.min(100, v)}%"></div></div>
                  <span class="palu-val">${v == null ? "ND" : v + "%"}</span>
                </div>`).join("")}
            </div>
            `,
            "Source : RIM PEV, feuille vaccin antipaludique.")}
          ${card("Couverture par district", palu.length + " districts éligibles, triés par schéma complet",
            `<div class="sao-defile"><table class="tbl-s"><tr><th>District</th><th>Province</th><th class="num">Dose 1</th><th class="num">Dose 2</th><th class="num">Dose 3</th><th class="num">Dose 4</th></tr>${lignes}</table></div>`,
            "")}
        </div>
      </div>
    `
  };
};

/* Chiffres cles de l'episode, dans l'ordre de lecture retenu pour toute la
   section cholera : cas cumules, deces cumules, letalite globale, deces
   communautaires. Les vues de surveillance, de rapport de situation et
   d'analyse approfondie ouvrent sur la meme sequence. */
function cholCumulRef() {
  if (CHOL_P) {
    const der = CHOL_P.cles.semaine[CHOL_P.cles.semaine.length - 1];
    return CHOL_P.semaine[der].cumul;
  }
  if (CHOL_A) return { cas: CHOL_A.meta.n, deces: CHOL_A.meta.deces, letalite: CHOL_A.meta.cfr };
  return null;
}
function cholChiffresCles(sousTitre) {
  const C = cholCumulRef(); if (!C) return "";
  const nb = (x) => x == null ? "ND" : String(x).replace(".", ",");
  const r = ragChol(C.letalite);
  const dcCom = C.deces_communautaires == null ? null : C.deces_communautaires;
  const txCom = (dcCom == null || !C.deces) ? null : Math.round(dcCom / C.deces * 1000) / 10;
  return `<div class="kpi-grid">
    ${kpi("Cas cumulés", C.cas, "", sousTitre || "Depuis le début de l'épisode", "—", "flat", "", true)}
    ${kpi("Décès cumulés", C.deces, "", sousTitre || "Depuis le début de l'épisode", "—", "flat", "", true)}
    ${kpi("Létalité globale", C.letalite == null ? null : nb(C.letalite), "%", "Cible : < 1 %", ragLabel(r), "flat", r, true)}
    ${kpi("Décès communautaires", dcCom, "", "Décès survenus hors structure de santé",
          txCom == null ? "—" : nb(txCom) + " % des décès", "flat", txCom == null ? "na" : (txCom >= 50 ? "red" : txCom >= 25 ? "orange" : "yellow"), true)}
  </div>`;
}

VIEWS["cousp-surv"] = () => {
  if (!cholDispo()) return { crumbs: ["Surveillance · COUSP", "Riposte au choléra"], html: `<div class="ph"><div class="ph-title">Choléra</div><div class="ph-sub">Données en cours de chargement.</div></div>` };
  const g = CHOLERA.global, M = CHOLERA.meta;
  const V = (CHOL_S && CHOL_S.variation) ? CHOL_S.variation : null;
  /* Les résultats de laboratoire proviennent du rapport de situation : le
     champ correspondant de la liste linéaire n'est pas renseigné. */
  const LB = (CHOL_P && CHOL_P.sitrep) ? CHOL_P.sitrep.labo : null;
  const cfrRag = ragChol(g.létalité);
  const nomPr = (s) => s.split(" ").map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");

  // Courbe épidémique hebdomadaire
  const maxH = Math.max(...CHOLERA.hebdo.map(x => x.cas));
  const courbe = CHOLERA.hebdo.map(x => {
    const ht = Math.round((x.cas / maxH) * 100);
    return `<div class="epi-col"><div class="epi-bar-wrap"><div class="epi-bar" style="height:${ht}%"><span class="epi-val">${x.cas}</span></div></div><div class="epi-lab">S${x.sem}</div></div>`;
  }).join("");

  // Provinces
  const provRows = CHOLERA.provinces.map(p => {
    const r = ragChol(p.létalité);
    return `<tr><td><strong>${p.nom}</strong></td><td class="num">${p.cas}</td><td class="num">${p.deces}</td><td class="num"><span class="pill ${r}">${p.létalité}%</span></td></tr>`;
  }).join("");

  // Démographie
  const maxA = Math.max(...CHOLERA.age.map(a => a.cas));
  const ageRows = CHOLERA.age.map(a => `<div class="demo-row"><span class="demo-lab">${a.tranche}</span><div class="demo-barre"><div class="demo-fill" style="width:${Math.round(a.cas / maxA * 100)}%"></div></div><span class="demo-val">${a.cas}</span></div>`).join("");
  const totSexe = CHOLERA.sexe.M + CHOLERA.sexe.F;

  return {
    crumbs: ["Surveillance · COUSP", "Riposte au choléra"],
    html: `
      <div class="ph">
        <div class="ph-tag">Riposte au choléra · COUSP</div>
        <div class="ph-title">Riposte au choléra</div>
        <div class="ph-sub">Relevé de la liste linéaire de surveillance · ${M.zone} · ${periodeChol()}.</div>
      </div>
      <div class="content">
        ${cholChiffresCles()}
        <div class="kpi-grid">
          ${kpi("Confirmations par culture", LB ? LB.culture_pos : null, "",
                LB ? "sur " + LB.culture_total + " échantillons analysés" : "rapport de situation non chargé", "", "flat", "red", true)}
          ${kpi("Tests rapides positifs", LB ? LB.tdr_pos : null, "",
                LB ? "sur " + LB.tdr_total + " tests réalisés" : "rapport de situation non chargé", "", "flat", "orange", true)}
          ${kpi("Cas hospitalisés", g.hospitalises, "", Math.round(g.hospitalises / g.cas * 100) + " % des cas notifiés", "", "flat", "", true)}
          ${kpi("Sortis guéris", g.gueris, "", Math.round(g.gueris / g.cas * 100) + " % des cas notifiés", "", "flat", "", true)}
        </div>
        ${V ? `<div class="cfr-bloc">
          <div class="cfr-principal">
            <div class="cfr-lib">Taux de létalité</div>
            <div class="cfr-chiffre"><span class="cfr-val rag-${cfrRag}-txt">${String(V.cfr_actuel).replace(".", ",")}</span><span class="cfr-unite">%</span></div>
            <div class="cfr-sous">sur les 3 dernières semaines glissantes</div>
          </div>
          <div class="cfr-courbe">
            <div class="cfr-courbe-tete"><span>Évolution hebdomadaire</span><span class="cfr-courbe-seuil">— seuil d'alerte 1%</span></div>
            <div class="cfr-spark-wrap">${sparkLetalite(CHOL_S.cfr_glissant, 300, 46)}</div>
            <div class="cfr-axe"><span>S${CHOL_S.sems[0]}</span><span>S${CHOL_S.sems[CHOL_S.sems.length - 1]}</span></div>
          </div>
          <div class="cfr-variations">
            <div class="cfr-var">
              <span class="cfr-var-lib">Depuis la semaine précédente</span>
              <span class="cfr-var-val ${V.delta > 0 ? 'var-hausse' : V.delta < 0 ? 'var-baisse' : 'var-stable'}">${V.delta > 0 ? "▲" : V.delta < 0 ? "▼" : "▬"} ${(V.delta > 0 ? "+" : "") + String(V.delta).replace(".", ",")} point${Math.abs(V.delta) >= 2 ? "s" : ""}</span>
            </div>
            <div class="cfr-var">
              <span class="cfr-var-lib">Létalité cumulée depuis le début</span>
              <span class="cfr-var-val">${String(V.cfr_cumule).replace(".", ",")}%</span>
            </div>
            <div class="cfr-var">
              <span class="cfr-var-lib">Cas notifiés, S${V.sem_precedente} → S${V.sem_actuelle}</span>
              <span class="cfr-var-val ${V.cas_actuel > V.cas_precedent ? 'var-hausse' : 'var-baisse'}">${V.cas_precedent} → ${V.cas_actuel}</span>
            </div>
          </div>
        </div>` : ""}
        <div class="grid-2">
          ${card("Courbe épidémique", "Cas notifiés par semaine épidémiologique", `<div class="epi-chart">${courbe}</div>`,
            "")}
          ${card("Répartition géographique", "Cas notifiés et létalité par province",
            `<table class="tbl-s"><tr><th>Province</th><th class="num">Cas notifiés</th><th class="num">Décès</th><th class="num">Létalité</th></tr>${provRows}</table>`,
            "")}
        </div>
        <div class="grid-2">
          ${card("Structure démographique des cas", "Pyramide des âges, " + g.cas + " cas notifiés",
            CHOL_S ? pyramideAges(CHOL_S.pyramide) : `<div class="demo-liste">${ageRows}</div>`,
            "")}
          ${card("Prise en charge", "Suivi des cas notifiés",
            `<table class="tbl-s">
              <tr><th>Indicateur</th><th class="num">Effectif</th><th class="num">Part</th></tr>
              <tr><td>Cas hospitalisés</td><td class="num">${g.hospitalises}</td><td class="num">${Math.round(g.hospitalises / g.cas * 100)}%</td></tr>
              <tr><td>Tests rapides positifs</td><td class="num">${LB ? LB.tdr_pos : "ND"}</td><td class="num">${LB && LB.tdr_total ? Math.round(LB.tdr_pos / LB.tdr_total * 100) + "% des tests" : "ND"}</td></tr>
              <tr><td>Cultures positives</td><td class="num">${LB ? LB.culture_pos : "ND"}</td><td class="num">${LB && LB.culture_total ? Math.round(LB.culture_pos / LB.culture_total * 100) + "% des cultures" : "ND"}</td></tr>
              <tr><td>Sortis guéris</td><td class="num">${g.gueris}</td><td class="num">${Math.round(g.gueris / g.cas * 100)}%</td></tr>
              <tr><td>Décès</td><td class="num">${g.deces}</td><td class="num">${String(g.létalité).replace(".", ",")}%</td></tr>
              <tr><td>Issue non renseignée</td><td class="num">${g.sans_issue || 0}</td><td class="num">ND</td></tr>
            </table>`,
            "Source : liste linéaire de surveillance du COUSP.")}
        </div>
      </div>
    `
  };
};

VIEWS["cousp-alert"] = () => {
  if (!cholDispo()) return { crumbs: ["Surveillance · COUSP", "Foyers actifs"], html: `<div class="ph"><div class="ph-title">Foyers</div></div>` };
  const nomPr = (s) => s.split(" ").map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
  const rows = CHOLERA.districts.map((d, i) => {
    const r = ragChol(d.létalité);
    return `<tr><td class="sao-rang">${i + 1}</td><td><strong>${nomPr(d.nom)}</strong></td><td class="num">${d.cas}</td><td class="num">${d.deces}</td><td class="num"><span class="pill ${r}">${d.létalité}%</span></td></tr>`;
  }).join("");
  const critiques = CHOLERA.districts.filter(d => ragChol(d.létalité) === "red");
  return {
    crumbs: ["Surveillance · COUSP", "Foyers actifs"],
    html: `
      <div class="ph">
        <div class="ph-tag">Foyers actifs · COUSP</div>
        <div class="ph-title">Foyers actifs de choléra</div>
        <div class="ph-sub">Districts classés par charge de cas notifiés et par létalité · ${periodeChol()}.</div>
      </div>
      <div class="content">
        ${critiques.length ? `<div class="chol-alerte"><span class="chol-alerte-ic">▲</span> <span>${critiques.map(d => nomPr(d.nom) + " (" + d.létalité + "% de létalité)").join(", ")} ${critiques.length > 1 ? "dépassent" : "dépasse"} nettement le seuil d'alerte. La prise en charge précoce et la réhydratation sont à renforcer en priorité.</span></div>` : ""}
        ${card("Districts affectés", CHOLERA.districts.length + " districts, classés par nombre de cas notifiés",
          `<table class="tbl-s"><tr><th class="sao-rang">Rang</th><th>District</th><th class="num">Cas notifiés</th><th class="num">Décès</th><th class="num">Létalité</th></tr>${rows}</table>`,
          "Source : liste linéaire de surveillance.")}
      </div>
    `
  };
};

// ---- Carte choléra : districts touchés colorés par niveau de risque, clignotants sur les foyers actifs ----
// Sparkline de létalité : courbe en aires, seuil d'alerte OMS à 1%
function sparkLetalite(serie, w, hh) {
  w = w || 200; hh = hh || 46;
  const pts = serie.filter(p => p.cfr != null);
  if (pts.length < 2) return "";
  const maxV = Math.max(...pts.map(p => p.cfr), 2);
  const x = (i) => (i / (pts.length - 1)) * (w - 2) + 1;
  const y = (v) => hh - 3 - (v / maxV) * (hh - 8);
  const ligne = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.cfr).toFixed(1)}`).join(" ");
  const aire = `1,${hh - 3} ${ligne} ${(w - 1).toFixed(1)},${hh - 3}`;
  const ySeuil = y(1);
  const dernier = pts[pts.length - 1];
  return `<svg class="spark-let" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" role="img" aria-label="Évolution de la létalité">
    <line class="spark-seuil" x1="1" y1="${ySeuil.toFixed(1)}" x2="${w - 1}" y2="${ySeuil.toFixed(1)}"></line>
    <polygon class="spark-aire" points="${aire}"></polygon>
    <polyline class="spark-ligne" points="${ligne}"></polyline>
    <circle class="spark-pt" cx="${x(pts.length - 1).toFixed(1)}" cy="${y(dernier.cfr).toFixed(1)}" r="2.6"></circle>
  </svg>`;
}
// Pyramide des âges : standard épidémiologique pour la structure démographique des cas
function pyramideAges(pyr) {
  const maxV = Math.max(...pyr.map(p => Math.max(p.H, p.F)));
  const lignes = pyr.slice().reverse().map(p => `
    <div class="pyr-ligne">
      <div class="pyr-cote pyr-g"><div class="pyr-bar pyr-h" style="width:${(p.H / maxV * 100).toFixed(0)}%" title="${p.H} hommes"></div><span class="pyr-n">${p.H}</span></div>
      <div class="pyr-lab">${p.tranche}</div>
      <div class="pyr-cote pyr-d"><div class="pyr-bar pyr-f" style="width:${(p.F / maxV * 100).toFixed(0)}%" title="${p.F} femmes"></div><span class="pyr-n">${p.F}</span></div>
    </div>`).join("");
  return `<div class="pyr-bloc">
    <div class="pyr-entete"><span class="pyr-lg">Masculin</span><span class="pyr-lc">Tranche d'âge</span><span class="pyr-ld">Féminin</span></div>
    ${lignes}
  </div>`;
}

function renderCarteCholera() {
  if (!CHOL_A || !CARTE_FOCUS) return "";
  const CARTE_DIST = { "KARAL": "Karal", "N'Djamena Nord": "Ndjamena-Nord", "N'Djamena Centre": "Ndjamena-Centre", "N'Djamena Est": "Ndjamena-Est" };
  const parTrace = {};
  CHOL_A.districts.forEach(d => { if (CARTE_DIST[d.nom]) parTrace[CARTE_DIST[d.nom]] = d; });
  const F = CARTE_FOCUS;
  const formes = F.districts.map(d => {
    const info = parTrace[d.nom];
    if (!info) return `<path class="cf-hors" d="${d.d}"><title>${d.nom} · aucun cas notifié</title></path>`;
    const actif = info.actif && info.recents > 0;
    /* Le remplissage reprend le codage commun : rouge pour une confirmation
       par culture, orange pour un TDR positif, jaune pour un cas suspect,
       vert pour un foyer sans notification depuis dix jours. */
    const st = cholStatutDe(info.nom, actif);
    return `<path class="cf-dist${st === "culture" ? " cf-pulse" : ""}" style="fill:${CHOL_STATUT[st].c}" d="${d.d}"><title>${d.nom} : ${info.cas} cas notifiés, ${info.deces} décès, létalité ${info.cfr}% · ${CHOL_STATUT[st].lib.toLowerCase()}${actif ? ", " + info.recents + " cas sur 2 semaines" : ""}</title></path>`;
  }).join("");
  // Halos d'alerte sur les foyers en transmission active
  const centres = { "Ndjamena-Nord": [470, 452], "Ndjamena-Centre": [487, 470], "Ndjamena-Est": [505, 462], "Karal": [455, 250] };
  const halos = F.districts.filter(d => {
    const i = parTrace[d.nom]; return i && i.actif && i.recents > 0 && centres[d.nom];
  }).map(d => {
    const [cx, cy] = centres[d.nom]; const i = parTrace[d.nom];
    return `<g class="cf-halo"><circle class="cf-onde" cx="${cx}" cy="${cy}" r="16"></circle><circle class="cf-onde cf-onde2" cx="${cx}" cy="${cy}" r="16"></circle><circle class="cf-coeur" cx="${cx}" cy="${cy}" r="5"></circle><text class="cf-etiq" x="${cx + 14}" y="${cy + 4}">${d.nom.replace("Ndjamena-", "N'Dj. ")} · ${i.recents} cas</text></g>`;
  }).join("");
  return `
    <div class="chol-carte-wrap">
      <svg class="chol-carte" viewBox="0 0 ${F.w} ${F.h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" aria-label="Carte de la zone épidémique">
        <g>${formes}</g><g>${halos}</g>
      </svg>
      ${cholLegendeStatut('<span class="chol-st-lib"><span class="chol-st-pastille" style="background:var(--surface-2);border:1px solid var(--border)"></span>Aucun cas</span>')}
    </div>`;
}

// Analyse de l'association entre pluviométrie et incidence
function renderAnalysePluie() {
  if (!PLUIE_A) return "";
  const A = PLUIE_A;
  const nb = (x) => String(x).replace(".", ",");

  // Verdict
  const verdict = `<div class="pl-verdict">
    <div class="pl-verdict-t">Aucune association démontrable en l'état</div>
    <div class="pl-verdict-c">Sur les ${A.n_semaines} semaines où pluviométrie et cas se recouvrent, aucune corrélation n'atteint le seuil de signification. Les deux provinces suivent d'ailleurs des dynamiques opposées, ce qui interdit de les regrouper.</div>
  </div>`;

  // Corrélations par province
  const provRows = A.provinces.map(p => `<tr>
      <td><strong>${p.nom}</strong></td>
      <td class="num">${p.rho >= 0 ? "+" : ""}${nb(p.rho)}</td>
      <td class="num">${nb(p.p.toFixed(3))}</td>
      <td><span class="pill ${p.p < 0.05 ? "green" : "na"}">${p.p < 0.05 ? "significatif" : "non significatif"}</span></td>
    </tr>`).join("");

  // Séries superposées pluie / cas
  const series = A.series.map(s => {
    const maxP = Math.max(...s.pluie, 1), maxC = Math.max(...s.cas, 1);
    const cols = s.sems.map((sem, i) => `
      <div class="pl-col" title="S${sem} : ${nb(s.pluie[i])} mm, ${s.cas[i]} cas">
        <div class="pl-paire">
          <div class="pl-b pl-pluie" style="height:${Math.max(2, s.pluie[i] / maxP * 100)}%"></div>
          <div class="pl-b pl-cas" style="height:${Math.max(2, s.cas[i] / maxC * 100)}%"></div>
        </div>
        <span class="pl-sem">S${sem}</span>
      </div>`).join("");
    return `<div class="pl-serie">
      <div class="pl-serie-t">${s.province}</div>
      <div class="pl-graph">${cols}</div>
    </div>`;
  }).join("");

  // Test de falsification : classement des provinces
  const cl = A.classement;
  const maxMM = Math.max(...cl.map(c => c.mm));
  const barres = cl.map((c, i) => `<div class="pl-rang ${c.touchee ? "pl-touchee" : ""}">
      <span class="pl-rang-n">${i + 1}</span>
      <span class="pl-rang-nom">${c.nom}</span>
      <div class="pl-rang-barre"><div class="pl-rang-fill" style="width:${(c.mm / maxMM * 100).toFixed(0)}%"></div></div>
      <span class="pl-rang-mm">${Math.round(c.mm)}</span>
      ${c.touchee ? '<span class="pl-rang-tag">épidémie</span>' : ""}
    </div>`).join("");

  return `
    ${verdict}
    <div class="pl-cols">
      <div>
        <div class="dd-sous-titre">Corrélation entre cumul hebdomadaire et cas notifiés</div>
        <table class="tbl-s"><tr><th>Province</th><th class="num">Coefficient</th><th class="num">p</th><th>Conclusion</th></tr>${provRows}</table>
        
      </div>
      <div>
        <div class="dd-sous-titre">Pluie et cas, semaine par semaine</div>
        ${series}
        <div class="pl-legende"><span class="pl-lg"><span class="pl-pt pl-pluie"></span>Cumul de pluie</span><span class="pl-lg"><span class="pl-pt pl-cas"></span>Cas notifiés</span></div>
      </div>
    </div>
    <div class="dd-sous-titre" style="margin-top:18px;">Épreuve de falsification : les provinces les plus arrosées sont-elles les plus touchées ?</div>
    <div class="pl-classement">${barres}</div>
    
  `;
}

// ---- Barre de contrôle temporelle : jour, semaine épidémiologique, mois ----
function cholPeriodeCourante() {
  if (!CHOL_P) return null;
  const typ = state.cholTypePeriode || "semaine";
  const cles = CHOL_P.cles[typ];
  const cle = state.cholPeriode && cles.includes(state.cholPeriode) ? state.cholPeriode : cles[cles.length - 1];
  return { typ, cle, cles, bloc: CHOL_P[typ][cle] };
}
function setCholTypePeriode(typ) {
  state.cholTypePeriode = typ;
  state.cholPeriode = CHOL_P.cles[typ][CHOL_P.cles[typ].length - 1];
  renderMain();
}
function setCholPeriode(cle) { state.cholPeriode = cle; renderMain(); }
function setCholCarte(mode) { state.cholCarte = mode; renderMain(); }
/* Deux echelles de lecture. Le foyer, qui montre le detail des districts
   atteints, reste l'echelle de travail de la riposte. La vue nationale
   situe les provinces touchees dans l'ensemble du pays : elle repond a une
   autre question, celle de savoir ce qui est indemne et jusqu'ou la
   surveillance doit porter. */
function setCholEchelle(e) { state.cholEchelle = e; renderMain(); }

/* Correspondance entre les provinces de la liste lineaire et les provinces
   de la carte nationale. Un nom non reconnu est signale plutot qu'ignore. */
const CHOL_PROV_ID = {
  "Hadjer Lamis": "HDL", "Hadjer-Lamis": "HDL", "N'Djamena": "NDJ", "Ndjamena": "NDJ",
  "Lac": "LAC", "Chari Baguirmi": "CBG", "Chari-Baguirmi": "CBG", "Mayo Kebbi Est": "MKE",
  "Mayo Kebbi Ouest": "MKO", "Logone Occidental": "LOO", "Logone Oriental": "LOE",
  "Moyen Chari": "MCH", "Mandoul": "MAN", "Tandjile": "TAN", "Tandjilé": "TAN",
  "Ouaddai": "OUA", "Ouaddaï": "OUA", "Sila": "SIL", "Salamat": "SAL", "Guera": "GUE",
  "Guéra": "GUE", "Batha": "BAT", "Kanem": "KAN", "Barh El Gazal": "BAR",
  "Wadi Fira": "WAD", "Borkou": "BRK", "Tibesti": "TIB", "Ennedi Est": "EES", "Ennedi Ouest": "EOU"
};
/* Etat epidemiologique de chaque province, agrege depuis ses districts.
   Le statut retenu est le plus eleve constate : une province ou un seul
   district est confirme par culture est une province ou la transmission
   est etablie, quel que soit l'etat des autres. */
function cholProvinces() {
  const out = {}, inconnues = [];
  if (!CHOL_A) return { par: out, inconnues: inconnues };
  const cum = (CHOL_P && cholPeriodeCourante()) ? cholPeriodeCourante().bloc.cumul : null;
  const casDist = {};
  if (cum && cum.districts) cum.districts.forEach(d => { casDist[d.nom] = d; });
  CHOL_A.districts.forEach(d => {
    const id = CHOL_PROV_ID[d.prov];
    if (!id) { if (inconnues.indexOf(d.prov) < 0) inconnues.push(d.prov); return; }
    const st = cholStatutDe(d.nom, d.actif && d.recents > 0);
    const o = out[id] || (out[id] = { id: id, nom: d.prov, cas: 0, deces: 0, districts: [],
      recents: 0, statut: "eteint" });
    const c = casDist[d.nom] || d;
    o.cas += c.cas || 0; o.deces += c.deces || 0; o.recents += d.recents || 0;
    o.districts.push({ nom: d.nom, statut: st, cas: c.cas || 0, deces: c.deces || 0 });
    if (CHOL_STATUT[st].rang > CHOL_STATUT[o.statut].rang) o.statut = st;
  });
  Object.values(out).forEach(o => { o.cfr = o.cas ? Math.round(o.deces / o.cas * 1000) / 10 : null; });
  return { par: out, inconnues: inconnues };
}

/* Adjacence des provinces, calculee une fois depuis les traces eux-memes :
   deux provinces sont voisines si leurs contours partagent des sommets. Le
   perimetre de vigilance en decoule sans table saisie a la main. */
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

/* Carte nationale : les vingt-trois provinces, colorees par le statut du
   foyer qu'elles portent. Les provinces sans notification restent en gris
   clair, elles ne sont pas au vert : n'avoir aucun cas notifie et avoir un
   foyer eteint depuis dix jours ne se valent pas.
   Le bloc est calibre pour tenir dans une diapositive au format seize
   neuvieme : une capture du cadre suffit, sans recadrage ni remontage. */
function cholCarteNationale() {
  const A = cholProvinces(), par = A.par;
  const adj = cholAdjacence();
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const POP = (CHOL_P && CHOL_P.sitrep && CHOL_P.sitrep.populations) || {};

  const touch = Object.values(par).filter(o => PROVINCE_PATHS[o.id])
    .sort((a, b) => PROVINCE_PATHS[a.id].cy - PROVINCE_PATHS[b.id].cy);
  const actifs = touch.filter(o => o.statut !== "eteint");
  const totCas = touch.reduce((a, o) => a + o.cas, 0);
  const totDec = touch.reduce((a, o) => a + o.deces, 0);
  const totRec = touch.reduce((a, o) => a + o.recents, 0);
  const nDist = touch.reduce((a, o) => a + o.districts.length, 0);
  const cfrNat = totCas ? Math.round(totDec / totCas * 1000) / 10 : null;
  const popExp = Object.keys(POP).reduce((a, k) => a + POP[k], 0);

  /* Perimetre de vigilance : provinces limitrophes d'un foyer, sans
     notification propre. C'est la ou la surveillance doit porter avant que
     le premier cas y soit compte. */
  const idsTouch = touch.map(o => o.id);
  const vigil = [];
  touch.forEach(o => (adj[o.id] || []).forEach(v => {
    if (idsTouch.indexOf(v) < 0 && vigil.indexOf(v) < 0) vigil.push(v);
  }));
  const vigilActif = [];
  actifs.forEach(o => (adj[o.id] || []).forEach(v => {
    if (idsTouch.indexOf(v) < 0 && vigilActif.indexOf(v) < 0) vigilActif.push(v);
  }));
  const nomProv = id => (PROVINCES.find(p => p.id === id) || {}).name || id;

  /* --- carte --- */
  const paths = PROVINCES.map(pv => {
    const geo = PROVINCE_PATHS[pv.id]; if (!geo) return "";
    const o = par[pv.id];
    if (!o) {
      const v = vigil.indexOf(pv.id) >= 0;
      return `<path d="${geo.d}" fill="${v ? "#E4E6E9" : "var(--surface-2)"}"
        stroke="${v ? "#B08D2A" : "#fff"}" stroke-width="${v ? 1.6 : 1}" ${v ? 'stroke-dasharray="5 3"' : ""}
        ><title>${pv.name} · aucun cas notifié${v ? " · limitrophe d'un foyer" : ""}</title></path>`;
    }
    const c = CHOL_STATUT[o.statut].c;
    return `<path${o.statut === "culture" ? ' class="cf-pulse"' : ""} d="${geo.d}" fill="${c}" stroke="#fff" stroke-width="1.4"
      ><title>${pv.name} · ${o.cas} cas, ${o.deces} décès, létalité ${d1(o.cfr)}% · ${CHOL_STATUT[o.statut].lib.toLowerCase()}</title></path>`;
  }).join("");
  const cmax = Math.max(1, ...touch.map(o => o.cas));
  const yBase = touch.length ? touch.reduce((a, o) => a + PROVINCE_PATHS[o.id].cy, 0) / touch.length : 0;
  const marq = touch.map((o, i) => {
    const geo = PROVINCE_PATHS[o.id];
    const pv = PROVINCES.find(x => x.id === o.id) || { short: o.nom };
    const c = CHOL_STATUT[o.statut].c;
    const r = 10 + 14 * Math.sqrt(o.cas / cmax);
    const lx = 470, ly = yBase + (i - (touch.length - 1) / 2) * 62;
    return `<g pointer-events="none">
      <line x1="${geo.cx}" y1="${geo.cy}" x2="${lx - 8}" y2="${ly}" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3" opacity=".85"/>
      <circle cx="${geo.cx}" cy="${geo.cy}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".26"
        stroke="${c}" stroke-width="2.6"${o.statut === "culture" ? ' class="cf-pulse"' : ""}/>
      <circle cx="${geo.cx}" cy="${geo.cy}" r="3.6" fill="${c}" stroke="#fff" stroke-width="1.3"/>
      <text x="${lx}" y="${ly - 6}" font-size="19" font-weight="700" fill="#1F3864">${pv.short}</text>
      <text x="${lx}" y="${ly + 14}" font-size="17" font-weight="800" fill="${c}">${o.cas} cas · ${o.deces} décès</text>
      <text x="${lx}" y="${ly + 32}" font-size="15" fill="#6E7073">${CHOL_STATUT[o.statut].lib.toLowerCase()}</text>
    </g>`;
  }).join("");

  /* --- analyses --- */
  const barre = (v, tot, c) => `<span style="width:${tot ? (v / tot * 100).toFixed(1) : 0}%;background:${c}"></span>`;
  const poids = touch.slice().sort((a, b) => b.cas - a.cas).map(o => {
    const c = CHOL_STATUT[o.statut].c;
    return `<tr>
      <td class="l">${cholPastille(o.statut, true)}<strong>${o.nom}</strong></td>
      <td class="cn-b"><div class="cn-bar">${barre(o.cas, totCas, c)}</div><span>${o.cas}</span></td>
      <td class="cn-b"><div class="cn-bar">${barre(o.deces, totDec, c)}</div><span>${o.deces}</span></td>
      <td class="num"><span class="pill ${ragChol(o.cfr)}">${d1(o.cfr)} %</span></td>
      <td class="num">${o.recents || "—"}</td></tr>`;
  }).join("");

  /* Courbe epidemique par province : la carte dit ou, le tableau dit combien,
     la courbe dit quand. Les series de district sont agregees par province
     sur les semaines couvertes par l'analyse. */
  const sems = (CHOL_A && CHOL_A.meta && CHOL_A.meta.sems) || [];
  const serieProv = {};
  if (CHOL_A) CHOL_A.districts.forEach(d => {
    const id = CHOL_PROV_ID[d.prov]; if (!id || !d.courbe) return;
    const t = serieProv[id] || (serieProv[id] = new Array(sems.length).fill(0));
    d.courbe.forEach((v, k) => { if (k < t.length) t[k] += v || 0; });
  });
  const ordreProv = touch.map(o => o.id).filter(id => serieProv[id]);
  const totSem = sems.map((_, k) => ordreProv.reduce((a, id) => a + (serieProv[id][k] || 0), 0));
  const pmax = Math.max(1, ...totSem);
  /* Le graphique est trace large et plat : dans un cadre au format
     diapositive, la hauteur est la ressource rare. */
  const CW = 600, CH = 112, CPL = 26, CPB = 16;
  const bw = (CW - CPL - 4) / Math.max(1, sems.length);
  let cg = "";
  for (let k = 0; k <= 2; k++) { const yy = 4 + (CH - CPB - 4) * (1 - k / 2);
    cg += `<line x1="${CPL}" y1="${yy.toFixed(1)}" x2="${CW - 4}" y2="${yy.toFixed(1)}" stroke="#DEE0E3" stroke-width=".8"/>
      <text x="${CPL - 4}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#6E7073">${Math.round(pmax * k / 2)}</text>`; }
  sems.forEach((sm, k) => {
    let y0 = CH - CPB;
    ordreProv.forEach(id => {
      const v = serieProv[id][k] || 0; if (!v) return;
      const h = (CH - CPB - 4) * v / pmax;
      y0 -= h;
      cg += `<rect x="${(CPL + k * bw + bw * .16).toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw * .68).toFixed(1)}"
        height="${h.toFixed(1)}" fill="${CHOL_STATUT[par[id].statut].c}" rx=".8"><title>S${sm} · ${par[id].nom} : ${v} cas</title></rect>`;
    });
    if (k % 2 === 0 || k === sems.length - 1)
      cg += `<text x="${(CPL + k * bw + bw * .5).toFixed(1)}" y="${CH - 4}" text-anchor="middle" font-size="9" fill="#6E7073">S${sm}</text>`;
  });
  const kPic = totSem.indexOf(pmax);
  const courbeHTML = `<svg viewBox="0 0 ${CW} ${CH}" style="width:100%;height:auto;display:block">${cg}</svg>`;

  /* Ecart de letalite entre provinces : c'est le constat que la carte seule
     ne donne pas, une province peut peser peu en cas et beaucoup en deces. */
  const parCfr = touch.slice().filter(o => o.cfr != null).sort((a, b) => b.cfr - a.cfr);
  const haut = parCfr[0], bas = parCfr[parCfr.length - 1];
  const ecartCfr = (haut && bas && haut !== bas) ? haut.cfr - bas.cfr : null;
  const partCasHaut = haut && totCas ? haut.cas / totCas * 100 : null;
  const partDecHaut = haut && totDec ? haut.deces / totDec * 100 : null;

  const lecture = [];
  if (ecartCfr != null) lecture.push({ n: "red", t: "La létalité ne suit pas le volume",
    d: `${haut.nom} porte ${d1(partCasHaut)} % des cas et ${d1(partDecHaut)} % des décès, pour une létalité de ${d1(haut.cfr)} %
        contre ${d1(bas.cfr)} % à ${bas.nom}. ${d1(ecartCfr)} points séparent les deux provinces : l'écart tient à la prise en charge
        et au délai de recours, non à la souche.` });
  if (actifs.length) lecture.push({ n: "orange", t: "Où la transmission se poursuit",
    d: `${totRec} cas sur les deux dernières semaines, tous dans ${actifs.map(o => o.nom).join(" et ")}.
        ${touch.length > actifs.length ? touch.filter(o => o.statut === "eteint").map(o => o.nom).join(", ") + " n'a plus notifié depuis dix jours et sort de l'épisode." : ""}
        Le foyer s'est déplacé du rural vers l'urbain.` });
  else lecture.push({ n: "vert", t: "Aucune transmission active", d: `Aucun cas notifié sur les deux dernières semaines dans les provinces atteintes.` });
  if (vigilActif.length) lecture.push({ n: "orange", t: "Périmètre de vigilance",
    d: `${vigilActif.map(nomProv).join(", ")} ${vigilActif.length > 1 ? "sont limitrophes" : "est limitrophe"} d'un foyer encore actif sans avoir notifié de cas.
        La surveillance y précède le premier cas ; l'absence de notification n'y vaut pas absence de circulation.` });

  const insHTML = lecture.map(i => ``).join("");

  return `<div class="chol-nat-cadre">
    <div class="cn-tete">
      <div class="cn-titre">Choléra · situation nationale<span>${periodeChol()}</span></div>
      <div class="cn-kpis">
        ${[["Cas cumulés", nb(totCas), touch.length + " province" + (touch.length > 1 ? "s" : "") + " sur " + PROVINCES.length],
           ["Décès cumulés", nb(totDec), "létalité " + d1(cfrNat) + " %"],
           ["Districts touchés", nDist, actifs.length ? actifs.reduce((a, o) => a + o.districts.filter(d => d.statut !== "eteint").length, 0) + " en transmission" : "aucun actif"],
           ["Cas des 2 dernières semaines", nb(totRec), totRec ? "transmission en cours" : "aucun cas récent"],
           ["Population des districts atteints", popExp ? nb(popExp) : "ND", popExp ? "recensée pour " + Object.keys(POP).length + " districts" : "populations non transmises"]
          ].map(([l, v, d]) => `<div class="cn-k"><div class="cn-k-l">${l}</div><div class="cn-k-v">${v}</div><div class="cn-k-d">${d}</div></div>`).join("")}
      </div>
    </div>
    <div class="cn-corps">
      <div class="cn-carte">
        <svg viewBox="0 0 700 946.5" preserveAspectRatio="xMidYMid meet">${paths}${marq}</svg>
      </div>
      <div class="cn-droite">
        <div class="cn-bloc">
          <div class="cn-bloc-t">Poids de chaque province dans l'épisode</div>
          <table class="cn-tbl"><thead><tr><th>Province</th><th>Cas</th><th>Décès</th><th>Létalité</th><th>2 sem.</th></tr></thead>
          <tbody>${poids}</tbody></table>
        </div>
        <div class="cn-bloc">
          <div class="cn-bloc-t">Courbe épidémique par province<span class="cn-bloc-s">semaines ${sems[0]} à ${sems[sems.length - 1]}, pic de ${pmax} cas en S${sems[kPic]}</span></div>
          ${courbeHTML}
        </div>
        
      </div>
    </div>
    <div class="cn-pied">
      ${cholLegendeStatut(`<span class="chol-st-lib"><span class="chol-st-pastille" style="background:var(--surface-2);border:1px solid var(--border)"></span>Aucun cas notifié</span>
        <span class="chol-st-lib"><span class="chol-st-pastille" style="background:#E4E6E9;border:1.5px dashed #B08D2A"></span>Limitrophe d'un foyer</span>`)}
      <span class="cn-src">Liste linéaire de surveillance du COUSP · ${dateChol(CHOL_P && CHOL_P.meta ? CHOL_P.meta.fin : null)}${A.inconnues.length ? " · à signaler : " + A.inconnues.join(", ") + " non rattaché à une province" : ""}</span>
    </div>
  </div>`;
}
