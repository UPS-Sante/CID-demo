"use strict";
/* Rendu de la zone principale : rail de section, bandeau de vue, fil
   d'Ariane, dialogues Seuils et Export PDF. */

/* Onglets internes d'une section, tires des familles (champ g) des
   sous-sections. Une section sans famille n'affiche rien. */
function cidRail(progId, subId) {
  const p = (typeof PROGRAMS !== "undefined" ? PROGRAMS : []).filter(x => x.id === progId)[0];
  if (!p || !p.sub) return "";
  const cur = p.sub.filter(s => s.id === subId)[0];
  if (!cur || !cur.g) return "";
  const fams = [];
  p.sub.forEach(s => { if (s.g && fams.indexOf(s.g) < 0) fams.push(s.g); });
  if (fams.length < 2) return "";
  const pages = p.sub.filter(s => s.g === cur.g);
  /* une seule rangee : les familles, et a la place de la famille courante
     ses pages (quand elle en compte plusieurs) */
  const bouton = (cls, on, courant, action, lib) => '<button type="button" class="' + cls + (on ? " on" : "") + '"'
    + (on ? ' aria-current="' + courant + '"' : "") + ' onclick="' + action + '">' + lib + '</button>';
  return '<nav class="cid-rail" aria-label="Navigation de section"><div class="cid-rail-f">' + fams.map(function (f) {
      if (f === cur.g && pages.length > 1)
        return '<span class="cid-rail-g" role="group" aria-label="' + cidEsc(f) + '"><span class="cid-rail-gl">' + f + '</span>'
          + pages.map(s => bouton("cid-rail-fb cid-rail-pb", s.id === subId, "page", "selectSub(\'" + progId + "\',\'" + s.id + "\')", s.label)).join("")
          + '</span>';
      const prem = p.sub.filter(s => s.g === f)[0];
      return bouton("cid-rail-fb", f === cur.g, "page", "selectSub(\'" + progId + "\',\'" + prem.id + "\')", f);
    }).join("") + '</div></nav>';
}

/* Elements cliquables poses par les vues sur des div, span ou path : ils
   recoivent le focus clavier et un role de bouton. Entree et Espace les
   activent (ecouteur pose dans 99-init.js). Les vues devraient employer
   button ; ce passage couvre celles qui ne le font pas encore. */
const CID_NATIFS = "a, button, input, select, textarea, label, summary, option";
/* lignes et cellules de tableau, elements de liste : focus sans role, pour
   ne pas effacer la structure du tableau ou de la liste */
const CID_STRUCTURELS = "tr, td, th, li";
function rendreCliquablesAccessibles(racine) {
  racine.querySelectorAll("[onclick]").forEach(el => {
    if (el.matches(CID_NATIFS)) return;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    if (!el.hasAttribute("role") && !el.matches(CID_STRUCTURELS)) el.setAttribute("role", "button");
  });
}

/* Un graphique SVG dessine dans un viewBox ne s'agrandit pas au-dela de
   1,25 fois sa largeur de dessin : au-dela, cartes et histogrammes
   deviennent demesures. Les SVG qui fixent eux-memes leur taille, et les
   cartes dont la taille est reglee par l'utilisateur, sont laisses tels. */
function bornerGraphiques(racine) {
  racine.querySelectorAll("svg[viewBox]").forEach(svg => {
    if (svg.hasAttribute("width") || svg.closest(".map-svg-wrap") || svg.matches(".cid-fig-carte, [data-etq]")) return;
    const vb = svg.getAttribute("viewBox").trim().split(/[\s,]+/).map(Number);
    if (vb.length === 4 && vb[2] > 60) svg.style.maxWidth = Math.round(vb[2] * 1.25) + "px";
  });
}

function renderMainNoyau() {
  const view = VIEWS[state.sub] || (() => placeholderView(state.sub));
  const v = view(state);
  /* le rail se glisse en tete du contenu, sauf dans les vues qui portent
     deja leur propre fil (fn-fil) */
  const rail = cidRail(state.program, state.sub);
  if (rail && v.html.indexOf("fn-fil") < 0) {
    const marque = '<div class="content">';
    const i = v.html.indexOf(marque);
    if (i >= 0) v.html = v.html.slice(0, i + marque.length) + rail + v.html.slice(i + marque.length);
  }
  /* fil d'Ariane : libelles du menu (section, page), puis le detail
     propre a la vue au-dela du deuxieme niveau */
  const prog = PROGRAMS.find(x => x.id === state.program);
  const page = prog && prog.sub ? prog.sub.find(s => s.id === state.sub) : null;
  if (prog && page) v.crumbs = (prog.sub.length > 1 || prog.label !== page.label ? [prog.label, page.label] : [prog.label]).concat((v.crumbs || []).slice(2));
  if (state.provinceFilter) {
    const p = PROVINCES.find(x => x.id === state.provinceFilter);
    const dernier = v.crumbs.length - 1;
    if (p && dernier >= 0 && !v.crumbs[dernier].includes(p.name)) v.crumbs[dernier] += " · " + p.name;
  }
  const main = document.getElementById("main");
  main.innerHTML = `<div data-vue="${state.sub}">${renderTopbar(v)}${renderProvinceBanner()}${v.html}</div>`;
  /* largeur des barres posee directement, sans animation */
  main.querySelectorAll(".bar-fill[data-w], .pda-prov-bar-fill[data-w]").forEach(b => { b.style.width = b.dataset.w + "%"; });
  rendreCliquablesAccessibles(main);
  bornerGraphiques(main);
  cidEtqAjusterTout(main);
  setupMapInteractions();
  setupScrollableTabs();
}

function renderProvinceBanner() {
  if (!state.provinceFilter) return '';
  const p = PROVINCES.find(x => x.id === state.provinceFilter);
  if (!p) return '';
  const isPda = PDA_PROVINCES.includes(p.id);
  return `
    <div class="prov-banner ${isPda ? 'pda' : ''}">
      <div class="prov-banner-text">
        <div class="prov-banner-tag">${isPda ? t("prov_banner_pda") : t("prov_banner_default")}</div>
        <div class="prov-banner-name">${p.name}${isPda ? " · " + t("prov_banner_pda_suffix") : ""}</div>
      </div>
      <button type="button" class="prov-banner-clear" onclick="setProvinceFilter(null)">${t("prov_banner_clear")}</button>
    </div>
  `;
}

function renderTopbar(v) {
  const mural = document.body.classList.contains("mural");
  return `
    <div class="topbar">
      <nav class="breadcrumb" aria-label="Fil d'Ariane">
        ${v.crumbs.map((c, i) => {
          const isLast = i === v.crumbs.length - 1;
          return `<span class="${isLast ? 'crumb-current' : ''}"${isLast ? ' aria-current="page"' : ''}>${c}</span>${!isLast ? '<span class="sep" aria-hidden="true">›</span>' : ''}`;
        }).join("")}
      </nav>
      <div class="tb-actions">
        <button type="button" class="tb-btn${mural ? " tb-btn-principal" : ""}" id="btn-mural" aria-pressed="${mural}" onclick="basculerMural()" title="Agrandir la typographie et renforcer les contrastes pour une projection en salle">Mural</button>
        <button type="button" class="tb-btn" onclick="ouvrirSeuils()" title="Définir les seuils vert, jaune, orange et rouge">Seuils</button>
        <button type="button" class="tb-btn" onclick="ouvrirExportPDF()" title="Exporter tout ou partie du tableau de bord en PDF">PDF</button>
      </div>
    </div>
  `;
}

/* Dialogue modal commun : role, titre, fermeture par Echap ou clic hors
   panneau, focus place dans le panneau et rendu a l'element d'origine. */
function ouvrirDialogue(boite, idTitre, fermer) {
  const origine = document.activeElement;
  const panneau = boite.querySelector(".seuils-panel");
  panneau.setAttribute("role", "dialog");
  panneau.setAttribute("aria-modal", "true");
  panneau.setAttribute("aria-labelledby", idTitre);
  boite.addEventListener("click", e => { if (e.target === boite) fermer(); });
  boite.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); fermer(); } });
  boite._origine = origine;
  document.body.appendChild(boite);
  const premier = panneau.querySelector("input, select, button");
  if (premier) premier.focus();
}
function fermerDialogue(sel) {
  const o = document.querySelector(sel);
  if (!o) return;
  const origine = o._origine;
  o.remove();
  if (origine && document.contains(origine) && origine.focus) origine.focus();
}

function ouvrirSeuils() {
  if (document.querySelector(".seuils-overlay")) return;
  const n = SEUILS.normal, iv = SEUILS.inverse;
  const metriques = Object.keys(SEUILS.par_metrique).sort();
  const champ = (m, ch, v, nom) =>
    `<input data-champ="${ch}" type="number" step="any" value="${cidEsc(v)}" aria-label="${cidEsc(nom + " · " + m)}">`;
  const lignes = metriques.map(m => {
    const s = SEUILS.par_metrique[m];
    const libelle = (DR.metriques[m]) ? DR.metriques[m] : "";
    return `<tr class="seuils-ligne" data-metric="${cidEsc(m)}">
      <td title="${cidEsc(libelle)}"><code>${cidEsc(m)}</code></td>
      <td><select data-champ="sens" aria-label="${cidEsc("Sens · " + m)}">
        <option value="croissant" ${s.sens !== "decroissant" ? "selected" : ""}>croissant</option>
        <option value="decroissant" ${s.sens === "decroissant" ? "selected" : ""}>décroissant</option>
      </select></td>
      <td>${champ(m, "vert", s.vert, "Vert")}</td>
      <td>${champ(m, "jaune", s.jaune, "Jaune")}</td>
      <td>${champ(m, "orange", s.orange, "Orange")}</td>
    </tr>`;
  }).join("");
  const boite = document.createElement("div");
  boite.className = "seuils-overlay";
  boite.innerHTML = `
    <div class="seuils-panel">
      <h2 class="seuils-titre" id="seuils-titre">Seuils vert, jaune, orange et rouge</h2>
      <div class="seuils-note">Les seuils par indicateur ci-dessous sont des valeurs suggérées, modifiables librement.
      Croissant : vert au-dessus du seuil vert. Décroissant (ruptures, abandons, décès) : vert en dessous.
      Le rouge s'applique au-delà du dernier seuil. Un indicateur absent de la liste suit le réglage général.
      Un champ vide ou non numérique garde la valeur précédente.</div>
      <div class="seuils-sous">Seuils par indicateur (valeurs absolues)</div>
      <div class="seuils-defile">
        <table class="seuils-table">
          <tr><th scope="col">Indicateur</th><th scope="col">Sens</th><th scope="col">Vert</th><th scope="col">Jaune</th><th scope="col">Orange</th></tr>
          ${lignes}
        </table>
      </div>
      <div class="seuils-sous soc-espace-haut">Réglage général (proportion de la cible, pour les indicateurs hors liste)</div>
      <div class="seuils-grille">
        <div class="seuils-col"><div class="seuils-sous">Croissants</div>
          <label>Vert si ≥ cible ×<input id="sn-v" type="number" step="0.05" value="${n.vert}"></label>
          <label>Jaune si ≥ cible ×<input id="sn-j" type="number" step="0.05" value="${n.jaune}"></label>
          <label>Orange si ≥ cible ×<input id="sn-o" type="number" step="0.05" value="${n.orange}"></label>
        </div>
        <div class="seuils-col"><div class="seuils-sous">Décroissants</div>
          <label>Vert si ≤ cible ×<input id="si-v" type="number" step="0.05" value="${iv.vert}"></label>
          <label>Jaune si ≤ cible ×<input id="si-j" type="number" step="0.05" value="${iv.jaune}"></label>
          <label>Orange si ≤ cible ×<input id="si-o" type="number" step="0.05" value="${iv.orange}"></label>
        </div>
      </div>
      <div class="seuils-actions">
        <button type="button" class="tb-btn" onclick="reinitialiserSeuils()">Revenir aux seuils institutionnels</button>
        <button type="button" class="tb-btn" onclick="fermerSeuils()">Fermer</button>
        <button type="button" class="tb-btn tb-btn-principal" onclick="appliquerSeuils()">Appliquer</button>
      </div>
      <div class="seuils-note">Les seuils modifiés ici ne valent que pour ce navigateur. Les seuils institutionnels se changent dans le fichier de configuration du site, sans modification du code.</div>
    </div>`;
  ouvrirDialogue(boite, "seuils-titre", fermerSeuils);
}
function fermerSeuils() { fermerDialogue(".seuils-overlay:not(.export-overlay)"); }
/* Lecture d'un champ numerique : valeur precedente si vide ou invalide */
function lireSeuil(el, avant) {
  const v = parseFloat(el && el.value);
  return Number.isFinite(v) ? v : avant;
}
function appliquerSeuils() {
  const g = (id, avant) => lireSeuil(document.getElementById(id), avant);
  const n = SEUILS.normal, iv = SEUILS.inverse;
  SEUILS.normal  = { vert: g("sn-v", n.vert), jaune: g("sn-j", n.jaune), orange: g("sn-o", n.orange) };
  SEUILS.inverse = { vert: g("si-v", iv.vert), jaune: g("si-j", iv.jaune), orange: g("si-o", iv.orange) };
  document.querySelectorAll(".seuils-ligne").forEach(tr => {
    const m = tr.dataset.metric;
    const avant = SEUILS.par_metrique[m] || {};
    const c = ch => tr.querySelector(`[data-champ="${ch}"]`);
    SEUILS.par_metrique[m] = {
      vert: lireSeuil(c("vert"), avant.vert),
      jaune: lireSeuil(c("jaune"), avant.jaune),
      orange: lireSeuil(c("orange"), avant.orange),
      sens: c("sens").value,
    };
  });
  sauverSeuilsLocaux(); fermerSeuils(); renderMain();
}
function reinitialiserSeuils() {
  if (SEUILS_DEPOT) SEUILS = JSON.parse(JSON.stringify(SEUILS_DEPOT));
  else {
    SEUILS.normal  = { vert: 1.0, jaune: 0.85, orange: 0.65 };
    SEUILS.inverse = { vert: 1.0, jaune: 1.25, orange: 1.5 };
  }
  try { localStorage.removeItem("cid_seuils"); }
  catch (e) { console.warn("Seuils locaux non effaces :", e); }
  fermerSeuils(); renderMain();
}

function ouvrirExportPDF() {
  if (document.querySelector(".export-overlay")) return;
  const groupes = PROGRAMS.filter(p => !p.masque).map(p => `
    <fieldset class="export-groupe">
      <legend class="export-prog"><label><input type="checkbox" class="export-case-prog" data-prog="${p.id}" onchange="cocherProgramme(this)"> <strong>${p.label}</strong></label></legend>
      <div class="export-sousliste">
        ${p.sub.map(s => `<label><input type="checkbox" class="export-case" data-vue="${s.id}" data-prog="${p.id}" ${s.id === state.sub ? "checked" : ""}> ${s.label}</label>`).join("")}
      </div>
    </fieldset>`).join("");
  const boite = document.createElement("div");
  boite.className = "seuils-overlay export-overlay";
  boite.innerHTML = `
    <div class="seuils-panel">
      <h2 class="seuils-titre" id="export-titre">Exporter en PDF</h2>
      <div class="seuils-note">Choisissez les sections à inclure : la vue courante seule, une sélection, ou le tableau de bord entier.
      Chaque section commence sur une nouvelle page, datée de la période courante (${periodLabel()}).
      L'aperçu ministériel s'exporte avec ses trois volets.</div>
      <div class="export-liste">${groupes}</div>
      <fieldset class="export-orientation">
        <legend class="seuils-sous soc-espace-haut">Orientation</legend>
        <label><input type="radio" name="orientation-pdf" value="paysage" checked> Paysage (cartes et graphiques côte à côte)</label>
        <label><input type="radio" name="orientation-pdf" value="portrait"> Portrait</label>
      </fieldset>
      <div class="seuils-actions">
        <button type="button" class="tb-btn" onclick="toutSelectionnerExport(true)">Tout le tableau de bord</button>
        <button type="button" class="tb-btn" onclick="toutSelectionnerExport(false)">Aucune</button>
        <button type="button" class="tb-btn" onclick="fermerExport()">Fermer</button>
        <button type="button" class="tb-btn tb-btn-principal" onclick="genererPDF()">Générer le PDF</button>
      </div>
    </div>`;
  ouvrirDialogue(boite, "export-titre", fermerExport);
}
function fermerExport() { fermerDialogue(".export-overlay"); }
function toutSelectionnerExport(etat) {
  document.querySelectorAll(".export-case, .export-case-prog").forEach(c => { c.checked = etat; });
}
function cocherProgramme(caseProg) {
  document.querySelectorAll(`.export-case[data-prog="${caseProg.dataset.prog}"]`).forEach(c => { c.checked = caseProg.checked; });
}
let _impressionEnCours = false;
function genererPDF() {
  if (_impressionEnCours) return;
  const vues = [...document.querySelectorAll(".export-case:checked")].map(c => c.dataset.vue);
  if (!vues.length) return;
  const paysage = (document.querySelector('input[name="orientation-pdf"]:checked') || {}).value !== "portrait";
  fermerExport();
  _impressionEnCours = true;
  let orientation = document.getElementById("orientation-impression");
  if (!orientation) { orientation = document.createElement("style"); orientation.id = "orientation-impression"; document.head.appendChild(orientation); }
  orientation.textContent = `@page { size: A4 ${paysage ? "landscape" : "portrait"}; margin: 10mm; }`;
  document.body.classList.toggle("impression-paysage", paysage);
  const memoire = { sub: state.sub, minSection: state.minSection, scope: state.scope, pdaDomain: state.pdaDomain };
  let zone = document.getElementById("zone-impression");
  if (!zone) { zone = document.createElement("div"); zone.id = "zone-impression"; document.body.appendChild(zone); }
  const entete = `<div class="entete-imprimee"><span>Centre d'Intelligence des Données · MSPP · République du Tchad · démonstration, valeurs en partie simulées</span><span>${periodLabel()}</span></div>`;
  const sections = [];
  const rendreVue = (id) => {
    try { return VIEWS[id]().html; }
    catch (e) {
      console.error("Section non exportee :", id, e);
      return `<div class="soc-erreur">Section « ${id} » indisponible à l'export.</div>`;
    }
  };
  vues.forEach(id => {
    if (!VIEWS[id]) return;
    if (id === "min-overview") {
      ["A", "B", "C"].forEach(s => { state.minSection = s; sections.push(rendreVue(id)); });
    } else {
      state.sub = id;
      if (id === "vacc-pda") { state.scope = "pda"; state.pdaDomain = state.pdaDomain || "overview"; }
      sections.push(rendreVue(id));
    }
  });
  state.sub = memoire.sub; state.minSection = memoire.minSection;
  state.scope = memoire.scope; state.pdaDomain = memoire.pdaDomain;
  zone.innerHTML = sections.map(html => `<section class="page-imprimee">${entete}${html}</section>`).join("");
  _impressionEnCours = false;
  ouvrirAtelier(paysage);
}
