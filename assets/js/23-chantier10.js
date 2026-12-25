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
  if (s.charAt(0) !== "-" && s.charAt(0) !== "\u2212") return s;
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
/* ---- Cartes provinciales (fichiers 23, 30, 36, 37) ----
   Le trace suit le repere MAP_VIEWBOX (600 x 946,5). Sa largeur est bornee
   par .rhi-carte (vues-rh-infra.css) entre 384 et 431 px selon la hauteur
   d'ecran, sans depasser son conteneur : la hauteur reste sous 72vh et
   680 px. Les etiquettes sont du HTML pose par-dessus, en pixels ecran
   (nom 11 px, valeur 12 px) : elles gardent leur taille quand la carte
   retrecit. Le placement est calcule pour la plus petite largeur, 384 px,
   soit 0,64 fois le repere ; au-dela, l'espace entre etiquettes grandit. */
const RHI_CARTE = { larg: 600, haut: 946.5, ech: 0.64, fNom: 11, fVal: 12, lh: 1.2, marge: 2, pas: 5 };
/* Chasse des caracteres en em, prise sur une police large (DejaVu Sans)
   pour que l'estimation majore la largeur reelle. */
const RHI_CHASSE = { a: .613, b: .635, c: .55, d: .635, e: .615, f: .352, g: .635, h: .634, i: .278, j: .278,
  k: .579, l: .278, m: .974, n: .634, o: .612, p: .635, q: .635, r: .411, s: .521, t: .392, u: .634, v: .592,
  w: .818, x: .592, y: .592, z: .525 };
function rhiChasse(t) {
  let w = 0;
  for (const c0 of String(t)) {
    const c = c0.normalize("NFD").charAt(0);
    if (RHI_CHASSE[c] != null) w += RHI_CHASSE[c];
    else if (/[A-Z]/.test(c)) w += c === "I" ? .295 : /[MW]/.test(c) ? .9 : .72;
    else if (/[0-9]/.test(c)) w += .636;
    else if (c === "\u202f") w += .25;
    else if (c === " " || c === "\u00a0" || c === "." || c === "," || c === "'") w += .318;
    else if (c === "%") w += .95;
    else if (c === "-") w += .361;
    else w += .84;
  }
  return w;
}
/* Anneaux de points sur chaque contour (sous-chemins M ... Z). */
function rhiAnneaux(d) {
  return String(d).split("Z").filter(x => x.trim()).map(r => r.replace(/^\s*M/, "").split("L").map(q => q.split(",").map(Number)));
}
function rhiDansAnneaux(x, y, an) {
  let dedans = false;
  an.forEach(r => {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dedans = !dedans;
    }
  });
  return dedans;
}
/* Grille de pas RHI_CARTE.pas : province de chaque cellule, ou null hors
   du pays. Calculee une fois, le trace ne change pas. */
let RHI_GRILLE = null;
function rhiGrille() {
  if (RHI_GRILLE) return RHI_GRILLE;
  const P = RHI_CARTE.pas, nx = Math.ceil(RHI_CARTE.larg / P), ny = Math.ceil(RHI_CARTE.haut / P);
  const cel = new Array(nx * ny).fill(null);
  Object.keys(PROVINCE_PATHS).forEach(id => {
    const an = rhiAnneaux(PROVINCE_PATHS[id].d);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    an.forEach(r => r.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }));
    for (let i = Math.max(0, Math.floor(x0 / P)); i <= Math.min(nx - 1, Math.floor(x1 / P)); i++)
      for (let j = Math.max(0, Math.floor(y0 / P)); j <= Math.min(ny - 1, Math.floor(y1 / P)); j++)
        if (rhiDansAnneaux((i + .5) * P, (j + .5) * P, an)) cel[j * nx + i] = id;
  });
  RHI_GRILLE = { nx: nx, ny: ny, cel: cel };
  return RHI_GRILLE;
}
function rhiProvinceEn(x, y) {
  const G = rhiGrille(), i = Math.floor(x / RHI_CARTE.pas), j = Math.floor(y / RHI_CARTE.pas);
  return i < 0 || j < 0 || i >= G.nx || j >= G.ny ? null : G.cel[j * G.nx + i];
}
/* Segment du point d'ancrage au bord le plus proche d'une boite. */
function rhiSegment(it, b) {
  return { x0: it.x, y0: it.y, x1: Math.max(b.x0, Math.min(it.x, b.x1)), y1: Math.max(b.y0, Math.min(it.y, b.y1)) };
}
/* Le segment traverse-t-il la boite (Liang-Barsky) ? */
function rhiCoupe(sg, b) {
  let t0 = 0, t1 = 1;
  const dx = sg.x1 - sg.x0, dy = sg.y1 - sg.y0;
  const bords = [[-dx, sg.x0 - b.x0], [dx, b.x1 - sg.x0], [-dy, sg.y0 - b.y0], [dy, b.y1 - sg.y0]];
  for (const [p, q] of bords) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t1 - t0 > 1e-6;
}
function rhiChevauche(a, b) { return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0; }
/* Placement des etiquettes (nom au-dessus, valeur au-dessous) sans
   chevauchement. Candidats sur des anneaux autour du point d'ancrage ;
   cout : distance, sortie de la province, recouvrement d'une autre
   province ou d'un autre point d'ancrage. Placement glouton repete sur
   quarante ordres (suite pseudo-aleatoire fixe), le moins couteux est
   retenu. Une etiquette eloignee de son point y est reliee par un trait ;
   une etiquette qui ne trouve aucune place garde sa valeur seule, ou rien
   (le nom et la valeur restent dans l'infobulle).
   liste : [{ id, x, y, nom, val }] ; rend [{ x, y, b, trait, nom }] ou null. */
function rhiPlacer(liste) {
  const K = RHI_CARTE, s = K.ech;
  const taille = (nom, val) => {
    const w = (Math.max(nom ? rhiChasse(nom) * K.fNom * 1.07 : 0, rhiChasse(val) * K.fVal * 1.09) + 2 * K.marge) / s;
    return { w: w, h: ((nom ? K.fNom : 0) + K.fVal) * K.lh / s };
  };
  const ANNEAUX = [0, 10, 20, 30, 42, 55, 70, 88, 108, 130, 155, 180];
  const candidats = (it, i, avecNom) => {
    const t = taille(avecNom ? it.nom : "", it.val), out = [];
    ANNEAUX.forEach(r => {
      const na = r === 0 ? 1 : Math.max(8, Math.round(r / 6));
      for (let a = 0; a < na; a++) {
        const ang = a / na * 2 * Math.PI, x = it.x + r * Math.cos(ang), y = it.y + r * Math.sin(ang) * 0.8;
        const b = { x0: x - t.w / 2, x1: x + t.w / 2, y0: y - t.h / 2, y1: y + t.h / 2 };
        if (b.x0 < 0 || b.x1 > K.larg || b.y0 < 0 || b.y1 > K.haut) continue;
        const contient = it.x >= b.x0 && it.x <= b.x1 && it.y >= b.y0 && it.y <= b.y1;
        let cout = r + (contient ? 0 : 25) + (rhiProvinceEn(x, y) === it.id ? 0 : 20);
        [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].forEach(q => {
          const pv = rhiProvinceEn(q[0], q[1]);
          if (pv && pv !== it.id) cout += 6;
        });
        liste.forEach((o, k) => {
          if (k !== i && o.x >= b.x0 - 4 && o.x <= b.x1 + 4 && o.y >= b.y0 - 4 && o.y <= b.y1 + 4) cout += 60;
        });
        out.push({ x: x, y: y, b: b, cout: cout, trait: !contient });
      }
    });
    return out.sort((p, q) => p.cout - q.cout);
  };
  const avec = liste.map((it, i) => candidats(it, i, !!it.nom));
  const seuls = liste.map((it, i) => it.nom ? candidats(it, i, false) : avec[i]);
  const base = liste.map((_, i) => i).sort((a, b) => avec[a].length - avec[b].length);
  let graine = 7;
  const alea = () => { graine = graine * 16807 % 2147483647; return graine / 2147483647; };
  let meilleur = null;
  for (let essai = 0; essai < 40; essai++) {
    const ordre = essai ? base.slice().sort(() => alea() - 0.5) : base;
    const pris = [], traits = [], res = liste.map(() => null);
    let total = 0;
    const libre = (it, c) => !pris.some(p => rhiChevauche(p, c.b)) && !traits.some(sg => rhiCoupe(sg, c.b))
      && (!c.trait || !pris.some(p => rhiCoupe(rhiSegment(it, c.b), p)));
    const poser = (i, c, nom) => {
      res[i] = { x: c.x, y: c.y, b: c.b, trait: c.trait, nom: nom };
      pris.push(c.b);
      if (c.trait) traits.push(rhiSegment(liste[i], c.b));
      total += c.cout;
    };
    ordre.forEach(i => {
      const c = avec[i].find(x => libre(liste[i], x));
      if (c) poser(i, c, !!liste[i].nom); else total += 1000;
    });
    ordre.forEach(i => {
      if (res[i]) return;
      const c = seuls[i].find(x => libre(liste[i], x));
      if (c) poser(i, c, false);
    });
    if (!meilleur || total < meilleur.total) meilleur = { total: total, res: res };
  }
  return meilleur.res;
}
/* Carte provinciale complete : contours (paths, chaine SVG) et etiquettes.
   etiq : [{ id, nom, val }], ancrees sur CID_CENTROIDES. interactif : les
   contours sont focalisables, la carte est un groupe et non une image. */
function rhiCarte(paths, etiq, aria, interactif) {
  const K = RHI_CARTE;
  const liste = (etiq || []).filter(e => CID_CENTROIDES[e.id]).map(e =>
    ({ id: e.id, x: CID_CENTROIDES[e.id][0], y: CID_CENTROIDES[e.id][1], nom: e.nom || "", val: String(e.val) }));
  const pos = liste.length ? rhiPlacer(liste) : [];
  let traits = "", lab = "";
  liste.forEach((it, i) => {
    const p = pos[i];
    if (!p) return;
    if (p.trait) {
      const sg = rhiSegment(it, p.b);
      traits += '<line x1="' + it.x + '" y1="' + it.y + '" x2="' + sg.x1.toFixed(1) + '" y2="' + sg.y1.toFixed(1)
        + '" stroke="' + PAL.encre + '" stroke-width="1.4"/><circle cx="' + it.x + '" cy="' + it.y + '" r="3" fill="' + PAL.encre + '"/>';
    }
    lab += '<div class="rhi-carte-e" style="left:' + (p.x / K.larg * 100).toFixed(2) + '%;top:' + (p.y / K.haut * 100).toFixed(2) + '%">'
      + (p.nom ? '<span>' + cidEsc(it.nom) + '</span>' : "") + '<b>' + cidEsc(it.val) + '</b></div>';
  });
  return '<div class="rhi-carte"><svg viewBox="' + MAP_VIEWBOX + '" role="' + (interactif ? "group" : "img") + '" aria-label="' + cidEsc(aria) + '">'
    + paths + (traits ? '<g pointer-events="none" aria-hidden="true">' + traits + '</g>' : "") + '</svg>'
    + (lab ? '<div class="rhi-carte-lbl" aria-hidden="true">' + lab + '</div>' : "") + '</div>';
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
        rhiCarte(paths, [], "Carte des provinces ayant reçu au moins un ouvrage")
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
/* Liste des valeurs provinciales a cote d'une carte : de la plus basse a la
   plus haute, ND en fin de liste. */
function rhiListeCarte(titre, vals, fmt) {
  const ids = Object.keys(PROVINCE_PATHS).sort((a, b) => {
    const x = vals[a], y = vals[b];
    return x == null ? (y == null ? cidProvNom(a).localeCompare(cidProvNom(b)) : 1) : y == null ? -1 : x - y;
  });
  return '<div class="rhi-carte-liste"><div class="rhi-carte-liste-t">' + titre + '</div><ol>'
    + ids.map(id => '<li><span>' + cidProvNom(id) + '</span><b>' + (vals[id] == null ? "ND" : fmt(vals[id])) + '</b></li>').join("")
    + '</ol></div>';
}
/* Echelle des stocks : classes de meme largeur a bornes rondes (rhiGrad,
   cinq classes au plus, pas entier) entre zero et le stock provincial le plus eleve du
   mois ; stock nul, valeur negative et ND a part. */
function dpmlEchelle(vals) {
  const vs = Object.values(vals).filter(v => v != null && v > 0);
  if (!vs.length) return { coul: v => v == null ? PAL.nd : v < 0 ? PAL.critique : PAL.traitLeger, classes: [] };
  const max = Math.max.apply(null, vs);
  const pas = Math.max(1, rhiGrad(0, max, 5).pas), n = Math.max(1, Math.ceil(max / pas - 1e-9));
  const rang = k => n > 1 ? Math.round(k * 4 / (n - 1)) : 4;
  const classes = [];
  for (let k = 0; k < n; k++) classes.push({ bas: k * pas, haut: (k + 1) * pas, q: rang(k) });
  const coul = v => {
    if (v == null) return PAL.nd;
    if (v < 0) return PAL.critique;
    if (v === 0) return PAL.traitLeger;
    return RHI_SEQ[classes[Math.min(n - 1, Math.floor(v / pas))].q];
  };
  return { coul: coul, classes: classes };
}
/* Carte des stocks : etiquettes de rhiCarte, liste des valeurs a cote. */
function dpmlCarte(vals, E) {
  const ids = Object.keys(PROVINCE_PATHS);
  const paths = ids.map(id => {
    const v = vals[id] === undefined ? null : vals[id];
    return '<path d="' + PROVINCE_PATHS[id].d + '" fill="' + E.coul(v) + '" stroke="' + PAL.surface + '" stroke-width="1.4"><title>'
      + cidEsc(cidProvNom(id) + " · " + (v == null ? "ND" : rhiNb(v) + " unités")) + '</title></path>';
  }).join("");
  const carte = rhiCarte(paths, ids.map(id => ({ id: id, nom: cidProvCourt(id), val: rhiNb(vals[id]) })), "Carte des stocks par province");
  return '<div class="rhi-carte-bloc cid-carte-wrap">' + carte
    + rhiListeCarte("Stock par province, en unités", vals, v => rhiNb(v)) + '</div>';
}
function dpmlLegende(E) {
  const n = E.classes.length;
  const cls = E.classes.map((c, k) => '<span><i class="rhi-q' + c.q + '"></i>'
    + (k === 0 ? "moins de " + rhiNb(c.haut) : k === n - 1 ? rhiNb(c.bas) + " et plus" : rhiNb(c.bas) + " à moins de " + rhiNb(c.haut))
    + '</span>').join("");
  return '<div class="fn-lg">' + cls + '<span><i class="rhi-zero"></i>stock nul</span>'
    + '<span><i class="rhi-s-critique"></i>valeur négative, à corriger à la source</span><span><i class="rhi-nd-plein"></i>ND</span></div>'
    + (n ? '<p class="rhi-note">Classes de même largeur, de zéro au stock provincial le plus élevé du mois, en unités.</p>' : "");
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
  const echelle = dpmlEchelle(valProv);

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
          dpmlCarte(valProv, echelle) + dpmlLegende(echelle), "Source : " + rhiSource(DM.source) + ".")}
        ${card("Série nationale · " + an + " et " + (an - 1), dpmlLib(prod) + " · stock de fin de mois", renderLineChart([
          { name: String(an), data: cidAnnee(natS, an), color: PAL.accent, style: "solid" },
          { name: String(an - 1), data: cidAnnee(natS, an - 1), color: PAL.discret, style: "dash" }
        ]), "")}
      </div>
    </div>` };
};
