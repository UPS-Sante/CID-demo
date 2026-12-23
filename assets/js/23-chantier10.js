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
/* Nombre signe (+12, -7), ND si absent. */
function rhiSigne(x, dec) {
  const s = cidNb(x, dec || 0);
  return s !== "ND" && Number(x) > 0 ? "+" + s : s;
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
  return calcule === publie ? "" : '<p class="rhi-note">Écart de contrôle : ' + lib + ' donne ' + cidNb(calcule)
    + ' alors que le total publié est ' + cidNb(publie) + '.</p>';
}

VIEWS["c10-traj"] = function () {
  const crumbs = ["Infrastructures sanitaires", "Chantier 10 · Ouvrages livrés"];
  const tag = "Infrastructures sanitaires · Chantier 10";
  if (!C10) return rhiAttente(crumbs, tag, "Ouvrages de santé livrés", C10_ABSENT, "Relevé du Chantier 10");
  const M = C10.meta, T = C10.trajectoire, pres = C10.presence;
  const der = T[T.length - 1], avant = T.length > 1 ? T[T.length - 2] : null;
  const CAT = [
    { k: "cs", l: "Centres de santé" }, { k: "cm", l: "Centres médicaux" },
    { k: "hop", l: "Hôpitaux" }, { k: "pt", l: "Plateaux techniques" }
  ];
  const kpis = [{ k: "total", l: "Ouvrages livrés" }].concat(CAT).map(function (c) {
    return kpi(c.l, cidNb(der[c.k]), " ouvrages", "cumul " + T[0].annee + " à " + der.annee,
      avant ? rhiSigne(der[c.k] - avant[c.k]) + " en " + der.annee : "", "flat", "", true);
  }).join("");

  const tbl = '<table class="dt"><thead><tr><th>Année</th>'
    + CAT.map(c => '<th class="rhi-r">' + c.l + '</th>').join("")
    + '<th class="rhi-r">Total cumulé</th><th class="rhi-r">Livrés dans l\'année</th></tr></thead><tbody>'
    + T.map(function (t, i) {
        return '<tr><td class="l">' + t.annee + '</td>'
          + CAT.map(c => '<td class="num">' + cidNb(t[c.k]) + '</td>').join("")
          + '<td class="num rhi-fort">' + cidNb(t.total) + '</td>'
          + '<td class="num">' + (i ? rhiSigne(t.total - T[i - 1].total) : cidNb(t.total)) + '</td></tr>';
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
    + '<div class="ph-title">' + cidNb(M.total) + ' ouvrages de santé livrés de ' + T[0].annee + ' à ' + der.annee + '</div>'
    + '<div class="ph-sub">' + cidNb(M.construits) + ' ouvrages construits et équipés, ' + cidNb(M.rehabilites)
    + ' réhabilités et équipés. Source : ' + M.source + '.</div></div>'
    + '<div class="content">'
    + '<div class="kpi-grid">' + kpis + '</div>'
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
  const crumbs = ["Infrastructures sanitaires", "Chantier 10 · Composition et financement"];
  const tag = "Infrastructures sanitaires · Chantier 10";
  if (!C10) return rhiAttente(crumbs, tag, "Composition des ouvrages", C10_ABSENT, "Relevé du Chantier 10");
  const M = C10.meta, P = C10.portee, F = C10.financement, H = C10.hors_decompte;
  const maxF = Math.max.apply(null, F.map(f => f.n));

  const compo = '<div class="kpi-grid">' + C10.composition.map(x =>
    kpi(x.lib, cidNb(x.n), "", x.det, "", "flat", "", true)).join("") + '</div>';

  const finBar = '<div class="rh-bars">' + F.map(function (f) {
    return '<div class="rh-bar"><div class="rh-bar-l">' + f.lib + '<span>' + (f.nat ? "financement national" : "partenaire extérieur") + '</span></div>'
      + '<div class="sup-av-g"><i class="' + (f.nat ? "rhi-b1" : "rhi-b2") + '" style="width:' + (f.n / maxF * 100).toFixed(1) + '%"></i></div>'
      + '<div class="rh-bar-v"><strong>' + cidNb(f.n) + '</strong><span>' + cidPct(f.n / M.total * 100) + '</span></div></div>';
  }).join("") + '</div>'
    + '<div class="fn-lg"><span><i class="rhi-q4"></i>financement national</span><span><i class="rhi-q2"></i>partenaire extérieur</span></div>';

  const recap = ["construction", "rehabilitation"].map(function (k) {
    const R = C10.recap[k];
    const somme = R.lignes.reduce((a, l) => a + l[1], 0);
    return '<div><div class="rhi-sous-titre">' + (k === "construction" ? "Construction et équipement" : "Réhabilitation et équipement")
      + '</div><table class="ec-tbl"><thead><tr><th class="rhi-l">Ouvrage</th><th>Nombre</th></tr></thead><tbody>'
      + R.lignes.map(l => '<tr><td class="rhi-l">' + l[0] + '</td><td>' + cidNb(l[1]) + '</td></tr>').join("")
      + '<tr class="rhi-fort"><td class="rhi-l">Total</td><td>' + cidNb(R.total) + '</td></tr>'
      + '</tbody></table>' + c10Ecart("la somme des lignes", somme, R.total) + '</div>';
  }).join("");

  const ctrl = c10Ecart("la somme de la composition", rhiSomme(C10.composition, "n"), M.total)
    + c10Ecart("la somme par source de financement", rhiSomme(F, "n"), M.total)
    + c10Ecart("construits et réhabilités", M.construits + M.rehabilites, M.total);

  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">Composition des ' + cidNb(M.total) + ' ouvrages</div>'
    + '<div class="ph-sub">' + cidNb(M.construits) + ' ouvrages construits et équipés, ' + cidNb(M.rehabilites)
    + ' réhabilités et équipés. Source : ' + M.source + '.</div></div>'
    + '<div class="content">'
    + compo + ctrl
    + card("Population des aires de santé desservies", "Aires de santé où un centre a été construit ou réhabilité",
        '<div class="kpi-grid">'
        + kpi("Population", cidNb(P.population), " habitants", cidPct(P.part_pays) + " de la population du pays", "", "flat", "", true)
        + kpi("Naissances attendues", cidNb(P.naissances), " par an", "dans les aires desservies", "", "flat", "", true)
        + kpi("Aires de santé", cidNb(P.aires), "", P.provinces + " provinces et N'Djamena", "", "flat", "", true)
        + '</div><p class="rhi-note">' + P.note + '</p>', "")
    + card("Ouvrages par source de financement", "Nombre d'ouvrages et part du total", finBar, "")
    + card("Les deux récapitulatifs du classeur", "Totaux du classeur de détail, ligne à ligne",
        '<div class="rhi-grille-2">' + recap + '</div>', "")
    + card("Hors décompte : " + H.lib.toLowerCase(), H.annee + " · " + H.fin,
        '<p>' + cidNb(H.n) + ' ' + H.lib.toLowerCase() + '. ' + H.note + '</p>', "")
    + '</div>' };
};

VIEWS["c10-moyens"] = function () {
  const crumbs = ["Ressources humaines", "Chantier 10 · Intégrations à la fonction publique"];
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
      + '<div class="rh-bar-v"><strong>' + cidNb(v.n) + '</strong><span>agents intégrés</span></div></div>';
  }).join("") + '</div>';

  /* Effectif total selon les deux releves de la direction des ressources humaines. */
  const rec = [];
  if (typeof RH !== "undefined" && RH) rec.push(["Fichier DONNEES_RH", cidNb(RH.meta.effectif_total), RH.meta.n_provinces + " provinces et " + RH.meta.n_chu + " centres hospitaliers universitaires"]);
  if (typeof RHQ !== "undefined" && RHQ) rec.push(["Relevé DRHFP 2026", cidNb(RHQ.meta.total), cidNb(RHQ.meta.total_provinces) + " en province, " + cidNb(RHQ.meta.total_hors_province) + " hors province"]);
  const recTbl = rec.length ? '<table class="ec-tbl"><thead><tr><th class="rhi-l">Relevé</th><th>Agents</th><th class="rhi-l">Périmètre</th></tr></thead><tbody>'
    + rec.map(r => '<tr><td class="rhi-l">' + r[0] + '</td><td>' + r[1] + '</td><td class="rhi-l">' + r[2] + '</td></tr>').join("")
    + '</tbody></table><p class="rhi-note">Les deux relevés ne couvrent pas le même périmètre ; l\'écart est instruit dans la vue Qualifications.</p>' : "";

  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">Intégrations à la fonction publique</div>'
    + '<div class="ph-sub">' + R.note + ' Source : ' + C10.meta.source + '.</div></div>'
    + '<div class="content">'
    + '<div class="kpi-grid">'
    + kpi("Agents intégrés", cidNb(R.total), " agents", V.length + " vagues d'intégration", "", "flat", "", true)
    + kpi("Depuis le lancement du chantier", cidNb(depuis), " agents", V.filter(v => !v.avant).map(v => v.lib).join(", "), "", "flat", "", true)
    + kpi("Dernière vague", cidNb(der.n), " agents", der.lib, varDer == null ? "" : rhiSigne(varDer, 1) + " % par rapport à la vague précédente", "flat", "", true)
    + '</div>'
    + c10Ecart("la somme des vagues", rhiSomme(V, "n"), R.total)
    + c10Ecart("la somme des vagues depuis le lancement", depuis, R.depuis_chantier)
    + card("Vagues d'intégration", "Agents intégrés à la fonction publique, par vague", vagues, "")
    + (recTbl ? card("Effectif total selon les deux relevés de la direction", "Agents recensés", recTbl, "") : "")
    + '</div>' };
};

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
  const absentes = DM.provinces_absentes || [];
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
  const attendues = Object.keys(PROV_CANON).length - absentes.length;
  const renseignees = Object.values(valProv).filter(v => v != null).length;
  const aZero = Object.keys(valProv).filter(id => valProv[id] === 0);
  const negatives = Object.keys(valProv).filter(id => valProv[id] != null && valProv[id] < 0);
  const an = Number(String(perAff).slice(0, 4));

  const chips = cidChips(prods.map(p => ({ v: p.code, l: p.libelle + (p.groupe === "traceur" ? " (traceur)" : "") })), "__dpmlProd", prod.code);

  return { crumbs, html: et + `<div class="ph-sub">${hors ? `Aucun relevé pour ${periodLabel()} : affichage de ${cidMois(derP)}.` : `Relevé de ${cidMois(perAff)}.`} ${nTraceurs} produits sont des traceurs.${absentes.length ? ` Absente${absentes.length > 1 ? "s" : ""} de l'export source : ${absentes.join(", ")} (ND).` : ""}</div></div>
    <div class="content">
      ${chips}
      <div class="kpi-grid">
        ${kpi("Stock national", natV == null ? null : cidNb(natV), " unités", prod.libelle + " · " + cidMois(perAff), delta == null ? "" : rhiSigne(delta, 0) + " % par rapport au mois précédent", delta == null ? "flat" : delta >= 0 ? "up" : "down", "")}
        ${kpi("Provinces renseignées", renseignees, " / " + attendues, absentes.length ? "hors " + absentes.join(", ") + ", absente de la source" : "toutes les provinces", "", "flat", "")}
        ${kpi("Provinces à stock nul", aZero.length, "", aZero.length ? aZero.map(cidProvNom).slice(0, 3).join(", ") + (aZero.length > 3 ? "…" : "") : "aucune", "", "flat", aZero.length ? "orange" : "")}
        ${kpi("Valeurs négatives", negatives.length, "", negatives.length ? "à corriger à la source" : "aucune ce mois", "", "flat", negatives.length ? "yellow" : "")}
      </div>
      <div class="g-2-1">
        ${card("Stock par province · " + cidMois(perAff), "Teinte selon le volume · valeur négative signalée · gris ND",
          cidCarte(valProv, { couleur: cidEchelleVolume(valProv), format: v => v == null ? "ND" : cidNb(v) + " unités" }), "Source : " + DM.source)}
        ${card("Série nationale · " + an + " et " + (an - 1), prod.libelle + " · stock de fin de mois", renderLineChart([
          { name: String(an), data: cidAnnee(natS, an), color: PAL.accent, style: "solid" },
          { name: String(an - 1), data: cidAnnee(natS, an - 1), color: PAL.discret, style: "dash" }
        ]), "")}
      </div>
    </div>` };
};
