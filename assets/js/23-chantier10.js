"use strict";
/* ==============================================================
   CHANTIER 10 : OUVRAGES DE SANTE ET INTEGRATIONS (chantier10.json)
   Stocks de fin de mois DGPML (vue dpml-dispo, dpml_stocks.json).
   Aides communes aux vues du lot rh-infra (fichiers 23, 29, 30, 36).
============================================================== */

/* Echelle sequentielle a cinq classes, de la plus basse a la plus haute.
   Meme ordre que les classes .rhi-q0 a .rhi-q4 de vues-rh-infra.css. */
const RHI_SEQ = [PAL.accentPale, PAL.serie4, PAL.accentClair, PAL.accentMoyen, PAL.accent];

/* Etat d'attente ou d'absence d'un jeu de donnees. */
function rhiAttente(crumbs, tag, titre, absent, objet) {
  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">' + titre + '</div>'
    + '<div class="ph-sub">' + (absent ? objet + " indisponible : le fichier n'a pas pu être lu."
      : objet + " en cours de chargement.") + '</div></div>' };
}
/* Nombre en ecriture francaise avec le signe moins typographique (U+2212) ;
   une valeur arrondie a zero ne porte pas de signe. Utilise par les
   fichiers 23, 29, 30, 36, 37 et 38. */
function rhiNb(x, dec) {
  const s = cidNb(x, dec || 0);
  if (s.charAt(0) !== "-") return s;
  return /[1-9]/.test(s) ? "\u2212" + s.slice(1) : s.slice(1);
}
/* Nombre signe (+12, \u22127), ND si absent. */
function rhiSigne(x, dec) {
  const s = rhiNb(x, dec);
  return s !== "ND" && Number(x) > 0 && /[1-9]/.test(s) ? "+" + s : s;
}
/* Graduations rondes (pas de 1, 2 ou 5 fois une puissance de dix) couvrant
   [min, max] en au plus nMax intervalles. */
function rhiGrad(min, max, nMax) {
  nMax = nMax || 5;
  if (!Number.isFinite(min)) min = 0;
  if (!Number.isFinite(max) || max <= min) max = min + 1;
  let mag = Math.pow(10, Math.floor(Math.log10((max - min) / nMax)));
  for (let k = 0; k < 6; k++, mag *= 10) {
    for (const f of [1, 2, 5]) {
      const pas = f * mag, bas = Math.floor(min / pas + 1e-9) * pas, haut = Math.ceil(max / pas - 1e-9) * pas;
      if ((haut - bas) / pas <= nMax + 1e-9) {
        const dec = pas < 1 ? Math.ceil(-Math.log10(pas) - 1e-9) : 0;
        const ticks = [];
        for (let v = bas; v <= haut + pas / 2; v += pas) ticks.push(Number(v.toFixed(dec + 2)));
        return { bas: bas, haut: haut, pas: pas, dec: dec, ticks: ticks };
      }
    }
  }
  return { bas: min, haut: max, pas: max - min, dec: 0, ticks: [min, max] };
}
/* Etiquettes de carte provinciale (repere MAP_VIEWBOX, 600 x 946,5).
   La carte est rendue a environ 0,68 fois sa taille a 1440 px : corps de
   16,5 et 17,5 unites pour rester au-dessus de 11 px. Chaque valeur est
   posee sur son point d'etiquette ; le nom se place au-dessus, sinon
   au-dessous, et n'est omis que s'il chevaucherait une autre etiquette
   (le nom reste dans l'infobulle de la province).
   liste : [{ x, y, nom, val }]. */
const RHI_ETQ = { nom: 16.5, val: 17.5, larg: 600, haut: 946.5 };
function rhiEtiqCarte(liste) {
  const FN = RHI_ETQ.nom, FV = RHI_ETQ.val;
  const larg = (t, f, gras) => String(t).length * f * (gras ? 0.6 : 0.55) / 2 + 2;
  const pris = [];
  const libre = b => b.x0 >= 0 && b.x1 <= RHI_ETQ.larg && b.y0 >= 0 && b.y1 <= RHI_ETQ.haut
    && !pris.some(a => b.x0 < a.x1 && b.x1 > a.x0 && b.y0 < a.y1 && b.y1 > a.y0);
  const pos = liste.map(it => {
    const w = larg(it.val, FV, true);
    const b = { x0: it.x - w, x1: it.x + w, y0: it.y - 0.45 * FV, y1: it.y + 0.45 * FV };
    const ok = libre(b);
    if (ok) pris.push(b);
    return ok;
  });
  return liste.map((it, i) => {
    if (!pos[i]) return "";
    let yNom = null;
    if (it.nom) {
      const w = larg(it.nom, FN, false);
      for (const yb of [it.y - 0.45 * FV - 3 - 0.2 * FN, it.y + 0.45 * FV + 3 + 0.8 * FN]) {
        const b = { x0: it.x - w, x1: it.x + w, y0: yb - 0.8 * FN, y1: yb + 0.2 * FN };
        if (libre(b)) { pris.push(b); yNom = yb; break; }
      }
    }
    return '<g class="rhi-carte-lbl" pointer-events="none" aria-hidden="true">'
      + (yNom == null ? "" : '<text x="' + it.x + '" y="' + yNom.toFixed(1) + '" text-anchor="middle">' + cidEsc(it.nom) + '</text>')
      + '<text x="' + it.x + '" y="' + (it.y + 0.35 * FV).toFixed(1) + '" text-anchor="middle" class="v">' + cidEsc(it.val) + '</text></g>';
  }).join("");
}
/* Source lue dans un fichier, sans nom de fichier ni mention de depot. */
function rhiSource(s) {
  return String(s == null ? "" : s)
    .replace(/\s*\([^()]*\.(csv|json|xlsx?)\)/gi, "")
    .replace(/,?\s*d[ée]p[ôo]t Drive[^,.;]*/gi, "")
    .replace(/\s*·?\s*fichier [A-Z_]+/g, "")
    .trim();
}
/* Somme d'une liste d'objets sur une cle. */
function rhiSomme(liste, cle) { return liste.reduce((a, x) => a + (Number(x[cle]) || 0), 0); }

let C10 = null, C10_ABSENT = false;
cidJSON("chantier10.json").then(j => {
  if (j) C10 = j; else C10_ABSENT = true;
  if (String(state.sub).indexOf("c10") === 0) renderMain();
});

/* Controle de coherence : rend une phrase si deux totaux different. */
function c10Ecart(lib, calcule, publie) {
  return calcule === publie ? "" : '<p class="rhi-note">Écart de contrôle : ' + lib + ' donne ' + rhiNb(calcule)
    + ' alors que le total publié est ' + rhiNb(publie) + '.</p>';
}

VIEWS["c10-traj"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Ouvrages livrés de 2022 à 2026"];
  const tag = "Infrastructures sanitaires · Chantier 10";
  if (!C10) return rhiAttente(crumbs, tag, "Ouvrages de santé livrés", C10_ABSENT, "Relevé du Chantier 10");
  const M = C10.meta, T = C10.trajectoire, pres = C10.presence;
  const der = T[T.length - 1], avant = T.length > 1 ? T[T.length - 2] : null;
  const CAT = [
    { k: "cs", l: "Centres de santé" }, { k: "cm", l: "Centres médicaux" },
    { k: "hop", l: "Hôpitaux" }, { k: "pt", l: "Plateaux techniques" }
  ];
  const kpis = [{ k: "total", l: "Ouvrages livrés" }].concat(CAT).map(function (c) {
    return kpi(c.l, rhiNb(der[c.k]), " ouvrages", "cumul " + T[0].annee + " à " + der.annee,
      avant ? rhiSigne(der[c.k] - avant[c.k]) + " en " + der.annee : "", "flat", "", true);
  }).join("");

  const tbl = '<table class="dt"><thead><tr><th>Année</th>'
    + CAT.map(c => '<th class="rhi-r">' + c.l + '</th>').join("")
    + '<th class="rhi-r">Total cumulé</th><th class="rhi-r">Livrés dans l\'année</th></tr></thead><tbody>'
    + T.map(function (t, i) {
        return '<tr><td class="l">' + t.annee + '</td>'
          + CAT.map(c => '<td class="num">' + rhiNb(t[c.k]) + '</td>').join("")
          + '<td class="num rhi-fort">' + rhiNb(t.total) + '</td>'
          + '<td class="num">' + (i ? rhiSigne(t.total - T[i - 1].total) : rhiNb(t.total)) + '</td></tr>';
      }).join("") + '</tbody></table>';
  const ctrlLignes = T.filter(t => CAT.reduce((a, c) => a + (t[c.k] || 0), 0) !== t.total)
    .map(t => '<p class="rhi-note">Écart de contrôle en ' + t.annee + ' : la somme des catégories ne donne pas le total.</p>').join("");

  const ids = Object.keys(PROVINCE_PATHS);
  const paths = ids.map(function (id) {
    const on = !!pres[id];
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + (on ? PAL.accentClair : PAL.ndPale)
      + '" stroke="' + PAL.surface + '" stroke-width="1.4"><title>' + cidProvNom(id)
      + (on ? " · ouvrages livrés : " + pres[id].join(" et ").toLowerCase() : " · aucun ouvrage au classeur")
      + '</title></path>';
  }).join("");
  const sans = ids.filter(id => !pres[id]).map(cidProvNom);
  const nPres = ids.length - sans.length;

  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">' + rhiNb(M.total) + ' ouvrages de santé livrés de ' + T[0].annee + ' à ' + der.annee + '</div>'
    + '<div class="ph-sub">' + rhiNb(M.construits) + ' ouvrages construits et équipés, ' + rhiNb(M.rehabilites)
    + ' réhabilités et équipés. Source : ' + M.source + '.</div></div>'
    + '<div class="content">'
    + '<div class="kpi-grid rhi-g5">' + kpis + '</div>'
    + card("Cumul des ouvrages livrés par année", "Valeurs cumulées en fin d'année, par catégorie d'ouvrage",
        tbl + c10Ecart("le cumul " + der.annee, der.total, M.total) + ctrlLignes
        + '<p class="rhi-note">' + M.note + '</p>', "")
    + card("Provinces ayant reçu au moins un ouvrage",
        nPres + " provinces sur " + ids.length + (sans.length ? " · sans ouvrage au classeur : " + sans.join(", ") : ""),
        '<svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte" role="img" aria-label="Carte des provinces ayant reçu au moins un ouvrage">' + paths + '</svg>'
        + '<div class="fn-lg"><span><i class="rhi-q2"></i>au moins un ouvrage</span><span><i class="rhi-nd"></i>aucun ouvrage au classeur</span></div>'
        + (M.n_provinces_servies !== nPres ? '<p class="rhi-note">Écart de contrôle : le classeur annonce '
          + M.n_provinces_servies + ' provinces servies, la liste de présence en compte ' + nPres + '.</p>' : ""),
        "Source : " + M.appui + ".")
    + '</div>' };
};

VIEWS["c10-compo"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Composition et financement"];
  const tag = "Infrastructures sanitaires · Chantier 10";
  if (!C10) return rhiAttente(crumbs, tag, "Composition des ouvrages", C10_ABSENT, "Relevé du Chantier 10");
  const M = C10.meta, P = C10.portee, F = C10.financement, H = C10.hors_decompte;
  const maxF = Math.max.apply(null, F.map(f => f.n));

  const compo = '<div class="kpi-grid rhi-g3">' + C10.composition.map(x =>
    kpi(x.lib, rhiNb(x.n), "", x.det, "", "flat", "", true)).join("") + '</div>';

  const finBar = '<div class="rh-bars">' + F.map(function (f) {
    return '<div class="rh-bar"><div class="rh-bar-l">' + f.lib + '<span>' + (f.nat ? "financement national" : "partenaire extérieur") + '</span></div>'
      + '<div class="sup-av-g"><i class="' + (f.nat ? "rhi-b1" : "rhi-b2") + '" style="width:' + (f.n / maxF * 100).toFixed(1) + '%"></i></div>'
      + '<div class="rh-bar-v"><strong>' + rhiNb(f.n) + '</strong><span>' + cidPct(f.n / M.total * 100) + '</span></div></div>';
  }).join("") + '</div>'
    + '<div class="fn-lg"><span><i class="rhi-q4"></i>financement national</span><span><i class="rhi-q2"></i>partenaire extérieur</span></div>';

  const recap = ["construction", "rehabilitation"].map(function (k) {
    const R = C10.recap[k];
    const somme = R.lignes.reduce((a, l) => a + l[1], 0);
    return '<div><div class="rhi-sous-titre">' + (k === "construction" ? "Construction et équipement" : "Réhabilitation et équipement")
      + '</div><table class="ec-tbl"><thead><tr><th class="rhi-l">Ouvrage</th><th>Nombre</th></tr></thead><tbody>'
      + R.lignes.map(l => '<tr><td class="rhi-l">' + l[0] + '</td><td>' + rhiNb(l[1]) + '</td></tr>').join("")
      + '<tr class="rhi-fort"><td class="rhi-l">Total</td><td>' + rhiNb(R.total) + '</td></tr>'
      + '</tbody></table>' + c10Ecart("la somme des lignes", somme, R.total) + '</div>';
  }).join("");

  const ctrl = c10Ecart("la somme de la composition", rhiSomme(C10.composition, "n"), M.total)
    + c10Ecart("la somme par source de financement", rhiSomme(F, "n"), M.total)
    + c10Ecart("construits et réhabilités", M.construits + M.rehabilites, M.total);

  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">Composition des ' + rhiNb(M.total) + ' ouvrages</div>'
    + '<div class="ph-sub">' + rhiNb(M.construits) + ' ouvrages construits et équipés, ' + rhiNb(M.rehabilites)
    + ' réhabilités et équipés. Source : ' + M.source + '.</div></div>'
    + '<div class="content">'
    + compo + ctrl
    + card("Population des aires de santé desservies", "Aires de santé où un centre a été construit ou réhabilité",
        '<div class="kpi-grid">'
        + kpi("Population", rhiNb(P.population), " habitants", cidPct(P.part_pays) + " de la population du pays", "", "flat", "", true)
        + kpi("Naissances attendues", rhiNb(P.naissances), " par an", "dans les aires desservies", "", "flat", "", true)
        + kpi("Aires de santé", rhiNb(P.aires), "", P.provinces + " provinces et N'Djamena", "", "flat", "", true)
        + '</div><p class="rhi-note">' + P.note + '</p>', "")
    + card("Ouvrages par source de financement", "Nombre d'ouvrages et part du total", finBar, "")
    + card("Les deux récapitulatifs du classeur", "Totaux du classeur de détail, ligne à ligne",
        '<div class="rhi-grille-2">' + recap + '</div>', "")
    + card("Hors décompte : " + H.lib.toLowerCase(), H.annee + " · " + H.fin,
        '<p>' + rhiNb(H.n) + ' ' + H.lib.toLowerCase() + '. ' + H.note + '</p>', "")
    + '</div>' };
};

VIEWS["c10-moyens"] = function () {
  const crumbs = ["Ressources humaines", "Intégrations à la fonction publique"];
  const tag = "Ressources humaines · Chantier 10";
  if (!C10) return rhiAttente(crumbs, tag, "Intégrations à la fonction publique", C10_ABSENT, "Relevé du Chantier 10");
  const R = C10.rh, V = R.vagues;
  const maxV = Math.max.apply(null, V.map(v => v.n));
  const depuis = V.filter(v => !v.avant).reduce((a, v) => a + v.n, 0);
  const der = V[V.length - 1], prec = V.length > 1 ? V[V.length - 2] : null;
  const varDer = prec && prec.n ? (der.n - prec.n) / prec.n * 100 : null;

  const vagues = '<div class="rh-bars">' + V.map(function (v) {
    return '<div class="rh-bar"><div class="rh-bar-l">' + v.lib + '<span>' + (v.avant ? "avant le lancement du chantier" : "depuis le lancement du chantier") + '</span></div>'
      + '<div class="sup-av-g"><i class="' + (v.avant ? "rhi-b2" : "rhi-b1") + '" style="width:' + (v.n / maxV * 100).toFixed(1) + '%"></i></div>'
      + '<div class="rh-bar-v"><strong>' + rhiNb(v.n) + '</strong><span>agents intégrés</span></div></div>';
  }).join("") + '</div>';

  /* Effectif total selon les deux releves de la direction des ressources humaines. */
  const rec = [];
  if (typeof RH !== "undefined" && RH) rec.push(["Base des effectifs de la DRH", rhiNb(RH.meta.effectif_total), RH.meta.n_provinces + " provinces et " + RH.meta.n_chu + " centres hospitaliers universitaires"]);
  if (typeof RHQ !== "undefined" && RHQ) rec.push(["Relevé DRHFP 2026", rhiNb(RHQ.meta.total), rhiNb(RHQ.meta.total_provinces) + " en province, " + rhiNb(RHQ.meta.total_hors_province) + " hors province"]);
  const recTbl = rec.length ? '<table class="ec-tbl"><thead><tr><th class="rhi-l">Relevé</th><th>Agents</th><th class="rhi-l">Périmètre</th></tr></thead><tbody>'
    + rec.map(r => '<tr><td class="rhi-l">' + r[0] + '</td><td>' + r[1] + '</td><td class="rhi-l">' + r[2] + '</td></tr>').join("")
    + '</tbody></table><p class="rhi-note">Les deux relevés ne couvrent pas le même périmètre ; l\'écart est instruit dans la vue Qualifications.</p>' : "";

  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">Intégrations à la fonction publique</div>'
    + '<div class="ph-sub">' + R.note + ' Source : ' + C10.meta.source + '.</div></div>'
    + '<div class="content">' + rhFil("c10-moyens")
    + '<div class="kpi-grid">'
    + kpi("Agents intégrés", rhiNb(R.total), " agents", V.length + " vagues d'intégration", "", "flat", "", true)
    + kpi("Depuis le lancement du chantier", rhiNb(depuis), " agents", V.filter(v => !v.avant).map((v, i) => i ? v.lib.charAt(0).toLowerCase() + v.lib.slice(1) : v.lib).join(", "), "", "flat", "", true)
    + kpi("Dernière vague", rhiNb(der.n), " agents", der.lib, varDer == null ? "" : rhiSigne(varDer, 1) + "\u00a0% par rapport à la vague précédente", "flat", "", true)
    + '</div>'
    + c10Ecart("la somme des vagues", rhiSomme(V, "n"), R.total)
    + c10Ecart("la somme des vagues depuis le lancement", depuis, R.depuis_chantier)
    + card("Vagues d'intégration", "Agents intégrés à la fonction publique, par vague", vagues, "")
    + (recTbl ? card("Effectif total selon les deux relevés de la direction", "Agents recensés", recTbl, "") : "")
    + '</div>' };
};

/* Libelle de produit avec espace insecable avant le signe % (« 1 % »). */
function dpmlLib(p) { return String(p.libelle).replace(/(\d)\s?%/g, "$1\u00a0%"); }
/* Carte des stocks : teinte de cidEchelleVolume, etiquettes rhiEtiqCarte. */
function dpmlCarte(vals) {
  const coul = cidEchelleVolume(vals);
  const ids = Object.keys(PROVINCE_PATHS);
  const paths = ids.map(id => {
    const v = vals[id] === undefined ? null : vals[id];
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + coul(v) + '" stroke="' + PAL.surface + '" stroke-width="1.4"><title>'
      + cidEsc(cidProvNom(id) + " · " + (v == null ? "ND" : rhiNb(v) + " unités")) + '</title></path>';
  }).join("");
  const lab = rhiEtiqCarte(ids.filter(id => CID_CENTROIDES[id]).map(id => ({
    x: CID_CENTROIDES[id][0], y: CID_CENTROIDES[id][1], nom: cidProvCourt(id), val: rhiNb(vals[id]) })));
  return '<div class="cid-carte-wrap"><svg viewBox="' + MAP_VIEWBOX + '" class="cid-fig-carte" role="img" aria-label="Carte des stocks par province">'
    + paths + lab + '</svg></div>';
}
/* Legende des cinq classes de cidEchelleVolume : classe k pour
   v / max de k / 4,999 a (k + 1) / 4,999. */
function dpmlLegende(vals) {
  const vs = Object.values(vals).filter(v => v != null && v > 0);
  const max = vs.length ? Math.max.apply(null, vs) : null;
  const b = max == null ? [] : [1, 2, 3, 4].map(k => k * max / 4.999);
  const cls = max == null ? "" : ["moins de " + rhiNb(b[0]), rhiNb(b[0]) + " à " + rhiNb(b[1]), rhiNb(b[1]) + " à " + rhiNb(b[2]),
    rhiNb(b[2]) + " à " + rhiNb(b[3]), rhiNb(b[3]) + " et plus"].map((l, k) => '<span><i class="rhi-q' + k + '"></i>' + l + '</span>').join("");
  return '<div class="fn-lg">' + cls + '<span><i class="rhi-zero"></i>stock nul</span>'
    + '<span><i class="rhi-s-critique"></i>valeur négative, à corriger à la source</span><span><i class="rhi-nd-plein"></i>ND</span></div>'
    + (max == null ? "" : '<p class="rhi-note">Classes de même largeur entre zéro et le stock provincial le plus élevé du mois, en unités.</p>');
}

VIEWS["dpml-dispo"] = () => {
  const crumbs = ["Logistique · Intrants", "Stocks de fin de mois"];
  const et = `<div class="ph"><div class="ph-tag">Logistique · DGPML</div><div class="ph-title">Stocks de fin de mois des médicaments</div>`;
  if (!DPML) return { crumbs, html: et + `<div class="ph-sub">Données DGPML en cours de chargement.</div></div>` };
  const prods = DPML.produits, DM = DPML.meta;
  if (!window.__dpmlProd || !prods.some(p => p.code === window.__dpmlProd)) window.__dpmlProd = "trac_amox_ad";
  const prod = prods.find(p => p.code === window.__dpmlProd) || prods[0];
  const derP = DM.stocks_mois_max, minP = DM.stocks_mois_min;
  const per = cidPerCourante();
  const hors = state.periodMode !== "month" || per < minP || per > derP;
  const perAff = hors ? derP : per;
  const absentes = (DM.provinces_absentes || []).map(cidNomProvince);
  const nTraceurs = prods.filter(p => p.groupe === "traceur").length;

  const st = DPML.stocks[prod.code] || {};
  const valProv = {};
  Object.keys(PROV_CANON).forEach(id => {
    const s = st[PROV_CANON[id]];
    valProv[id] = s && s[perAff] != null ? s[perAff] : null;
  });
  const natS = st["National"] || {};
  const natV = natS[perAff] != null ? natS[perAff] : null;
  const prec = natS[cidPrec(perAff)] != null ? natS[cidPrec(perAff)] : null;
  const delta = natV != null && prec ? (natV - prec) / prec * 100 : null;
  const attendues = Object.keys(PROV_CANON).length;
  const renseignees = Object.values(valProv).filter(v => v != null).length;
  const aZero = Object.keys(valProv).filter(id => valProv[id] === 0);
  const negatives = Object.keys(valProv).filter(id => valProv[id] != null && valProv[id] < 0);
  const an = Number(String(perAff).slice(0, 4));

  const chips = cidChips(prods.map(p => ({ v: p.code, l: dpmlLib(p) + (p.groupe === "traceur" ? " (traceur)" : "") })), "__dpmlProd", prod.code);

  return { crumbs, html: et + `<div class="ph-sub">${hors ? `Aucun relevé pour ${periodLabel()} : affichage de ${cidMois(derP)}.` : `Relevé de ${cidMois(perAff)}.`} ${nTraceurs} produits sont des traceurs.${absentes.length ? ` Absente${absentes.length > 1 ? "s" : ""} de l'export source : ${absentes.join(", ")} (ND).` : ""}</div></div>
    <div class="content">
      ${chips}
      <div class="kpi-grid">
        ${kpi("Stock national", natV == null ? null : rhiNb(natV), " unités", dpmlLib(prod) + " · " + cidMois(perAff), delta == null ? "" : rhiSigne(delta, 0) + "\u00a0% par rapport au mois précédent", delta == null ? "flat" : delta >= 0 ? "up" : "down", "")}
        ${kpi("Provinces renseignées", renseignees, " / " + attendues, absentes.length ? absentes.join(", ") + (absentes.length > 1 ? " absentes" : " absente") + " de l'export source (ND)" : "toutes les provinces", "", "flat", "")}
        ${kpi("Provinces à stock nul", aZero.length, "", aZero.length ? aZero.map(cidProvNom).slice(0, 3).join(", ") + (aZero.length > 3 ? "…" : "") : "aucune", "", "flat", aZero.length ? "orange" : "")}
        ${kpi("Valeurs négatives", negatives.length, "", negatives.length ? "à corriger à la source" : "aucune ce mois", "", "flat", negatives.length ? "yellow" : "")}
      </div>
      <div class="g-2-1">
        ${card("Stock par province · " + cidMois(perAff), "Unités en stock en fin de mois, teinte selon le volume",
          dpmlCarte(valProv) + dpmlLegende(valProv), "Source : " + rhiSource(DM.source) + ".")}
        ${card("Série nationale · " + an + " et " + (an - 1), dpmlLib(prod) + " · stock de fin de mois", renderLineChart([
          { name: String(an), data: cidAnnee(natS, an), color: PAL.accent, style: "solid" },
          { name: String(an - 1), data: cidAnnee(natS, an - 1), color: PAL.discret, style: "dash" }
        ]), "")}
      </div>
    </div>` };
};
