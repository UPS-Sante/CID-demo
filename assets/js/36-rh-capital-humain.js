"use strict";
/* ==============================================================
   RESSOURCES HUMAINES : BASE DES EFFECTIFS DE LA DRH (rh_donnees.json)
   Effectifs par province et par statut, rapportes a la population,
   aux structures et aux zones de responsabilite ; agents en formation ;
   correlations entre dotation et indicateurs de service.
============================================================== */
let RH = null, RH_ABSENT = false;
cidJSON("rh_donnees.json").then(j => {
  if (j) RH = j; else RH_ABSENT = true;
  if (String(state.sub).indexOf("rh-") === 0) renderMain();
});

const RH_ETAPES = [
  { id: "rh-apercu",  t: "Aperçu du capital humain", q: "Effectifs et répartition" },
  { id: "rh-repart",  t: "Allocation et écarts",     q: "Écart à la répartition proportionnelle" },
  { id: "rh-statut",  t: "Statuts et continuité",    q: "Contrats hors budget de l'État" },
  { id: "rh-qualif",  t: "Qualifications",           q: "Effectif par qualification" },
  { id: "rh-form",    t: "Agents en formation",      q: "Spécialisations par programme" },
  { id: "rh-metier",  t: "Personnel par service",    q: "Filières et indicateurs par service" },
  { id: "rh-service", t: "Effectifs et service",     q: "Dotation et indicateurs de service" },
  { id: "c10-moyens", t: "Intégrations à la fonction publique", q: "Vagues du Chantier 10" }
];
/* Cartes de navigation entre les huit vues RH (fichiers 23, 29, 36). */
function rhFil(actif) {
  return '<nav class="fn-fil rhi-fil" aria-label="Vues des ressources humaines">' + RH_ETAPES.map(e => {
    const on = e.id === actif;
    return '<button type="button" class="fn-fil-e' + (on ? " on" : "") + '"' + (on ? ' aria-current="page"' : "")
      + ' onclick="selectSub(\'rh\',\'' + e.id + '\')">'
      + '<span class="fn-fil-x"><span class="fn-fil-t">' + e.t + '</span><span class="fn-fil-q">' + e.q + '</span></span></button>';
  }).join("") + '</nav>';
}
const RH_TAG = "Ressources humaines · DRH";
function rhAttente(crumbs, titre) { return rhiAttente(crumbs, RH_TAG, titre, RH_ABSENT, "Base des ressources humaines"); }

/* Effectif hors budget de l'Etat, compte a partir des statuts. */
function rhHors(o) {
  return RH.statuts.filter(s => s.fam !== "État").reduce((a, s) => a + (o[s.code] || 0), 0);
}
function rhPartHors(p) { return p.total ? rhHors(p) / p.total * 100 : null; }
function rhMediane(vals) {
  const v = vals.filter(x => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
}
/* Libelle en milieu de phrase : seule l'initiale passe en minuscule (Penta 3, CPN). */
function rhMinInit(t) { t = String(t == null ? "" : t); return /^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
/* Tri croissant sur une cle, valeurs absentes en fin de liste. */
function rhTri(liste, f) {
  return liste.slice().sort((a, b) => { const x = f(a), y = f(b); return x == null ? (y == null ? 0 : 1) : y == null ? -1 : x - y; });
}

/* Classes de quintile calees sur la distribution observee. */
function rhClasses(vals) {
  const v = vals.filter(x => x != null).sort((a, b) => a - b);
  if (!v.length) return [];
  return [0.2, 0.4, 0.6, 0.8].map(f => v[Math.min(v.length - 1, Math.floor(v.length * f))]);
}
function rhClasse(v, bornes) { let k = 0; while (k < bornes.length && v >= bornes[k]) k++; return k; }
function rhCarte(vals, bornes, fmt, titre) {
  const ids = Object.keys(PROVINCE_PATHS);
  const paths = ids.map(id => {
    const v = vals[id];
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + (v == null ? PAL.ndPale : RHI_SEQ[rhClasse(v, bornes)]) + '" stroke="' + PAL.surface + '" stroke-width="1.4">'
      + '<title>' + cidProvNom(id) + ' · ' + (v == null ? "ND" : fmt(v)) + ' · ' + titre + '</title></path>';
  }).join("");
  const lab = rhiEtiqCarte(ids.filter(id => CID_CENTROIDES[id]).map(id => ({
    x: CID_CENTROIDES[id][0], y: CID_CENTROIDES[id][1], nom: cidProvCourt(id), val: vals[id] == null ? "ND" : fmt(vals[id]) })));
  return '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte" role="img" aria-label="Carte par province : ' + titre + '">' + paths + lab + '</svg>';
}
function rhLegende(bornes, fmt) {
  if (bornes.length < 4) return "";
  const lib = ["moins de " + fmt(bornes[0]), fmt(bornes[0]) + " à " + fmt(bornes[1]),
    fmt(bornes[1]) + " à " + fmt(bornes[2]), fmt(bornes[2]) + " à " + fmt(bornes[3]), fmt(bornes[3]) + " et plus"];
  return '<div class="fn-lg">' + lib.map((l, k) => '<span><i class="rhi-q' + k + '"></i>' + l + '</span>').join("")
    + '<span><i class="rhi-nd"></i>ND</span></div>';
}
/* Teinte de matrice (classes rhi-t0 a rhi-t3) selon trois seuils croissants. */
function rhTeinte(v, seuils) {
  if (v == null) return "";
  let k = 0; while (k < seuils.length && v >= seuils[k]) k++;
  return "rhi-t" + k;
}

/* ==============================================================
   01 · APERCU DU CAPITAL HUMAIN
============================================================== */
VIEWS["rh-apercu"] = function () {
  const crumbs = ["Ressources humaines", "Aperçu du capital humain"];
  if (!RH) return rhAttente(crumbs, "Aperçu du capital humain");
  const M = RH.meta, P = RH.provinces;
  const dens = {}; P.forEach(p => { dens[p.id] = p.dens; });
  const vd = P.map(p => p.dens).filter(x => x != null);
  const dMin = vd.length ? Math.min.apply(null, vd) : null, dMax = vd.length ? Math.max.apply(null, vd) : null;
  const b = rhClasses(vd);
  const fmt = x => rhiNb(x, 1);
  const horsN = P.reduce((a, p) => a + rhHors(p), 0) + RH.chu.reduce((a, c) => a + rhHors(c), 0);
  const horsPct = horsN / M.effectif_total * 100;

  const tbl = '<table class="dt"><thead><tr><th>Province</th><th class="rhi-r">Agents</th>'
    + '<th class="rhi-r">Pour 10 000 habitants</th><th class="rhi-r">Par structure</th>'
    + '<th class="rhi-r">Par zone de responsabilité</th><th class="rhi-r">Sur budget de l\'État (%)</th></tr></thead><tbody>'
    + rhTri(P, p => p.dens).map(p => '<tr><td class="l"><strong>' + cidProvNom(p.id) + '</strong></td><td class="num">' + rhiNb(p.total) + '</td>'
        + '<td class="num">' + rhiNb(p.dens, 2) + '</td><td class="num">' + rhiNb(p.par_fosa, 2) + '</td>'
        + '<td class="num">' + rhiNb(p.par_zr, 2) + '</td><td class="num">' + rhiNb(p.part_etat, 1) + '</td></tr>').join("")
    + '</tbody></table>';
  const rep = RH.statuts.map(s => {
    const n = P.reduce((a, p) => a + p[s.code], 0) + RH.chu.reduce((a, c) => a + c[s.code], 0);
    return { s: s, n: n, part: n / M.effectif_total * 100 };
  }).sort((x, y) => y.n - x.n);
  const barres = '<div class="rh-bars">' + rep.map(r =>
    '<div class="rh-bar"><div class="rh-bar-l">' + r.s.lib + '<span>' + r.s.fam + '</span></div>'
    + '<div class="sup-av-g"><i class="' + (r.s.fam === "État" ? "rhi-b1" : "rhi-b2") + '" style="width:' + r.part.toFixed(1) + '%"></i></div>'
    + '<div class="rh-bar-v"><strong>' + rhiNb(r.n) + '</strong><span>' + cidPct(r.part) + '</span></div></div>').join("") + '</div>'
    + '<div class="fn-lg"><span><i class="rhi-q4"></i>budget de l\'État</span><span><i class="rhi-q2"></i>hors budget de l\'État</span></div>';

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">' + RH_TAG + '</div>'
    + '<div class="ph-title">Aperçu du capital humain</div>'
    + '<div class="ph-sub">' + rhiNb(M.effectif_total) + ' agents, dont ' + rhiNb(M.effectif_chu)
    + ' dans les ' + M.n_chu + ' centres hospitaliers universitaires, tenus hors des ratios provinciaux. '
    + cidPct(horsPct) + ' de l\'effectif ne relève pas du budget de l\'État. La densité va de '
    + rhiNb(dMin, 2) + ' à ' + rhiNb(dMax, 2) + ' agents pour dix mille habitants selon la province. Source : ' + rhiSource(M.source) + ', base des effectifs.</div></div>'
    + '<div class="content">' + rhFil("rh-apercu")
    + '<div class="kpi-grid">'
    + kpi("Effectif recensé", rhiNb(M.effectif_total), " agents", M.n_provinces + " provinces et " + M.n_chu + " centres universitaires", "", "flat", "", true)
    + kpi("Densité médiane", rhiNb(rhMediane(vd), 2), " pour 10 000 hab.",
        "Rapport de 1 à " + rhiNb(dMin ? dMax / dMin : null, 0) + " entre provinces", "", "flat", "", true)
    + kpi("Hors budget de l'État", rhiNb(horsPct, 1), " %", rhiNb(horsN) + " agents : contrats de partenaires, contrats locaux et comités de gestion", "", "flat", "", true)
    + kpi("Agents en formation", rhiNb(M.agents_en_formation), "", M.specialites + " spécialités · " + cidPct(M.part_femmes_formation) + " de femmes", "", "flat", "", true)
    + '</div>'
    + card("Densité de personnel", "Agents pour dix mille habitants · classes de quintile",
        rhCarte(dens, b, fmt, "agents pour 10 000 habitants") + rhLegende(b, fmt) + '<p class="rhi-note">' + M.note + '</p>', "")
    + card("Composition de l'effectif", "Par statut, provinces et centres universitaires réunis", barres, "")
    + card("Provinces", "De la densité la plus basse à la plus haute", tbl, "")
    + '</div>' };
};

/* ==============================================================
   02 · ALLOCATION ET ECARTS
============================================================== */
VIEWS["rh-repart"] = function () {
  const crumbs = ["Ressources humaines", "Allocation et écarts"];
  if (!RH) return rhAttente(crumbs, "Allocation du personnel et écarts");
  const P = RH.provinces;
  const base = ["ec_pop", "ec_fosa"].indexOf(window.__rhBase) >= 0 ? window.__rhBase : "ec_pop";
  const att = base === "ec_pop" ? "att_pop" : "att_fosa";
  const libBase = base === "ec_pop" ? "la population" : "le parc de structures";
  const vals = {}; P.forEach(p => { vals[p.id] = p[base]; });
  const b = rhClasses(P.map(p => p[base]));
  const fmt = x => rhiSigne(x);
  const tri = rhTri(P, p => p[base]);
  const deficit = P.filter(p => p[base] != null && p[base] < 0);
  const manque = deficit.reduce((a, p) => a + Math.abs(p[base]), 0);
  const SEUIL = 25;
  const lecture = (e, a) => e == null || !a ? "ND"
    : e < -a * SEUIL / 100 ? "déficit de plus de " + SEUIL + " %"
    : e < 0 ? "sous l'attendu, moins de " + SEUIL + " %"
    : e > a * SEUIL / 100 ? "surplus de plus de " + SEUIL + " %" : "au-dessus de l'attendu, moins de " + SEUIL + " %";
  const tbl = '<table class="dt"><thead><tr><th>Province</th><th class="rhi-r">Effectif</th>'
    + '<th class="rhi-r">Attendu sur ' + (base === "ec_pop" ? "population" : "structures") + '</th>'
    + '<th class="rhi-r">Écart (agents)</th><th class="rhi-r">Effectif rapporté à l\'attendu</th>'
    + '<th>Lecture</th></tr></thead><tbody>'
    + tri.map(p => {
        const e = p[base], ratio = p[att] ? p.total / p[att] : null;
        return '<tr><td class="l"><strong>' + cidProvNom(p.id) + '</strong></td><td class="num">' + rhiNb(p.total) + '</td>'
          + '<td class="num">' + rhiNb(p[att]) + '</td><td class="num rhi-fort">' + fmt(e) + '</td>'
          + '<td class="num">' + (ratio == null ? "ND" : rhiNb(ratio, 2) + " fois") + '</td>'
          + '<td>' + lecture(e, p[att]) + '</td></tr>';
      }).join("") + '</tbody></table>';
  const chuTbl = '<table class="dt"><thead><tr><th>Établissement</th><th class="rhi-r">Agents</th>'
    + '<th class="rhi-r">Part de l\'effectif national (%)</th></tr></thead><tbody>'
    + RH.chu.map(c => '<tr><td class="l"><strong>' + c.nom + '</strong></td><td class="num">' + rhiNb(c.total)
        + '</td><td class="num">' + rhiNb(c.total / RH.meta.effectif_total * 100, 1) + '</td></tr>').join("")
    + '</tbody></table>';

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Ressources humaines · allocation</div>'
    + '<div class="ph-title">Allocation du personnel et écarts</div>'
    + '<div class="ph-sub">L\'effectif de chaque province est comparé à celui qu\'elle aurait si la densité nationale '
    + 's\'appliquait partout. L\'écart mesure la dispersion de la répartition actuelle par rapport à une répartition '
    + 'proportionnelle à ' + libBase + ' ; il ne vaut pas norme d\'effectif.</div></div>'
    + '<div class="content">' + rhFil("rh-repart")
    + '<div class="fn-f">'
    + foncGroupeFiltre("Base de comparaison", [{ v: "ec_pop", l: "Population" }, { v: "ec_fosa", l: "Parc de structures" }], "__rhBase", base)
    + '</div>'
    + '<div class="kpi-grid">'
    + kpi("Provinces sous l'attendu", deficit.length, " / " + P.length, "Effectif inférieur à la répartition proportionnelle", "", "flat", "", true)
    + kpi("Écart négatif cumulé", rhiNb(manque), " agents", "Somme des écarts négatifs, à effectif national constant", "", "flat", "", true)
    + kpi("Écart négatif le plus fort", cidProvNom(tri[0].id), "", fmt(tri[0][base]) + " agents par rapport à l'attendu", "", "flat", "", true)
    + kpi("Centres universitaires", rhiNb(RH.meta.effectif_chu / RH.meta.effectif_total * 100, 1), " %",
        rhiNb(RH.meta.effectif_chu) + " agents dans " + RH.meta.n_chu + " établissements", "", "flat", "", true)
    + '</div>'
    + card("Écart à la répartition proportionnelle", "Agents en plus ou en moins par rapport à " + libBase + " · classes de quintile",
        rhCarte(vals, b, fmt, "agents d'écart") + rhLegende(b, fmt), "")
    + card("Province par province", "Du déficit le plus fort au surplus le plus fort", tbl
        + '<p class="rhi-note">Lecture : seuil de ' + SEUIL + ' % de l\'attendu retenu par le tableau de bord, non normatif. '
        + 'Le rapport à l\'attendu se lit en nombre de fois l\'effectif proportionnel ; il n\'est pas un taux.</p>', "")
    + card("Les centres hospitaliers universitaires", "Tenus hors des ratios provinciaux", chuTbl, "")
    + '</div>' };
};

/* ==============================================================
   03 · STATUTS ET CONTINUITE
============================================================== */
VIEWS["rh-statut"] = function () {
  const crumbs = ["Ressources humaines", "Statuts et continuité"];
  if (!RH) return rhAttente(crumbs, "Statuts et continuité du service");
  const P = RH.provinces, S = RH.statuts;
  const hors = {}; P.forEach(p => { hors[p.id] = rhPartHors(p); });
  const b = rhClasses(P.map(p => hors[p.id]));
  const fmt = x => cidPctTexte(x, 0);
  const desc = rhTri(P, p => hors[p.id] == null ? null : -hors[p.id]);
  const SEUIL = 40;
  const heat = '<table class="fn-mx rh-heat"><thead><tr><th>Province</th>'
    + S.map(s => '<th class="c" title="' + s.fam + '">' + s.lib + '</th>').join("")
    + '<th class="c">Hors budget</th><th class="c">Effectif</th></tr></thead><tbody>'
    + desc.map(p => '<tr><td>' + cidProvNom(p.id) + '</td>'
        + S.map(s => {
            const v = p.total ? p[s.code] / p.total * 100 : null;
            return '<td class="c ' + rhTeinte(v, [15, 30, 45]) + '" title="' + cidProvNom(p.id) + ' · ' + s.lib + ' · ' + rhiNb(p[s.code]) + ' agents">' + rhiNb(v, 1) + '</td>';
          }).join("")
        + '<td class="c"><strong>' + rhiNb(hors[p.id], 1) + '</strong></td>'
        + '<td class="c">' + rhiNb(p.total) + '</td></tr>').join("") + '</tbody></table>';
  const risque = P.filter(p => hors[p.id] != null && hors[p.id] >= SEUIL);
  const expose = P.reduce((a, p) => a + rhHors(p), 0);
  const totP = P.reduce((a, p) => a + p.total, 0);
  const haut = desc[0], bas = desc.filter(p => hors[p.id] != null).slice(-1)[0];

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Ressources humaines · continuité</div>'
    + '<div class="ph-title">Statuts et continuité du service</div>'
    + '<div class="ph-sub">Sur les provinces, ' + rhiNb(expose) + ' agents sur ' + rhiNb(totP) + ' (' + cidPct(expose / totP * 100)
    + ') relèvent de contrats de partenaires, de contrats locaux ou de comités de gestion, hors budget de l\'État.</div></div>'
    + '<div class="content">' + rhFil("rh-statut")
    + '<div class="kpi-grid">'
    + kpi("Agents hors budget de l'État", rhiNb(expose), "", "Provinces seules, hors centres universitaires", "", "flat", "", true)
    + kpi("Provinces à " + SEUIL + " % ou plus", risque.length, " / " + P.length, "Part de l'effectif hors budget de l'État", "", "flat", "", true)
    + kpi("Part la plus élevée", rhiNb(hors[haut.id], 1), " %", cidProvNom(haut.id), "", "flat", "", true)
    + kpi("Part la plus basse", rhiNb(hors[bas.id], 1), " %", cidProvNom(bas.id), "", "flat", "", true)
    + '</div>'
    + card("Part de l'effectif hors budget de l'État", "Par province · classes de quintile",
        rhCarte(hors, b, fmt, "hors budget de l'État") + rhLegende(b, fmt), "")
    + card("Composition détaillée", "Part de chaque statut dans l'effectif de la province (%), teinte croissante avec la part", heat
        + '<p class="rhi-note">Seuil de ' + SEUIL + ' % retenu par le tableau de bord pour le décompte, non normatif.</p>', "")
    + '</div>' };
};

/* Libelles de specialite de la source : fautes d'orthographe manifestes
   corrigees a l'affichage (effectifs inchanges, le nombre est signale dans
   la vue), puis casse de phrase. */
const RH_SPEC_CORR = {
  "(vide)": "Spécialité non renseignée", "XXX": "Spécialité codée « XXX »", "Phd": "PhD",
  "Microbiolgie Appliquée": "Microbiologie appliquée", "Gastroentérilogie": "Gastroentérologie",
  "Odontostomalogie": "Odontostomatologie", "Otorinolaryngologie": "Oto-rhino-laryngologie",
  "Otorinolaryngologie et Chirurgie Cervico-Faciale": "Oto-rhino-laryngologie et chirurgie cervico-faciale",
  "Epidémiologie": "Épidémiologie", "Pediatrie": "Pédiatrie", "Nephrologie": "Néphrologie",
  "Infirmier Diplomé d'Etat": "Infirmier diplômé d'État", "Sage Femme Diplomée d'Etat": "Sage-femme diplômée d'État",
  "Gestion des Réssources Humaines": "Gestion des ressources humaines", "Rhumatoloie": "Rhumatologie",
  "Bactérologie et virologie": "Bactériologie et virologie", "Imagérie Médicale": "Imagerie médicale",
  "Chirurgie Orthopedie": "Chirurgie orthopédie", "Chirurchie Pediatrique": "Chirurgie pédiatrique",
  "Epidemiologie Biostatistique": "Épidémiologie biostatistique", "Mainténance en biomédicale": "Maintenance en biomédicale",
  "Radiologie et Imagrie Médicales": "Radiologie et imagerie médicales", "Administration generale": "Administration générale",
  "Alimenation et Science des Aliments": "Alimentation et science des aliments", "Assainisement": "Assainissement",
  "Cancerologie Chirurgie": "Cancérologie chirurgie", "Chirurgie Maxilo Faciale": "Chirurgie maxillo-faciale",
  "Chirurgie Medicale": "Chirurgie médicale", "Chirurgie Viscerale": "Chirurgie viscérale",
  "Chirurgie Cervico faciale": "Chirurgie cervico-faciale",
  "Dermopharmacie et Cosmetologie": "Dermopharmacie et cosmétologie", "Eau, hygiene et assainissement": "Eau, hygiène et assainissement",
  "Economie Appliquee": "Économie appliquée", "Epidémilolgie et Essai Clinique": "Épidémiologie et essai clinique",
  "Etudes de Langue": "Études de langue", "Génie Biomédicale": "Génie biomédical", "Hophtalmologie": "Ophtalmologie",
  "Ingénerie Biologie Médicale": "Ingénierie biologie médicale", "Infections Emergentes": "Infections émergentes",
  "Management de la qualité et securité des soins": "Management de la qualité et sécurité des soins",
  "Medecine Clinique": "Médecine clinique", "Medecine Nucliare": "Médecine nucléaire", "Medico Chirurgical": "Médico-chirurgical",
  "Parsitologie et mycologie médicale": "Parasitologie et mycologie médicale",
  "Pédagogie des Sciences de l a Santé": "Pédagogie des sciences de la santé", "Pédogie": "Pédagogie",
  "Pneunomophtislogie": "Pneumophtisiologie", "Hygiene et Assainissement": "Hygiène et assainissement",
  "Neuro-Chirurgie": "Neurochirurgie", "Radio oncologie": "Radio-oncologie", "Hépato Gastrologie": "Hépato-gastrologie"
};
function rhSpecAff(lib) {
  const t = RH_SPEC_CORR[lib] || String(lib);
  return t.split(/([\s-]+)/).map((w, i) => i === 0 || /État|PhD|XXX/.test(w) || /^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase()).join("");
}
/* Nombre de libelles de la liste corriges en orthographe (hors casse). */
function rhSpecCorriges(liste) { return liste.filter(x => RH_SPEC_CORR[x.lib] && !/^(\(vide\)|XXX|Phd)$/.test(x.lib)).length; }

/* ==============================================================
   04 · AGENTS EN FORMATION
============================================================== */
VIEWS["rh-form"] = function () {
  const crumbs = ["Ressources humaines", "Agents en formation"];
  if (!RH) return rhAttente(crumbs, "Agents en formation");
  const F = RH.formation.slice().sort((a, b) => b.t - a.t);
  const G = RH.formation_prog.slice().sort((a, b) => b.t - a.t), M = RH.meta;
  const sel = G.some(g => g.prog === window.__rhProg) ? window.__rhProg : "*";
  const liste = sel === "*" ? F : F.filter(x => x.prog === sel);
  const seul = F.filter(x => x.t === 1).length;
  const nF = rhiSomme(F, "f"), nT = rhiSomme(F, "t");
  const max = Math.max.apply(null, G.map(g => g.t));
  const barres = '<div class="rh-bars">' + G.map(g =>
    '<div class="rh-bar"><div class="rh-bar-l">' + g.prog + '<span>' + g.n_spec + ' spécialités · '
    + cidPct(g.part_f) + ' de femmes</span></div>'
    + '<div class="sup-av-g"><i class="rhi-b1" style="width:' + (g.t / max * 100).toFixed(1) + '%"></i></div>'
    + '<div class="rh-bar-v"><strong>' + rhiNb(g.t) + '</strong><span>' + cidPct(g.t / M.agents_en_formation * 100) + '</span></div></div>').join("") + '</div>';
  const tbl = '<table class="dt"><thead><tr><th>Spécialité</th><th>Programme concerné</th>'
    + '<th class="rhi-r">Femmes</th><th class="rhi-r">Hommes</th>'
    + '<th class="rhi-r">Total</th><th class="rhi-r">Part de femmes (%)</th></tr></thead><tbody>'
    + liste.slice(0, 30).map(x => '<tr><td class="l"><strong>' + rhSpecAff(x.lib) + '</strong></td><td>' + x.prog + '</td>'
        + '<td class="num">' + rhiNb(x.f) + '</td><td class="num">' + rhiNb(x.m) + '</td>'
        + '<td class="num"><strong>' + rhiNb(x.t) + '</strong></td>'
        + '<td class="num">' + rhiNb(x.t ? x.f / x.t * 100 : null, 1) + '</td></tr>').join("") + '</tbody></table>';
  const doubles = (RH.anomalies || []).filter(a => a.type === "libelle_double");
  const noteDoubles = doubles.length ? '<p class="rhi-note">Variantes d\'un même libellé dans la source : '
    + doubles.map(a => a.variantes.map(v => "« " + v + " »").join(" et ")).join(" ; ") + '. Chaque paire figure sous un seul libellé dans le fichier de formation.</p>' : "";
  const nCorr = rhSpecCorriges(F), nVide = F.filter(x => /^(\(vide\)|XXX)$/.test(x.lib));
  const noteLib = '<p class="rhi-note">Libellés de spécialité affichés en casse de phrase'
    + (nCorr ? ' ; ' + nCorr + ' libellés de la source sont corrigés à l\'affichage (orthographe, accents, traits d\'union), effectifs inchangés' : '')
    + '.' + (nVide.length ? ' ' + rhiNb(rhiSomme(nVide, "t")) + ' agents ont une spécialité non renseignée dans la source (« (vide) » ou « XXX »).' : '') + '</p>';

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Ressources humaines · formation</div>'
    + '<div class="ph-title">Agents en formation</div>'
    + '<div class="ph-sub">' + rhiNb(M.agents_en_formation) + ' agents en spécialisation, répartis sur ' + M.specialites
    + ' spécialités dont ' + seul + ' ne comptent qu\'un seul agent, soit ' + cidPct(M.agents_en_formation / M.effectif_total * 100)
    + ' de l\'effectif recensé.</div></div>'
    + '<div class="content">' + rhFil("rh-form")
    + '<div class="fn-f">'
    + cidListeFiltre("Programme", [{ v: "*", l: "Tous" }].concat(G.map(g => ({ v: g.prog, l: g.prog }))), "__rhProg", sel)
    + '</div>'
    + '<div class="kpi-grid">'
    + kpi("Agents en formation", rhiNb(M.agents_en_formation), "", cidPct(M.agents_en_formation / M.effectif_total * 100) + " de l'effectif recensé", "", "flat", "", true)
    + kpi("Part de femmes", rhiNb(M.part_femmes_formation, 1), " %", rhiNb(nF) + " femmes sur " + rhiNb(nT) + " agents en spécialisation", "", "flat", "", true)
    + kpi("Spécialités à un seul agent", seul, " / " + M.specialites, "", "", "flat", "", true)
    + kpi("Premier programme", G[0].prog, "", rhiNb(G[0].t) + " agents, soit " + cidPct(G[0].t / M.agents_en_formation * 100), "", "flat", "", true)
    + '</div>'
    + card("Répartition par programme", "Spécialités rapprochées du programme qu'elles servent", barres, "")
    + card("Spécialités" + (sel === "*" ? "" : " · " + sel), "Trente premières par effectif" + (sel === "*" ? "" : ", programme retenu"), tbl + noteDoubles + noteLib, "")
    + '</div>' };
};

/* ==============================================================
   06 · EFFECTIFS ET SERVICE
============================================================== */
VIEWS["rh-service"] = function () {
  const crumbs = ["Ressources humaines", "Effectifs et service"];
  if (!RH) return rhAttente(crumbs, "Effectifs et indicateurs de service");
  const P = RH.provinces, I = RH.inference;
  const servs = [], denss = [];
  I.forEach(x => {
    if (!servs.some(s => s.v === x.serv)) servs.push({ v: x.serv, l: x.serv_lib });
    if (!denss.some(s => s.v === x.dens)) denss.push({ v: x.dens, l: x.dens_lib });
  });
  const dens = denss.some(d => d.v === window.__rhDens) ? window.__rhDens : "dens";
  const serv = servs.some(s => s.v === window.__rhServ) ? window.__rhServ : "penta3";
  const lignes = I.filter(x => x.dens === dens);
  const cur = lignes.filter(x => x.serv === serv)[0] || lignes[0];
  if (!cur) return rhAttente(crumbs, "Effectifs et indicateurs de service");
  const densLib = cur.dens_lib;
  const rPos = I.filter(x => x.r != null && x.r > 0);
  const rMax = Math.max.apply(null, I.map(x => x.r).filter(x => x != null));

  const tR = v => rhTeinte(v == null ? null : Math.abs(v), [0.1, 0.3, 0.5]);
  const mat = '<table class="fn-mx"><thead><tr><th>Indicateur de service</th>'
    + '<th class="c">Corrélation linéaire</th><th class="c">Corrélation de rang</th>'
    + '<th class="c">Province la plus influente</th><th class="c">Coefficient sans elle</th>'
    + '<th class="c">Médiane, moitié la moins dotée</th><th class="c">Médiane, moitié la mieux dotée</th>'
    + '<th class="c">t de Welch</th></tr></thead><tbody>'
    + lignes.map(x => '<tr' + (x.serv === cur.serv ? ' class="rhi-sel"' : '') + '><td>' + x.serv_lib + '</td>'
        + '<td class="c ' + tR(x.r) + '">' + rhiNb(x.r, 2) + '</td>'
        + '<td class="c ' + tR(x.rho) + '">' + rhiNb(x.rho, 2) + '</td>'
        + '<td class="c">' + (x.infl ? cidProvNom(x.infl.id) + '<div class="dsr-o">écart de ' + rhiNb(x.infl.delta, 2) + '</div>' : "ND") + '</td>'
        + '<td class="c ' + tR(x.infl ? x.infl.r : null) + '">' + rhiNb(x.infl ? x.infl.r : null, 2) + '</td>'
        + '<td class="c">' + cidPct(x.med_bas, 1) + '</td><td class="c">' + cidPct(x.med_haut, 1) + '</td>'
        + '<td class="c">' + rhiNb(x.t, 2) + '</td></tr>').join("") + '</tbody></table>'
    + '<p class="rhi-note">Teinte croissante avec la valeur absolue du coefficient ; le signe se lit sur le nombre.</p>';

  /* Nuage : une province par point, la province la plus influente distinguee. */
  const W = 860, H = 300, ml = 48, mr = 70, mt = 12, mb = 34, iw = W - ml - mr, ih = H - mt - mb;
  const pts = P.filter(p => p[dens] != null && p[cur.serv] != null);
  const nHors = pts.filter(p => p[cur.serv] > 100).length;
  const idInfl = cur.infl ? cur.infl.id : null;
  let nuage = '<p>ND : aucune province ne porte les deux valeurs.</p>';
  if (pts.length) {
    const xs = pts.map(p => p[dens]), ys = pts.map(p => p[cur.serv]);
    const gx = rhiGrad(0, Math.max.apply(null, xs), 6);
    const gy = rhiGrad(Math.min.apply(null, ys), Math.max.apply(null, ys), 5);
    const X = v => ml + (v - gx.bas) / (gx.haut - gx.bas) * iw, Y = v => mt + ih - (v - gy.bas) / (gy.haut - gy.bas) * ih;
    const poses = [];
    nuage = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rhi-svg" role="img" aria-label="' + densLib + ' et ' + rhMinInit(cur.serv_lib) + ', une province par point">'
      + gy.ticks.map(v => { const y = Y(v);
          return '<line x1="' + ml + '" y1="' + y.toFixed(1) + '" x2="' + (W - mr) + '" y2="' + y.toFixed(1) + '" class="rhi-grille"/>'
            + '<text x="' + (ml - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="rhi-ax">' + rhiNb(v, gy.dec) + '</text>'; }).join("")
      + pts.map(p => {
          const inf = p.id === idInfl;
          /* Etiquette omise si elle chevauche une etiquette deja posee. */
          const ex = X(p[dens]) + 7, ey = Y(p[cur.serv]) + 4, nom = cidProvCourt(p.id);
          const bx = { x0: ex, x1: ex + nom.length * 5.6, y0: ey - 9, y1: ey + 2 };
          const etiq = bx.x1 <= W && !poses.some(a => bx.x0 < a.x1 && bx.x1 > a.x0 && bx.y0 < a.y1 && bx.y1 > a.y0);
          if (etiq) poses.push(bx);
          return '<circle cx="' + X(p[dens]).toFixed(1) + '" cy="' + Y(p[cur.serv]).toFixed(1) + '" r="' + (inf ? 6 : 4.5)
            + '" fill="' + (inf ? PAL.vigilance : PAL.accent) + '" fill-opacity="' + (inf ? 0.95 : 0.55) + '">'
            + '<title>' + cidProvNom(p.id) + ' · ' + rhiNb(p[dens], 2) + ' · ' + cidPctTexte(p[cur.serv], 1) + '</title></circle>'
            + (etiq ? '<text x="' + ex.toFixed(1) + '" y="' + ey.toFixed(1) + '" class="rhi-lib">' + nom + '</text>' : "");
        }).join("")
      + gx.ticks.map(v => '<text x="' + X(v).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" class="rhi-ax">' + rhiNb(v, gx.dec) + '</text>').join("")
      + '</svg><div class="fn-lg"><span><i class="rhi-q4"></i>une province</span>'
      + (idInfl ? '<span><i class="rhi-s-vigilance"></i>' + cidProvNom(idInfl) + ', province la plus influente sur le coefficient</span>' : "") + '</div>';
  }

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Ressources humaines · effet sur le service</div>'
    + '<div class="ph-title">Effectifs et indicateurs de service</div>'
    + '<div class="ph-sub">' + denss.length + ' mesures de dotation croisées avec ' + servs.length + ' indicateurs de service sur '
    + P.length + ' provinces, soit ' + I.length + ' croisements. ' + (rPos.length > 1 ? rPos.length + ' coefficients linéaires sont positifs'
      : rPos.length ? 'Un coefficient linéaire est positif' : 'Aucun coefficient linéaire n\'est positif')
    + (rPos.length ? ', le plus élevé à ' + rhiNb(rMax, 2) : '') + '. Sur ' + P.length + ' points, une seule province peut porter '
    + 'un coefficient : chaque ligne indique la plus influente et le coefficient sans elle.</div></div>'
    + '<div class="content">' + rhFil("rh-service")
    + '<div class="fn-f">'
    + foncGroupeFiltre("Mesure de dotation", denss, "__rhDens", dens)
    + foncGroupeFiltre("Indicateur de service", servs, "__rhServ", cur.serv)
    + '</div>'
    + '<div class="kpi-grid">'
    + kpi("Corrélation linéaire", rhiNb(cur.r, 2), "", densLib + " et " + rhMinInit(cur.serv_lib), "", "flat", "", true)
    + kpi("Corrélation de rang", rhiNb(cur.rho, 2), "", "Moins sensible aux valeurs extrêmes", "", "flat", "", true)
    + kpi("Écart entre les deux moitiés", rhiSigne(cur.med_haut - cur.med_bas, 1), " points",
        "Médianes " + cidPct(cur.med_bas, 1) + " et " + cidPct(cur.med_haut, 1) + " · t de Welch " + rhiNb(cur.t, 2), "", "flat", "", true)
    + kpi("Sans la province la plus influente", rhiNb(cur.infl ? cur.infl.r : null, 2), "",
        cur.infl ? cidProvNom(cur.infl.id) + " · écart de " + rhiNb(cur.infl.delta, 2) : "ND", "", "flat", "", true)
    + '</div>'
    + card("Matrice des croisements", densLib + " et chaque indicateur de service · " + P.length + " provinces",
        '<div class="si-mx-wrap">' + mat + '</div>', "")
    + card(densLib + " et " + rhMinInit(cur.serv_lib), "Une province par point · ordonnée en % · noms qui se chevaucheraient laissés à l'infobulle", nuage
        + (nHors ? '<p class="rhi-note">' + nHors + ' province' + (nHors > 1 ? 's portent' : ' porte') + ' une valeur au-dessus de 100 % pour cet indicateur '
          + '(dénominateur à revoir) ; les coefficients sont calculés sur ces valeurs telles quelles.</p>' : ""), "")
    + '</div>' };
};

/* ==============================================================
   05 · PERSONNEL PAR SERVICE
   La base ne porte ni metier ni affectation : le personnel d'un
   service se lit par les indicateurs d'actes qualifies et par la
   filiere de specialisation qui l'alimente.
============================================================== */
VIEWS["rh-metier"] = function () {
  const crumbs = ["Ressources humaines", "Personnel par service"];
  if (!RH) return rhAttente(crumbs, "Personnel par service");
  const P = RH.provinces, SV = RH.services, II = RH.inference_indicateurs;
  const FR = RH.familles_resume.slice().sort((a, b) => b.rho - a.rho);
  const sel = SV.some(s => s.code === window.__rhSv) ? window.__rhSv : SV[0].code;
  const denss = []; II.forEach(x => { if (!denss.some(d => d.v === x.dens)) denss.push({ v: x.dens, l: x.dens_lib }); });
  const dens = denss.some(d => d.v === window.__rhDens2) ? window.__rhDens2 : "par_fosa";
  const S = SV.filter(s => s.code === sel)[0];
  const densLib = (denss.filter(d => d.v === dens)[0] || {}).l || dens;
  const FAM = {}; (RH.familles || []).forEach(f => { FAM[f.code] = f.lib; });
  const famLib = c => FAM[c] || c;
  const G = RH.formation_prog;
  const nForm = s => s.formation_progs.reduce((a, k) => { const g = G.filter(x => x.prog === k)[0]; return a + (g ? g.t : 0); }, 0);

  /* Matrice service par province, teinte par quartile de chaque indicateur. */
  const inds = S.indicateurs;
  const quart = {};
  inds.forEach(i => {
    const v = P.map(p => p[i.code]).filter(x => x != null).sort((a, b) => a - b);
    quart[i.code] = v.length ? [0.25, 0.5, 0.75].map(f => v[Math.floor(v.length * f)]) : null;
  });
  const mat = inds.length ? '<table class="fn-mx"><thead><tr><th>Province</th><th class="c">' + densLib + '</th>'
    + inds.map(i => '<th class="c" title="' + i.src + ' · dénominateur : ' + famLib(i.fam).toLowerCase() + '">' + i.lib + '</th>').join("")
    + '</tr></thead><tbody>'
    + rhTri(P, p => p[dens] == null ? null : -p[dens]).map(p => '<tr><td>' + cidProvNom(p.id) + '</td><td class="c">' + rhiNb(p[dens], 2) + '</td>'
        + inds.map(i => '<td class="c ' + (quart[i.code] ? rhTeinte(p[i.code], quart[i.code]) : "") + '">' + cidPct(p[i.code], 1) + '</td>').join("")
        + '</tr>').join("") + '</tbody></table>'
    + '<p class="rhi-note">Teinte croissante par quartile de la distribution provinciale de chaque indicateur. '
    + inds.map(i => { const n = P.filter(p => p[i.code] != null && p[i.code] > 100).length;
        return n ? i.lib + ' : ' + n + ' province' + (n > 1 ? 's' : '') + ' au-dessus de 100 %, dénominateur à revoir. ' : ''; }).join("") + '</p>'
    : '<p>Aucun indicateur de pratique provincial n\'est rattaché à ce service.</p>';

  const maxAbs = Math.max.apply(null, FR.map(f => Math.abs(f.rho)).concat([0.05]));
  const fam = '<div class="rh-bars">' + FR.map(f => {
    const w = Math.abs(f.rho) / maxAbs * 50;
    return '<div class="rh-bar"><div class="rh-bar-l">' + f.lib + '<span>' + f.n + ' croisements · '
      + f.pos + (f.pos > 1 ? ' coefficients de rang positifs' : ' coefficient de rang positif') + '</span></div>'
      + '<div class="rh-fam-g"><i class="rhi-b1" style="left:' + (f.rho >= 0 ? 50 : 50 - w) + '%;width:' + w + '%"></i><b></b></div>'
      + '<div class="rh-bar-v"><strong>' + rhiSigne(f.rho, 2) + '</strong><span>rang moyen</span></div></div>';
  }).join("") + '</div>';

  const lignes = II.filter(x => x.dens === dens).slice().sort((a, b) => (b.rho == null ? -2 : b.rho) - (a.rho == null ? -2 : a.rho));
  const tR = v => rhTeinte(v == null ? null : Math.abs(v), [0.1, 0.3, 0.5]);
  const tblI = '<table class="fn-mx"><thead><tr><th>Indicateur</th><th class="c">Service</th>'
    + '<th class="c">Dénominateur</th><th class="c">Corrélation de rang</th><th class="c">Corrélation linéaire</th>'
    + '<th class="c">Province la plus influente</th></tr></thead><tbody>'
    + lignes.map(x => '<tr' + (x.prog === sel ? ' class="rhi-sel"' : '') + '>'
        + '<td>' + x.ind_lib + '<div class="dsr-o">' + x.src + '</div></td>'
        + '<td class="c">' + x.prog + '</td><td class="c">' + famLib(x.fam) + '</td>'
        + '<td class="c ' + tR(x.rho) + '">' + rhiNb(x.rho, 2) + '</td>'
        + '<td class="c ' + tR(x.r) + '">' + rhiNb(x.r, 2) + '</td>'
        + '<td class="c">' + (x.infl ? cidProvNom(x.infl.id) : "ND") + '</td></tr>').join("") + '</tbody></table>';

  const specTbl = '<table class="dt"><thead><tr><th>Service</th><th>Filière qui l\'alimente</th>'
    + '<th class="rhi-r">Agents en formation</th><th class="rhi-r">Indicateurs de pratique</th>'
    + '<th>Ce qui manque pour lire son personnel</th></tr></thead><tbody>'
    + SV.map(s => '<tr' + (s.code === sel ? ' class="rhi-sel"' : '') + '>'
        + '<td class="l"><strong>' + s.lib + '</strong><div class="dsr-o">' + s.dir + '</div></td>'
        + '<td>' + (s.formation_progs.length ? s.formation_progs.join(", ") : 'aucune filière isolable') + '</td>'
        + '<td class="num">' + (s.formation_progs.length ? rhiNb(nForm(s)) : "ND") + '</td>'
        + '<td class="num">' + s.indicateurs.length + '</td>'
        + '<td>' + (s.indicateurs.length ? "l'effectif affecté au service" : "l'effectif affecté et un indicateur de pratique") + '</td></tr>').join("")
    + '</tbody></table>';

  return { crumbs: crumbs, html: ''
    + '<div class="ph"><div class="ph-tag">Ressources humaines · services</div>'
    + '<div class="ph-title">Personnel par service</div>'
    + '<div class="ph-sub">La base des effectifs ne porte ni catégorie professionnelle ni affectation à un service. Le personnel '
    + 'd\'un service se lit donc par les indicateurs d\'actes qui exigent une qualification et par la filière de spécialisation '
    + 'qui l\'alimente. Service retenu : ' + S.lib + ' · ' + rhMinInit(densLib) + '.</div></div>'
    + '<div class="content">' + rhFil("rh-metier")
    + '<div class="fn-f">'
    + foncGroupeFiltre("Service", SV.map(s => ({ v: s.code, l: s.code })), "__rhSv", sel)
    + foncGroupeFiltre("Mesure de dotation", denss, "__rhDens2", dens)
    + '</div>'
    + '<div class="kpi-grid">'
    + kpi("Indicateurs de pratique rattachés", S.indicateurs.length, "", S.lib + " · " + S.dir, "", "flat", "", true)
    + kpi("Agents en formation pour ce service", S.formation_progs.length ? rhiNb(nForm(S)) : null, "",
        S.formation_progs.length ? S.formation_progs.join(", ") : "Aucune filière de spécialisation isolable", "", "flat", "", true)
    + kpi("Effectif affecté au service", null, "", "La base ne porte ni métier ni affectation", "", "flat", "na", true)
    + kpi("Coefficient de rang moyen le plus haut", rhiSigne(FR[0].rho, 2), "", FR[0].lib, "", "flat", "", true)
    + '</div>'
    + card("Dotation et indicateurs, par famille de dénominateur", "Coefficient de rang moyen entre dotation et indicateur", fam, "")
    + card(S.lib + " · province par province", "Indicateurs d'actes qui exigent un agent qualifié", '<div class="si-mx-wrap">' + mat + '</div>', "")
    + card("Tous les indicateurs", densLib + " · du coefficient de rang le plus haut au plus bas", '<div class="si-mx-wrap">' + tblI + '</div>', "")
    + card("Indicateurs disponibles par service", "Filière de spécialisation et indicateurs disponibles", specTbl, "")
    + '</div>' };
};
