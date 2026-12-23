"use strict";
/* ==============================================================
   FONCTIONNALITE DES PROGRAMMES
   Un programme n'est pas fonctionnel a hauteur d'une moyenne. Il
   l'est si chacune de ses conditions de fonctionnement est remplie,
   et il cesse de l'etre des qu'une condition necessaire tombe : on
   ne vaccine pas sans chaine du froid, quelle que soit la couverture
   affichee. La fonctionnalite se lit donc comme une conjonction, et
   une condition non mesuree interdit de conclure plutot que de
   compter pour zero ou d'etre ignoree.
============================================================== */

const FONC_PILIERS = {
  intrant:   { lib: "Intrants",   det: "Produits sans lesquels l'acte ne peut pas être posé" },
  plateau:   { lib: "Plateau technique", det: "Équipement et infrastructure indispensables" },
  personnel: { lib: "Personnel",  det: "Compétences requises pour poser l'acte" },
  info:      { lib: "Information", det: "Le programme sait-il ce qu'il produit" },
  presta:    { lib: "Prestation", det: "Le service atteint-il effectivement la population" }
};

/* Chaque condition declare son pilier, son caractere necessaire et la
   fonction qui la mesure. Une fonction qui rend null signale une condition
   non mesuree : c'est un etat distinct de la condition non remplie. */
function foncReferentiel() {
  const val = (f) => { try { const v = f(); return (v == null || Number.isNaN(v)) ? null : v; } catch (e) { return null; } };
  const derDpsis = () => DPSISQ && DPSISQ.meta.derniere_periode_couverte;
  const natDpsis = (sys, ch) => val(() => {
    const u = (DPSISQ.valeurs[derDpsis()] || {})["National"] || {};
    return u[sys] ? u[sys][ch] : null;
  });
  const infraPct = (k) => val(() => {
    const t = INFRA.meta[k]; return t.total ? t.bon / t.total * 100 : null;
  });
  const dsrNat = (code) => val(() => {
    const ind = DSRN.indicateurs[code]; const d = cidDerniere(ind.serie, DSRN.meta.mois_max); return d.v;
  });

  return [
    { prog: "PEV", lib: "Programme élargi de vaccination", dir: "DLMVSE", conditions: [
      { p: "plateau", l: "Chaîne du froid fonctionnelle au point de vaccination", nec: true,
        src: "eSMT · inventaire et température des réfrigérateurs", f: () => null,
        det: "Sans chaîne du froid, le vaccin administré n'immunise pas : la couverture rapportée cesse de mesurer une protection." },
      { p: "intrant", l: "Disponibilité des vaccins traceurs", nec: true,
        src: "eSMT · stocks de vaccins", f: () => null,
        det: "Une rupture d'antigène interrompt la séance, quelle que soit la présence du personnel." },
      { p: "plateau", l: "Alimentation électrique des centres de santé", nec: true,
        src: "Inventaire des kits solaires · DIEM", f: () => null,
        det: "Condition de la chaîne du froid dans les structures hors réseau." },
      { p: "presta", k: "pev_penta3", l: "Couverture en Penta 3", nec: false, cible: 90,
        src: "RIM PEV · DLMVSE", f: () => val(() => PEV.national.couvertures.Penta3.v2026) },
      { p: "presta", l: "Abandon Penta 1 à Penta 3 contenu", nec: false, cible: 10, inv: true,
        src: "RIM PEV · DLMVSE", f: () => val(() => PEV.national.abandon_p1p3) },
      { p: "personnel", l: "Vaccinateurs formés et affectés", nec: true,
        src: "IHRIS · DRH", f: () => null },
      { p: "personnel", k: "pev_super", l: "Supervision des zones de responsabilité", nec: false, cible: 80,
        src: "RIM PEV · DLMVSE", f: () => null,
        det: "La visite de supervision est ce qui entretient la pratique vaccinale entre deux campagnes : sans elle, la formation reçue une fois cesse de garantir le geste." },
      { p: "info", k: "pev_comp_ids", l: "Complétude du rapportage de surveillance", nec: false, cible: 90,
        src: "Relevé DPSIS", f: () => natDpsis("ids", "comp") }
    ]},
    { prog: "SR", lib: "Santé de la reproduction", dir: "DSR", conditions: [
      { p: "plateau", l: "Bloc opératoire fonctionnel pour la césarienne", nec: true,
        src: "Relevé de fonctionnalité des hôpitaux · DIEM", f: () => null,
        det: "Sans bloc, la complication obstétricale ne trouve pas d'issue au niveau du district." },
      { p: "plateau", l: "Banque de sang approvisionnée", nec: true,
        src: "Relevé de fonctionnalité des hôpitaux · DIEM", f: () => null,
        det: "La césarienne sans transfusion possible n'est pas une césarienne sécurisée." },
      { p: "intrant", l: "Oxytocine disponible en maternité", nec: true,
        src: "SIGL · DGPML", f: () => null,
        det: "Produit de la prise en charge de l'hémorragie du post-partum, première cause de décès maternel." },
      { p: "personnel", k: "sr_acc_qual", l: "Personnel qualifié à l'accouchement", nec: true, cible: 80,
        src: "SMI.csv · DHIS2", f: () => dsrNat("acc_qualifie") },
      { p: "presta", k: "sr_cpn1", l: "Recrutement prénatal", nec: false, cible: 95,
        src: "SMI.csv · DHIS2", f: () => dsrNat("cpn1") },
      { p: "presta", k: "sr_cpn4", l: "Suivi prénatal complet", nec: false, cible: 65,
        src: "SMI.csv · DHIS2", f: () => dsrNat("cpn4") },
      { p: "plateau", k: "sr_hd", l: "Hôpitaux de district en état de recevoir", nec: false, cible: 80,
        src: "Relevé DIEM", f: () => infraPct("hd") },
      { p: "info", k: "sr_comp_rma", l: "Complétude du rapportage RMA", nec: false, cible: 95,
        src: "Relevé DPSIS", f: () => natDpsis("rma_global", "comp") }
    ]},
    { prog: "PF", lib: "Planification familiale", dir: "DSR", conditions: [
      { p: "intrant", l: "Aucune rupture d'une méthode traceuse dans le mois", nec: true,
        src: "SIGL · DGPML", f: () => null,
        det: "Une rupture de méthode renvoie la femme sans solution et rompt la continuité contraceptive." },
      { p: "personnel", l: "Prestataires formés à l'insertion des méthodes de longue durée", nec: true,
        src: "IHRIS · DRH et DSR", f: () => null },
      { p: "presta", k: "pf_prev", l: "Prévalence contraceptive", nec: false, cible: 30,
        src: "SMI.csv · DHIS2", f: () => dsrNat("prev_contra") },
      { p: "presta", k: "pf_accept_pp", l: "Acceptation du post-partum immédiat", nec: false, cible: 30,
        src: "Relevé provincial DSR", f: () => val(() => dsrMedianeProv("accept_pp").v) },
      { p: "info", l: "Ventilation par méthode disponible", nec: false,
        src: "DHIS2, variable à ouvrir", f: () => null }
    ]},
    { prog: "NUT", lib: "Nutrition", dir: "DLMVSE", conditions: [
      { p: "intrant", l: "Disponibilité des aliments thérapeutiques prêts à l'emploi", nec: true,
        src: "SIGL · DGPML et UNICEF", f: () => null },
      { p: "plateau", l: "Unités nutritionnelles thérapeutiques fonctionnelles", nec: true,
        src: "Cartographie des UNT et UNA, à établir", f: () => null },
      { p: "personnel", l: "Personnel formé au dépistage et à la prise en charge", nec: true,
        src: "IHRIS · DRH", f: () => null },
      { p: "presta", l: "Couverture du dépistage de la malnutrition aiguë", nec: false,
        src: "DHIS2 nutrition, non versé au dépôt", f: () => null },
      { p: "info", l: "Rapportage nutritionnel intégré au RMA", nec: false,
        src: "Relevé DPSIS", f: () => null }
    ]},
    { prog: "PMA", lib: "Paquet minimum d'activités", dir: "DOSS", conditions: [
      { p: "plateau", k: "pma_cs", l: "Centres de santé en état de fonctionner", nec: true, cible: 80,
        src: "Relevé DIEM", f: () => infraPct("cs"),
        det: "Le paquet minimum se délivre au centre de santé : son état conditionne l'ensemble des activités." },
      { p: "intrant", l: "Médicaments essentiels disponibles", nec: true,
        src: "SIGL · DGPML", f: () => null },
      { p: "plateau", l: "Moyen de déplacement pour la supervision et la stratégie avancée", nec: false,
        src: "Parc de motos · DIEM", f: () => null },
      { p: "personnel", l: "Effectif minimal par centre de santé", nec: true,
        src: "IHRIS · DRH", f: () => null },
      { p: "info", k: "pma_comp_cs", l: "Complétude du rapportage des centres de santé", nec: false, cible: 95,
        src: "Relevé DPSIS", f: () => natDpsis("rma_cs", "comp") }
    ]}
  ];
}

/* Etat d'une condition : remplie, non remplie, hors bornes, ou non mesuree.
   Une couverture au-dessus de cent pour cent ne vaut pas remplissage : elle
   met en cause le denominateur, et valider une condition sur une valeur
   invraisemblable reviendrait a faire passer un defaut de mesure pour une
   performance. Elle suspend le verdict au meme titre qu'une absence. */
function foncEtat(c) {
  /* Source unique : quand la condition figure dans FONC_FX, la lecture
     nationale passe par le meme lecteur que la carte et le suivi, a la
     periode courante du tableau de bord. Sans cela, la meme condition
     pourrait porter deux valeurs selon la page ou on la regarde, et le
     rapprochement des trois lectures perdrait tout sens. */
  let v = null;
  if (c.k && FONC_FX[c.k]) { try { v = FONC_FX[c.k](null, foncPer()); } catch (e) { v = null; } }
  else { v = c.f(); }
  if (v == null || Number.isNaN(v)) return { etat: "nd", v: null };
  if (c.cible == null) return { etat: "mesure", v: v };
  /* Cent pour cent est la borne logique d'un taux de couverture : au-dela,
     le numerateur excede son propre denominateur. Le meme seuil vaut ici et
     dans le simulateur de scenarios. */
  if (!c.inv && c.pct !== false && v > 100) return { etat: "hb", v: v };
  const ok = c.inv ? v <= c.cible : v >= c.cible;
  return { etat: ok ? "ok" : "ko", v: v };
}
/* Verdict du programme. Une condition necessaire non mesuree interdit de
   conclure : le programme est declare non etabli, ce qui n'est ni un echec
   ni un satisfecit mais l'aveu que la question n'est pas instruite. */
function foncStatut(e) {
  const nec = e.filter(x => x.c.nec);
  const necKo = nec.filter(x => x.etat === "ko");
  const necNd = nec.filter(x => x.etat === "nd" || x.etat === "hb");
  const mesurees = e.filter(x => x.etat !== "nd" && x.etat !== "hb");
  const remplies = e.filter(x => x.etat === "ok" || x.etat === "mesure");
  let statut, lib, det;
  if (necKo.length) { statut = "ko"; lib = "Non fonctionnel";
    det = necKo.length + " condition" + (necKo.length > 1 ? "s nécessaires ne sont pas remplies" : " nécessaire n'est pas remplie") + "."; }
  else if (necNd.length) { statut = "nd"; lib = "Non établi";
    det = necNd.length + " condition" + (necNd.length > 1 ? "s nécessaires ne sont pas exploitables" : " nécessaire n'est pas exploitable") + " : la fonctionnalité ne peut pas être affirmée."; }
  else if (mesurees.length < e.length) { statut = "reserve"; lib = "Fonctionnel sous réserve";
    det = "Toutes les conditions nécessaires sont remplies, " + (e.length - mesurees.length) + " condition" + (e.length - mesurees.length > 1 ? "s secondaires restent" : " secondaire reste") + " non mesurée."; }
  else { statut = "ok"; lib = "Fonctionnel"; det = "Toutes les conditions sont mesurées et remplies."; }
  return { statut: statut, lib: lib, det: det,
    nMes: mesurees.length, nTot: e.length, nOk: remplies.length,
    nNec: nec.length, nNecNd: necNd.length, nNecKo: necKo.length };
}
/* Le verdict d'un programme au niveau national. La regle est isolee dans
   foncStatut pour que la lecture provinciale et le suivi mensuel appliquent
   exactement la meme, sans qu'une version puisse deriver de l'autre. */
function foncVerdict(p, pilier) {
  const conds = pilier ? p.conditions.filter(c => c.p === pilier) : p.conditions;
  const e = conds.map(c => Object.assign({ c: c }, foncEtat(c)));
  return Object.assign({ e: e }, foncStatut(e));
}
const FONC_COUL = { ok: "#2E7D32", reserve: "#7FA83C", ko: "#B3372F", nd: "#6E7073" };

/* Les quatre lectures de la section repondent a quatre questions qui se
   suivent. Le fil les rend visibles a chaque page : la regle, puis le lieu,
   puis la duree, puis ce qui manque pour conclure. */
const FONC_ETAPES = [
  { id: "fonc-vue",   n: "01", t: "État de fonctionnalité", q: "Conditions remplies par programme" },
  { id: "fonc-carte", n: "02", t: "Lecture provinciale",    q: "Fonctionnalité par province" },
  { id: "fonc-suivi", n: "03", t: "Suivi mensuel",          q: "Historique des verdicts" },
  { id: "fonc-dd",    n: "04", t: "Analyse approfondie",    q: "Données manquantes par direction" }
];
function foncFil(actif) {
  return '<div class="fn-fil">' + FONC_ETAPES.map(function (e) {
    return '<button class="fn-fil-e' + (e.id === actif ? " on" : "") + '" onclick="selectSub(\'fonc\',\'' + e.id + '\')">'
      + ''
      + '<span class="fn-fil-x"><span class="fn-fil-t">' + e.t + '</span>'
      + '<span class="fn-fil-q">' + e.q + '</span></span></button>';
  }).join("") + '</div>';
}
/* Cle des verdicts, reprise partout ou la couleur apparait : la carte, la
   frise et les tableaux emploient le meme codage, il n'a pas a etre reappris
   d'une page a l'autre. */
function foncLegendeVerdict() {
  return '<div class="fn-lg">'
    + [["Fonctionnel", FONC_COUL.ok], ["Fonctionnel sous réserve", FONC_COUL.reserve],
       ["Non fonctionnel", FONC_COUL.ko], ["Non établi", FONC_COUL.nd]]
      .map(function (x) { return '<span><i style="background:' + x[1] + '"></i>' + x[0] + '</span>'; }).join("")
    + '</div>';
}
/* Rappel de la regle, formule une seule fois et cite tel quel par les pages
   qui en ont besoin. */
function foncRegle() {
  return "Un programme est fonctionnel si chacune de ses conditions de "
    + "fonctionnement est remplie. On ne vaccine pas sans chaîne du froid, quelle que soit la couverture affichée. "
    + "La fonctionnalité se lit comme une conjonction, et une condition non mesurée interdit de conclure plutôt "
    + "que de compter pour zéro.";
}
const FONC_ETC = { ok: "#2E7D32", mesure: "#3E6E78", ko: "#B3372F", hb: "#D97B29", nd: "#C6C8CB" };

VIEWS["fonc-vue"] = () => {
  const crumbs = ["Fonctionnalité des programmes", "État de fonctionnalité"];
  const S = foncSel();
  const R = S.R.map(p => Object.assign({}, p, { v: foncVerdict(p, S.pil) }));
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const nTotC = R.reduce((a, p) => a + p.v.nTot, 0);
  const nMesC = R.reduce((a, p) => a + p.v.nMes, 0);
  const nEtabli = R.filter(p => p.v.statut === "ok" || p.v.statut === "reserve").length;

  const carte = (p) => {
    const V = p.v, c = FONC_COUL[V.statut];
    const parPil = {};
    V.e.forEach(x => { (parPil[x.c.p] = parPil[x.c.p] || []).push(x); });
    return `<div class="fn-p" style="--fc:${c}">
      <div class="fn-p-h">
        <div><div class="fn-p-t">${p.lib}</div><div class="fn-p-s">${p.prog} · ${p.dir}</div></div>
        <div class="fn-p-v" style="color:${c}">${V.lib}</div>
      </div>
      <div class="fn-p-d">${V.det}</div>
      <div class="fn-jauge">${V.e.map(x => `<span title="${x.c.l}" style="background:${FONC_ETC[x.etat]}"></span>`).join("")}</div>
      <div class="fn-p-c">${V.nMes} des ${V.nTot} conditions exploitables · ${V.nNec} nécessaires dont ${V.nNecNd} non exploitable${V.nNecNd > 1 ? "s" : ""}</div>
      <table class="fn-tbl"><tbody>
        ${V.e.map(x => `<tr class="e-${x.etat}">
          <td class="fn-e"><span style="background:${FONC_ETC[x.etat]}"></span></td>
          <td class="fn-l">${x.c.l}${x.c.nec ? '<span class="fn-nec">nécessaire</span>' : ""}
            ${x.c.det ? `<div class="fn-det">${x.c.det}</div>` : ""}</td>
          <td class="fn-v">${x.etat === "nd" ? '<span class="dsr-o">ND</span>'
            : x.etat === "hb" ? `${d1(x.v)}<span class="fn-cible"> hors bornes</span>`
            : d1(x.v) + (x.c.cible != null ? `<span class="fn-cible"> / ${x.c.inv ? "≤ " : ""}${x.c.cible}</span>` : "")}</td>
          <td class="fn-s">${x.c.src}</td></tr>`).join("")}
      </tbody></table>
    </div>`;
  };

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Fonctionnalité · UPS-Santé</div>
      <div class="ph-title">État de fonctionnalité des programmes</div>
      <div class="ph-sub">${foncRegle()} ${cidMois(foncPer())} · ${foncPortee(S)}.</div></div>
    <div class="content">
      ${foncFil("fonc-vue")}
      ${foncBarre(S, {})}
      <div class="kpi-grid">
        ${kpi("Programmes examinés", R.length, "", "Conditions de fonctionnement recensées", "—", "flat", "", true)}
        ${kpi("Conditions exploitables", nMesC, " /" + nTotC, d1(nMesC / nTotC * 100) + " % du référentiel",
          nTotC - nMesC + " en attente de source", "flat", nMesC / nTotC >= 0.7 ? "green" : nMesC / nTotC >= 0.4 ? "orange" : "red", true)}
        ${kpi("Programmes dont la fonctionnalité est établie", nEtabli, " /" + R.length,
          "Toutes conditions nécessaires mesurées et remplies", "—", "flat", nEtabli ? "orange" : "red", true)}
        ${kpi("Conditions nécessaires non exploitables", R.reduce((a, p) => a + p.v.nNecNd, 0), "",
          "Chacune interdit de conclure sur son programme", "—", "flat", "red", true)}
      </div>
      <div class="fn-grille">${R.map(carte).join("")}</div>
      ${card("Méthode d'établissement du verdict", "Règle de lecture, identique à tous les programmes, à toutes les provinces et à tous les mois", `
        <table class="dt"><thead><tr><th>Verdict</th><th>Condition d'attribution</th><th>Ce qu'il autorise</th></tr></thead><tbody>
          <tr><td class="l"><span class="fn-pt" style="background:${FONC_COUL.ok}"></span><strong>Fonctionnel</strong></td>
            <td>Toutes les conditions sont mesurées et remplies</td><td>Le programme peut être piloté sur ses résultats</td></tr>
          <tr><td class="l"><span class="fn-pt" style="background:${FONC_COUL.reserve}"></span><strong>Fonctionnel sous réserve</strong></td>
            <td>Toutes les conditions nécessaires sont remplies, des conditions secondaires ne sont pas mesurées</td>
            <td>Le pilotage est possible, la mesure reste à compléter</td></tr>
          <tr><td class="l"><span class="fn-pt" style="background:${FONC_COUL.ko}"></span><strong>Non fonctionnel</strong></td>
            <td>Une condition nécessaire est mesurée et non remplie</td>
            <td>Agir sur cette condition avant toute cible de résultat</td></tr>
          <tr><td class="l"><span class="fn-pt" style="background:${FONC_COUL.nd}"></span><strong>Non établi</strong></td>
            <td>Une condition nécessaire n'est pas mesurée, ou porte une valeur hors bornes</td>
            <td>Ni échec ni satisfecit : ouvrir ou reprendre la mesure de cette condition</td></tr>
        </tbody></table>`,
        "")}
    </div>` };
};

/* ==============================================================
   FONCTIONNALITE · ANALYSE APPROFONDIE
   La vue par programme dit ou chacun bute. Celle-ci lit le
   referentiel en travers : quel pilier fait defaut partout, quelle
   source debloquerait le plus de conditions, et ce que la mesure
   actuelle permet reellement de conclure.
============================================================== */
VIEWS["fonc-dd"] = () => {
  const crumbs = ["Fonctionnalité des programmes", "Analyse approfondie"];
  const S = foncSel();
  const R = S.R.map(p => Object.assign({}, p, { v: foncVerdict(p, S.pil) }));
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const toutes = [];
  R.forEach(p => p.v.e.forEach(x => toutes.push({ prog: p.prog, lib: p.lib, dir: p.dir, x: x })));
  const nd = toutes.filter(t => t.x.etat === "nd");
  const hb = toutes.filter(t => t.x.etat === "hb");

  /* --- 1. Par pilier : ou la mesure manque, tous programmes confondus --- */
  const pil = Object.keys(FONC_PILIERS).map(k => {
    const l = toutes.filter(t => t.x.c.p === k);
    const m = l.filter(t => t.x.etat !== "nd" && t.x.etat !== "hb");
    const n = l.filter(t => t.x.c.nec);
    return { k: k, n: l.length, mes: m.length, nec: n.length,
      necNd: n.filter(t => t.x.etat === "nd" || t.x.etat === "hb").length };
  }).sort((a, b) => (a.mes / a.n) - (b.mes / b.n));
  const pilPire = pil[0];

  /* --- 2. Par source : quelle transmission debloquerait le plus --- */
  const parSrc = {};
  nd.forEach(t => { (parSrc[t.x.c.src] = parSrc[t.x.c.src] || []).push(t); });
  const srcTri = Object.keys(parSrc).sort((a, b) => {
    const na = parSrc[a].filter(t => t.x.c.nec).length, nbb = parSrc[b].filter(t => t.x.c.nec).length;
    return nbb - na || parSrc[b].length - parSrc[a].length;
  });
  /* Une source debloque un programme si elle est la derniere condition
     necessaire non exploitable de ce programme. */
  const debloque = (src) => R.filter(p => {
    const bloq = p.v.e.filter(x => x.c.nec && (x.etat === "nd" || x.etat === "hb"));
    return bloq.length > 0 && bloq.every(x => x.c.src === src);
  }).map(p => p.prog);

  /* --- 3. Ce que la mesure actuelle permet de conclure --- */
  const nEtabli = R.filter(p => p.v.statut === "ok" || p.v.statut === "reserve").length;
  const nKo = R.filter(p => p.v.statut === "ko").length;
  const nNd = R.filter(p => p.v.statut === "nd").length;
  const totC = toutes.length, mesC = toutes.filter(t => t.x.etat !== "nd" && t.x.etat !== "hb").length;
  const necTot = toutes.filter(t => t.x.c.nec).length;
  const necMes = toutes.filter(t => t.x.c.nec && t.x.etat !== "nd" && t.x.etat !== "hb").length;

  return { crumbs, html: `
    <div class="ph"><div class="ph-tag">Analyse approfondie · Fonctionnalité</div>
      <div class="ph-title">Analyse approfondie de la fonctionnalité</div>
      <div class="ph-sub">La vue par programme dit où chacun bute. Celle-ci lit le référentiel en travers :
        ${mesC} des ${totC} conditions sont exploitables, ${necMes} des ${necTot} conditions nécessaires le sont.
        Tant que ce second rapport n'approche pas de un, la fonctionnalité reste une question ouverte plutôt
        qu'un constat. ${cidMois(foncPer())} · ${foncPortee(S)}.</div></div>
    <div class="content">
      ${foncFil("fonc-dd")}
      ${foncBarre(S, {})}
      ${card("Conditions manquantes par pilier", "Conditions exploitables par pilier, tous programmes confondus", `
        <table class="dt"><thead><tr><th>Pilier</th><th>Ce qu'il recouvre</th><th style="text-align:right">Conditions</th>
          <th style="text-align:right">Exploitables</th><th style="text-align:right">Nécessaires bloquées</th></tr></thead>
        <tbody>${pil.map(x => `<tr><td class="l"><strong>${FONC_PILIERS[x.k].lib}</strong></td>
          <td>${FONC_PILIERS[x.k].det}</td><td class="num">${x.n}</td>
          <td class="num"><span class="pill ${x.mes / x.n >= 0.7 ? "green" : x.mes / x.n >= 0.4 ? "orange" : "red"}">${x.mes} / ${x.n}</span></td>
          <td class="num">${x.necNd || "—"}</td></tr>`).join("")}</tbody></table>`,
        "")}

      ${card("Transmissions de données prioritaires", "Conditions en attente, rangées par source à saisir", `
        <table class="dt"><thead><tr><th>Source</th><th style="text-align:right">Conditions</th>
          <th style="text-align:right">Dont nécessaires</th><th>Programmes concernés</th><th>Effet</th></tr></thead>
        <tbody>${srcTri.map(sc => {
          const l = parSrc[sc], necN = l.filter(t => t.x.c.nec).length;
          const db = debloque(sc);
          return `<tr><td class="l"><strong>${sc}</strong></td>
            <td class="num">${l.length}</td><td class="num">${necN || "—"}</td>
            <td>${[...new Set(l.map(t => t.prog))].join(", ")}</td>
            <td>${db.length ? `<span class="pill green">lève le blocage de ${db.join(", ")}</span>` : "réduit l'incertitude"}</td></tr>`;
        }).join("")}</tbody></table>`,
        "")}

      ${card("Portée de la mesure actuelle", "Verdict par programme et sa portée", `
        <div class="ddx-stats">
          ${[["Programmes dont la fonctionnalité est établie", nEtabli, nEtabli ? "pilotables sur leurs résultats" : "aucun à ce jour"],
             ["Programmes non fonctionnels", nKo, "une condition nécessaire mesurée et non remplie"],
             ["Programmes non établis", nNd, "une condition nécessaire non exploitable"],
             ["Conditions hors bornes", hb.length, hb.length ? "valeur invraisemblable, dénominateur à reprendre" : "aucune"]
            ].map(([l, v, d]) => `<div class="ddx-st"><div class="ddx-st-l">${l}</div><div class="ddx-st-v">${v}</div><div class="ddx-st-d">${d}</div></div>`).join("")}
        </div>
        <table class="dt"><thead><tr><th>Programme</th><th>Verdict</th><th style="text-align:right">Conditions exploitables</th>
          <th>Ce qui manque pour conclure</th></tr></thead>
        <tbody>${R.map(p => {
          const bloq = p.v.e.filter(x => x.c.nec && (x.etat === "nd" || x.etat === "hb"));
          const ko = p.v.e.filter(x => x.c.nec && x.etat === "ko");
          return `<tr><td class="l"><strong>${p.lib}</strong><div class="dsr-o">${p.dir}</div></td>
            <td><span class="fn-pt" style="background:${FONC_COUL[p.v.statut]}"></span>${p.v.lib}</td>
            <td class="num">${p.v.nMes} / ${p.v.nTot}</td>
            <td>${ko.length ? `<strong>${ko.map(x => x.c.l).join(", ")}</strong> : condition non remplie, à traiter avant toute cible.`
              : bloq.length ? bloq.map(x => x.c.l).join(", ") + "." : "rien, le verdict est complet."}</td></tr>`;
        }).join("")}</tbody></table>`,
        `${nEtabli === 0
          ? "Aucun programme ne peut aujourd'hui être déclaré fonctionnel, ce qui ne signifie pas qu'aucun ne l'est : cela signifie que le système d'information ne permet pas de l'établir. La distinction compte, parce qu'elle désigne une action sur la mesure et non sur les programmes."
          : nEtabli + " programme" + (nEtabli > 1 ? "s peuvent" : " peut") + " être piloté" + (nEtabli > 1 ? "s" : "") + " sur ses résultats, les autres appellent d'abord une action sur leurs conditions."}
         ${nKo ? `Les ${nKo} programmes non fonctionnels le sont sur une condition mesurée : celle-là ne demande pas une donnée supplémentaire mais une décision.` : ""}`)}

      ${(() => {
        /* Jusqu'ou la mesure descend. Une condition renseignee au national et
           absente de la moitie des provinces n'est pas une condition mesuree :
           elle est une moyenne dont on ignore ce qu'elle recouvre. */
        const per = foncPer();
        const mesurables = toutes.filter(t => t.x.c.k && FONC_FX[t.x.c.k]);
        if (!mesurables.length) return "";
        const lignes = mesurables.map(t => Object.assign({}, t, { cv: foncCouvertureProv(t.x.c, per) }))
          .sort((a, b) => a.cv.n - b.cv.n);
        const pleines = lignes.filter(l => l.cv.n === l.cv.tot).length;
        return card("Niveau géographique de la mesure", "Provinces couvertes par chaque condition mesurable · " + cidMois(per), `
          <table class="dt"><thead><tr><th>Condition</th><th>Programme</th>
            <th style="text-align:right">Provinces couvertes</th><th>Provinces manquantes</th></tr></thead>
          <tbody>${lignes.map(l => `<tr>
            <td class="l"><strong>${l.x.c.l}</strong>${l.x.c.nec ? '<span class="fn-nec">nécessaire</span>' : ""}
              <div class="dsr-o">${l.x.c.src}</div></td>
            <td>${l.prog}</td>
            <td class="num"><span class="pill ${l.cv.n === l.cv.tot ? "green" : l.cv.n >= l.cv.tot * 0.8 ? "orange" : "red"}">${l.cv.n} / ${l.cv.tot}</span></td>
            <td>${l.cv.manque.length ? (l.cv.manque.length > 4 ? l.cv.manque.slice(0, 4).join(", ") + " et " + (l.cv.manque.length - 4) + " autres" : l.cv.manque.join(", ")) : "aucune"}</td>
          </tr>`).join("")}</tbody></table>`,
          `${(mesurables.length)} des ${(totC)} conditions du référentiel disposent d'une mesure descendant jusqu'à la province,
           et ${(pleines)} d'entre elles couvrent les vingt-trois.`);
      })()}
    </div>` };
};

/* ==============================================================
   FONCTIONNALITE · LECTURE PROVINCIALE ET SUIVI DANS LE TEMPS
   La definition ne change pas : la fonctionnalite reste une
   conjonction de conditions, une condition necessaire non mesuree
   suspend le verdict, une valeur hors bornes ne vaut pas
   remplissage. Ce qui change ici est le point d'application. La
   meme regle est portee sur chaque province et sur chaque mois,
   ce qui permet de voir ou la question peut etre instruite et
   depuis quand elle l'est.
============================================================== */

function foncPlafond() { return (typeof CID_PLAFOND === "string") ? CID_PLAFOND : "2026-06"; }
function foncPer() { const p = cidPerCourante(); return p > foncPlafond() ? foncPlafond() : p; }
function foncNomProv(pid) { return PROV_CANON[pid] || null; }

/* ---- lecteurs de sources ----
   Chacun rend la valeur d'une condition pour un couple province et mois, ou
   null si la source ne couvre pas ce couple. Le null n'est pas un zero : il
   porte l'absence de mesure jusqu'au verdict, qui la traite comme telle. */
function foncLireDpsis(sys, ch) {
  return function (pid, per) {
    if (!DPSISQ || !DPSISQ.valeurs) return null;
    const u = (DPSISQ.valeurs[per] || {})[pid ? foncNomProv(pid) : "National"];
    if (!u || !u[sys]) return null;
    const v = u[sys][ch];
    return v == null ? null : v;
  };
}
function foncLireDsr(code) {
  return function (pid, per) {
    if (pid) {
      if (!DSRP || !DSRP.provinces) return null;
      const s = (DSRP.provinces[foncNomProv(pid)] || {})[code];
      return s && s[per] != null ? s[per] : null;
    }
    if (!DSRN || !DSRN.indicateurs) return null;
    const s = (DSRN.indicateurs[code] || {}).serie;
    return s && s[per] != null ? s[per] : null;
  };
}
/* Certains indicateurs n'existent qu'au niveau provincial. Le national est
   alors la mediane des provinces renseignees, comme ailleurs dans le CID :
   une proportion ne s'additionne pas sans son denominateur. */
function foncLireDsrMed(code) {
  return function (pid, per) {
    if (!DSRP || !DSRP.provinces) return null;
    if (pid) { const s = (DSRP.provinces[foncNomProv(pid)] || {})[code]; return s && s[per] != null ? s[per] : null; }
    const v = [];
    Object.keys(DSRP.provinces).forEach(function (pv) {
      const s = DSRP.provinces[pv][code];
      if (s && s[per] != null) v.push(s[per]);
    });
    if (!v.length) return null;
    v.sort(function (a, b) { return a - b; });
    return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  };
}
/* Le releve d'infrastructures est annuel : sa valeur ne varie pas d'un mois
   a l'autre. Elle est portee telle quelle sur toute la fenetre, et le fait
   est annonce sous les graphiques plutot que masque par une interpolation. */
function foncLireInfra(k) {
  return function (pid) {
    if (!INFRA) return null;
    if (pid) {
      const p = (INFRA.provinces || []).filter(function (x) { return x.id === pid; })[0];
      const t = p ? p[k + "_total"] : 0;
      return t ? p[k + "_bon"] / t * 100 : null;
    }
    const t = (INFRA.meta || {})[k];
    return t && t.total ? t.bon / t.total * 100 : null;
  };
}
function foncLirePev(ag) {
  return function (pid, per) {
    if (!PEVP) return null;
    const s = pid ? ((PEVP.provinces[pid] || {}).couv || {})[ag] : ((PEVP.national || {}).couv || {})[ag];
    return s && s[per] != null ? s[per] : null;
  };
}

/* Correspondance entre une condition du referentiel et la source qui la
   mesure a la province et au mois. Une condition absente de cette table
   n'est pas mesurable a ce niveau : elle reste ND partout, ce qui est
   l'information utile plutot qu'une lacune a combler par un substitut. */
const FONC_FX = {
  pev_penta3:   foncLirePev("Penta3"),
  pev_comp_ids: foncLireDpsis("ids", "comp"),
  pev_super:    foncLireRimSup(),
  sr_acc_qual:  foncLireDsr("acc_qualifie"),
  sr_cpn1:      foncLireDsr("cpn1"),
  sr_cpn4:      foncLireDsr("cpn4"),
  sr_hd:        foncLireInfra("hd"),
  sr_comp_rma:  foncLireDpsis("rma_global", "comp"),
  pf_prev:      foncLireDsr("prev_contra"),
  pf_accept_pp: foncLireDsrMed("accept_pp"),
  pma_cs:       foncLireInfra("cs"),
  pma_comp_cs:  foncLireDpsis("rma_cs", "comp")
};
/* Conditions servies par un releve annuel : leur valeur ne bouge pas d'un
   mois a l'autre et la lecture temporelle le signale. */
const FONC_FIGE = { sr_hd: 1, pma_cs: 1 };

/* Etat d'une condition en un point donne : meme regle que la vue nationale,
   appliquee a un couple province et mois. */
function foncEtatX(c, pid, per) {
  const fx = c.k ? FONC_FX[c.k] : null;
  if (!fx) return { etat: "nd", v: null, mesurable: false };
  let v = null;
  try { v = fx(pid, per); } catch (e) { v = null; }
  if (v == null || Number.isNaN(v)) return { etat: "nd", v: null, mesurable: true };
  if (c.cible == null) return { etat: "mesure", v: v, mesurable: true };
  if (!c.inv && c.pct !== false && v > 100) return { etat: "hb", v: v, mesurable: true };
  const ok = c.inv ? v <= c.cible : v >= c.cible;
  return { etat: ok ? "ok" : "ko", v: v, mesurable: true };
}
function foncVerdictX(p, pid, per, pilier) {
  const conds = p.conditions.filter(function (c) { return !pilier || c.p === pilier; });
  const e = conds.map(function (c) { return Object.assign({ c: c }, foncEtatX(c, pid, per)); });
  return Object.assign({ e: e }, foncStatut(e));
}
function foncProgs() {
  return foncReferentiel().map(function (p) { return { prog: p.prog, lib: p.lib, dir: p.dir }; });
}

/* ---- selection courante ---- */
function foncSel() {
  const R = foncReferentiel();
  const prog = R.some(function (p) { return p.prog === window.__foncProg; }) ? window.__foncProg : "*";
  const pil = FONC_PILIERS[window.__foncPil] ? window.__foncPil : null;
  const mode = ["verdict", "instr", "remplies"].indexOf(window.__foncMode) >= 0 ? window.__foncMode : "remplies";
  return { R: prog === "*" ? R : R.filter(function (p) { return p.prog === prog; }), prog: prog, pil: pil, mode: mode };
}

/* Agregation d'un perimetre sur une province : le verdict le plus
   defavorable l'emporte, parce qu'un programme en ordre ne compense pas un
   programme en defaut. */
const FONC_RANG = { ko: 0, nd: 1, reserve: 2, ok: 3 };
function foncAggr(R, pid, per, pil) {
  const v = R.map(function (p) { return foncVerdictX(p, pid, per, pil); });
  let nMes = 0, nTot = 0, nOk = 0, nNec = 0, nNecMes = 0;
  const bloq = [];
  v.forEach(function (x, i) {
    nMes += x.nMes; nTot += x.nTot; nOk += x.nOk; nNec += x.nNec;
    x.e.forEach(function (y) {
      if (!y.c.nec) return;
      if (y.etat === "nd" || y.etat === "hb") bloq.push({ prog: R[i].prog, l: y.c.l, etat: y.etat });
      else { nNecMes++; if (y.etat === "ko") bloq.push({ prog: R[i].prog, l: y.c.l, etat: "ko" }); }
    });
  });
  const pire = v.reduce(function (a, x) { return FONC_RANG[x.statut] < FONC_RANG[a.statut] ? x : a; }, v[0] || { statut: "nd", lib: "Non établi" });
  return { par: v, statut: pire.statut, lib: pire.lib, nMes: nMes, nTot: nTot, nOk: nOk,
    nNec: nNec, nNecMes: nNecMes, bloq: bloq,
    pInstr: nTot ? nMes / nTot * 100 : null,
    pRemp: nMes ? nOk / nMes * 100 : null };
}

/* ---- carte ---- */
const FONC_INSTR_PAL = ["#E0E2E5", "#C7D2E4", "#8FA6C9", "#4E6FA0", "#1F3864"];
function foncCoulInstr(p) {
  if (p == null) return "#C6C8CB";
  if (p <= 0) return FONC_INSTR_PAL[0];
  return FONC_INSTR_PAL[Math.min(4, 1 + Math.floor(p / 25.001))];
}
function foncCoulRemp(p) {
  if (p == null) return "#C6C8CB";
  return p >= 90 ? "#2E7D32" : p >= 70 ? "#7FA83C" : p >= 50 ? "#C9A227" : p >= 30 ? "#D97B29" : "#B3372F";
}
function foncCoulCarte(a, mode) {
  if (!a) return "#C6C8CB";
  if (mode === "instr") return foncCoulInstr(a.pInstr);
  if (mode === "remplies") return foncCoulRemp(a.pRemp);
  return FONC_COUL[a.statut] || "#C6C8CB";
}
const FONC_ABR = { ok: "Fonct.", reserve: "Réserve", ko: "Non f.", nd: "Non ét." };
function foncCarteSVG(par, mode) {
  const d0 = function (x) { return x == null ? "ND" : String(Math.round(x)) + "%"; };
  const paths = Object.keys(PROVINCE_PATHS).map(function (id) {
    const a = par[id];
    const t = a ? cidProvNom(id) + " · " + a.lib + " · " + a.nMes + " des " + a.nTot + " conditions exploitables"
                : cidProvNom(id) + " · ND";
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + foncCoulCarte(a, mode) + '" stroke="#EDEFF2" stroke-width="1.4"'
      + ' style="cursor:pointer" onclick="window.__foncProv=\'' + id + '\';renderMain()"><title>' + t + '</title></path>';
  }).join("");
  const lab = Object.keys(PROVINCE_PATHS).map(function (id) {
    const ctr = CID_CENTROIDES[id]; if (!ctr) return "";
    const a = par[id];
    const txt = !a ? "ND" : mode === "instr" ? d0(a.pInstr) : mode === "remplies" ? d0(a.pRemp) : FONC_ABR[a.statut];
    const nom = cidProvNom(id).replace(/^(Mayo[- ]Kebbi|Logone|Ennedi)[- ](.)\S*/, "$1-$2.");
    return '<g class="cid-map-lbl" pointer-events="none">'
      + '<text x="' + ctr[0] + '" y="' + (ctr[1] - 5) + '" text-anchor="middle">' + nom + '</text>'
      + '<text x="' + ctr[0] + '" y="' + (ctr[1] + 10) + '" text-anchor="middle" class="v">' + txt + '</text></g>';
  }).join("");
  return '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte">' + paths + lab + '</svg>';
}
function foncLegende(mode) {
  const it = mode === "instr"
    ? [["aucune condition exploitable", FONC_INSTR_PAL[0]], ["moins de 25%", FONC_INSTR_PAL[1]],
       ["25 à 50%", FONC_INSTR_PAL[2]], ["50 à 75%", FONC_INSTR_PAL[3]], ["75% et plus", FONC_INSTR_PAL[4]]]
    : mode === "remplies"
    ? [["moins de 30%", "#B3372F"], ["30 à 50%", "#D97B29"], ["50 à 70%", "#C9A227"],
       ["70 à 90%", "#7FA83C"], ["90% et plus", "#2E7D32"]]
    : [["Fonctionnel", FONC_COUL.ok], ["Fonctionnel sous réserve", FONC_COUL.reserve],
       ["Non fonctionnel", FONC_COUL.ko], ["Non établi", FONC_COUL.nd]];
  return '<div class="fn-lg">' + it.map(function (x) {
    return '<span><i style="background:' + x[1] + '"></i>' + x[0] + '</span>';
  }).join("") + '</div>';
}

/* ---- barre de filtres ---- */
function foncGroupeFiltre(lib, items, cle, actif) {
  return '<div class="fn-f-g"><div class="fn-f-l">' + lib + '</div>' + cidChips(items, cle, actif) + '</div>';
}
/* Variante en liste deroulante, pour les filtres a longue enumeration. */
function cidListeFiltre(lib, items, cle, actif) {
  const opts = items.map(function (o) {
    return '<option value="' + o.v + '"' + (String(o.v) === String(actif) ? " selected" : "") + '>'
      + o.l + '</option>'; }).join("");
  return '<div class="fn-f-g"><div class="fn-f-l">' + lib + '</div>'
    + '<select class="fn-sel" onchange="window[\'' + cle + '\']=this.value;renderMain()">' + opts + '</select></div>';
}
/* Une seule barre pour les quatre lectures. Le programme et le pilier
   retenus valent d'une page a l'autre : passer de la carte au suivi ne remet
   pas la selection a zero, sans quoi les trois lectures ne se comparent pas.
   Les commandes propres a une page s'ajoutent a droite. */
function foncBarre(S, opts) {
  opts = opts || {};
  const progs = [{ v: "*", l: "Tous les programmes" }].concat(foncProgs().map(function (p) { return { v: p.prog, l: p.prog }; }));
  const pil = [{ v: "*", l: "Tous les piliers" }].concat(Object.keys(FONC_PILIERS).map(function (k) { return { v: k, l: FONC_PILIERS[k].lib }; }));
  const modes = [{ v: "remplies", l: "Conditions remplies" }, { v: "instr", l: "Conditions exploitables" }, { v: "verdict", l: "Verdict" }];
  let h = '<div class="fn-f">'
    + foncGroupeFiltre("Programme", progs, "__foncProg", S.prog)
    + foncGroupeFiltre("Pilier", pil, "__foncPil", S.pil || "*");
  if (opts.mode) h += foncGroupeFiltre("Lecture de la carte", modes, "__foncMode", S.mode);
  if (opts.prof) h += foncGroupeFiltre("Profondeur", [{ v: "12", l: "12 mois" }, { v: "24", l: "24 mois" }], "__foncProf", String(opts.prof));
  if (opts.prov) h += foncGroupeFiltre("Échelle", opts.prov.items, "__foncProv", opts.prov.actif);
  return h + '</div>';
}
function foncFiltres(S, avecMode) { return foncBarre(S, { mode: !!avecMode }); }
/* Ce que la selection courante restreint, dit en clair sous le titre. */
function foncPortee(S) {
  const p = S.prog === "*" ? "tous programmes" : (foncProgs().filter(function (x) { return x.prog === S.prog; })[0] || {}).lib;
  return p + " · " + (S.pil ? FONC_PILIERS[S.pil].lib.toLowerCase() : "tous piliers");
}

/* ---- graphique de serie ---- */
function foncSerieSVG(series, mois, ymax, fmt) {
  fmt = fmt || cidMoisC;
  const W = 860, H = 210, ml = 32, mr = 26, mt = 12, mb = 30;
  const n = mois.length, iw = W - ml - mr, ih = H - mt - mb;
  let toutes = [];
  series.forEach(function (s) { toutes = toutes.concat(s.v.filter(function (x) { return x != null; })); });
  let mx = Math.max(1, ymax || 0, toutes.length ? Math.max.apply(null, toutes) : 0);
  mx = Math.ceil(mx / 4) * 4;
  const X = function (i) { return ml + (n <= 1 ? iw / 2 : i * iw / (n - 1)); };
  const Y = function (v) { return mt + ih - (v / mx) * ih; };
  const grille = [0, 0.25, 0.5, 0.75, 1].map(function (f) {
    const y = mt + ih - f * ih;
    return '<line x1="' + ml + '" y1="' + y + '" x2="' + (W - mr) + '" y2="' + y + '" stroke="#DEE0E3" stroke-width="1"/>'
      + '<text x="' + (ml - 6) + '" y="' + (y + 3.5) + '" text-anchor="end" font-size="9.5" fill="#6E7073">' + Math.round(mx * f) + '</text>';
  }).join("");
  const traces = series.map(function (s) {
    let d = "", ouvert = false;
    s.v.forEach(function (v, i) {
      if (v == null) { ouvert = false; return; }
      d += (ouvert ? "L" : "M") + X(i).toFixed(1) + "," + Y(v).toFixed(1) + " ";
      ouvert = true;
    });
    const pts = s.v.map(function (v, i) {
      return v == null ? "" : '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="2.4" fill="' + s.coul + '"/>';
    }).join("");
    return '<path d="' + d.trim() + '" fill="none" stroke="' + s.coul + '" stroke-width="2" stroke-linejoin="round"/>' + pts;
  }).join("");
  const axe = mois.map(function (m, i) {
    if (i % 3 !== 0 && i !== n - 1) return "";
    const anc = i === n - 1 ? "end" : "middle";
    return '<text x="' + X(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="' + anc + '" font-size="9.5" fill="#6E7073">' + fmt(m) + '</text>';
  }).join("");
  const leg = series.map(function (s) { return '<span><i style="background:' + s.coul + '"></i>' + s.lib + '</span>'; }).join("");
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">' + grille + traces + axe + '</svg><div class="fn-lg">' + leg + '</div>';
}

/* ---- fenetre de mois ---- */
function foncFenetre(n) {
  const out = []; let p = foncPer();
  for (let i = 0; i < n; i++) { out.unshift(p); p = cidPrec(p); }
  return out;
}
/* Combien de provinces une source couvre-t-elle a la periode courante :
   une condition mesuree au national et absente de vingt provinces n'est pas
   une condition mesuree. */
function foncCouvertureProv(c, per) {
  if (!c.k || !FONC_FX[c.k]) return { n: 0, tot: 23, manque: [] };
  const manque = [];
  let n = 0;
  Object.keys(PROV_CANON).forEach(function (id) {
    const e = foncEtatX(c, id, per);
    if (e.etat === "nd") manque.push(cidProvNom(id)); else n++;
  });
  return { n: n, tot: Object.keys(PROV_CANON).length, manque: manque };
}

/* ==============================================================
   VUE · CARTE DE LA FONCTIONNALITE
============================================================== */
VIEWS["fonc-carte"] = function () {
  const crumbs = ["Fonctionnalité des programmes", "Lecture provinciale"];
  const S = foncSel(), per = foncPer();
  const d1 = function (x) { return x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ","); };
  const ids = Object.keys(PROVINCE_PATHS);
  const par = {};
  ids.forEach(function (id) { par[id] = foncAggr(S.R, id, per, S.pil); });
  const nat = foncAggr(S.R, null, per, S.pil);

  const etabli = ids.filter(function (id) { return par[id].statut === "ok" || par[id].statut === "reserve"; }).length;
  const aucune = ids.filter(function (id) { return par[id].nMes === 0; }).length;
  const instrs = ids.map(function (id) { return par[id].pInstr; }).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
  const med = instrs.length ? (instrs.length % 2 ? instrs[(instrs.length - 1) / 2] : (instrs[instrs.length / 2 - 1] + instrs[instrs.length / 2]) / 2) : null;
  const necMesP = ids.reduce(function (a, id) { return a + par[id].nNecMes; }, 0);
  const necTotP = ids.reduce(function (a, id) { return a + par[id].nNec; }, 0);

  /* Rangees de la moins instruite a la mieux instruite : c'est l'ordre de la
     demande a porter, non celui de la performance. */
  const rang = ids.slice().sort(function (a, b) {
    return (par[a].pInstr || 0) - (par[b].pInstr || 0) || cidProvNom(a).localeCompare(cidProvNom(b));
  });
  const tblProv = '<table class="dt"><thead><tr><th>Province</th><th>Verdict</th>'
    + '<th style="text-align:right">Conditions exploitables</th><th style="text-align:right">Remplies parmi les mesurées</th>'
    + '<th>Ce qui fait obstacle</th></tr></thead><tbody>'
    + rang.map(function (id) {
        const a = par[id];
        const nd = a.bloq.filter(function (b) { return b.etat !== "ko"; });
        const ko = a.bloq.filter(function (b) { return b.etat === "ko"; });
        const cls = a.pInstr >= 50 ? "green" : a.pInstr >= 25 ? "orange" : "red";
        const bouts = [];
        if (ko.length) bouts.push('<strong>' + ko.map(function (b) { return b.prog + " · " + b.l; }).join(" ; ")
          + '</strong> : condition' + (ko.length > 1 ? "s mesurées et non remplies" : " mesurée et non remplie"));
        if (nd.length) bouts.push(nd.length + " condition" + (nd.length > 1 ? "s nécessaires non mesurées" : " nécessaire non mesurée"));
        const quoi = bouts.length ? bouts.join(" · ") : "rien, le verdict est complet";
        return '<tr><td class="l"><strong>' + cidProvNom(id) + '</strong></td>'
          + '<td><span class="fn-pt" style="background:' + FONC_COUL[a.statut] + '"></span>' + a.lib + '</td>'
          + '<td class="num"><span class="pill ' + cls + '">' + a.nMes + ' / ' + a.nTot + '</span></td>'
          + '<td class="num">' + (a.pRemp == null ? '<span class="dsr-o">ND</span>' : d1(a.pRemp) + " %") + '</td>'
          + '<td>' + quoi + '</td></tr>';
      }).join("")
    + '</tbody></table>';

  /* Matrice province par programme : la meme regle, lue dans les deux sens. */
  const RP = foncReferentiel();
  const matrice = '<table class="fn-mx"><thead><tr><th>Province</th>'
    + RP.map(function (p) { return '<th class="c" title="' + p.lib + '">' + p.prog + '</th>'; }).join("")
    + '<th class="c">Exploitables</th></tr></thead><tbody>'
    + ids.slice().sort(function (a, b) { return cidProvNom(a).localeCompare(cidProvNom(b)); }).map(function (id) {
        const cells = RP.map(function (p) {
          const v = foncVerdictX(p, id, per, S.pil);
          return '<td class="c" title="' + cidProvNom(id) + ' · ' + p.lib + ' · ' + v.lib + ' · ' + v.nMes + ' des ' + v.nTot + ' conditions exploitables">'
            + '<span class="pt" style="background:' + FONC_COUL[v.statut] + '"></span></td>';
        }).join("");
        const a = foncAggr(RP, id, per, S.pil);
        return '<tr><td>' + cidProvNom(id) + '</td>' + cells + '<td class="c">' + a.nMes + ' / ' + a.nTot + '</td></tr>';
      }).join("")
    + '</tbody></table>';

  const nomP = S.prog === "*" ? "tous programmes" : (foncProgs().filter(function (p) { return p.prog === S.prog; })[0] || {}).lib;

  const notes = {
    verdict: "Le verdict cartographié est celui du programme le plus en défaut du périmètre retenu : un programme en ordre ne compense pas un programme en défaut, et l'agrégation retient la situation la moins favorable. Le gris signale une province où une condition nécessaire n'est pas mesurée.",
    instr: "La couleur porte la part des conditions du référentiel qui disposent d'une mesure dans cette province, indépendamment de leur résultat. Elle décrit l'état du système d'information et non celui du programme : une province claire n'est pas moins performante, elle est moins instruite. "
      + (instrs.length ? "L'écart entre la province la moins instruite et la mieux instruite est de " + d1(instrs[instrs.length - 1] - instrs[0])
          + " points, ce qui situe le défaut de mesure au niveau national plutôt qu'au niveau territorial : ce n'est pas la remontée d'une province qui manque, c'est la variable qui n'est ouverte nulle part." : ""),
    remplies: "La couleur porte la part des conditions remplies parmi celles qui sont mesurées. Elle ne dit rien des conditions absentes de la mesure et se lit à côté de la carte des conditions exploitables plutôt qu'à sa place : un bon score sur trois conditions mesurées sur douze ne vaut pas constat de fonctionnalité."
  };

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Fonctionnalité · lecture provinciale</div>'
    + '<div class="ph-title">Fonctionnalité par province</div>'
    + '<div class="ph-sub">La règle ne change pas d\'un niveau à l\'autre : elle est appliquée ici à chaque province '
    + 'plutôt qu\'au pays. La carte porte deux informations distinctes qu\'il faut lire séparément, l\'état constaté et '
    + 'la capacité à le constater. ' + cidMois(per) + ' · ' + foncPortee(S) + '.</div></div>'
    + '<div class="content">'
    + foncFil("fonc-carte")
    + foncBarre(S, { mode: true })
    + '<div class="kpi-grid">'
    + kpi("Provinces dont le verdict est établi", etabli, " /" + ids.length,
        "Conditions nécessaires mesurées et remplies", "—", "flat", etabli ? "orange" : "red", true)
    + kpi("Conditions exploitables par province", med == null ? null : d1(med), " %",
        "Médiane des " + ids.length + " provinces · " + nat.nTot + " conditions au référentiel", "—", "flat",
        med >= 50 ? "green" : med >= 25 ? "orange" : "red", true)
    + kpi("Provinces sans aucune mesure", aucune, "",
        "Le référentiel n'y est instruit sur aucune condition", "—", "flat", aucune ? "red" : "green", true)
    + kpi("Conditions nécessaires instruites", necMesP, " /" + necTotP,
        "Sur l'ensemble des provinces du périmètre retenu", "—", "flat",
        necTotP && necMesP / necTotP >= 0.5 ? "orange" : "red", true)
    + '</div>'
    + card("Carte de la fonctionnalité", ids.length + " provinces · " + cidMois(per) + " · " + nomP,
        foncCarteSVG(par, S.mode) + foncLegende(S.mode), notes[S.mode])
    + card("Province par province", "Rangées de la moins instruite à la mieux instruite", tblProv,
        "")
    + card("Croisement province et programme", "Même règle, lue dans les deux sens · " + cidMois(per), matrice + foncLegendeVerdict(),
        "")
    + '</div>' };
};

/* ==============================================================
   VUE · SUIVI DE L'ETAT DE FONCTIONNALITE
   Un verdict n'a d'interet que s'il tient. La meme regle est
   rejouee mois par mois : depuis quand une condition est mesuree,
   quand elle a cesse de l'etre, et si le verdict s'est deplace.
============================================================== */
VIEWS["fonc-suivi"] = function () {
  const crumbs = ["Fonctionnalité des programmes", "Suivi mensuel"];
  const S = foncSel();
  const prof = [12, 24].indexOf(Number(window.__foncProf)) >= 0 ? Number(window.__foncProf) : 12;
  const pid = PROV_CANON[window.__foncProv] ? window.__foncProv : null;
  const mois = foncFenetre(prof);
  const RP = S.R;

  const sExp = [], sRem = [], sNec = [];
  mois.forEach(function (m) {
    const a = foncAggr(RP, pid, m, S.pil);
    sExp.push(a.nMes); sRem.push(a.nOk); sNec.push(a.nNecMes);
  });
  const totC = foncAggr(RP, pid, mois[mois.length - 1], S.pil).nTot;

  const F = RP.map(function (p) {
    const v = mois.map(function (m) { return foncVerdictX(p, pid, m, S.pil); });
    let bascules = 0;
    v.forEach(function (x, i) { if (i > 0 && x.statut !== v[i - 1].statut) bascules++; });
    const nEtab = v.filter(function (x) { return x.statut === "ok" || x.statut === "reserve"; }).length;
    const cases = v.map(function (x, i) {
      return '<span title="' + cidMois(mois[i]) + ' · ' + x.lib + ' · ' + x.nMes + ' des ' + x.nTot + ' conditions exploitables"'
        + ' style="background:' + FONC_COUL[x.statut] + '"></span>';
    }).join("");
    return { p: p, v: v, bascules: bascules, nEtab: nEtab,
      html: '<div class="fn-fr"><div class="fn-fr-t"><strong>' + p.lib + '</strong><span>' + p.prog + ' · ' + p.dir + '</span></div>'
        + '<div class="fn-tl">' + cases + '</div>'
        + '<div class="fn-fr-m">' + cidMoisC(mois[0]) + ' à ' + cidMoisC(mois[mois.length - 1]) + ' · '
        + v[v.length - 1].nMes + ' des ' + v[v.length - 1].nTot + ' conditions exploitables au dernier mois</div></div>' };
  });

  const chg = F.reduce(function (a, f) { return a + f.bascules; }, 0);
  const derMes = sExp[sExp.length - 1], premMes = sExp[0];
  const nEtabDer = F.filter(function (f) { const s = f.v[f.v.length - 1].statut; return s === "ok" || s === "reserve"; }).length;

  const tbl = '<table class="dt"><thead><tr><th>Programme</th><th>Verdict au dernier mois</th>'
    + '<th style="text-align:right">Mois où le verdict était établi</th><th style="text-align:right">Changements de verdict</th>'
    + '<th>Ce que la fenêtre montre</th></tr></thead><tbody>'
    + F.map(function (f) {
        const der = f.v[f.v.length - 1], prem = f.v[0];
        const gain = der.nMes - prem.nMes;
        const lecture = gain > 0 ? "la mesure a progressé de " + gain + " condition" + (gain > 1 ? "s" : "") + " sur la fenêtre"
          : gain < 0 ? "la mesure a reculé de " + (-gain) + " condition" + (-gain > 1 ? "s" : "") + " sur la fenêtre"
          : f.bascules ? "le verdict s'est déplacé sans que la mesure change : ce sont les résultats qui ont bougé"
          : "ni la mesure ni le verdict n'ont bougé";
        return '<tr><td class="l"><strong>' + f.p.lib + '</strong><div class="dsr-o">' + f.p.dir + '</div></td>'
          + '<td><span class="fn-pt" style="background:' + FONC_COUL[der.statut] + '"></span>' + der.lib + '</td>'
          + '<td class="num">' + f.nEtab + ' / ' + mois.length + '</td>'
          + '<td class="num">' + (f.bascules || "—") + '</td>'
          + '<td>' + lecture + '</td></tr>';
      }).join("")
    + '</tbody></table>';

  const provs = [{ v: "*", l: "National" }].concat(
    Object.keys(PROV_CANON).sort(function (a, b) { return cidProvNom(a).localeCompare(cidProvNom(b)); })
      .map(function (id) { return { v: id, l: cidProvNom(id) }; }));
  const barre = foncBarre(S, { prof: prof, prov: { items: provs, actif: pid || "*" } });

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Fonctionnalité · suivi</div>'
    + '<div class="ph-title">Suivi mensuel de la fonctionnalité</div>'
    + '<div class="ph-sub">Un verdict pris un mois donné ne dit pas s\'il tient. La même règle est rejouée sur ' + prof
    + ' mois : la frise donne l\'état du programme mois après mois, la courbe donne le nombre de conditions que la mesure '
    + 'permet d\'exploiter. ' + (pid ? cidProvNom(pid) : "National") + ' · ' + foncPortee(S) + ' · '
    + cidMois(mois[0]) + ' à ' + cidMois(mois[mois.length - 1]) + '.</div></div>'
    + '<div class="content">'
    + foncFil("fonc-suivi")
    + barre
    + '<div class="kpi-grid">'
    + kpi("Conditions exploitables au dernier mois", derMes, " /" + totC,
        "Le référentiel compte " + totC + " conditions sur le périmètre retenu", "—", "flat",
        totC && derMes / totC >= 0.5 ? "orange" : "red", true)
    + kpi("Évolution sur la fenêtre", (derMes - premMes >= 0 ? "+" : "") + (derMes - premMes), " conditions",
        "Écart entre le premier et le dernier mois", "—", "flat",
        derMes - premMes > 0 ? "green" : derMes - premMes < 0 ? "red" : "orange", true)
    + kpi("Changements de verdict", chg, "",
        "Tous programmes du périmètre, sur " + prof + " mois", "—", "flat", chg ? "orange" : "na", true)
    + kpi("Programmes établis au dernier mois", nEtabDer, " /" + F.length,
        "Toutes conditions nécessaires mesurées et remplies", "—", "flat", nEtabDer ? "orange" : "red", true)
    + '</div>'
    + card("Frise des verdicts", "Un mois par case, du plus ancien au plus récent",
        F.map(function (f) { return f.html; }).join("") + foncLegendeVerdict(),
        "")
    + card("Conditions exploitables", "Nombre de conditions, mois par mois",
        foncSerieSVG([
          { lib: "Conditions exploitables", coul: "#1F3864", v: sExp },
          { lib: "Conditions remplies", coul: "#2E7D32", v: sRem },
          { lib: "Conditions nécessaires exploitables", coul: "#B4913C", v: sNec }
        ], mois, totC),
        "")
    + card("Stabilité du verdict", "Par programme, sur " + prof + " mois", tbl,
        "")
    + '</div>' };
};
