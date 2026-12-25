"use strict";
/* ==============================================================
   Socle transversal : correspondance des provinces, dates, carte
   choroplethe, export CSV, catalogue des indicateurs, seuils et
   moteur d'alertes. ND pour toute valeur absente, aucune valeur
   corrigee, anomalies signalees a la source.
============================================================== */

/* ---- correspondance identifiants carte, noms canoniques ---- */
const PROV_CANON = {
  TIB:"Tibesti", BRK:"Borkou", EOU:"Ennedi Ouest", EES:"Ennedi Est",
  KAN:"Kanem", BAR:"Barh El Gazal", BAT:"Batha", WAD:"Wadi Fira",
  LAC:"Lac", HDL:"Hadjer Lamis", GUE:"Guera", OUA:"Ouaddai",
  NDJ:"N'Djamena", CBG:"Chari Baguirmi", SAL:"Salamat", SIL:"Sila",
  MKO:"Mayo Kebbi Ouest", MKE:"Mayo Kebbi Est", TAN:"Tandjile",
  MAN:"Mandoul", MCH:"Moyen Chari", LOO:"Logone Occidental", LOE:"Logone Oriental"
};
const CANON_PROV = {};
Object.keys(PROV_CANON).forEach(k => { CANON_PROV[PROV_CANON[k]] = k; });

function cidProvNom(id) { const p = PROVINCES.find(x => x.id === id); return p ? p.name : id; }
/* Nom court du referentiel (PROVINCES[].short) pour les etiquettes */
function cidProvCourt(id) { const p = PROVINCES.find(x => x.id === id); return p ? p.short : id; }


/* ---- temps ---- */
const CID_MOIS_C = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Août","Sep","Oct","Nov","Déc"];
const CID_MOIS_ABR = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
/* Mois en clair, en minuscule comme le veut l'usage francais (juin 2026). */
function cidMois(p) { if (!p) return "ND"; const [a, m] = p.split("-").map(Number); return MOIS_NOMS[m - 1].toLowerCase() + " " + a; }
/* Mois abrege a l'usage francais et annee sur quatre chiffres (« janv. 2026 »),
   pour les axes et les cellules etroites ; cidMois pour un libelle. */
function cidMoisC(p) { if (!p) return "ND"; const [a, m] = p.split("-").map(Number); return CID_MOIS_ABR[m - 1] + " " + a; }
/* Date AAAA-MM-JJ en clair (3 août 2026). */
function cidDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "ND";
  return Number(m[3]) + " " + MOIS_NOMS[Number(m[2]) - 1].toLowerCase() + " " + m[1];
}
function cidPerCourante() { return `${state.periodYear}-${String(state.periodMonth).padStart(2, "0")}`; }
function cidPrec(p) { const [a, m] = p.split("-").map(Number); return m > 1 ? `${a}-${String(m - 1).padStart(2, "0")}` : `${a - 1}-12`; }
function cidDerniere(serie, plafond) {
  if (!serie) return { p: null, v: null };
  const cles = Object.keys(serie).filter(p => serie[p] != null && (!plafond || p <= plafond)).sort();
  if (!cles.length) return { p: null, v: null };
  const p = cles[cles.length - 1];
  return { p, v: serie[p] };
}
function cidSerieN(serie, fin, n) {
  const out = [];
  let p = fin;
  for (let i = 0; i < (n || 12); i++) { out.unshift(serie && serie[p] != null ? serie[p] : null); p = cidPrec(p); }
  return out;
}
function cidAnnee(serie, annee) {
  const d = [];
  for (let m = 1; m <= 12; m++) { const p = `${annee}-${String(m).padStart(2, "0")}`; d.push(serie && serie[p] != null ? serie[p] : null); }
  return d;
}
/* Nombre en clair : entier sans decimale, decimal a une decimale. */
function cidFmtNb(v) {
  if (v == null || !Number.isFinite(Number(v))) return "ND";
  return cidNb(v, Number.isInteger(Number(v)) ? 0 : 1);
}
/* Dernier mois complet du releve de surveillance. */
function cidSurvPeriode() {
  if (!SURV || !SURV.meta) return null;
  const der = SURV.meta.derniere_periode_couverte;
  return SURV.meta.derniere_periode_partielle ? cidPrec(der) : der;
}

/* ==============================================================
   CIBLES ET STATUTS
   Seuils lus dans seuils_rag.json (par_metrique) quand l'indicateur y
   figure ; sinon reglage general de seuils_rag.json applique a la cible
   declaree ici. aValider : cible sans source documentee.
============================================================== */
const CID_CIBLES = {
  penta3:   { lib: "Couverture Penta 3", metrique: "couv-penta3", taux: true,
              cible: () => (PEV && PEV.meta ? PEV.meta.cible_couverture : null) },
  cpn1:     { lib: "Couverture CPN 1", metrique: "", taux: true, cible: null, src: CID_CIBLES_NAT.cpn1.src },
  compRMA:  { lib: "Complétude RMA", metrique: "comp-dhis2", taux: true },
  prompRMA: { lib: "Promptitude RMA", metrique: "", taux: true, cible: CID_CIBLES_NAT.prompt_rma.v, src: CID_CIBLES_NAT.prompt_rma.src },
  mortMat:  { lib: "Mortalité maternelle hospitalière", metrique: "", cible: 700, inverse: true, aValider: true },
  cholLet:  { lib: "Létalité du choléra", metrique: "chol-letalite", taux: true, cible: 1, inverse: true }
};
function cidSeuilsDe(cle) {
  const c = CID_CIBLES[cle];
  return c && c.metrique && SEUILS.par_metrique ? SEUILS.par_metrique[c.metrique] || null : null;
}
/* Cible affichee : seuil vert de seuils_rag.json, sinon cible declaree. */
function cidCible(cle) {
  const c = CID_CIBLES[cle];
  if (!c) return null;
  const s = cidSeuilsDe(cle);
  if (s && s.vert != null) return s.vert;
  return typeof c.cible === "function" ? c.cible() : (c.cible == null ? null : c.cible);
}
function cidSourceSeuil(cle) {
  const c = CID_CIBLES[cle];
  if (cidCible(cle) == null) return c.src || "aucune cible";
  if (cidSeuilsDe(cle)) return "référentiel des seuils, paliers propres à l'indicateur";
  return "référentiel des seuils, paliers généraux sur une cible de " + cidCibleTexte(cidCible(cle)) + (c.aValider ? ", cible à valider" : "");
}
/* Statut RAG ; "hb" pour un taux au-dela de 100 %, qui ne recoit jamais
   la couleur d'une reussite. */
function cidStatut(cle, v) {
  if (v == null || !Number.isFinite(Number(v))) return "na";
  const c = CID_CIBLES[cle];
  if (c.taux && Number(v) > 100) return "hb";
  const cible = cidCible(cle);
  if (cible == null) return "na";
  return ragPour(c.metrique || "", Number(v), cible, !!c.inverse);
}
/* Classe CSS (kpi, pill) d'un statut : "hb" se lit comme neutre. */
function cidClasse(st) { return st === "hb" ? "na" : (st || "na"); }
function cidLibStatut(st) { return st === "hb" ? "Hors bornes" : ragLabel(st); }
function cidCouleur(st, pale) {
  if (st === "hb") return pale ? PAL.hbPale : PAL.hb;
  /* ND : gris clair, distinct du hors bornes */
  if (!(st in CID_ORDRE_STATUT)) return PAL.ndPale;
  return palStatut(st, pale);
}
const CID_NIV_DE_STATUT = { red: "rouge", orange: "orange", yellow: "jaune" };
const CID_ORDRE_STATUT = { red: 0, orange: 1, yellow: 2, green: 3 };
function cidPire(statuts) {
  return statuts.filter(s => s in CID_ORDRE_STATUT).sort((a, b) => CID_ORDRE_STATUT[a] - CID_ORDRE_STATUT[b])[0] || null;
}

/* ---- choroplethe generique (valeurs indexees par identifiant province) ----
   opts.couleur(v), opts.format(v) (infobulle), opts.etiq(v) (etiquette
   courte), opts.clic (nom de fonction, recoit l'identifiant). */
function cidCarte(valeurs, opts) {
  opts = opts || {};
  const couleur = opts.couleur || (v => cidCouleur(v == null ? "na" : v > 100 ? "hb" : v >= 90 ? "green" : v >= 80 ? "yellow" : v >= 60 ? "orange" : "red"));
  const format = opts.format || (v => cidPctTexte(v, 1));
  /* etiquette : le texte de l'infobulle, reduit au nombre (et a son %)
     quand il est long ; le hors bornes se lit a la teinte et a la legende */
  const etiq = opts.etiq || (v => {
    const t = format(v);
    const m = t.length > 7 ? t.match(/^[-\u2212\d\s.,]+%?/) : null;
    return m ? m[0].trim() : t;
  });
  const clic = opts.clic || "";
  const paths = Object.keys(PROVINCE_PATHS).map(c => {
    const v = valeurs[c] === undefined ? null : valeurs[c];
    const action = clic ? ` class="tv-cliquable" onclick="${clic}('${c}')"` : "";
    return `<path d="${PROVINCE_PATHS[c].d}" fill="${couleur(v)}" stroke="${PAL.surface}" stroke-width="1.4"${action}><title>${cidEsc(cidProvNom(c) + " · " + format(v))}</title></path>`;
  }).join("");
  const lab = cidEtiqCarte(Object.keys(PROVINCE_PATHS).filter(c => CID_CENTROIDES[c]).map(c => {
    const v = valeurs[c] === undefined ? null : valeurs[c];
    return { x: CID_CENTROIDES[c][0], y: CID_CENTROIDES[c][1], nom: cidProvCourt(c), val: etiq(v) };
  }));
  return `<div class="cid-carte-wrap"><svg viewBox="${MAP_VIEWBOX}" class="cid-fig-carte" data-etq="1" role="img" aria-label="Carte des provinces">${paths}${lab}</svg></div>`;
}

/* ---- Etiquettes de carte : corps fixe en pixels d'ecran, sans
   chevauchement ----
   Chaque etiquette est un point d'ancrage (x, y en unites du dessin,
   ancre "middle", "start" ou "end"), une valeur et un nom facultatif. La
   valeur se pose au point, ou une ligne au-dessus ou au-dessous ; le nom
   au-dessus de la valeur, ou au-dessous. Ce qui ne trouve pas de place est
   masque : le nom et la valeur restent dans l'infobulle de la zone. Le
   corps vaut CID_ETQ pixels quelle que soit la taille d'affichage :
   cidEtqAjuster refait la mise en place apres rendu, redimensionnement et
   zoom (k = unites du dessin par pixel d'ecran). */
const CID_ETQ = { nom: 11, val: 12, largeurNominale: 560 };
function cidEtqLarg(t, f, gras) { return String(t).length * f * (gras ? 0.6 : 0.56) + 0.5 * f; }
function cidEtqDisposer(items, cadre, k) {
  const fN = CID_ETQ.nom * k, fV = CID_ETQ.val * k, hN = fN * 1.2, hV = fV * 1.2;
  const x0c = cadre[0], x1c = cadre[0] + cadre[2], y0c = cadre[1], y1c = cadre[1] + cadre[3];
  const pris = [];
  /* boite ramenee dans le cadre a l'horizontale ; null si elle sort en hauteur */
  const boite = (x, yc, w, h, ancre) => {
    let a = ancre === "end" ? x - w : ancre === "start" ? x : x - w / 2;
    if (a + w > x1c) a = x1c - w;
    if (a < x0c) a = x0c;
    const b = { x0: a, x1: a + w, y0: yc - h / 2, y1: yc + h / 2 };
    return b.y0 < y0c || b.y1 > y1c ? null : b;
  };
  /* boites contigues admises (tolerance d'arrondi) */
  const e = 0.01 * k;
  const libre = b => b && !pris.some(a => b.x0 < a.x1 - e && b.x1 > a.x0 + e && b.y0 < a.y1 - e && b.y1 > a.y0 + e);
  const res = items.map(it => {
    const w = cidEtqLarg(it.val, fV, true);
    for (const dy of [0, -hV, hV]) {
      const b = boite(it.x, it.y + dy, w, hV, it.ancre);
      if (libre(b)) { pris.push(b); return { bv: b, yv: it.y + dy }; }
    }
    return { bv: null };
  });
  items.forEach((it, i) => {
    const r = res[i];
    if (!it.nom || !r.bv) return;
    const w = cidEtqLarg(it.nom, fN, false);
    for (const yc of [r.yv - (hV + hN) / 2, r.yv + (hV + hN) / 2]) {
      const b = boite(it.x, yc, w, hN, it.ancre);
      if (libre(b)) { pris.push(b); r.bn = b; break; }
    }
  });
  /* texte centre dans sa boite ; ligne de base a 0,35 corps sous le milieu.
     Corps et halo en style en ligne : ils priment sur la feuille. */
  const pose = (b, f) => b ? { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 + 0.35 * f, f } : null;
  return res.map(r => ({ v: pose(r.bv, fV), n: pose(r.bn, fN), halo: 0.26 * fV }));
}
function cidEtqTexte(cls, txt, p, halo) {
  const vis = p ? "" : ' visibility="hidden"';
  const q = p || { x: 0, y: 0, f: 1 };
  return `<text class="${cls}" x="${q.x.toFixed(1)}" y="${q.y.toFixed(1)}" text-anchor="middle" style="font-size:${q.f.toFixed(2)}px;stroke-width:${halo.toFixed(2)}px"${vis}>${cidEsc(txt)}</text>`;
}
/* liste : [{x, y, nom, val, ancre, opacite}] ; opts.cadre (viewBox, defaut carte
   pays), opts.classe (classe CSS du groupe, defaut cid-map-lbl),
   opts.largeur (largeur d'affichage supposee avant la mise en place). */
function cidEtiqCarte(liste, opts) {
  opts = opts || {};
  const cadre = opts.cadre || MAP_VIEWBOX.split(" ").map(Number);
  const k = cadre[2] / (opts.largeur || CID_ETQ.largeurNominale);
  const pos = cidEtqDisposer(liste, cadre, k);
  const cls = opts.classe || "cid-map-lbl";
  return liste.map((it, i) => `<g class="${cls} cid-etq" pointer-events="none" aria-hidden="true" data-x="${it.x}" data-y="${it.y}"${it.ancre ? ` data-ancre="${it.ancre}"` : ""}${it.opacite != null ? ` opacity="${it.opacite}"` : ""}>`
    + (it.nom ? cidEtqTexte("cid-etq-n", it.nom, pos[i].n, pos[i].halo) : "")
    + cidEtqTexte("cid-etq-v v", it.val, pos[i].v, pos[i].halo) + `</g>`).join("");
}
/* Mise en place a la taille reelle d'un SVG portant data-etq. Sans mise en
   page (carte masquee), la disposition du rendu reste. */
function cidEtqAjuster(svg) {
  const vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  if (vb.length !== 4 || !(vb[2] > 0 && vb[3] > 0)) return;
  const r = svg.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return;
  const k = Math.max(vb[2] / r.width, vb[3] / r.height);
  const groupes = Array.from(svg.querySelectorAll("g.cid-etq"));
  if (!groupes.length) return;
  const txt = (g, c) => { const t = g.querySelector("." + c); return t ? t.textContent : ""; };
  const items = groupes.map(g => ({ x: Number(g.getAttribute("data-x")), y: Number(g.getAttribute("data-y")),
    ancre: g.getAttribute("data-ancre") || "middle", nom: txt(g, "cid-etq-n"), val: txt(g, "cid-etq-v") }));
  const pos = cidEtqDisposer(items, vb, k);
  groupes.forEach((g, i) => {
    [["cid-etq-n", pos[i].n], ["cid-etq-v", pos[i].v]].forEach(([c, p]) => {
      const t = g.querySelector("." + c); if (!t) return;
      if (!p) { t.setAttribute("visibility", "hidden"); return; }
      t.removeAttribute("visibility");
      t.setAttribute("x", p.x.toFixed(1)); t.setAttribute("y", p.y.toFixed(1));
      t.style.fontSize = p.f.toFixed(2) + "px"; t.style.strokeWidth = pos[i].halo.toFixed(2) + "px";
    });
  });
}
/* Toutes les cartes d'une racine. Les cartes de la page sont suivies par un
   seul ResizeObserver (redimensionnement, carte rendue visible plus tard),
   remis a zero a chaque rendu pour ne pas garder les cartes retirees. */
let CID_ETQ_OBS = null;
function cidEtqAjusterTout(racine) {
  (racine || document).querySelectorAll("svg[data-etq]").forEach(cidEtqAjuster);
  if (typeof ResizeObserver !== "function") return;
  if (!CID_ETQ_OBS) CID_ETQ_OBS = new ResizeObserver(entrees => entrees.forEach(e => cidEtqAjuster(e.target)));
  CID_ETQ_OBS.disconnect();
  document.querySelectorAll("svg[data-etq]").forEach(svg => CID_ETQ_OBS.observe(svg));
}
const CID_CENTROIDES = {"TIB": [206.1, 194.4], "BRK": [272.1, 287.6], "EOU": [446.3, 302.6], "EES": [510.3, 329.2], "KAN": [103.2, 499.1], "BAR": [194.8, 520.3], "BAT": [295.9, 550.1], "WAD": [456.9, 502.4], "LAC": [67.9, 571.2], "HDL": [154.6, 647.6], "GUE": [302.1, 704.2], "OUA": [434.0, 584.4], "NDJ": [95.3, 666.0], "CBG": [165.2, 723.1], "SAL": [406.4, 753.1], "SIL": [448.7, 673.0], "MKO": [78.2, 836.2], "MKE": [121.2, 776.3], "TAN": [177.1, 809.0], "MAN": [239.0, 862.4], "MCH": [296.9, 828.7], "LOO": [145.2, 860.3], "LOE": [164.1, 887.0]};
/* Echelle de volume en cinq classes de l'accent ; negatif en critique. */
function cidEchelleVolume(valeurs) {
  const vs = Object.values(valeurs).filter(v => v != null && v > 0);
  const max = vs.length ? Math.max(...vs) : 1;
  const rampe = [PAL.accentPale, PAL.serie4, PAL.accentClair, PAL.accentMoyen, PAL.accent];
  return v => v == null ? PAL.nd : v < 0 ? PAL.critique : v === 0 ? PAL.traitLeger :
    rampe[Math.min(4, Math.floor((v / max) * 4.999))];
}

/* Legende de cidEchelleVolume : cinq classes de largeur egale jusqu'au
   maximum, puis zero, negatif et ND quand ils figurent. */
function cidLegendeVolume(valeurs, unite) {
  const v = Object.values(valeurs).filter(x => x != null);
  const pos = v.filter(x => x > 0);
  if (!pos.length) return "";
  const max = Math.max(...pos);
  const rampe = [PAL.accentPale, PAL.serie4, PAL.accentClair, PAL.accentMoyen, PAL.accent];
  const b = k => cidNb(max * k / 5);
  const it = rampe.map((c, k) => `<span><i style="background:${c}"></i>${k === 0 ? "jusqu'à " + b(1) : k === 4 ? "plus de " + b(4) : b(k) + " à " + b(k + 1)}</span>`);
  if (v.some(x => x === 0)) it.push(`<span><i style="background:${PAL.traitLeger}"></i>zéro</span>`);
  if (v.some(x => x < 0)) it.push(`<span><i style="background:${PAL.critique}"></i>valeur négative</span>`);
  if (Object.values(valeurs).some(x => x == null)) it.push(`<span><i style="background:${PAL.nd}"></i>ND</span>`);
  return `<div class="fn-lg">${unite ? `<span>${cidEsc(unite)} :</span>` : ""}${it.join("")}</div>`;
}
/* Source lisible : sans nom de fichier ni mention du depot de travail. */
function cidSourceLisible(txt) {
  const brut = String(txt == null ? "ND" : txt);
  const net = brut
    .replace(/\s*\(?[\w.-]+\.(?:csv|json|xlsx?|CSV|XLSX?)\)?/g, "")
    .replace(/,?\s*d[ée]p[ôo]t Drive(?:\s+[A-Z]{3,})?/g, "")
    .replace(/analyse de gap/g, "analyse des écarts")
    .replace(/\s*\(orgunit [^)]*\)/gi, "")
    .replace(/\s{2,}/g, " ").replace(/\s+([,.])/g, "$1").replace(/^[\s·,;:]+/, "").trim();
  return net ? net.charAt(0).toUpperCase() + net.slice(1) : brut.replace(/\.(?:csv|json|xlsx?)$/i, "");
}

/* ---- chips de selection ---- */
function cidChips(items, cle, actif) {
  return `<div class="cid-chips">` + items.map(it =>
    `<button type="button" class="cid-chip ${it.v === actif ? "on" : ""}" aria-pressed="${it.v === actif}" onclick="window['${cle}']=${cidEsc(JSON.stringify(String(it.v)))};renderMain()">${cidEsc(it.l)}</button>`
  ).join("") + `</div>`;
}

/* ---- export CSV : mention de demonstration en tete, ND pour toute absence ---- */
const CID_CSV_MENTION = "Environnement de démonstration du CID : certaines valeurs sont simulées et n'ont pas de valeur officielle. ND = donnée non disponible.";
function cidExportCSV(nom, entetes, lignes) {
  const esc = c => {
    c = (c == null || c === "" || (typeof c === "number" && !Number.isFinite(c))) ? "ND" : String(c);
    return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
  };
  const contenu = [esc(CID_CSV_MENTION), entetes.map(esc).join(";")]
    .concat(lignes.map(l => l.map(esc).join(";"))).join("\n");
  const blob = new Blob(["\uFEFF" + contenu], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
window.__cidCSV = {};
function cidBoutonCSV(id, nom) {
  return `<button type="button" class="cid-btn-csv" onclick="(function(){const d=window.__cidCSV['${id}'];if(d)cidExportCSV('${nom}',d.entetes,d.lignes);})()">Exporter CSV</button>`;
}

/* ==============================================================
   CATALOGUE TRANSVERSAL DES INDICATEURS
   Chaque entree expose une serie mensuelle par province (identifiant
   carte) ou nationale (null). Construit sur les seuls jeux charges.
============================================================== */
/* Libelle d'indicateur lu dans un export : majuscules de titre ramenees
   en minuscules (sigles conserves), tiret de plage remplace. */
function cidLibIndicateur(l) {
  return String(l == null ? "ND" : l)
    .replace(/(\s)(L'|D')?(\p{Lu})(\p{Ll}{2,})/gu, (m, e, art, a, b) => e + (art ? art.toLowerCase() : "") + a.toLowerCase() + b)
    .replace(/\s*-\s+/g, " à ").replace(/(\d)\s?%/g, "$1\u00a0%").replace(/\s{2,}/g, " ").trim();
}
function cidCatalogue() {
  const cat = [];
  if (DSRP) {
    Object.keys(DSRP.indicateurs).forEach(code => {
      const d = DSRP.indicateurs[code];
      cat.push({
        id: "dsr:" + code, dom: "Santé reproductive · DSR", libelle: cidLibIndicateur(d.libelle), unite: d.unite,
        src: "DHIS2 provincial DSR", natDispo: false,
        serie: id => {
          if (id == null) return null;
          const pv = DSRP.provinces[PROV_CANON[id]];
          return pv ? (pv[code] || null) : null;
        }
      });
    });
  }
  if (DSRN) {
    Object.keys(DSRN.indicateurs).forEach(code => {
      const d = DSRN.indicateurs[code];
      cat.push({
        id: "dsrn:" + code, dom: "Santé reproductive · national", libelle: cidLibIndicateur(DSRP && DSRP.indicateurs[code] ? DSRP.indicateurs[code].libelle : d.libelle) + " · national", unite: d.unite,
        src: "DHIS2 national DSR", natDispo: true,
        serie: id => id == null ? d.serie : null
      });
    });
  }
  if (DPSISQ) {
    [["rma_global", "comp", "Complétude RMA globale"], ["rma_global", "promp", "Promptitude RMA globale"],
     ["rma_cs", "comp", "Complétude RMA centres de santé"], ["rma_hdhp", "comp", "Complétude RMA hôpitaux HD et HP"],
     ["ids", "comp", "Complétude surveillance IDS"]].forEach(([sys, ch, lib]) => {
      cat.push({
        id: "dpsis:" + sys + ":" + ch, dom: "Système d'information · DPSIS", libelle: lib, unite: "%",
        src: "Relevé DPSIS", natDispo: true,
        serie: id => {
          const cible = id == null ? "National" : PROV_CANON[id];
          const out = {};
          Object.keys(DPSISQ.valeurs).forEach(per => {
            const u = DPSISQ.valeurs[per][cible];
            if (u && u[sys] && u[sys][ch] != null) out[per] = u[sys][ch];
          });
          return out;
        }
      });
    });
  }
  if (SURV) {
    SURV.maladies.forEach(m => {
      cat.push({
        id: "surv:" + m.code, dom: "Surveillance des maladies · IDS",
        libelle: m.libelle + (m.incidence === "incidence" ? " · taux d'incidence" : " · taux d'attaque"), unite: "/100 000",
        src: "DHIS2 surveillance intégrée", natDispo: true,
        serie: id => {
          const cible = id == null ? "National" : PROV_CANON[id];
          const out = {};
          Object.keys(SURV.valeurs).forEach(per => {
            const u = SURV.valeurs[per][cible];
            const x = u && u[m.code];
            if (x && (x.att != null || x.inc != null)) out[per] = x.att != null ? x.att : x.inc;
          });
          return out;
        }
      });
    });
  }
  if (DPML) {
    DPML.produits.forEach(pr => {
      cat.push({
        id: "dpml:" + pr.code, dom: "Logistique · DGPML", libelle: "Stock de fin de mois · " + cidLibIndicateur(pr.libelle) + (pr.code === "ess_quinine_inj" ? " (dosage non précisé)" : ""), unite: "unités",
        src: "DHIS2 DGPML", natDispo: true,
        serie: id => {
          const cible = id == null ? "National" : PROV_CANON[id];
          return (DPML.stocks[pr.code] || {})[cible] || null;
        }
      });
    });
  }
  if (PEVP && PEVP.meta && PEVP.meta.antigenes) {
    PEVP.meta.antigenes.forEach(ag => {
      cat.push({
        id: "pev:" + ag, dom: "Vaccination · PEV", libelle: "Couverture mensuelle " + ag, unite: "%",
        src: cidSourceLisible(PEVP.meta.source), natDispo: true,
        serie: id => {
          if (id == null) return (PEVP.national.couv || {})[ag] || null;
          const pv = PEVP.provinces[id];
          const s = pv && pv.couv ? pv.couv[ag] : null;
          return s && Object.keys(s).length ? s : null;
        }
      });
    });
  }
  return cat;
}
function cidCat() { if (!window.__cidCat) window.__cidCat = cidCatalogue(); return window.__cidCat; }

/* ==============================================================
   MOTEUR D'ALERTES
   Chaque regle declare sa source de seuil, sa nature (performance ou
   qualite de la donnee) et le niveau ou la reponse se decide. Une
   alerte ne nait que d'une valeur presente ; son niveau suit le statut
   le plus defavorable des unites concernees. Textes en clair, echappes
   au rendu.
============================================================== */
const CID_SEUIL_CID = "règle du CID, seuil à valider (absent du référentiel des seuils)";
const CID_REGLES = [
  {
    id: "penta3", dom: "Vaccination", lib: "Provinces sous le seuil vert de couverture Penta 3 (cumul RIM)",
    seuil: () => cidSourceSeuil("penta3"), dispo: () => typeof pevDispo === "function" && !!pevDispo(),
    eval: pousse => {
      const cible = cidCible("penta3");
      const sous = pevProvCV("Penta3").map(p => Object.assign({ st: cidStatut("penta3", p.val) }, p))
        .filter(p => CID_NIV_DE_STATUT[p.st]);
      if (!sous.length) return;
      const bas = sous[0];
      pousse(CID_NIV_DE_STATUT[cidPire(sous.map(p => p.st))], sous.length + " province" + (sous.length > 1 ? "s" : "") + " sous " + cidPctTexte(cible, 0) + " de couverture Penta 3",
        (PEV.meta.periode || "Cumul RIM") + ", la plus basse : " + pevNomAffiche(bas.nom) + " à " + cidPctTexte(bas.val, 1) + ".",
        "vacc", "vacc-couv", PEV.meta.mois_max, "performance", "province");
    }
  },
  {
    id: "cholera", dom: "Choléra", lib: "Létalité cumulée de l'épisode de choléra",
    seuil: () => cidSourceSeuil("cholLet"), dispo: () => !!(CHOL_P && CHOL_P.global),
    eval: pousse => {
      const g = CHOL_P.global, let_ = cholLetalite(g.deces, g.cas), st = cidStatut("cholLet", let_);
      if (!CID_NIV_DE_STATUT[st]) return;
      const provs = (g.provinces || []).map(p => cidNomProvince(p.nom)).join(" et ");
      pousse(CID_NIV_DE_STATUT[st], "Létalité du choléra à " + cidPctTexte(let_, 1) + ", seuil vert " + cidPctTexte(cidCible("cholLet"), 0),
        cidNb(g.cas) + " cas et " + cidNb(g.deces) + " décès cumulés" + (CHOL_P.meta ? " du " + cidDate(CHOL_P.meta.debut) + " au " + cidDate(CHOL_P.meta.fin) : "") + (provs ? ", " + provs : "") + ".",
        "cousp", "cousp-sitrep", (CHOL_P.meta && CHOL_P.meta.fin) || null, "performance", "cabinet");
    }
  },
  {
    id: "cpn1", dom: "Santé maternelle", lib: "Couverture CPN 1 nationale sous le seuil vert",
    seuil: () => cidSourceSeuil("cpn1"), dispo: () => cidCible("cpn1") != null && !!(DSRN && DSRN.indicateurs.cpn1),
    eval: pousse => {
      const d = cidDerniere(DSRN.indicateurs.cpn1.serie, DSRN.meta.mois_max), st = cidStatut("cpn1", d.v);
      if (!CID_NIV_DE_STATUT[st]) return;
      pousse(CID_NIV_DE_STATUT[st], "Couverture CPN 1 à " + cidPctTexte(d.v, 1),
        "Relevé national de " + cidMois(d.p) + ", seuil vert " + cidPctTexte(cidCible("cpn1"), 0) + ".", "dsr", "dsr-apercu", d.p, "performance", "direction");
    }
  },
  {
    id: "dsr-repli", dom: "Santé maternelle", lib: "Trois indicateurs DSR en % ou plus reculent de 15 points ou plus en un mois",
    seuil: () => CID_SEUIL_CID, dispo: () => !!DSRN,
    eval: pousse => {
      let chutes = 0, exemple = null;
      Object.keys(DSRN.indicateurs).forEach(k => {
        const ind = DSRN.indicateurs[k];
        if (ind.unite !== "%") return;
        const d = cidDerniere(ind.serie, DSRN.meta.mois_max);
        const prec = d.p ? ind.serie[cidPrec(d.p)] : null;
        if (d.v != null && prec != null && prec - d.v >= 15) { chutes++; if (!exemple) exemple = ind.libelle; }
      });
      if (chutes >= 3)
        pousse("orange", chutes + " indicateurs DSR en repli de 15 points ou plus sur un mois",
          "Dont " + exemple + ". Un repli simultané signale un défaut de rapportage possible, à vérifier avec la DSR.", "dsr", "dsr-apercu", DSRN.meta.mois_max, "qualite", "direction");
    }
  },
  {
    id: "mort-mat", dom: "Santé maternelle", lib: "Provinces au-dessus de la cible de mortalité maternelle hospitalière",
    seuil: () => cidSourceSeuil("mortMat"), dispo: () => !!DSRP,
    eval: pousse => {
      const cible = cidCible("mortMat"), hauts = [];
      Object.keys(PROV_CANON).forEach(id => {
        const d = cidDerniere((DSRP.provinces[PROV_CANON[id]] || {}).mort_mat_hosp, DSRP.meta.mois_max);
        const st = cidStatut("mortMat", d.v);
        if (CID_NIV_DE_STATUT[st]) hauts.push({ id, v: d.v, p: d.p, st });
      });
      if (!hauts.length) return;
      hauts.sort((a, b) => b.v - a.v);
      const perMax = hauts.map(h => h.p).sort().pop();
      pousse(CID_NIV_DE_STATUT[cidPire(hauts.map(h => h.st))],
        hauts.length + " province" + (hauts.length > 1 ? "s" : "") + " au-dessus de " + cidNb(cible) + " décès maternels pour 100 000 en milieu hospitalier",
        "Maximum " + cidNb(hauts[0].v) + " (" + cidProvNom(hauts[0].id) + ", " + cidMois(hauts[0].p) + ").",
        "dsr", "dsr-mat", perMax, "performance", "province");
    }
  },
  {
    id: "comp-nat", dom: "Rapportage", lib: "Complétude RMA nationale sous le seuil vert",
    seuil: () => cidSourceSeuil("compRMA"), dispo: () => !!DPSISQ,
    eval: pousse => {
      const derP = DPSISQ.meta.derniere_periode_couverte;
      const u = ((DPSISQ.valeurs[derP] || {})["National"] || {}).rma_global, v = u ? u.comp : null, st = cidStatut("compRMA", v);
      if (CID_NIV_DE_STATUT[st])
        pousse(CID_NIV_DE_STATUT[st], "Complétude RMA nationale à " + cidPctTexte(v, 1), "Relevé de " + cidMois(derP) + ", seuil vert " + cidPctTexte(cidCible("compRMA"), 0) + ".", "dpsis", "dpsis-comp", derP, "qualite", "direction");
    }
  },
  {
    id: "promp-nat", dom: "Rapportage", lib: "Promptitude RMA nationale sous la cible",
    seuil: () => cidSourceSeuil("prompRMA"), dispo: () => !!DPSISQ,
    eval: pousse => {
      const derP = DPSISQ.meta.derniere_periode_couverte;
      const u = ((DPSISQ.valeurs[derP] || {})["National"] || {}).rma_global, v = u ? u.promp : null, st = cidStatut("prompRMA", v);
      if (CID_NIV_DE_STATUT[st])
        pousse(CID_NIV_DE_STATUT[st], "Promptitude RMA nationale à " + cidPctTexte(v, 1), "Relevé de " + cidMois(derP) + ", cible " + cidPctTexte(cidCible("prompRMA"), 0) + ".", "dpsis", "dpsis-comp", derP, "qualite", "direction");
    }
  },
  {
    id: "comp-prov", dom: "Rapportage", lib: "Provinces sous le seuil vert de complétude RMA",
    seuil: () => cidSourceSeuil("compRMA"), dispo: () => !!DPSISQ,
    eval: pousse => {
      const derP = DPSISQ.meta.derniere_periode_couverte;
      const faibles = Object.keys(PROV_CANON).map(id => {
        const u = ((DPSISQ.valeurs[derP] || {})[PROV_CANON[id]] || {}).rma_global;
        return { id, v: u ? u.comp : null, st: cidStatut("compRMA", u ? u.comp : null) };
      }).filter(x => CID_NIV_DE_STATUT[x.st]).sort((a, b) => a.v - b.v);
      if (faibles.length)
        pousse(CID_NIV_DE_STATUT[cidPire(faibles.map(x => x.st))], faibles.length + " province" + (faibles.length > 1 ? "s" : "") + " sous " + cidPctTexte(cidCible("compRMA"), 0) + " de complétude RMA",
          faibles.slice(0, 4).map(x => cidProvNom(x.id) + " " + cidPctTexte(x.v, 1)).join(", ") + (faibles.length > 4 ? ", et " + (faibles.length - 4) + " autres" : "") + " · " + cidMois(derP) + ".",
          "dpsis", "dpsis-comp", derP, "qualite", "province");
    }
  },
  {
    id: "surv-letalite", dom: "Surveillance", lib: "Décès notifié pour le tétanos néonatal, la diphtérie, la méningite ou la rougeole (létalité nationale supérieure à 0)",
    seuil: () => CID_SEUIL_CID, dispo: () => !!SURV,
    eval: pousse => {
      const derS = cidSurvPeriode();
      ["tnn", "diphterie", "meningite", "rougeole"].forEach(code => {
        const m = SURV.maladies.find(x => x.code === code);
        if (!m) return;
        const nat = ((SURV.valeurs[derS] || {})["National"] || {})[code];
        if (nat && nat.let != null && nat.let > 0)
          pousse("orange", "Létalité " + m.libelle.toLowerCase() + " à " + cidPctTexte(nat.let, 1), "Relevé national de " + cidMois(derS) + ".", "vacc", "vacc-surv", derS, "performance", "direction");
      });
    }
  },
  {
    id: "rupture-eteinte", dom: "Logistique", lib: "Indicateur de rupture par FOSA sans relevé sur la période des stocks",
    seuil: () => "règle de continuité de la donnée", dispo: () => !!DPML,
    eval: pousse => {
      const m = DPML.meta;
      if (m.ruptures_mois_max && m.ruptures_mois_max < m.stocks_mois_max)
        pousse("jaune", "Indicateur de rupture par FOSA sans relevé depuis " + cidMois(m.ruptures_mois_max),
          "Les stocks sont relevés jusqu'en " + cidMois(m.stocks_mois_max) + ". La saisie DHIS2 est à réactiver avec la DGPML.", "dpml", "dpml-rupt", m.ruptures_mois_max, "qualite", "direction");
    }
  },
  {
    id: "stock-negatif", dom: "Logistique", lib: "Stocks de fin de mois négatifs transmis",
    seuil: () => "règle de cohérence : un stock ne peut être négatif", dispo: () => !!DPML,
    eval: pousse => {
      const neg = (DPML.anomalies || []).filter(a => String(a.type).indexOf("negati") >= 0);
      if (neg.length)
        pousse("jaune", neg.length + " stock" + (neg.length > 1 ? "s" : "") + " de fin de mois négatif" + (neg.length > 1 ? "s" : ""),
          "Relevés de " + cidMois(DPML.meta.stocks_mois_min) + " à " + cidMois(DPML.meta.stocks_mois_max) + ", affichés tels que transmis, correction attendue à la source.", "dpsis", "dpsis-qual", DPML.meta.stocks_mois_max, "qualite", "direction");
    }
  },
  {
    id: "amox", dom: "Logistique", lib: "Stock national d'amoxicilline adulte en repli de 20 % ou plus sur un mois",
    seuil: () => CID_SEUIL_CID, dispo: () => !!(DPML && DPML.stocks.trac_amox_ad),
    eval: pousse => {
      const amox = DPML.stocks.trac_amox_ad["National"];
      const d = cidDerniere(amox, DPML.meta.stocks_mois_max);
      const prec = d.p ? amox[cidPrec(d.p)] : null;
      if (d.v != null && prec != null && prec > 0 && (prec - d.v) / prec >= 0.2)
        pousse("orange", "Stock national d'amoxicilline adulte en repli de " + cidPctTexte((prec - d.v) / prec * 100, 0) + " sur un mois",
          cidNb(d.v) + " unités en " + cidMois(d.p) + " contre " + cidNb(prec) + " le mois précédent.", "dpml", "dpml-dispo", d.p, "performance", "direction");
    }
  }
];
function cidAlertes() {
  const A = [];
  CID_REGLES.forEach(r => {
    if (!r.dispo()) return;
    r.eval((niv, txt, det, prog, sub, periode, nature, reponse) =>
      A.push({ regle: r.id, niv, dom: r.dom, txt, det, prog, sub, periode, nature, reponse }));
  });
  const poids = { rouge: 0, orange: 1, jaune: 2 };
  A.sort((a, b) => poids[a.niv] - poids[b.niv]);
  return A;
}

/* ==============================================================
   ANALYSE DU REGISTRE D'ALERTES : nature, niveau de reponse, age
============================================================== */
/* Age de la donnee qui fonde l'alerte, en mois pleins a la date du jour. */
function cidAlAge(a) {
  if (!a.periode) return null;
  const p = String(a.periode).slice(0, 7).split("-");
  if (p.length < 2) return null;
  const n = new Date();
  return (n.getFullYear() - Number(p[0])) * 12 + (n.getMonth() + 1 - Number(p[1]));
}
function cidAlAnalyse() {
  const A = cidAlertes().map(a => Object.assign({}, a, { age: cidAlAge(a) }));
  const par = (cle) => {
    const o = {};
    A.forEach(a => { const k = a[cle] == null ? "sans période" : a[cle]; (o[k] = o[k] || []).push(a); });
    return o;
  };
  return { A, parDom: par("dom"), parNat: par("nature"), parRep: par("reponse"), parNiv: par("niv") };
}

/* ==============================================================
   DISPERSION INTER-PROVINCIALE
============================================================== */
function cidStat(v) {
  const x = v.filter(k => k != null && isFinite(k)).sort((a, b) => a - b);
  if (!x.length) return null;
  const n = x.length;
  const q = (p) => { const i = (n - 1) * p, b = Math.floor(i), r = i - b;
    return b + 1 < n ? x[b] + r * (x[b + 1] - x[b]) : x[b]; };
  const moy = x.reduce((a, k) => a + k, 0) / n;
  const sd = n > 1 ? Math.sqrt(x.reduce((a, k) => a + (k - moy) * (k - moy), 0) / (n - 1)) : 0;
  const q1 = q(0.25), q3 = q(0.75), ei = q3 - q1;
  return { n, min: x[0], max: x[n - 1], med: q(0.5), q1, q3, ei, moy, sd,
    cv: moy ? sd / moy * 100 : null,
    borneBasse: q1 - 1.5 * ei, borneHaute: q3 + 1.5 * ei };
}
/* Coupe sur les 23 provinces a la derniere periode ou au moins la moitie
   d'entre elles est renseignee. */
function cidCoupeProv(ind, annee) {
  const series = {}, periodes = new Set();
  PROVINCES.forEach(p => {
    const s = ind.serie(p.id) || {};
    series[p.id] = s;
    Object.keys(s).forEach(k => { if (!annee || k.slice(0, 4) === String(annee)) periodes.add(k); });
  });
  const tri = Array.from(periodes).sort();
  if (!tri.length) return null;
  const moitie = Math.ceil(PROVINCES.length / 2);
  const nRens = p => PROVINCES.filter(x => series[x.id][p] != null).length;
  let retenue = null;
  for (let i = tri.length - 1; i >= 0; i--) { if (nRens(tri[i]) >= moitie) { retenue = tri[i]; break; } }
  if (!retenue) retenue = tri[tri.length - 1];
  const vals = PROVINCES.map(p => ({ id: p.id, nom: cidProvNom(p.id), v: series[p.id][retenue] }))
    .filter(x => x.v != null).sort((a, b) => b.v - a.v);
  const st = cidStat(vals.map(x => x.v));
  const debut = tri.find(p => nRens(p) >= moitie);
  const stDebut = debut && debut !== retenue ? cidStat(PROVINCES.map(p => series[p.id][debut])) : null;
  return { periode: retenue, debut, vals, st, stDebut, manquantes: PROVINCES.length - vals.length };
}

/* ---- pastille de niveau d'alerte ---- */
function cidPastille(niv) { return `<span class="cid-dot ${niv}" aria-hidden="true"></span>`; }
