"use strict";
/* Barre laterale, bandeau de pilotage et cycle de rendu de la zone principale. */

function renderSidebar() {
  let grpCourant = null;
  const html = PROGRAMS.filter(p => !p.masque).map(p => {
    const enTete = (p.groupe && p.groupe !== grpCourant)
      ? `<div class="sb-bloc">${(grpCourant = p.groupe)}</div>` : "";
    /* une famille de sous-sections s'annonce une fois, a son premier element */
    let fam = null;
    const sous = p.sub.map(s => {
      const tete = (s.g && s.g !== fam) ? `<div class="subprog-grp">${(fam = s.g)}</div>` : "";
      return tete + `
          <button type="button" class="subprog" data-sub="${s.id}" onclick="selectSub('${p.id}','${s.id}')">
            <span class="sp-label">${s.label}</span>
            ${s.pda ? '<span class="sp-pda-badge">PDA</span>' : ''}
          </button>`;
    }).join("");
    return enTete + `
    <div class="prog ${p.priority ? 'priority' : ''}" data-prog="${p.id}">
      <button type="button" class="prog-head" aria-expanded="false" aria-controls="sp-${p.id}" onclick="toggleProgram('${p.id}')">
        <span class="prog-icon" aria-hidden="true">${p.icon}</span>
        <span class="prog-label">${p.label}</span>
        <span class="prog-count">${p.sub.length}</span>
        <span class="prog-chev" aria-hidden="true"></span>
      </button>
      <div class="subprog-list" id="sp-${p.id}">${sous}
      </div>
    </div>
  `;
  }).join("");
  document.getElementById("prog-list").innerHTML = html;
}

/* Etat ouvert et actif des programmes et des pages dans la barre laterale */
function majEtatBarre(progOuvert, progActif, subActif) {
  document.querySelectorAll(".prog").forEach(el => {
    const ouvert = el.dataset.prog === progOuvert;
    el.classList.toggle("open", ouvert);
    if (progActif !== undefined) el.classList.toggle("active", el.dataset.prog === progActif);
    const tete = el.querySelector(".prog-head");
    if (tete) tete.setAttribute("aria-expanded", ouvert ? "true" : "false");
  });
  if (subActif !== undefined) document.querySelectorAll(".subprog").forEach(el => {
    const actif = el.dataset.sub === subActif;
    el.classList.toggle("active", actif);
    if (actif) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
  });
}

function toggleProgram(progId) {
  const el = document.querySelector(`.prog[data-prog="${progId}"]`);
  majEtatBarre(el && el.classList.contains("open") ? null : progId);
  /* un programme a page unique s'ouvre directement sur sa vue */
  const p = PROGRAMS.find(x => x.id === progId);
  if (p && p.sub && p.sub.length === 1) selectSub(progId, p.sub[0].id);
}

/* Filtre de la barre laterale sur le libelle des pages (champ search-input).
   Le texte saisi n'est jamais reinjecte dans la page. */
function filtrerMenu(q) {
  const cle = drSimplifier(q);
  document.querySelectorAll(".prog").forEach(el => {
    let visibles = 0;
    el.querySelectorAll(".subprog").forEach(sp => {
      const ok = !cle || drSimplifier(sp.textContent).includes(cle);
      sp.hidden = !ok;
      if (ok) visibles++;
    });
    el.querySelectorAll(".subprog-grp").forEach(g => { g.hidden = !!cle; });
    el.hidden = !!cle && visibles === 0;
    if (cle) el.classList.toggle("open", visibles > 0);
  });
  document.querySelectorAll(".sb-bloc").forEach(b => { b.hidden = !!cle; });
  if (!cle) majEtatBarre(state.program);
}

/* Libelle de perimetre du bandeau (h-scope) */
function majPortee() {
  const el = document.getElementById("h-scope");
  if (!el) return;
  const p = state.provinceFilter ? PROVINCES.find(x => x.id === state.provinceFilter) : null;
  el.textContent = p ? p.name : state.scope === "pda" ? `${PDA_PROVINCES.length} provinces PDA` : "National";
}

function selectSub(progId, subId) {
  state.program = progId;
  state.sub = subId;
  /* la vue PDA se lit sur les provinces PDA : un filtre hors PDA tombe */
  if (subId === "vacc-pda") {
    state.scope = "pda";
    state.pdaDomain = "overview";
    if (state.provinceFilter && !PDA_PROVINCES.includes(state.provinceFilter)) state.provinceFilter = null;
  } else {
    state.scope = "national";
  }
  majPortee();
  majEtatBarre(progId, progId, subId);
  demanderOuverture();
  renderMain();
  majBarreCockpit();
  closeSidebarOnMobile();
}

function setPdaDomain(d) {
  state.pdaDomain = d;
  renderMain();
}

/* Parametres du bandeau : mode de periode, annee, mois ou trimestre,
   perimetre geographique. Redessines a chaque rendu. */
function renderHeaderControls() {
  const zone = document.getElementById("h-controls");
  if (!zone) return;

  const modes = [
    { v: "month",   l: t("mode_month") },
    { v: "quarter", l: t("mode_quarter") },
  ];
  const anneesUtiles = ANNEES.filter(a => a <= DERNIER_MOIS.annee);
  const parts = state.periodMode === "quarter"
    ? TRIMESTRES
        .filter(o => state.periodYear !== DERNIER_MOIS.annee || o.v <= DERNIER_MOIS.trim)
        .map(o => ({ v: o.v, l: o.l, on: state.periodQuarter === o.v }))
    : MOIS_NOMS
        .map((l, i) => ({ v: i + 1, l }))
        .filter(o => state.periodYear !== DERNIER_MOIS.annee || o.v <= DERNIER_MOIS.mois)
        .map(o => ({ v: o.v, l: o.l, on: state.periodMonth === o.v }));

  const opt = p => `<option value="${p.id}" ${state.provinceFilter === p.id ? "selected" : ""}>${p.name}</option>`;
  const triees = PROVINCES.slice().sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const pda = triees.filter(p => PDA_PROVINCES.includes(p.id));
  const vueOptions = state.sub === "vacc-pda"
    ? `<option value="" ${!state.provinceFilter ? "selected" : ""}>${t("pda_aggregate")}</option>` + pda.map(opt).join("")
    : `<option value="" ${!state.provinceFilter ? "selected" : ""}>${t("national_view")}</option>` +
      `<optgroup label="Provinces PDA">${pda.map(opt).join("")}</optgroup>` +
      `<optgroup label="Autres provinces">${triees.filter(p => !PDA_PROVINCES.includes(p.id)).map(opt).join("")}</optgroup>`;

  zone.innerHTML = `
    <div class="h-seg h-mode" role="group" aria-label="Type de période">
      ${modes.map(m => `<button type="button" class="${state.periodMode === m.v ? "on" : ""}" aria-pressed="${state.periodMode === m.v}" onclick="setPeriodMode('${m.v}')">${m.l}</button>`).join("")}
    </div>
    <select class="h-sel h-sel-an" aria-label="Année" onchange="setPeriodYear(this.value)">
      ${anneesUtiles.map(a => `<option value="${a}" ${state.periodYear === a ? "selected" : ""}>${a}</option>`).join("")}
    </select>
    <select class="h-sel h-sel-part" aria-label="${state.periodMode === "quarter" ? "Trimestre" : "Mois"}" onchange="setPeriodPart(this.value)">
      ${parts.map(o => `<option value="${o.v}" ${o.on ? "selected" : ""}>${o.l}</option>`).join("")}
    </select>
    <span class="h-sep"></span>
    <select class="h-sel h-sel-vue" aria-label="${t("view_label")}" onchange="setProvinceFilter(this.value === '' ? null : this.value)">
      ${vueOptions}
    </select>
  `;
}

/* Vue affichee au dernier rendu. Un changement de vue (ou une ouverture
   demandee depuis le menu, une tuile, un lien) ramene la lecture en haut ;
   un simple rafraichissement (periode, onglet, donnees) la laisse en place. */
let _vueAffichee = null;
let _ouvertureDemandee = false;
function demanderOuverture() { _ouvertureDemandee = true; }

/* Defilement porte par le conteneur principal (bureau) ou la fenetre (mobile) */
function remonterEnHaut() {
  const m = document.getElementById("main");
  if (m) m.scrollTop = 0;
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
}

function renderMain() {
  const changementDeVue = (state.sub !== _vueAffichee);
  try { renderHeaderControls(); } catch (e) { console.error("Bandeau :", e); }
  try { renderMainNoyau(); }
  catch (e) {
    console.error("Erreur de rendu :", e);
    const zone = document.getElementById("main");
    if (zone) zone.innerHTML = `<div class="soc-erreur" role="alert">
      Une erreur d'affichage est survenue sur cette vue.
      <button type="button" class="tb-btn" onclick="location.reload()">Recharger la page</button></div>`;
  }
  if (changementDeVue || _ouvertureDemandee) remonterEnHaut();
  _ouvertureDemandee = false;
  _vueAffichee = state.sub;
  planifierAjustement();
}

/* Recadrages qui demandent la mise en page : un seul passage, a l'image suivante */
function planifierAjustement() {
  requestAnimationFrame(ajusterCarteFoyers);
}

/* Recadre les cartes des foyers sur les districts touches */
function ajusterCarteFoyers() {
  document.querySelectorAll(".ck2-surv-carte svg.chol-carte, .chol-choix svg.chol-carte").forEach(svg => {
    /* getBBox echoue sur un SVG non affiche : on ne recadre que ce qui est rendu */
    if (!svg.getClientRects().length) return;
    const cibles = svg.querySelectorAll(".cf-dist, .cf-choix, .cf-coeur");
    if (!cibles.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    cibles.forEach(el => {
      const b = el.getBBox();
      if (b.width || b.height) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
    });
    if (!isFinite(x0)) return;
    let w = x1 - x0, h = y1 - y0;
    const m = Math.max(w, h) * 0.10;
    x0 -= m; y0 -= m; w += 2 * m; h += 2 * m;
    /* la carte de la banniere epouse son cadre ; la carte a bascule garde un recadrage serre */
    if (!svg.closest(".chol-choix")) {
      const r = svg.getBoundingClientRect();
      const ar = (r.width && r.height) ? r.width / r.height : 1.6;
      if (w / h < ar) { const nw = h * ar; x0 -= (nw - w) / 2; w = nw; }
      else { const nh = w / ar; y0 -= (nh - h) / 2; h = nh; }
    }
    svg.setAttribute("viewBox", `${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  });
}
