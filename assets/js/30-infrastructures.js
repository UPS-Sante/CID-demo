"use strict";
/* ==============================================================
   INFRASTRUCTURES SANITAIRES · DIEM
   Etat du parc bati aux trois echelons de l'offre : hopitaux de
   province, hopitaux de district, centres de sante. Les valeurs
   sont celles du releve de la direction, sans redressement.
============================================================== */
let INFRA = null;
cidJSON("infra_sante.json")
  .then(j => { INFRA = j; if (String(state.sub).indexOf("diem") === 0) renderMain(); }).catch(() => {});

const INFRA_PAL = ["#B3372F", "#D97B29", "#C9A227", "#7FA83C", "#2E7D32"];
/* Un parc dont moins d'un tiers est en bon etat n'est pas au meme regime
   qu'un parc a deux tiers : les paliers suivent cette lecture. */
function infraCoul(p) {
  if (p == null) return "#C6C8CB";
  return p >= 70 ? INFRA_PAL[4] : p >= 55 ? INFRA_PAL[3] : p >= 40 ? INFRA_PAL[2]
       : p >= 25 ? INFRA_PAL[1] : INFRA_PAL[0];
}
function infraRag(p) {
  if (p == null) return "na";
  return p >= 70 ? "green" : p >= 55 ? "yellow" : p >= 40 ? "orange" : "red";
}
const INFRA_NIV = {
  cs: { lib: "Centres de santé", court: "CS", k: "cs" },
  hd: { lib: "Hôpitaux de district", court: "HD", k: "hd" },
  hp: { lib: "Hôpitaux de province", court: "HP", k: "hp" }
};
function infraPart(p, niv) {
  const t = p[niv + "_total"];
  return t ? p[niv + "_bon"] / t * 100 : null;
}
function setInfraNiv(v) { state.infraNiv = v; renderMain(); }

/* Carte provinciale autonome : la carte generique du tableau de bord est
   adossee au generateur d'indicateurs, celle-ci lit le releve de la DIEM. */
function infraCarte(niv) {
  const idx = {};
  INFRA.provinces.forEach(p => { idx[p.id] = p; });
  const paths = PROVINCES.map(pv => {
    const geo = PROVINCE_PATHS[pv.id], d = idx[pv.id];
    if (!geo) return "";
    let val = null, tip = pv.name + " · ND";
    if (niv === "hp") {
      const bon = d && d.hp_etat === "bon";
      val = d ? (bon ? 100 : 0) : null;
      tip = `${pv.name} · ${d ? d.hp_nom : ""} · ${bon ? "bon état" : "partiellement endommagé"}`;
    } else if (d) {
      val = infraPart(d, niv);
      tip = `${pv.name} · ${d[niv + "_bon"]} sur ${d[niv + "_total"]} ${INFRA_NIV[niv].court} en bon état · ${String(Math.round(val * 10) / 10).replace(".", ",")}%`;
    }
    return `<path d="${geo.d}" fill="${infraCoul(val)}" stroke="#fff" stroke-width="1.1"><title>${tip}</title></path>`;
  }).join("");
  const lab = PROVINCES.map(pv => {
    const geo = PROVINCE_PATHS[pv.id], d = idx[pv.id];
    if (!geo || !d) return "";
    const v = niv === "hp" ? (d.hp_etat === "bon" ? "bon" : "partiel") : Math.round(infraPart(d, niv)) + "%";
    return `<text x="${geo.cx}" y="${geo.cy}" text-anchor="middle" font-size="10.5" font-weight="700"
      fill="#fff" style="paint-order:stroke;stroke:rgba(0,0,0,.28);stroke-width:2.4px">${v}</text>`;
  }).join("");
  return `<svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte">${paths}${lab}</svg>`;
}
function infraLegende(niv) {
  if (niv === "hp") return `<div class="chol-st-legende">
    <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${INFRA_PAL[4]}"></span>Bon état</span>
    <span class="chol-st-lib"><span class="chol-st-pastille" style="background:${INFRA_PAL[0]}"></span>Partiellement endommagé</span></div>`;
  return `<div class="chol-st-legende">
    ${[["moins de 25%", 0], ["25 à 40%", 1], ["40 à 55%", 2], ["55 à 70%", 3], ["70% et plus", 4]]
      .map(([l, i]) => `<span class="chol-st-lib"><span class="chol-st-pastille" style="background:${INFRA_PAL[i]}"></span>${l}</span>`).join("")}
  </div>`;
}

VIEWS["diem-apercu"] = () => {
  const crumbs = ["Infrastructures sanitaires", "État du parc"];
  const et = `<div class="ph"><div class="ph-tag">Direction des Infrastructures, des Équipements et de la Maintenance · DIEM</div>
    <div class="ph-title">État du parc sanitaire</div>`;
  if (!INFRA) return { crumbs, html: et + `<div class="ph-sub">Relevé en cours de chargement.</div></div>` };
  const M = INFRA.meta;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const pCs = M.cs.bon / M.cs.total * 100, pHd = M.hd.bon / M.hd.total * 100;

  /* Le parc se lit du sommet vers la base : un hopital de province degrade
     prive une province entiere de son recours, un centre de sante degrade
     prive une aire. Les volumes vont dans l'autre sens. */
  const cascade = [
    { l: "Hôpitaux de province", bon: M.hp.bon, tot: M.hp.total, p: M.hp.bon / M.hp.total * 100,
      d: M.hp.partiel + " partiellement endommagés" },
    { l: "Hôpitaux de district", bon: M.hd.bon, tot: M.hd.total, p: pHd,
      d: M.hd.mauvais + " en mauvais état" },
    { l: "Centres de santé", bon: M.cs.bon, tot: M.cs.total, p: pCs,
      d: nb(M.cs.mauvais) + " en mauvais état" }
  ];
  const casc = cascade.map(x => `
    <div class="inf-c">
      <div class="inf-c-h"><span class="inf-c-l">${x.l}</span>
        <span class="inf-c-v">${nb(x.bon)} sur ${nb(x.tot)} en bon état</span></div>
      <div class="inf-c-b"><span style="width:${x.p.toFixed(1)}%;background:${infraCoul(x.p)}"></span></div>
      <div class="inf-c-d">${d1(x.p)} % du parc · ${x.d}</div>
    </div>`).join("");

  const prov = INFRA.provinces.slice().sort((a, b) => infraPart(a, "cs") - infraPart(b, "cs"));
  const bas = prov.slice(0, 6), haut = prov.slice(-4).reverse();

  return { crumbs, html: et + `<div class="ph-sub">Relevé ${M.annee} de la ${M.source.split(" (")[0].toLowerCase()}.
      ${nb(M.cs.total + M.hd.total + M.hp.total)} structures recensées aux trois échelons de l'offre.
      Les valeurs sont celles du relevé, aucune n'est redressée.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Centres de santé en bon état", d1(pCs), " %", nb(M.cs.bon) + " sur " + nb(M.cs.total) + " recensés",
          nb(M.cs.mauvais) + " à réhabiliter", "flat", infraRag(pCs), true)}
        ${kpi("Hôpitaux de district en bon état", d1(pHd), " %", M.hd.bon + " sur " + M.hd.total,
          M.hd.mauvais + " en mauvais état", "flat", infraRag(pHd), true)}
        ${kpi("Hôpitaux de province en bon état", M.hp.bon, " /" + M.hp.total, "Un par province",
          M.hp.partiel + " partiellement endommagés", "flat", infraRag(M.hp.bon / M.hp.total * 100), true)}
        ${kpi("Structures à réhabiliter", nb(M.cs.mauvais + M.hd.mauvais + M.hp.partiel), "", "Tous échelons confondus",
          "—", "flat", "red", true)}
      </div>
      ${card("État du parc par échelon", "Part en bon état à chaque échelon de l'offre",
        `<div class="inf-casc">${casc}</div>`,
        (() => {
          /* Le commentaire est deduit des valeurs plutot qu'ecrit d'avance :
             l'ordre des echelons n'a rien de monotone et depend du releve. */
          const tri = cascade.slice().sort((a, b) => a.p - b.p);
          const bas = tri[0], haut = tri[tri.length - 1];
          const monotone = cascade[0].p >= cascade[1].p && cascade[1].p >= cascade[2].p;
          const roleBas = { "Hôpitaux de province": "le recours de dernier ressort d'une province entière",
            "Hôpitaux de district": "le pivot du système de référence, là où sont pratiqués la chirurgie d'urgence et les accouchements compliqués",
            "Centres de santé": "le premier contact et le seul échelon qui couvre le territoire" }[bas.l];
          return `${d1(cascade[0].p)} % des hôpitaux de province sont en bon état, ${d1(cascade[1].p)} % des hôpitaux de
            district, ${d1(cascade[2].p)} % des centres de santé.
            ${monotone
              ? "La dégradation s'aggrave à mesure qu'on descend vers l'échelon le plus proche des populations."
              : "L'état ne se dégrade pas régulièrement du sommet vers la base : c'est l'échelon des " +
                bas.l.toLowerCase() + " qui est le plus atteint, entre deux échelons mieux tenus."}
            L'échelon le plus dégradé est ${roleBas}. Un patient qui y est référé depuis un centre de santé en bon
            état arrive dans une structure qui l'est moins : la chaîne de soins ne vaut que par son maillon le plus
            faible, et ${d1(haut.p - bas.p)} points séparent ici le mieux tenu du plus dégradé.`;
        })())}
      ${card("Provinces les plus éloignées d'un parc utilisable", "Part de centres de santé en bon état, six provinces les plus basses", `
        <table class="dt"><thead><tr><th>Province</th><th style="text-align:right">CS en bon état</th>
          <th style="text-align:right">Part</th><th style="text-align:right">CS à réhabiliter</th><th>Hôpital de province</th></tr></thead>
        <tbody>${bas.map(p => `<tr><td class="l"><strong>${p.nom}</strong></td>
          <td class="num">${p.cs_bon} / ${p.cs_total}</td>
          <td class="num"><span class="pill ${infraRag(infraPart(p, "cs"))}">${d1(infraPart(p, "cs"))} %</span></td>
          <td class="num">${p.cs_mauvais}</td>
          <td>${p.hp_nom} · ${p.hp_etat === "bon" ? "bon état" : "partiellement endommagé"}</td></tr>`).join("")}</tbody></table>`,
        "")}
    </div>` };
};

/* ==============================================================
   INFRASTRUCTURES · EQUIPEMENTS ET MOBILITE
   Le besoin se calcule depuis le parc deja recense, la disponibilite
   se releve. Le premier est donc etabli, la seconde attendue : le
   tableau porte le denominateur et laisse le numerateur en ND
   jusqu'a transmission, sans estimation intermediaire.
============================================================== */

/* Regles de dimensionnement. Ce ne sont pas des normes nationales : ce
   sont les hypotheses retenues pour chiffrer un besoin, a arreter avec la
   direction. Chacune dit sur quelle base elle compte, de sorte qu'un
   changement de regle se lise dans le resultat. */
const INFRA_REGLES = {
  ambulance: [
    { cle: "hd", lib: "Une par hôpital de district", base: p => p.hd_total,
      det: "Le district sanitaire est l'échelon de la référence : l'ambulance y est rattachée à l'hôpital qui reçoit." },
    { cle: "hd2", lib: "Deux par hôpital de district", base: p => p.hd_total * 2,
      det: "Un véhicule en service et un en relais, pour que la panne de l'un ne suspende pas la référence." },
    { cle: "pop", lib: "Une pour 50 000 habitants", base: () => null,
      det: "Règle démographique. Elle reste en ND : la population provinciale n'est pas versée au dépôt." }
  ],
  moto: [
    { cle: "cs", lib: "Une par centre de santé", base: p => p.cs_total,
      det: "La moto sert la supervision et le rattrapage vaccinal depuis le centre de santé." },
    { cle: "csbon", lib: "Une par centre de santé en bon état", base: p => p.cs_bon,
      det: "Restreint le besoin aux structures en mesure de fonctionner." }
  ],
  solaire: [
    { cle: "cs", lib: "Un par centre de santé", base: p => p.cs_total,
      det: "Chaîne du froid et éclairage des accouchements de nuit, sur chaque site de premier contact." },
    { cle: "tout", lib: "Un par structure, tous échelons", base: p => p.cs_total + p.hd_total + 1,
      det: "Étend le besoin aux hôpitaux de district et à l'hôpital de province." }
  ]
};
const INFRA_EQ = {
  ambulance: { lib: "Ambulances", court: "ambulance", u: "véhicules",
    champs: "parc total, véhicules en panne, véhicules en activité, date du dernier contrôle" },
  moto: { lib: "Motos", court: "moto", u: "motos",
    champs: "motos affectées par centre de santé, motos en panne" },
  solaire: { lib: "Kits solaires", court: "kit solaire", u: "kits",
    champs: "kits installés, kits en panne, structures raccordées au réseau" }
};
function setInfraEq(v) { state.infraEq = v; state.infraRegle = null; renderMain(); }
function setInfraRegle(v) { state.infraRegle = v; renderMain(); }

VIEWS["diem-equip"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Équipements et mobilité"];
  const et = `<div class="ph"><div class="ph-tag">Infrastructures sanitaires · DIEM</div>
    <div class="ph-title">Équipements et mobilité</div>`;
  if (!INFRA) return { crumbs, html: et + `<div class="ph-sub">Relevé en cours de chargement.</div></div>` };
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const eq = state.infraEq || "ambulance";
  const regles = INFRA_REGLES[eq];
  const reg = regles.find(r => r.cle === state.infraRegle) || regles[0];
  const E = INFRA_EQ[eq];
  /* Les valeurs relevees, si la direction les a versees. En leur absence
     l'ensemble du volet disponibilite reste en ND. */
  const dispo = (INFRA.equipements && INFRA.equipements[eq]) || null;

  const lignes = INFRA.provinces.slice().sort((a, b) => (reg.base(b) || 0) - (reg.base(a) || 0)).map(p => {
    const besoin = reg.base(p);
    const d = dispo && dispo[p.id];
    const parc = d ? d.parc : null, panne = d ? d.panne : null;
    const actif = (parc != null && panne != null) ? parc - panne : null;
    const ecart = (besoin != null && actif != null) ? actif - besoin : null;
    const couv = (besoin && actif != null) ? actif / besoin * 100 : null;
    return `<tr>
      <td class="l"><strong>${p.nom}</strong></td>
      <td class="num">${besoin == null ? "ND" : nb(besoin)}</td>
      <td class="num">${parc == null ? "ND" : nb(parc)}</td>
      <td class="num">${panne == null ? "ND" : nb(panne)}</td>
      <td class="num">${actif == null ? "ND" : nb(actif)}</td>
      <td class="num">${couv == null ? "ND" : `<span class="pill ${couv >= 90 ? "green" : couv >= 60 ? "yellow" : couv >= 30 ? "orange" : "red"}">${d1(couv)} %</span>`}</td>
      <td class="num">${ecart == null ? "ND" : (ecart >= 0 ? "+" : "") + nb(ecart)}</td>
    </tr>`;
  }).join("");

  const totBesoin = INFRA.provinces.reduce((a, p) => { const b = reg.base(p); return b == null ? a : a + b; }, 0);
  const besoinConnu = reg.base(INFRA.provinces[0]) != null;

  const ongEq = Object.keys(INFRA_EQ).map(k =>
    `<button class="chc-tab ${eq === k ? "on" : ""}" onclick="setInfraEq('${k}')">${INFRA_EQ[k].lib}</button>`).join("");
  const ongReg = regles.map(r =>
    `<button class="chc-tab ${reg.cle === r.cle ? "on" : ""}" onclick="setInfraRegle('${r.cle}')">${r.lib}</button>`).join("");

  return { crumbs, html: et + `<div class="ph-sub">Le besoin se calcule depuis le parc déjà recensé, la disponibilité se relève.
      Le premier est établi, la seconde attendue : le tableau porte le dénominateur et laisse le numérateur en ND
      jusqu'à transmission, sans estimation intermédiaire.</div></div>
    <div class="content">
      <div class="chc-tabs">${ongEq}</div>
      <div class="chc-tabs cad-tabs" style="margin-top:10px">${ongReg}</div>
      <div class="kpi-grid">
        ${kpi("Besoin national", besoinConnu ? nb(totBesoin) : null, " " + E.u, reg.lib.toLowerCase(),
          besoinConnu ? "calculé sur le parc recensé" : "règle non calculable", "flat", besoinConnu ? "" : "na", true)}
        ${kpi("Parc en place", dispo ? null : null, "", "Relevé attendu de la DIEM", "—", "flat", "na", true)}
        ${kpi(E.lib + " en panne", null, "", "Relevé attendu de la DIEM", "—", "flat", "na", true)}
        ${kpi("Taux de couverture du besoin", null, " %", "Parc en activité rapporté au besoin", "—", "flat", "na", true)}
      </div>
      ${card("Besoin et disponibilité par province", reg.lib + " · " + E.u, `
        <div class="cid-table-defile"><table class="dt"><thead><tr>
          <th>Province</th><th style="text-align:right">Besoin</th><th style="text-align:right">Parc</th>
          <th style="text-align:right">En panne</th><th style="text-align:right">En activité</th>
          <th style="text-align:right">Couverture</th><th style="text-align:right">Écart au besoin</th></tr></thead>
        <tbody>${lignes}</tbody></table></div>`,
        `${reg.det} ${besoinConnu
          ? `Le besoin national s'établit à ${nb(totBesoin)} ${E.u} sous cette règle. Changer de règle change le besoin sans rien changer au parc : c'est pourquoi la règle est affichée avec le résultat plutôt que fixée dans le code.`
          : `Cette règle ne peut pas être appliquée : la population provinciale n'est pas versée au dépôt. Elle figure ici pour que la demande soit nommée.`}
         Les colonnes de disponibilité restent en ND : elles s'afficheront d'elles-mêmes dès que le relevé sera transmis, sans nouvelle intervention.`)}
      ${card("Données à obtenir", "Champs attendus, par échelon de relevé", `
        <table class="dt"><thead><tr><th>Objet</th><th>Champs</th><th>Échelon</th><th>Interlocuteur</th></tr></thead><tbody>
          ${Object.keys(INFRA_EQ).map(k => `<tr><td class="l"><strong>${INFRA_EQ[k].lib}</strong></td>
            <td>${INFRA_EQ[k].champs}</td><td>${k === "ambulance" ? "district" : "centre de santé"}</td><td>DIEM</td></tr>`).join("")}
          <tr><td class="l"><strong>Population provinciale</strong></td><td>population totale par province, année de projection</td>
            <td>province</td><td>INSEED, via la DPSIS</td></tr>
          <tr><td class="l"><strong>Fonctionnalité des services</strong></td>
            <td>par hôpital de district : bloc opératoire, maternité, laboratoire, imagerie, banque de sang, oxygène</td>
            <td>hôpital de district</td><td>DIEM et DOSS</td></tr>
        </tbody></table>`,
        "")}
    </div>` };
};

/* ==============================================================
   INFRASTRUCTURES · FONCTIONNALITE DES HOPITAUX DE DISTRICT
   Un hopital debout n'est pas un hopital qui opere. L'etat du bati
   et la fonctionnalite des services sont deux mesures distinctes :
   la seconde reste a relever.
============================================================== */
const INFRA_SERVICES = [
  { cle: "bloc", lib: "Bloc opératoire", det: "Césarienne et chirurgie d'urgence" },
  { cle: "mat", lib: "Maternité", det: "Accouchements assistés et soins obstétricaux d'urgence" },
  { cle: "labo", lib: "Laboratoire", det: "Analyses de base et confirmation biologique" },
  { cle: "img", lib: "Imagerie", det: "Radiologie et échographie" },
  { cle: "sang", lib: "Banque de sang", det: "Transfusion, condition de la césarienne sécurisée" },
  { cle: "oxy", lib: "Oxygène médical", det: "Réanimation et prise en charge respiratoire" }
];

VIEWS["diem-fonct"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Fonctionnalité des HD"];
  const et = `<div class="ph"><div class="ph-tag">Infrastructures sanitaires · DIEM</div>
    <div class="ph-title">Fonctionnalité des services des hôpitaux de district</div>`;
  if (!INFRA) return { crumbs, html: et + `<div class="ph-sub">Relevé en cours de chargement.</div></div>` };
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const F = INFRA.fonctionnalite || null;
  const M = INFRA.meta;

  const tri = INFRA.provinces.slice().sort((a, b) => b.hd_total - a.hd_total);
  const lignes = tri.map(p => {
    const f = F && F[p.id];
    return `<tr><td class="l"><strong>${p.nom}</strong></td>
      <td class="num">${p.hd_total}</td>
      <td class="num">${p.hd_bon} / ${p.hd_total}</td>
      ${INFRA_SERVICES.map(sv => {
        const v = f ? f[sv.cle] : null;
        return `<td class="num">${v == null ? '<span class="dsr-o">ND</span>'
          : `<span class="pill ${v / p.hd_total >= 0.9 ? "green" : v / p.hd_total >= 0.6 ? "yellow" : v / p.hd_total >= 0.3 ? "orange" : "red"}">${v} / ${p.hd_total}</span>`}</td>`;
      }).join("")}</tr>`;
  }).join("");

  return { crumbs, html: et + `<div class="ph-sub">Un hôpital debout n'est pas un hôpital qui opère.
      L'état du bâti est relevé, la fonctionnalité des services ne l'est pas encore : les ${M.hd.total} hôpitaux
      de district figurent ici avec leur état connu et les six services dont la présence conditionne leur rôle
      dans la référence.</div></div>
    <div class="content">
      <div class="kpi-grid">
        ${kpi("Hôpitaux de district", M.hd.total, "", "Un par district sanitaire", "—", "flat", "", true)}
        ${kpi("En bon état", M.hd.bon, " /" + M.hd.total, d1(M.hd.bon / M.hd.total * 100) + " % du parc",
          "état du bâti", "flat", infraRag(M.hd.bon / M.hd.total * 100), true)}
        ${kpi("Services relevés", F ? null : 0, " /" + INFRA_SERVICES.length, "Bloc, maternité, laboratoire, imagerie, sang, oxygène",
          F ? "—" : "relevé de fonctionnalité attendu", "flat", "na", true)}
        ${kpi("Hôpitaux pleinement fonctionnels", null, "", "Six services présents et en marche", "—", "flat", "na", true)}
      </div>
      ${card("Services attendus dans un hôpital de district", "Fonctionnalité par service", `
        <table class="dt"><thead><tr><th>Service</th><th>Ce qu'il conditionne</th><th style="text-align:right">Hôpitaux couverts</th></tr></thead>
        <tbody>${INFRA_SERVICES.map(sv => `<tr><td class="l"><strong>${sv.lib}</strong></td><td>${sv.det}</td>
          <td class="num"><span class="dsr-o">ND</span></td></tr>`).join("")}</tbody></table>`,
        "")}
      ${card("Grille par province", "État du bâti relevé, fonctionnalité en attente", `
        <div class="cid-table-defile"><table class="dt"><thead><tr>
          <th>Province</th><th style="text-align:right">HD</th><th style="text-align:right">Bâti en bon état</th>
          ${INFRA_SERVICES.map(sv => `<th style="text-align:right">${sv.lib}</th>`).join("")}</tr></thead>
        <tbody>${lignes}</tbody></table></div>`,
        `${(M.hd.mauvais)} hôpitaux sont en mauvais état, ce qui donne une borne haute au nombre d'hôpitaux
         pleinement fonctionnels sans en donner la valeur.`)}
    </div>` };
};

/* ==============================================================
   INFRASTRUCTURES · ANALYSE APPROFONDIE
   Le releve dit l'etat du parc. Cette vue confronte cet etat a ce
   qu'il commande : la coherence entre echelons dans une meme
   province, la concentration du besoin, et le rapport entre l'etat
   du bati et l'activite qui s'y tient.
============================================================== */
VIEWS["diem-dd"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Analyse approfondie"];
  const et = `<div class="ph"><div class="ph-tag">Analyse approfondie · Infrastructures</div>
    <div class="ph-title">Analyse approfondie du parc sanitaire</div>`;
  if (!INFRA) return { crumbs, html: et + `<div class="ph-sub">Relevé en cours de chargement.</div></div>` };
  const M = INFRA.meta, PR = INFRA.provinces;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");

  /* --- 1. Coherence entre echelons d'une meme province --- */
  const coh = PR.map(p => ({ p, cs: infraPart(p, "cs"), hd: infraPart(p, "hd"), hp: p.hp_etat }))
    .map(x => Object.assign(x, { ecart: x.cs - x.hd }));
  const divergent = coh.slice().sort((a, b) => Math.abs(b.ecart) - Math.abs(a.ecart)).slice(0, 6);
  const cohMoy = coh.reduce((a, x) => a + Math.abs(x.ecart), 0) / coh.length;
  /* Correlation de rang entre l'etat des centres de sante et celui des
     hopitaux de district : une province degradee l'est-elle a tous les
     echelons, ou la degradation frappe-t-elle un echelon a la fois ? */
  const rg = (arr, cle) => { const t = arr.slice().sort((a, b) => a[cle] - b[cle]);
    const m = {}; t.forEach((x, i) => { m[x.p.id] = i + 1; }); return m; };
  const rCs = rg(coh, "cs"), rHd = rg(coh, "hd");
  const n = coh.length;
  const sd2 = coh.reduce((a, x) => a + Math.pow(rCs[x.p.id] - rHd[x.p.id], 2), 0);
  const rho = 1 - 6 * sd2 / (n * (n * n - 1));

  /* --- 2. Concentration du besoin de rehabilitation --- */
  const bes = PR.map(p => ({ p, n: p.cs_mauvais + p.hd_mauvais + (p.hp_etat === "bon" ? 0 : 1) }))
    .sort((a, b) => b.n - a.n);
  const totBes = bes.reduce((a, x) => a + x.n, 0);
  let cum = 0, n80 = 0;
  for (const x of bes) { cum += x.n; n80++; if (cum >= 0.8 * totBes) break; }
  const part5 = bes.slice(0, 5).reduce((a, x) => a + x.n, 0) / totBes * 100;

  /* --- 3. Etat du bati et charge d'activite --- */
  const dens = PR.map(p => ({ p, cs: p.cs_total, part: infraPart(p, "cs") }))
    .sort((a, b) => b.cs - a.cs);
  const gros = dens.slice(0, 8);
  const partGros = gros.reduce((a, x) => a + x.p.cs_bon, 0) / gros.reduce((a, x) => a + x.p.cs_total, 0) * 100;
  const petits = dens.slice(-8);
  const partPetits = petits.reduce((a, x) => a + x.p.cs_bon, 0) / petits.reduce((a, x) => a + x.p.cs_total, 0) * 100;

  /* --- 4. Croisement a la maille du district --- */
  /* Le releve des hopitaux nomme les districts : les deux sources se
     croisent donc au district et non seulement a la province. C'est la
     bonne maille, un district etant l'unite ou l'hopital et le reseau de
     centres de sante forment un meme dispositif de soins. */
  const CR = M.croisement || {};
  const dsAp = (INFRA.districts || []).filter(x => x.hd && x.t);
  const partCs = x => x.b / x.t * 100;
  const medCs = (() => { const v = dsAp.map(partCs).sort((a, b) => a - b);
    if (!v.length) return null;
    return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; })();
  const quad = { bh: [], bb: [], mh: [], mb: [] };
  dsAp.forEach(x => {
    const haut = partCs(x) >= medCs;
    quad[(x.hd === "bon" ? "b" : "m") + (haut ? "h" : "b")].push(x);
  });
  /* Phi : lien entre l'etat de l'hopital et celui de son reseau, sur le
     tableau deux par deux. Il dit si les deux echelons d'un meme district
     se degradent ensemble. */
  const a11 = quad.bh.length, a10 = quad.bb.length, a01 = quad.mh.length, a00 = quad.mb.length;
  const den = Math.sqrt((a11 + a10) * (a01 + a00) * (a11 + a01) * (a10 + a00));
  const phi = den ? (a11 * a00 - a10 * a01) / den : null;
  const nomP = {}; PR.forEach(p => { nomP[p.id] = p.nom; });
  const pires = quad.mb.slice().sort((x, y) => partCs(x) - partCs(y)).slice(0, 8);

  /* --- 5. Ecarts de perimetre entre les deux releves --- */
  const nDsCs = M.n_districts_liste, nDsHd = M.hd.total;
  const AN2 = M.anomalies || { doublon_district: {}, cs_nommes: {} };
  AN2.doublon = AN2.doublon_district || {};
  AN2.cs_nommes = AN2.cs_nommes || {};

  const tblCoh = divergent.map(x => `
    <tr><td class="l"><strong>${x.p.nom}</strong></td>
      <td class="num">${d1(x.cs)} %</td><td class="num">${d1(x.hd)} %</td>
      <td class="num" style="color:${Math.abs(x.ecart) > 25 ? "#B3372F" : "var(--body)"}">${x.ecart > 0 ? "+" : ""}${d1(x.ecart)}</td>
      <td>${x.hp === "bon" ? "bon état" : "partiellement endommagé"}</td>
      <td class="l">${x.ecart > 0 ? "Hôpitaux de district plus dégradés que le réseau de proximité"
        : "Réseau de proximité plus dégradé que les hôpitaux de district"}</td></tr>`).join("");

  const tblBes = bes.slice(0, 10).map(x => `
    <tr><td class="l"><strong>${x.p.nom}</strong></td>
      <td class="num">${x.p.cs_mauvais}</td><td class="num">${x.p.hd_mauvais}</td>
      <td class="num">${x.p.hp_etat === "bon" ? "—" : "1"}</td>
      <td class="num"><strong>${x.n}</strong></td>
      <td class="num">${d1(x.n / totBes * 100)} %</td></tr>`).join("");

  return { crumbs, html: et + `<div class="ph-sub">Le relevé dit l'état du parc. Ce qu'il commande se lit ailleurs :
      dans la cohérence entre échelons d'une même province, dans la concentration du besoin, et dans le rapport
      entre l'état du bâti et la taille du réseau qui s'y appuie.</div></div>
    <div class="content">
      ${card("Dégradation par province et par échelon", "Part en bon état des centres de santé et des hôpitaux de district, six provinces les plus divergentes", `
        <table class="dt"><thead><tr><th>Province</th><th style="text-align:right">Centres de santé</th>
          <th style="text-align:right">Hôpitaux de district</th><th style="text-align:right">Écart</th>
          <th>Hôpital de province</th><th>Lecture</th></tr></thead>
        <tbody>${tblCoh}</tbody></table>`,
        `${(rho > 0.5 ? "Les deux échelons se dégradent ensemble : le problème est provincial, il tient à la maintenance et au financement du parc dans son ensemble, et un plan par échelon manquerait sa cible."
           : rho > 0.2 ? "Le lien entre les deux échelons est faible : une province peut avoir un réseau de proximité correct et des hôpitaux de district dégradés, ou l'inverse. Le ciblage doit se faire par échelon et par province."
           : "Les deux échelons sont indépendants : l'état d'un réseau de proximité ne dit rien de celui des hôpitaux de district de la même province. Chaque échelon appelle son propre diagnostic.")}
         Les provinces listées ici sont celles où un plan calé sur un seul échelon manquerait l'essentiel du besoin.`)}

      ${card("Concentration du besoin de réhabilitation", "Structures à réhabiliter, tous échelons confondus, dix provinces les plus concernées", `
        <table class="dt"><thead><tr><th>Province</th><th style="text-align:right">CS</th><th style="text-align:right">HD</th>
          <th style="text-align:right">HP</th><th style="text-align:right">Total</th><th style="text-align:right">Part du besoin</th></tr></thead>
        <tbody>${tblBes}</tbody></table>`,
        `${(nb(totBes))} structures à réhabiliter sur l'ensemble du pays. ${(n80)} provinces sur vingt-trois en portent
         quatre cinquièmes, les cinq premières en portent ${(d1(part5))} %. ${(n80 <= 8 ? "La concentration est forte : un programme adressé à ces provinces couvrirait l'essentiel du besoin national."
           : "La concentration est modérée : le besoin est réparti, un programme géographiquement ciblé n'en couvrirait qu'une part.")}
         Le classement mêle des structures de coût très différent, un hôpital de district et un centre de santé ne se
         réhabilitant pas au même prix : il donne un ordre de grandeur du besoin et ne vaut pas enveloppe budgétaire.`)}

      ${card("État du parc selon la taille du réseau", "État du parc rapporté à la taille du réseau provincial", `
        <div class="ddx-stats">
          ${[["Huit provinces au réseau le plus dense", nb(gros.reduce((a, x) => a + x.cs, 0)) + " CS", d1(partGros) + " % en bon état"],
             ["Huit provinces au réseau le plus restreint", nb(petits.reduce((a, x) => a + x.cs, 0)) + " CS", d1(partPetits) + " % en bon état"],
             ["Écart entre les deux groupes", d1(Math.abs(partGros - partPetits)) + " points", partGros >= partPetits ? "à l'avantage des grands réseaux" : "à l'avantage des petits réseaux"]
            ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
        </div>
        <div class="ddx-barres">
          ${dens.map(x => `<div class="ddx-l"><div class="ddx-l-n">${x.p.nom}</div>
            <div class="ddx-l-b"><span style="width:${Math.max(2, Math.round(x.cs / dens[0].cs * 100))}%;background:${infraCoul(x.part)}"></span></div>
            <div class="ddx-l-v">${x.cs}</div></div>`).join("")}
        </div>`,
        `${(Math.abs(partGros - partPetits) < 5
           ? "Les deux groupes se tiennent : la taille du réseau n'explique pas son état, l'entretien ne suit ni la densité ni la dispersion."
           : partGros > partPetits
             ? "Les grands réseaux sont mieux entretenus que les petits, ce qui laisse les provinces les moins dotées avec un parc à la fois restreint et dégradé : le déficit s'y cumule."
             : "Les petits réseaux sont mieux entretenus, la charge d'entretien croissant plus vite que la capacité à la porter dans les provinces au réseau dense.")}`)}

      ${card("Hôpital de district et réseau de centres de santé", "Croisement de l'état de l'hôpital de district et de celui de son réseau de centres de santé", `
        <div class="ddx-stats">
          ${[["Hôpital en bon état, réseau au-dessus de la médiane", a11, "dispositif complet"],
             ["Hôpital en bon état, réseau en dessous", a10, "la référence tient, la proximité non"],
             ["Hôpital en mauvais état, réseau au-dessus", a01, "le premier contact tient, la référence non"],
             ["Hôpital en mauvais état, réseau en dessous", a00, "les deux échelons à reprendre"]
            ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
        </div>
        <table class="dt"><thead><tr><th>District</th><th>Province</th><th style="text-align:right">CS en bon état</th>
          <th style="text-align:right">Part</th><th>Hôpital de district</th></tr></thead>
        <tbody>${pires.map(x => `<tr><td class="l"><strong>${x.d}</strong></td><td>${nomP[x.p] || x.p}</td>
          <td class="num">${x.b} / ${x.t}</td>
          <td class="num"><span class="pill ${infraRag(partCs(x))}">${d1(partCs(x))} %</span></td>
          <td><span class="pill red">mauvais état</span></td></tr>`).join("")}</tbody></table>`,
        `${(a01 ? `À l'inverse, ${a01} districts ont un réseau au-dessus de la médiane et un hôpital en mauvais état : le patient y est identifié puis référé vers une structure qui ne peut pas le prendre.` : "")}`)}

      ${card("Périmètre et limites du relevé", "Périmètre et limites du relevé DIEM", `
        <div class="ddx-stats">
          ${[["Districts dans la liste des centres de santé", nDsCs, "dont un doublon"],
             ["Districts dans le relevé des hôpitaux", nDsHd, "un hôpital par district"],
             ["Districts croisés entre les deux sources", CR.apparies || 0, (CR.flous || 0) + " par rapprochement orthographique"],
             ["Centres de santé nommés", nb((AN2.cs_nommes.bon || 0) + (AN2.cs_nommes.mauvais || 0)),
              "pour " + nb(M.cs.total) + " comptés"],
             ["États relevés", "deux", "bon ou mauvais, sans degré"]
            ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
        </div>
        <div class="cid-res-note"><strong>Trois écarts relevés au contrôle, affichés sans correction.</strong>
          Le district d'${AN2.doublon.nom} figure sous ${AN2.doublon.provinces.join(" et ")} avec les mêmes effectifs,
          soit ${AN2.doublon.cs} centres de santé comptés deux fois dans le total national. ${AN2.doublon.note}
          Les listes nominatives totalisent ${nb(M.cs.total - (AN2.cs_nommes.bon + AN2.cs_nommes.mauvais))} centres de santé de moins
          que les colonnes de comptage : ${AN2.cs_nommes.bon} noms pour ${AN2.cs_nommes.bon_compte} comptés en bon état,
          ${AN2.cs_nommes.mauvais} pour ${AN2.cs_nommes.mauvais_compte} en mauvais état.
          ${CR.ndj_ecarte ? `Les ${CR.ndj_ecarte} districts de N'Djamena ne sont pas croisés : la liste des centres de santé les désigne par leur numéro d'arrondissement, le relevé des hôpitaux par des noms de quartier. Les deux nomenclatures ne se recouvrent pas et un rapprochement automatique y produirait des correspondances fausses.` : ""}
        </div>`,
        "")}
      ${diemRecoupement()}
    </div>` };
};

/* Recoupement entre les deux releves qui decrivent le meme reseau de
   structures : celui de la DIEM sur le bati, celui de l'inventaire de la
   chaine du froid sur l'equipement. Ils ne sont pas issus de la meme
   collecte et ne se recouvrent pas exactement ; l'ecart est une donnee de
   gouvernance, pas un defaut a masquer. */
function diemRecoupement() {
  if (!CCE || !INFRA) return "";
  const M = INFRA.meta, C = CCE.meta, N = CCE.national;
  const parc = M.cs.total + M.hd.total + M.hp.total;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const lignes = [
    ["Structures relevées", nb(parc) + " structures", nb(C.n_fosa) + " formations dotées",
     d1(C.n_fosa / parc * 100) + " % du parc porte au moins un appareil"],
    ["Districts couverts", nb(M.n_districts_liste), nb(C.n_districts),
     "Les arrondissements de N'Djamena sont découpés autrement dans les deux relevés"],
    ["Année de référence", String(M.annee), "Relevé 2024, version arrêtée au 26 mars 2026",
     "Deux ans séparent les deux photographies"],
    ["Unité décrite", "Le bâtiment et son état", "L'appareil et son état de marche",
     "Un bâtiment en mauvais état peut abriter un appareil qui marche, et l'inverse"]
  ];
  return card("Parc bâti et inventaire de la chaîne du froid",
    "Parc bâti de la DIEM et inventaire de la chaîne du froid, mis côte à côte",
    '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr><th>Dimension</th><th>Relevé DIEM</th>'
    + '<th>Inventaire chaîne du froid</th><th>Lecture</th></tr></thead><tbody>'
    + lignes.map(function (l) {
        return '<tr><td style="text-align:left">' + l[0] + '</td><td style="text-align:left">' + l[1]
          + '</td><td style="text-align:left">' + l[2] + '</td>'
          + '<td style="text-align:left;color:var(--muted)">' + l[3] + '</td></tr>';
      }).join("")
    + '</tbody></table></div>'
    + '',
    "");
}

VIEWS["diem-prov"] = () => {
  const crumbs = ["Infrastructures sanitaires", "Lecture provinciale"];
  const et = `<div class="ph"><div class="ph-tag">Infrastructures sanitaires · DIEM</div>
    <div class="ph-title">État du parc par province</div>`;
  if (!INFRA) return { crumbs, html: et + `<div class="ph-sub">Relevé en cours de chargement.</div></div>` };
  const niv = state.infraNiv || "cs";
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const onglets = `<div class="chc-tabs">${Object.keys(INFRA_NIV).map(k =>
    `<button class="chc-tab ${niv === k ? "on" : ""}" onclick="setInfraNiv('${k}')">${INFRA_NIV[k].lib}</button>`).join("")}</div>`;

  const tri = INFRA.provinces.slice().sort((a, b) =>
    niv === "hp" ? (a.hp_etat === b.hp_etat ? a.nom.localeCompare(b.nom) : a.hp_etat === "bon" ? 1 : -1)
                 : infraPart(a, niv) - infraPart(b, niv));
  const lignes = tri.map(p => niv === "hp"
    ? `<tr><td class="l"><strong>${p.nom}</strong></td><td>${p.hp_nom}</td>
        <td><span class="pill ${p.hp_etat === "bon" ? "green" : "red"}">${p.hp_etat === "bon" ? "bon état" : "partiellement endommagé"}</span></td></tr>`
    : `<tr><td class="l"><strong>${p.nom}</strong></td>
        <td class="num">${p[niv + "_bon"]}</td><td class="num">${p[niv + "_mauvais"]}</td><td class="num">${p[niv + "_total"]}</td>
        <td class="num"><span class="pill ${infraRag(infraPart(p, niv))}">${d1(infraPart(p, niv))} %</span></td></tr>`).join("");
  const entete = niv === "hp"
    ? `<tr><th>Province</th><th>Hôpital</th><th>État</th></tr>`
    : `<tr><th>Province</th><th style="text-align:right">Bon état</th><th style="text-align:right">Mauvais état</th>
       <th style="text-align:right">Total</th><th style="text-align:right">Part en bon état</th></tr>`;

  /* Districts, disponibles pour le seul echelon des centres de sante. */
  const ds = INFRA.districts.slice().sort((a, b) => (a.t ? a.b / a.t : 9) - (b.t ? b.b / b.t : 9)).slice(0, 12);
  const nomP = {}; INFRA.provinces.forEach(p => { nomP[p.id] = p.nom; });

  return { crumbs, html: et + `<div class="ph-sub">Le parc à chaque échelon, province par province.
      Les hôpitaux de province sont relevés en état, les deux autres échelons en effectifs.</div></div>
    <div class="content">
      ${onglets}
      <div class="g-2-1">
        ${card("Carte du parc · " + INFRA_NIV[niv].lib, niv === "hp" ? "Un hôpital par province" : "Part des structures en bon état",
          infraCarte(niv) + infraLegende(niv), "Source : relevé DIEM " + INFRA.meta.annee + ".")}
        ${card("Classement · " + INFRA_NIV[niv].lib, "De la province la plus dégradée à la mieux dotée",
          `<div class="cid-table-defile"><table class="dt"><thead>${entete}</thead><tbody>${lignes}</tbody></table></div>`, "")}
      </div>
      ${niv === "cs" ? card("Districts les plus dégradés", "Douze districts dont la part de centres de santé en bon état est la plus basse", `
        <table class="dt"><thead><tr><th>District</th><th>Province</th><th style="text-align:right">Bon état</th>
          <th style="text-align:right">Total</th><th style="text-align:right">Part</th></tr></thead>
        <tbody>${ds.map(x => `<tr><td class="l"><strong>${x.d}</strong></td><td>${nomP[x.p]}</td>
          <td class="num">${x.b}</td><td class="num">${x.t}</td>
          <td class="num"><span class="pill ${infraRag(x.t ? x.b / x.t * 100 : null)}">${d1(x.t ? x.b / x.t * 100 : null)} %</span></td></tr>`).join("")}</tbody></table>`,
        "") : ""}
    </div>` };
};
