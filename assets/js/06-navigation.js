"use strict";
/* ==============================================================
   RENDER · Sidebar
============================================================== */
function renderSidebar() {
  // i18n key per program id (sub labels handled via sub.i18n_key)
  const progI18nKey = {
    min: "prog_min", vacc: "prog_vacc", dsr: "prog_dsr",
    prog: "prog_prg", dpml: "prog_log", drh: "prog_rh",
    cousp: "prog_cousp", dpsis: "prog_dpsis"
  };
  let grpCourant = null;
  const html = PROGRAMS.filter(p => !p.masque).map(p => {
    const label = progI18nKey[p.id] ? t(progI18nKey[p.id]) : p.label;
    const enTete = (p.groupe && p.groupe !== grpCourant)
      ? `<div class="sb-bloc">${(grpCourant = p.groupe)}</div>` : (p.groupe && (grpCourant = p.groupe), "");
    return enTete + `
    <div class="prog ${p.priority ? 'priority' : ''}" data-prog="${p.id}" data-c="${p.c}">
      <div class="prog-head" onclick="toggleProgram('${p.id}')">
        <div class="prog-icon">${p.icon}</div>
        <div class="prog-label">${label}</div>
        <div class="prog-count">${p.sub.length}</div>
        <div class="prog-chev"></div>
      </div>
      <div class="subprog-list">
        ${(() => {
          /* Les sous-sections peuvent porter une famille. Son intitule
             s'insere une fois, au premier element qui l'ouvre : un
             programme sans famille garde une liste plate. */
          let fam = null;
          return p.sub.map(s => {
            const tete = (s.g && s.g !== fam) ? `<div class="subprog-grp">${(fam = s.g)}</div>` : (s.g && (fam = s.g), "");
            return tete + `
          <div class="subprog " data-sub="${s.id}" onclick="selectSub('${p.id}','${s.id}')">
            <span class="sp-label">${s.i18n_key ? t(s.i18n_key) : s.label}</span>
            ${s.pda ? '<span class="sp-pda-badge">PDA</span>' : ''}
          </div>`;
          }).join("");
        })()}
      </div>
    </div>
  `;
  }).join("");
  document.getElementById("prog-list").innerHTML = html;
}

function toggleProgram(progId) {
  document.querySelectorAll(".prog").forEach(el => {
    if (el.dataset.prog === progId) el.classList.toggle("open");
    else el.classList.remove("open");
  });
  // Un programme a sous-menu unique s'ouvre directement sur sa vue, en un seul clic
  const p = PROGRAMS.find(x => x.id === progId);
  if (p && p.sub && p.sub.length === 1) selectSub(progId, p.sub[0].id);
}

function selectSub(progId, subId) {
  if (subId === "min-overview" && state.sub !== "min-overview") ckAnim = true;
  state.program = progId;
  state.sub = subId;
  // Entering PDA: force scope to PDA and reset province filter to non-PDA values
  if (subId === "vacc-pda") {
    state.scope = "pda";
    state.pdaDomain = "overview";
    // If active province filter is not a PDA province, clear it
    if (state.provinceFilter && !PDA_PROVINCES.includes(state.provinceFilter)) {
      state.provinceFilter = null;
      document.getElementById("h-scope").textContent = "3 Provinces PDA";
    }
  }
  // Leaving PDA: reset scope to national
  if (subId !== "vacc-pda") {
    state.scope = "national";
  }
  document.querySelectorAll(".prog").forEach(el => {
    el.classList.toggle("active", el.dataset.prog === progId);
    el.classList.toggle("open", el.dataset.prog === progId);
  });
  document.querySelectorAll(".subprog").forEach(el => {
    el.classList.toggle("active", el.dataset.sub === subId);
  });
  demanderOuverture();
  renderMain();
  majBarreCockpit();
  closeSidebarOnMobile();
}

function setScope(scope) {
  state.scope = scope;
  document.getElementById("h-scope").textContent = scope === "pda" ? "3 Provinces PDA" : "National";
  renderMain();
}

function setPdaDomain(d) {
  state.pdaDomain = d;
  renderMain();
}

/* Parametres de pilotage rendus dans le bandeau bleu : mode de periode,
   annee, mois ou trimestre, perimetre geographique, langue. Ils sont
   redessines a chaque rendu, donc toujours accordes a l'etat courant. */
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

  const enPda = (state.sub === "vacc-pda");
  const opt = p => `<option value="${p.id}" ${state.provinceFilter === p.id ? "selected" : ""}>${PDA_PROVINCES.includes(p.id) ? "* " : ""}${p.name}</option>`;
  const vueOptions = enPda
    ? `<option value="" ${!state.provinceFilter ? "selected" : ""}>${t("pda_aggregate")}</option>` +
      PDA_PROVINCES.map(id => PROVINCES.find(x => x.id === id)).filter(Boolean).map(opt).join("")
    : `<option value="" ${!state.provinceFilter ? "selected" : ""}>${t("national_view")}</option>` +
      PROVINCES.slice().sort((a, b) => a.name.localeCompare(b.name, "fr")).map(opt).join("");

  const langs = [{ v: "fr", l: "FR" }, { v: "en", l: "EN" }, { v: "ar", l: "AR" }];

  zone.innerHTML = `
    <div class="h-seg h-mode">
      ${modes.map(m => `<button class="${state.periodMode === m.v ? "on" : ""}" onclick="setPeriodMode('${m.v}')">${m.l}</button>`).join("")}
    </div>
    <select class="h-sel h-sel-an" aria-label="Annee" onchange="setPeriodYear(this.value)">
      ${anneesUtiles.map(a => `<option value="${a}" ${state.periodYear === a ? "selected" : ""}>${a}</option>`).join("")}
    </select>
    <select class="h-sel h-sel-part" aria-label="Periode" onchange="setPeriodPart(this.value)">
      ${parts.map(o => `<option value="${o.v}" ${o.on ? "selected" : ""}>${o.l}</option>`).join("")}
    </select>
    <span class="h-sep"></span>
    <select class="h-sel h-sel-vue" aria-label="${t("view_label")}" onchange="setProvinceFilter(this.value === '' ? null : this.value)">
      ${vueOptions}
    </select>
    <span class="h-sep"></span>
    <div class="h-seg h-lang">
      ${langs.map(l => `<button class="${state.lang === l.v ? "on" : ""}" onclick="setLang('${l.v}')">${l.l}</button>`).join("")}
    </div>
  `;
}

/* Vue effectivement affichee au dernier rendu. Sert a distinguer un
   changement de tableau de bord, qui doit se lire depuis son debut, d'un
   simple rafraichissement de la vue courante, ou l'on reste sur place. */
let _vueAffichee = null;

/* Ouvrir un tableau de bord et le rafraichir ne se valent pas. On ouvre en
   cliquant dans le menu, sur une tuile ou sur un lien interne : la lecture
   commence alors au debut, meme si la vue etait deja a l'ecran. On
   rafraichit en changeant de periode, d'onglet de carte ou quand des
   donnees arrivent : la position de lecture est conservee. */
let _ouvertureDemandee = false;
function demanderOuverture() { _ouvertureDemandee = true; }

/* Hauteur de defilement au moment de l'ouverture. Les rappels differes ne
   remontent que si le lecteur n'a pas commence a parcourir la page :
   corriger un cadrage ne doit jamais lui reprendre la main. */
let _hautAuDernierRendu = true;

/* Ramene la zone de lecture en haut. Le defilement porte sur le conteneur
   principal en mode bureau et sur la fenetre en mode mobile : les deux
   sont remis a zero, sans animation, pour que la page soit deja en place
   quand elle apparait. */
function remonterEnHaut() {
  const m = document.getElementById("main");
  if (m && typeof m.scrollTo === "function") m.scrollTo({ top: 0, left: 0, behavior: "auto" });
  else if (m) m.scrollTop = 0;
  if (typeof window.scrollTo === "function") window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  _hautAuDernierRendu = true;
}

/* Rappel differe : les vues dont la hauteur se fixe apres coup, cartes et
   graphiques redimensionnes une fois les donnees en place, peuvent glisser
   de quelques pixels. On les recadre tant que le lecteur n'a pas bouge. */
function remonterSiIntact() {
  const m = document.getElementById("main");
  const y = m ? m.scrollTop : (window.scrollY || 0);
  if (y > 40 || !_hautAuDernierRendu) { _hautAuDernierRendu = false; return; }
  remonterEnHaut();
}

function renderMain() {
  const _m = document.getElementById("main");
  if (_m) _m.style.overflowY = "";
  const _changementDeVue = (state.sub !== _vueAffichee);
  try { renderHeaderControls(); } catch (e) { console.error("Bandeau :", e); }
  try { renderMainNoyau(); }
  catch (e) {
    console.error("Erreur de rendu :", e);
    const zone = document.getElementById("main") || document.querySelector(".main");
    if (zone) zone.innerHTML = `<div style="padding:32px;color:var(--muted);font-size:13px;">
      Une erreur d'affichage est survenue sur cette vue.
      <button class="tb-btn" onclick="location.reload()" style="margin-left:10px;">Recharger la page</button></div>`;
  }
  if (state.sub === "min-overview") { ckAnim = false; }
  /* Un tableau de bord s'ouvre a son commencement. Le rappel differe couvre
     les vues dont la hauteur se fixe apres le rendu, cartes et graphiques
     redimensionnes une fois les donnees en place. */
  if (_changementDeVue || _ouvertureDemandee) {
    remonterEnHaut();
    requestAnimationFrame(remonterEnHaut);
    [120, 420, 900].forEach(d => setTimeout(remonterSiIntact, d));
    /* Les cartes et les courbes se cadrent des l'ouverture, pour que le
       premier ecran soit celui que le lecteur gardera. */
    planifierAjustement();
  }
  _ouvertureDemandee = false;
  _vueAffichee = state.sub;
  requestAnimationFrame(ajusterCarteFoyers);
}

/* Programme plusieurs recalculs pour couvrir le chargement des polices,
   des données et les transitions de la barre latérale. */
function planifierAjustement() {
  requestAnimationFrame(() => { ajusterCarteFoyers(); ajusterCockpit(); });
  setTimeout(() => { ajusterCarteFoyers(); ajusterCockpit(); }, 360);
  setTimeout(() => { ajusterCarteFoyers(); ajusterCockpit(); }, 1200);
}

/* Recadre la carte des foyers de la banniere sur les districts touches,
   pour remplir le panneau et eviter les grandes marges vides. */
function ajusterCarteFoyers() {
  document.querySelectorAll(".ck2-surv-carte svg.chol-carte, .chol-choix svg.chol-carte").forEach(svg => {
    try {
      const cibles = svg.querySelectorAll(".cf-dist, .cf-choix, .cf-coeur");
      if (!cibles.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      cibles.forEach(el => {
        const b = el.getBBox();
        if (b.width || b.height) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
      });
      if (!isFinite(x0)) return;
      let w = x1 - x0, h = y1 - y0;
      const m = Math.max(w, h) * 0.10;   // marge de contexte
      x0 -= m; y0 -= m; w += 2 * m; h += 2 * m;
      // la carte à bascule garde son aspect naturel (recadrage serré) ;
      // seule la carte du panneau fixe (bannière) est ajustée au cadre
      if (!svg.closest(".chol-choix")) {
        const r = svg.getBoundingClientRect();
        const ar = (r.width && r.height) ? r.width / r.height : 1.6;
        if (w / h < ar) { const nw = h * ar; x0 -= (nw - w) / 2; w = nw; }
        else { const nh = w / ar; y0 -= (nh - h) / 2; h = nh; }
      }
      svg.setAttribute("viewBox", `${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    } catch (e) {}
  });
}

/* Ajuste le cockpit du Ministre pour qu'il tienne toujours dans la zone visible,
   quelle que soit la résolution de l'écran ou la hauteur laissée par le navigateur. */
function ajusterCockpit() {
  /* La mise a l'echelle ne vaut que pour le tableau de bord du Ministre,
     qui tient en un ecran. Les cockpits de programme sont suivis d'une
     analyse : les reduire bloquerait le defilement de leur suite. */
  if (state.sub !== "min-overview") return;
  const wrap = document.querySelector(".ck2-wrap");
  const main = document.getElementById("main");
  if (!wrap || !main) return;
  wrap.style.transform = "none";
  wrap.style.width = "";
  wrap.style.maxWidth = "";
  wrap.style.marginBottom = "";
  main.style.overflowY = "";
  const mainR = main.getBoundingClientRect();
  const wrapR = wrap.getBoundingClientRect();
  const dispo = mainR.bottom - wrapR.top - 14;
  const h = wrap.scrollHeight;
  if (h > dispo && dispo > 220) {
    const k = Math.max(0.55, dispo / h);
    wrap.style.transformOrigin = "top left";
    wrap.style.maxWidth = "none";
    wrap.style.width = (100 / k) + "%";
    wrap.style.transform = "scale(" + k + ")";
    wrap.style.marginBottom = (-(h * (1 - k))) + "px";
    main.style.overflowY = "hidden";   // le cockpit tient a l'echelle, pas de defilement
  }
}
