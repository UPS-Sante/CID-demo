"use strict";
/* ==============================================================
   CHANTIER 10 · GRANDES REALISATIONS SANTE
   Le rendu reprend celui de la presentation : fond creme, chiffres
   tres grands en graisse serree, ocre pour l'ouvrage, bleu pour
   l'agent, vert pour le froid. Les autres sections du tableau de
   bord servent au pilotage et gardent leur sobriete ; celle-ci rend
   compte et assume un registre different.
============================================================== */
let C10 = null;
cidJSON("chantier10.json")
  .then(j => { C10 = j; if (String(state.sub).indexOf("c10") === 0) renderMain(); }).catch(() => {});

const C10_COUL = { or: "#D97B29", navy: "#0C2E5C", rouge: "#B3372F", vert: "#1E7A4C", brun: "#8A6A3C" };
function c10Nb(x) { return x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " "); }
function c10D1(x) { return x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ","); }
function c10RecTbl(rec) {
  return '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th>Grandeur</th><th>Présentation du chantier</th><th>Relevé instruit au tableau de bord</th><th>Lecture</th>'
    + '</tr></thead><tbody>'
    + rec.map(r => '<tr>' + r.map(x => '<td style="text-align:left">' + x + '</td>').join("") + '</tr>').join("")
    + '</tbody></table></div>';
}
function c10Ent() {
  return '<div class="c10-ent"><span>République du Tchad · Ministère de la Santé publique</span>'
    + '<span>Chantier 10</span></div>';
}

VIEWS["c10-traj"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Chantier 10 · Ouvrages livrés de 2022 à 2026"];
  const et = '<div class="ph"><div class="ph-tag">Infrastructures sanitaires · Chantier 10</div>'
    + '<div class="ph-title">172 ouvrages de santé livrés de 2022 à 2026</div>';
  if (!C10) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé en cours de chargement.</div></div>' };

  const T = C10.trajectoire;
  const an = Number(window.__c10An || 2026);
  const cur = T.filter(x => x.annee === an)[0] || T[T.length - 1];
  const M = C10.meta;

  /* Curseur d'annee : le cumul se lit en avancant, pas en comparant cinq
     graphiques cote a cote. */
  const curseur = '<div class="c10-annees">' + T.map(function (t) {
      return '<button class="c10-an' + (t.annee === an ? " on" : "") + '" onclick="window.__c10An='
        + t.annee + ';renderMain()">' + t.annee + '</button>';
    }).join("") + '</div>';

  const lignes = [
    { l: "Centres de santé", v: cur.cs, m: 118, c: C10_COUL.or },
    { l: "Centres médicaux", v: cur.cm, m: 21, c: C10_COUL.navy },
    { l: "Hôpitaux", v: cur.hop, m: 15, c: C10_COUL.rouge },
    { l: "Plateaux techniques", v: cur.pt, m: 18, c: C10_COUL.vert }
  ];
  const barres = lignes.map(function (x) {
      return '<div class="c10-lg' + (x.v ? "" : " off") + '">'
        + '<div class="c10-lg-n">' + x.v + '</div>'
        + '<div class="c10-lg-c"><div class="c10-lg-l">' + x.l + '</div>'
        + '<div class="c10-bar"><i style="width:' + (x.v / x.m * 100).toFixed(1)
        + '%;background:' + x.c + '"></i></div></div></div>';
    }).join("");

  /* Carte de couverture : elle ne porte pas un comptage mais une presence,
     seule information que le classeur donne sans ambiguite. */
  const pres = C10.presence;
  const paths = Object.keys(PROVINCE_PATHS).map(function (id) {
      const on = !!pres[id];
      return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + (on ? "#E8C9A0" : "#EBEDF0")
        + '" stroke="#FFFFFF" stroke-width="1.4"><title>' + cidProvNom(id)
        + (on ? " · ouvrages livrés : " + pres[id].join(" et ") : " · aucun ouvrage au classeur")
        + '</title></path>';
    }).join("");
  const lab = Object.keys(PROVINCE_PATHS).filter(id => !pres[id]).map(function (id) {
      const p = CID_CENTROIDES[id]; if (!p) return "";
      return '<g class="c10-map-vide" pointer-events="none"><text x="' + p[0] + '" y="' + p[1]
        + '" text-anchor="middle">' + cidProvNom(id) + '</text></g>';
    }).join("");
  const sans = Object.keys(PROVINCE_PATHS).filter(id => !pres[id]).map(cidProvNom);

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">Ces ouvrages ont été livrés '
      + 'entre 2022 et 2026, province par province. ' + c10Nb(M.construits) + ' ouvrages construits et équipés, '
      + c10Nb(M.rehabilites) + ' réhabilités et équipés.</div></div>'
      + '<div class="content"><div class="c10">'
      + c10Ent()
      + '<div class="c10-hero">'
      + '<div class="c10-hero-l">'
      + '<div class="c10-an-big">' + cur.annee + '</div>'
      + '<div class="c10-an-lib">cumul des ouvrages livrés</div>'
      + '<div class="c10-tot"><span class="c10-tot-n">' + cur.total + '</span>'
      + '<span class="c10-tot-u">ouvrages</span>'
      + '<span class="c10-tot-r">sur 172 à horizon 2026</span></div>'
      + '<div class="c10-bar big"><i style="width:' + (cur.total / 172 * 100).toFixed(1) + '%"></i></div>'
      + barres
      + '<p class="c10-note">' + cur.note + '</p>'
      + '</div>'
      + '<div class="c10-hero-r">'
      + '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte">' + paths + lab + '</svg>'
      + '<div class="c10-src">Provinces ayant reçu au moins un ouvrage · source : classeur de détail du Chantier 10</div>'
      + '</div></div>'
      + curseur
      + ""
      + '</div></div>'
  };
};

VIEWS["c10-compo"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Chantier 10 · Composition et financement"];
  const et = '<div class="ph"><div class="ph-tag">Infrastructures sanitaires · Chantier 10</div>'
    + '<div class="ph-title">Composition des 172 ouvrages</div>';
  if (!C10) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé en cours de chargement.</div></div>' };

  const M = C10.meta, P = C10.portee, F = C10.financement;
  const maxF = F[0].n;
  const nat = F.filter(f => f.nat).reduce((a, b) => a + b.n, 0);

  const compo = '<div class="c10-grid3">' + C10.composition.map(function (x) {
      return '<div class="c10-item"><i style="background:' + C10_COUL[x.coul] + '"></i>'
        + '<div class="c10-item-n">' + x.n + '</div>'
        + '<div class="c10-item-l">' + x.lib + '</div>'
        + '<div class="c10-item-d">' + x.det + '</div></div>';
    }).join("") + '</div>';

  const finBar = '<div class="c10-fin">' + F.map(function (f) {
      return '<div class="c10-fin-r' + (f.nat ? " nat" : "") + '">'
        + '<div class="c10-fin-l">' + f.lib + '</div>'
        + '<div class="c10-fin-b"><i style="width:' + (f.n / maxF * 100).toFixed(1) + '%"></i></div>'
        + '<div class="c10-fin-n">' + f.n + '</div></div>';
    }).join("") + '</div>';

  const recapTbl = ["construction", "rehabilitation"].map(function (k) {
      const R = C10.recap[k];
      return '<div><div class="c10-sub">' + (k === "construction" ? "Construction et équipement" : "Réhabilitation et équipement")
        + ' · ' + R.total + '</div><table class="ec-tbl"><tbody>'
        + R.lignes.map(l => '<tr><td style="text-align:left">' + l[0] + '</td><td>' + l[1] + '</td></tr>').join("")
        + '<tr style="font-weight:700"><td style="text-align:left">Total</td><td>' + R.total + '</td></tr>'
        + '</tbody></table></div>';
    }).join("");

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">' + c10Nb(M.total) + ' ouvrages livrés, dont ' + c10Nb(M.construits)
      + ' construits et équipés et ' + c10Nb(M.rehabilites) + ' réhabilités et équipés.</div></div>'
      + '<div class="content"><div class="c10">'
      + c10Ent()
      + '<div class="c10-head">'
      + '<div class="c10-head-n">' + M.total + '</div>'
      + '<div class="c10-head-t">ouvrages livrés · <b>' + M.construits + ' construits et équipés</b> · <b>'
      + M.rehabilites + ' réhabilités et équipés</b></div></div>'
      + '<div class="c10-bar big split"><i style="width:' + (M.construits / M.total * 100).toFixed(1) + '%"></i></div>'
      + compo
      + card("1,28 million de Tchadiens", "Population relevant désormais d'un centre construit ou réhabilité",
          '<div class="c10-portee">'
          + '<div><div class="c10-p-n">' + c10D1(P.part_pays) + ' %</div><div class="c10-p-l">de la population du pays</div></div>'
          + '<div><div class="c10-p-n">' + c10Nb(P.naissances) + '</div><div class="c10-p-l">naissances attendues chaque année dans les aires desservies</div></div>'
          + '<div><div class="c10-p-n">' + P.aires + '</div><div class="c10-p-l">aires de santé concernées, dans ' + P.provinces + ' provinces et à N\'Djamena</div></div>'
          + '</div>', P.note)
      + card("Ouvrages par source de financement",
          "Nombre d'ouvrages par source de financement",
          ''
          + finBar,
          "")
      + card("Les deux récapitulatifs du classeur",
          "Totaux du classeur de détail, ligne à ligne",
          '<div class="c10-grid2">' + recapTbl + '</div>',
          "")
      + ((typeof CCE !== "undefined" && CCE) ? card(
          "Parc froid : présentation et inventaire",
          "Grandeurs communes aux deux sources, posées côte à côte",
          c10RecTbl([
            ["Équipements de chaîne du froid", "2 750 (présentation)",
             c10Nb(CCE.meta.n_equipements) + " (inventaire national)",
             "Sept appareils d'écart, sans incidence sur les parts."],
            ["Part en bon état", "91 % (présentation)",
             c10D1(CCE.national.part_fonct) + " % (inventaire national)", "Concordant."],
            ["Formations équipées", "81 %, soit 1 783 sur 2 204 inventoriées (présentation)",
             c10D1(CCE.meta.n_fosa / 2762 * 100) + " %, soit " + c10Nb(CCE.meta.n_fosa) + " sur 2 762 au parc DIEM",
             "Même numérateur ou presque, dénominateur différent : les formations inventoriées d'un côté, "
             + "le parc de structures de l'autre. Les deux taux sont justes et ne répondent pas à la même question."]
          ]),
          "") : "")
      + aiBox("Un poste hors décompte",
          C10.hors_decompte.n + " " + C10.hors_decompte.lib.toLowerCase() + " figurent au classeur sur une ligne "
          + "multiprovinciale, en " + C10.hors_decompte.annee + ", sur " + C10.hors_decompte.fin.toLowerCase()
          + ". Elles n'entrent ni dans le récapitulatif de " + M.construits + " ni dans les " + M.total
          + " publiés. Le poste est réel et important ; il est signalé ici plutôt qu'ajouté à un total qui ne le porte pas.",
          "Signalement")
      + '</div></div>'
  };
};

VIEWS["c10-moyens"] = function () {
  const crumbs = ["Ressources humaines", "Chantier 10 · Intégrations à la fonction publique"];
  const et = '<div class="ph"><div class="ph-tag">Ressources humaines · Chantier 10</div>'
    + '<div class="ph-title">Intégrations à la fonction publique</div>';
  if (!C10) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé en cours de chargement.</div></div>' };

  const R = C10.rh, V = R.vagues;
  const maxV = Math.max.apply(null, V.map(v => v.n));
  const vagues = '<div class="c10-grid3 vag">' + V.map(function (v) {
      return '<div><div class="c10-vag" style="height:' + (v.n / maxV * 130).toFixed(0) + 'px;background:'
        + (v.avant ? "#B4C2D8" : (v.lib.indexOf("2025") >= 0 ? C10_COUL.navy : "#B4C2D8")) + '"></div>'
        + '<div class="c10-vag-n"' + (v.lib.indexOf("2025") >= 0 ? ' style="color:' + C10_COUL.navy + '"' : '') + '>'
        + c10Nb(v.n) + '</div>'
        + '<div class="c10-vag-l">' + v.lib + '</div>'
        + '<div class="c10-vag-d">agents intégrés</div></div>';
    }).join("") + '</div>';

  /* Recoupements avec les jeux deja instruits dans le tableau de bord.
     La presentation et les releves ne disent pas toujours la meme chose ;
     les deux valeurs sont posees cote a cote. */
  const rec = [];
  if (typeof RHQ !== "undefined" && RHQ) {
    rec.push(["Effectif total en poste", "10 870 agents (présentation)",
      c10Nb(RHQ.meta.total) + " agents (relevé DRHFP 2026)",
      "Deux relevés de la direction, deux périmètres. Instruit sous Qualifications."]);
  }
  const recTbl = rec.length ? c10RecTbl(rec) : "";

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">Les financements ont porté sur les bâtiments. L\'État a, dans le même temps, recruté et '
      + 'titularisé ceux qui y soignent, et équipé la chaîne qui porte les vaccins jusqu\'à eux.</div></div>'
      + '<div class="content"><div class="c10">'
      + c10Ent()
      + '<div class="c10-head navy">'
      + '<div class="c10-head-n">' + c10Nb(R.total) + '</div>'
      + '<div class="c10-head-t">agents de santé intégrés à la fonction publique en trois vagues, dont <b>'
      + c10Nb(R.depuis_chantier) + ' depuis le lancement du chantier</b></div></div>'
      + card("Trois vagues d'intégration", "Agents intégrés à la fonction publique",
          vagues,
          `${(R.note)}`)
      + (recTbl ? card("Comparaison de la présentation et des relevés",
          "Grandeurs communes aux deux sources, posées côte à côte", recTbl,
          "") : "")
      + ''
      + '</div></div>'
  };
};

VIEWS["dpml-dispo"] = () => {
  const crumbs = ["Logistique · Intrants", "Stocks de fin de mois"];
  const et = `<div class="ph"><div class="ph-tag">Logistique · DGPML</div><div class="ph-title">Stocks de fin de mois des médicaments</div>`;
  if (!DPML) return { crumbs, html: et + `<div class="ph-sub">Données DGPML en cours de chargement.</div></div>` };
  const prods = DPML.produits;
  if (!window.__dpmlProd || !prods.some(p => p.code === window.__dpmlProd)) window.__dpmlProd = "trac_amox_ad";
  const prod = prods.find(p => p.code === window.__dpmlProd);
  const derP = DPML.meta.stocks_mois_max;
  let per = cidPerCourante();
  const hors = state.periodMode !== "month" || per < "2026-01" || per > derP;
  const perAff = hors ? derP : per;

  const st = DPML.stocks[prod.code] || {};
  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const s = st[PROV_CANON[id]];
    valProv[id] = s && s[perAff] != null ? s[perAff] : null;
  });
  const natS = st["National"] || {};
  const natV = natS[perAff] != null ? natS[perAff] : null;
  const prec = natS[cidPrec(perAff)] != null ? natS[cidPrec(perAff)] : null;
  const delta = natV != null && prec ? Math.round((natV - prec) / prec * 100) : null;
  const renseignees = Object.values(valProv).filter(v => v != null).length;
  const aZero = Object.keys(valProv).filter(id => valProv[id] === 0);
  const negatives = Object.keys(valProv).filter(id => valProv[id] != null && valProv[id] < 0);

  const chips = cidChips(
    prods.map(p => ({ v: p.code, l: (p.groupe === "traceur" ? "◆ " : "") + p.libelle })),
    "__dpmlProd", prod.code);

  return { crumbs, html: et + `<div class="ph-sub">${hors ? `Aucun relevé pour ${periodLabel()} : affichage de ${cidMois(derP)}.` : `Relevé de ${cidMois(perAff)}.`} Le losange signale les quatre traceurs. Wadi Fira est absente de l'export source et reste en ND.</div></div>
    <div class="content">
      ${chips}
      <div class="kpi-grid">
        ${kpi("Stock national", natV == null ? null : cidFmtNb(natV), "unités", prod.libelle + " · " + cidMois(perAff), delta == null ? "" : (delta >= 0 ? "+" : "") + delta + "% vs mois précédent", delta == null ? "flat" : delta >= 0 ? "up" : "down", natV == null ? "na" : delta != null && delta <= -20 ? "orange" : "green")}
        ${kpi("Provinces renseignées", renseignees, "/ 22", "hors Wadi Fira, absente de la source", "", "flat", renseignees >= 20 ? "green" : renseignees >= 15 ? "yellow" : "orange")}
        ${kpi("Provinces à stock nul", aZero.length, "", aZero.length ? aZero.map(cidProvNom).slice(0, 3).join(", ") + (aZero.length > 3 ? "…" : "") : "aucune", "", "flat", aZero.length ? "orange" : "green")}
        ${kpi("Valeurs négatives", negatives.length, "", negatives.length ? "à corriger à la source" : "aucune ce mois", "", "flat", negatives.length ? "yellow" : "green")}
      </div>
      <div class="g-2-1">
        ${card("Stock par province · " + cidMois(perAff), "Teinte bleue selon le volume · rouge négatif · gris ND",
          cidCarte(valProv, { couleur: cidEchelleVolume(valProv), format: v => v == null ? "ND" : cidFmtNb(v) + " unités" }), "Source : " + DPML.meta.source)}
        ${card("Série nationale · 2026 contre 2025", prod.libelle + " · stock de fin de mois", renderLineChart([
          { name: "2026", data: cidAnnee(natS, 2026), color: "#1F3864", style: "solid" },
          { name: "2025", data: cidAnnee(natS, 2025), color: "#989A9D", style: "dash" },
        ]), "")}
      </div>
    </div>` };
};
