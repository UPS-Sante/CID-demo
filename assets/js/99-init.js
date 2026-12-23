"use strict";
/* ==============================================================
   INIT
============================================================== */
function ecranChargement() {
  const m = document.getElementById("main");
  if (m) m.innerHTML = `<div class="cid-load"><div class="cid-load-spin"></div><div class="cid-load-txt">Chargement des données…</div></div>`;
}

/* Mode mural : bascule, memoire locale et ouverture directe par l'adresse,
   pour qu'un ecran de salle demarre deja dans le bon rendu. */
function basculerMural(force) {
  const on = force === undefined ? !document.body.classList.contains("mural") : !!force;
  document.body.classList.toggle("mural", on);
  try { localStorage.setItem("cid_mural", on ? "1" : "0"); } catch (e) {}
  try { renderMain(); } catch (e) {}
}
function initMural() {
  let on = false;
  try {
    const q = new URLSearchParams(location.search).get("mural");
    if (q !== null) on = q !== "0";
    else on = localStorage.getItem("cid_mural") === "1";
  } catch (e) {}
  if (on) document.body.classList.add("mural");
}

function init() {
  initMural();
  applyStaticTranslations();
  document.documentElement.setAttribute("lang", state.lang);
  document.documentElement.setAttribute("dir", state.lang === "ar" ? "rtl" : "ltr");
  renderSidebar();
  // Ouvre le cockpit et affiche un ecran de chargement avant l'arrivee des donnees
  const pmin = document.querySelector('.prog[data-prog="min"]');
  if (pmin) pmin.classList.add("open", "active");
  const smin = document.querySelector('.subprog[data-sub="min-overview"]');
  if (smin) smin.classList.add("active");
  ecranChargement();
  majBarreCockpit();
  chargerDonneesReelles();   // rendra le cockpit reel une fois les donnees pretes
  window.addEventListener("resize", () => { if (state.sub === "min-overview") ajusterCockpit(); });
  window.addEventListener("load", () => { if (state.sub === "min-overview") planifierAjustement(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (state.sub === "min-overview") ajusterCockpit(); });
  // Filet de securite : si le chargement echoue, afficher quand meme le tableau
  setTimeout(() => { if (!window.__donneesPretes) { renderMain(); majBarreCockpit(); } }, 8000);
}

init();
