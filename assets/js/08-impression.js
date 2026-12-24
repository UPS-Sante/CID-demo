"use strict";
/* Atelier d'impression : apercu page par page, ajustement automatique a la
   page, reglages bloc par bloc (masquer, elargir, deplacer), echelle globale.
   Suivi des commandes de periode et de perimetre du bandeau. */
function ouvrirAtelier(paysage) {
  const zone = document.getElementById("zone-impression");
  if (!zone || document.querySelector(".atelier-overlay")) return;
  const overlay = document.createElement("div");
  overlay.className = "atelier-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Préparation du PDF");
  overlay.innerHTML = `
    <div class="atelier-barre">
      <div class="atelier-titre">Préparation du PDF · ${periodLabel()}</div>
      <div class="atelier-outils">
        <label class="atelier-echelle">Échelle
          <input type="range" min="60" max="110" value="100" oninput="reglerEchelle(this.value)" aria-describedby="atelier-echelle-val">
          <span id="atelier-echelle-val">100\u00a0%</span>
        </label>
        <button type="button" class="tb-btn" onclick="ajusterAuto()">Ajuster automatiquement</button>
        <button type="button" class="tb-btn" onclick="retablirBlocs()">Rétablir les blocs masqués</button>
        <button type="button" class="tb-btn" onclick="fermerAtelier()">Fermer</button>
        <button type="button" class="tb-btn tb-btn-principal" onclick="atelierImprimer()">Imprimer ou enregistrer en PDF</button>
      </div>
      <div class="atelier-note">Chaque bloc porte ses commandes : déplacer avant ou après, pleine largeur, masquer. L'ajustement automatique réduit chaque section pour qu'elle tienne sur sa page.</div>
    </div>
    <div class="atelier-defile"></div>`;
  document.body.appendChild(overlay);
  overlay.querySelector(".atelier-defile").appendChild(zone);
  document.body.classList.add("atelier-actif");
  document.body.classList.toggle("impression-paysage", paysage);
  zone.querySelectorAll(".card, .kpi, .kpi-exec").forEach(bloc => {
    if (bloc.parentElement.closest(".card, .kpi, .kpi-exec")) return;
    const outils = document.createElement("div");
    outils.className = "bloc-outils";
    outils.innerHTML = `
      <button type="button" title="Déplacer vers l'avant" aria-label="Déplacer le bloc vers l'avant" onclick="deplacerBloc(this, -1)">◀</button>
      <button type="button" title="Déplacer vers l'arrière" aria-label="Déplacer le bloc vers l'arrière" onclick="deplacerBloc(this, 1)">▶</button>
      <button type="button" title="Pleine largeur ou largeur normale" aria-label="Basculer la pleine largeur du bloc" onclick="basculerLargeur(this)">⤢</button>
      <button type="button" title="Masquer ce bloc" aria-label="Masquer le bloc" onclick="masquerBloc(this)">✕</button>`;
    bloc.appendChild(outils);
  });
  ajusterAuto();
}
function fermerAtelier() {
  const overlay = document.querySelector(".atelier-overlay");
  const zone = document.getElementById("zone-impression");
  if (zone) {
    zone.querySelectorAll(".bloc-outils").forEach(o => o.remove());
    zone.innerHTML = "";
    document.body.appendChild(zone);
  }
  if (overlay) overlay.remove();
  document.body.classList.remove("atelier-actif", "impression-paysage");
}
function deplacerBloc(btn, sens) {
  const bloc = btn.closest(".card, .kpi, .kpi-exec");
  const voisin = sens < 0 ? bloc.previousElementSibling : bloc.nextElementSibling;
  if (!voisin) return;
  bloc.parentElement.insertBefore(sens < 0 ? bloc : voisin, sens < 0 ? voisin : bloc);
}
function basculerLargeur(btn) {
  btn.closest(".card, .kpi, .kpi-exec").classList.toggle("bloc-large");
}
function masquerBloc(btn) {
  btn.closest(".card, .kpi, .kpi-exec").classList.add("bloc-cache");
}
function retablirBlocs() {
  document.querySelectorAll("#zone-impression .bloc-cache").forEach(b => b.classList.remove("bloc-cache"));
}
function reglerEchelle(v) {
  document.querySelectorAll("#zone-impression .page-imprimee").forEach(p => { p.style.zoom = v / 100; });
  const lbl = document.getElementById("atelier-echelle-val");
  if (lbl) lbl.textContent = v + "\u00a0%";
}
function ajusterAuto() {
  const paysage = document.body.classList.contains("impression-paysage");
  const hauteurPage = paysage ? 700 : 1030;    /* zone imprimable approximative en pixels */
  document.querySelectorAll("#zone-impression .page-imprimee").forEach(p => {
    p.style.zoom = 1;
    const h = p.scrollHeight;
    /* reduction plafonnee a 62 % ; au-dela la section coule sur plusieurs pages */
    if (h > hauteurPage) p.style.zoom = Math.round(Math.max(0.62, hauteurPage / h) * 100) / 100;
  });
  const lbl = document.getElementById("atelier-echelle-val");
  if (lbl) lbl.textContent = "auto";
}
function atelierImprimer() {
  if (_impressionEnCours) return;
  _impressionEnCours = true;
  const overlay = document.querySelector(".atelier-overlay");
  const zone = document.getElementById("zone-impression");
  document.body.appendChild(zone);                     /* redevient enfant direct pour la regle d'impression */
  if (overlay) overlay.style.display = "none";
  document.body.classList.add("impression-multi");
  const ancienTitre = document.title;
  document.title = `CID_${state.periodValue}`;
  let nettoye = false;
  const nettoyer = () => {
    if (nettoye) return;
    nettoye = true;
    document.body.classList.remove("impression-multi");
    document.title = ancienTitre;
    _impressionEnCours = false;
    window.removeEventListener("afterprint", nettoyer);
    fermerAtelier();
  };
  window.addEventListener("afterprint", nettoyer);
  window.print();
  /* afterprint manque sur certains navigateurs : nettoyage de secours */
  setTimeout(nettoyer, 3000);
}

function setSaoTab(tab) { state.saoTab = tab; renderMain(); }
function setPeriodMode(mode) {
  state.periodMode = mode;
  majPeriodValue();
  document.getElementById("h-period").textContent = periodLabel();
  renderMain();
}

function setPeriodYear(a) {
  state.periodYear = parseInt(a, 10);
  majPeriodValue();
  document.getElementById("h-period").textContent = periodLabel();
  renderMain();
}

function setPeriodPart(p) {
  const n = parseInt(p, 10);
  if (state.periodMode === "quarter") state.periodQuarter = n;
  else state.periodMonth = n;
  majPeriodValue();
  document.getElementById("h-period").textContent = periodLabel();
  renderMain();
}

function setProvinceFilter(provId) {
  state.provinceFilter = provId;
  majPortee();
  renderMain();
}

function setMapMode(mode) {
  state.mapMode = mode;
  renderMain();
}
