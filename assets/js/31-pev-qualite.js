"use strict";
/* ==============================================================
   PEV : qualite et completude des series (pev_qualite.json,
   pev_mensuel_prov.json). Aucune valeur n'est corrigee.
============================================================== */
let PEVPROV = null;
cidJSON("pev_mensuel_prov.json")
  .then(j => { PEVPROV = j || false; if (state.sub === "dpsis-pev-qual") renderMain(); });
let PEVQ = null;
cidJSON("pev_qualite.json")
  .then(j => { PEVQ = j || false; if (state.sub === "dpsis-pev-qual") renderMain(); });

/* Texte de lecture repris de la source : virgule decimale et espace
   insecable avant %, sans toucher aux valeurs. */
function pevTexteSource(t) {
  return String(t == null ? "" : t).replace(/(\d)\.(\d)/g, "$1,$2").replace(/(\d)\s?%/g, "$1\u00a0%");
}
/* Mois AAAA-MM de debut a fin inclus. */
function pevMoisEntre(debut, fin) {
  const a = [];
  if (!debut || !fin) return a;
  let [y, m] = debut.split("-").map(Number);
  for (let p = debut; p <= fin; ) {
    a.push(p);
    m++; if (m > 12) { m = 1; y++; }
    p = `${y}-${String(m).padStart(2, "0")}`;
  }
  return a;
}

VIEWS["dpsis-pev-qual"] = () => {
  const crumbs = ["Système d'information", "Séries PEV"];
  const et = `<div class="ph"><div class="ph-tag">Accompagnement des directions · CID</div>
    <div class="ph-title">Qualité des séries PEV</div>`;
  if (!PEVQ || !PEVPROV) {
    const etat = PEVQ === false ? pevEtatChargement(false, "pev_qualite.json") : pevEtatChargement(PEVPROV, "pev_mensuel_prov.json");
    return { crumbs, html: et + `<div class="ph-sub">${etat}</div></div>` };
  }

  const Q = PEVQ, PPv = PEVPROV;
  const PER = pevMoisEntre(PPv.meta.mois_min, PPv.meta.mois_max);
  const provs = Object.keys(PPv.provinces).sort((a, b) => cidProvNom(a).localeCompare(cidProvNom(b)));

  /* Completude recalculee : relevés renseignes sur relevés attendus,
     province x antigene x mois, dans la fenetre de la source. */
  let attendus = 0, renseignes = 0, zeros = 0;
  const indZero = new Set();
  provs.forEach(pr => Object.entries(PPv.provinces[pr].couv || {}).forEach(([ind, s]) => PER.forEach(p => {
    attendus++;
    if (s[p] != null) renseignes++;
    if (s[p] === 0) { zeros++; indZero.add(ind); }
  })));
  const ndDoc = Q.nd.reduce((a, x) => a + (x.manque || 0), 0);
  const ndNonDoc = attendus - renseignes - ndDoc;
  const indND = [...new Set(Q.nd.map(x => x.i))].join(", ");

  const pt = Q.par_type || {};
  const den = (pt.sup110 || 0) + (pt.sup150 || 0);
  const sai = (pt.saut || 0) + (pt.negatif || 0);
  const rup = pt.rupture || 0;
  const destinataires = [["DPSIS et INSEED", den, "dénominateurs"], ["DLMVSE", sai, "saisie"], ["DGPML", rup, "stocks"]];
  const concernes = destinataires.filter(d => d[1] > 0).map(d => `${d[0]} (${d[2]})`);
  /* ecarts dont la province est ecrite hors referentiel dans la source
     (sans identifiant) : rattaches par leur nom, et comptes a part */
  const idDe = a => a.id || (PROVINCES.find(x => x.name === cidNomProvince(a.pr)) || {}).id || null;
  const sansId = Q.anomalies.filter(a => !a.id);
  const graphies = [...new Set(sansId.map(a => a.pr))].sort();

  const tete =
    kpi("Relevés renseignés", cidNb(attendus ? 100 * renseignes / attendus : null, 1), "%",
      `${cidNb(renseignes)} sur ${cidNb(attendus)} relevés province × antigène × mois, dont ${cidNb(zeros)} à 0 % (${[...indZero].sort().join(", ")}) à qualifier ; ${cidNb(ndDoc)} ND documentés, ${cidNb(ndNonDoc)} non documentés`, "", "flat", "na") +
    kpi("Observations signalées", cidNb(Q.part, 1), "%", `${cidNb(Q.anomalies.length)} écarts sur ${cidNb(Q.total)} observations contrôlées, aucun corrigé`, "", "flat", "na") +
    kpi("ND documentés", Q.nd.length, " couples", `province × indicateur (${indND}) avant le premier relevé`, "", "flat", "na") +
    kpi("Destinataires concernés", concernes.length, " sur " + destinataires.length, concernes.length ? concernes.join(", ") : "aucun", "", "flat", "na");

  /* ---------- matrice province x mois, couverture Penta3 ---------- */
  const rangT = { sup150: 0, sup110: 1, negatif: 2, saut: 3 };
  const typeCase = {};
  Q.anomalies.forEach(a => {
    const id = idDe(a);
    if (!id || a.i !== "Penta3") return;
    const k = id + "|" + a.p, prec = typeCase[k];
    if (prec == null || (rangT[a.t] ?? 9) < (rangT[prec] ?? 9)) typeCase[k] = a.t;
  });
  const nbProv = {};
  Q.anomalies.forEach(a => { const id = idDe(a); if (id) nbProv[id] = (nbProv[id] || 0) + 1; });
  const clsCase = (v, t) => v == null ? "nd" : t === "sup150" ? "150" : t === "sup110" ? "110" : t ? "autre" : "ok";
  const libT = { sup150: "au-dessus de 150 %", sup110: "au-dessus de 110 %", saut: "rupture de série", negatif: "solde négatif" };
  const jan = p => p.slice(5) === "01" && p !== PER[0] ? " pev-q-an" : "";
  const lignes = provs.map(pr => {
    const s = (PPv.provinces[pr].couv || {}).Penta3 || {};
    let nCases = 0;
    const tds = PER.map(p => {
      const v = s[p], t = typeCase[pr + "|" + p];
      if (v != null && t) nCases++;
      const lib = v == null ? "ND" : cidPctTexte(v, 1) + (t ? ", signalé : " + libT[t] : "");
      return `<td class="pev-q-${clsCase(v, t)}${jan(p)}" title="${cidProvNom(pr)}, ${cidMois(p)} : ${lib}"></td>`;
    }).join("");
    return `<tr><th scope="row" class="l">${cidProvNom(pr)}</th>${tds}<td class="an">${nCases}</td><td class="an">${cidNb(nbProv[pr] || 0)}</td></tr>`;
  }).join("");
  /* deux rangees d'en-tete : annees, puis initiale de chaque mois */
  const annees = [];
  PER.forEach(p => { const a = p.slice(0, 4); if (!annees.length || annees[annees.length - 1].a !== a) annees.push({ a, n: 0, p }); annees[annees.length - 1].n++; });
  const entete = annees.map(x => `<th scope="colgroup" colspan="${x.n}" class="pev-q-annee${jan(x.p)}">${x.a}</th>`).join("");
  const enteteMois = PER.map(p => `<th scope="col" class="pev-q-mois${jan(p)}" title="${cidMois(p)}">${CID_MOIS_C[Number(p.slice(5)) - 1].charAt(0)}</th>`).join("");
  const matrice = `<div class="pev-defile"><table class="qc-hm pev-q-hm">
    <thead><tr><th class="l" rowspan="2" scope="col">Province</th>${entete}<th class="an" rowspan="2" scope="col">Cases signalées</th><th class="an" rowspan="2" scope="col">Tous indicateurs</th></tr>
      <tr>${enteteMois}</tr></thead>
    <tbody>${lignes}</tbody></table></div>
    <div class="pd-leg">${pevSw(PAL.okPale, "Renseigné, non signalé")}${pevSw(PAL.attention, "Au-dessus de 110 %")}
      ${pevSw(PAL.critique, "Au-dessus de 150 %")}${pevSw(PAL.vigilance, "Rupture de série ou solde négatif")}${pevSw(PAL.ndPale, "ND")}
      <span>Couverture Penta3, ${PER.length} mois. Cases signalées : mois de la ligne portant un écart sur Penta3 ; tous indicateurs : écarts relevés sur l'ensemble des antigènes de la province, plusieurs par mois possibles.</span></div>
    ${sansId.length ? `<p class="pev-note">${pevAccord(sansId.length, "écart porte", "écarts portent")} sur une province écrite hors référentiel dans la source (${graphies.map(g => "«\u00a0" + cidEsc(g) + "\u00a0»").join(", ")}) : ${sansId.length >= 2 ? "ils sont rattachés" : "il est rattaché"} à la province du même nom ; double graphie à signaler à la DPSIS.</p>` : ""}`;

  /* ---------- ecarts par direction productrice ---------- */
  const parSup = {};
  Q.anomalies.forEach(a => { const id = idDe(a); if (id && (a.t === "sup110" || a.t === "sup150")) parSup[id] = (parSup[id] || 0) + 1; });
  const topProv = Object.entries(parSup).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => cidProvNom(x[0])).join(", ");
  const bloc = (titre, n, texte) => `<div class="qc-d"><div class="qc-d-h"><span class="qc-d-t">${titre}</span><span class="qc-d-n">${cidNb(n)}</span></div>
      <div class="qc-d-c">${texte}</div></div>`;
  const directions = `<div class="qc-dir">
    ${bloc("DPSIS et INSEED", den, `Couvertures au-dessus de 110 %, dont ${cidNb(pt.sup150 || 0)} au-dessus de 150 % : dénominateur de population à revoir.${topProv ? ` Provinces les plus concernées : ${topProv}.` : ""}`)}
    ${bloc("DLMVSE", sai, `${pevAccord(pt.saut || 0, "rupture", "ruptures")} de série d'un mois sur l'autre et ${pevAccord(pt.negatif || 0, "solde négatif", "soldes négatifs")}, à vérifier à la saisie.`)}
    ${bloc("DGPML", rup, rup ? `${pevAccord(rup, "écart", "écarts")} de type rupture de stock.` : "Aucun écart de type rupture de stock dans cet export.")}
  </div>`;

  /* ---------- ND documentes ---------- */
  const ndTable = `<table class="qc-tbl"><thead><tr><th>Province</th><th>Indicateur</th><th>Premier relevé</th>
    <th class="pev-num">Mois en ND</th></tr></thead><tbody>${
    Q.nd.slice().sort((a, b) => b.manque - a.manque || cidNomProvince(a.pr).localeCompare(cidNomProvince(b.pr))).map(x =>
      `<tr><td><b>${cidNomProvince(x.pr)}</b></td><td>${x.i}</td><td>${cidMois(x.depuis)}</td><td class="pev-num">${x.manque}</td></tr>`).join("")}
    </tbody></table>`;

  /* ---------- echantillon d'anomalies ---------- */
  const ordre = { sup150: 0, negatif: 1, saut: 2, sup110: 3, rupture: 4 };
  const lib = { sup150: "Au-dessus de 150 %", sup110: "Au-dessus de 110 %", saut: "Rupture de série",
                negatif: "Solde négatif", rupture: "Rupture de stock" };
  const ech = Q.anomalies.slice().sort((a, b) => (ordre[a.t] - ordre[b.t]) || (b.v - a.v)).slice(0, 12);
  const anTable = `<table class="qc-tbl"><thead><tr><th>Type</th><th>Province</th><th>Indicateur</th>
    <th>Période</th><th class="pev-num">Valeur</th><th>Lecture</th></tr></thead><tbody>${
    ech.map(a => `<tr><td><span class="qc-tag ${a.t}">${lib[a.t] || "Écart non typé"}</span></td><td><b>${cidNomProvince(a.pr)}</b></td>
      <td>${a.i}</td><td>${/^\d{4}-\d{2}$/.test(a.p) ? cidMois(a.p) : a.p}</td><td class="pev-num">${a.t.startsWith("sup") ? cidPct(a.v, 1) : pevNb(a.v, 1)}</td><td>${pevTexteSource(a.d)}</td></tr>`).join("")}
    </tbody></table>`;

  return { crumbs, html: et +
    `<div class="ph-sub">Contrôle des séries PEV sur ${PER.length} mois (${pevMoisPhrase(PER[0])} à ${pevMoisPhrase(PER[PER.length - 1])}) et ${provs.length} provinces.
      Le CID ne corrige pas les données des directions : il rend l'écart visible, le qualifie et l'adresse.</div></div>
    <div class="content">
      <div class="kpi-grid">${tete}</div>
      ${card("Complétude et cohérence, province par mois", "Chaque case est un relevé mensuel de couverture Penta3", matrice, "Source : " + PPv.meta.source + ".")}
      ${card("Écarts par direction productrice", "Nombre d'écarts relevés et direction à qui les adresser", directions)}
      ${card("Non disponibles documentés", "Indicateur sans relevé avant la date du premier relevé : le ND est la valeur juste, aucune rétropolation", ndTable)}
      ${card("Écarts les plus marqués", "Relevés tels qu'ils figurent dans les systèmes sources", anTable)}
    </div>` };
};
