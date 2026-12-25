"use strict";
/* Demarrage : textes fixes, barre laterale, ecran d'attente, chargement des
   donnees, ecouteurs globaux. */
function ecranChargement() {
  const m = document.getElementById("main");
  if (m) m.innerHTML = `<div class="cid-load" role="status"><div class="cid-load-txt">Chargement des données…</div></div>`;
}

/* Mode mural (projection en salle) : bascule, memoire locale, ouverture
   directe par l'adresse (?mural=1). localStorage peut etre refuse : le mode
   vaut alors pour la seule session. */
function basculerMural(force) {
  const on = force === undefined ? !document.body.classList.contains("mural") : !!force;
  document.body.classList.toggle("mural", on);
  try { localStorage.setItem("cid_mural", on ? "1" : "0"); }
  catch (e) { console.warn("Mode mural non memorise :", e); }
  renderMain();
}
function initMural() {
  let on = false;
  const q = new URLSearchParams(location.search).get("mural");
  if (q !== null) on = q !== "0";
  else {
    try { on = localStorage.getItem("cid_mural") === "1"; }
    catch (e) { console.warn("Preference murale illisible :", e); }
  }
  if (on) document.body.classList.add("mural");
}

/* Entree et Espace activent les elements cliquables qui ne sont pas des
   controles natifs (voir rendreCliquablesAccessibles). */
function activerAuClavier(e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target;
  if (!el || !el.matches || !el.matches("[onclick][tabindex]") || el.matches(CID_NATIFS)) return;
  e.preventDefault();
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

function init() {
  initMural();
  majTextesFixes();
  renderSidebar();
  majEtatBarre(state.program, state.program, state.sub);
  ecranChargement();
  majBarreCockpit();

  const recherche = document.getElementById("search-input");
  if (recherche) recherche.addEventListener("input", () => filtrerMenu(recherche.value));
  document.addEventListener("keydown", activerAuClavier);
  window.addEventListener("resize", () => {
    majTousDebordements(); majBoutonMenu();
    /* sans ResizeObserver, etiquettes de carte remises a la taille d'ecran ici */
    if (typeof ResizeObserver !== "function") cidEtqAjusterTout(document);
  }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(planifierAjustement);

  chargerDonneesReelles().catch(e => {
    console.error("Chargement des donnees interrompu :", e);
    window.__donneesPretes = true;
    renderMain();
  });
}

init();
