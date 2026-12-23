"use strict";
/* ==============================================================
   ATELIER D'IMPRESSION
   Apercu page par page avant impression : ajustement automatique
   a la page, puis reglages manuels bloc par bloc (masquer,
   elargir, deplacer) et echelle globale.
============================================================== */
function ouvrirAtelier(paysage) {
  const zone = document.getElementById("zone-impression");
  if (!zone || document.querySelector(".atelier-overlay")) return;
  const overlay = document.createElement("div");
  overlay.className = "atelier-overlay";
  overlay.innerHTML = `
    <div class="atelier-barre">
      <div class="atelier-titre">Préparation du PDF · ${periodLabel()}</div>
      <div class="atelier-outils">
        <label class="atelier-echelle">Échelle
          <input type="range" min="60" max="110" value="100" oninput="reglerEchelle(this.value)">
          <span id="atelier-echelle-val">100%</span>
        </label>
        <button class="tb-btn" onclick="ajusterAuto()">Ajuster automatiquement</button>
        <button class="tb-btn" onclick="retablirBlocs()">Rétablir les blocs masqués</button>
        <button class="tb-btn" onclick="fermerAtelier()">Fermer</button>
        <button class="tb-btn tb-btn-principal" onclick="atelierImprimer()">Imprimer / Enregistrer en PDF</button>
      </div>
      <div class="atelier-note">Survolez un bloc pour le masquer (✕), l'élargir (⤢) ou le déplacer (◀ ▶). L'ajustement automatique réduit chaque section pour qu'elle tienne sur sa page.</div>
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
      <button title="Déplacer vers l'avant" onclick="deplacerBloc(this, -1)">◀</button>
      <button title="Déplacer vers l'arrière" onclick="deplacerBloc(this, 1)">▶</button>
      <button title="Pleine largeur / largeur normale" onclick="basculerLargeur(this)">⤢</button>
      <button title="Masquer ce bloc" onclick="masquerBloc(this)">✕</button>`;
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
  if (lbl) lbl.textContent = v + "%";
}
function ajusterAuto() {
  const paysage = document.body.classList.contains("impression-paysage");
  const hauteurPage = paysage ? 700 : 1030;    /* zone imprimable approximative en pixels */
  document.querySelectorAll("#zone-impression .page-imprimee").forEach(p => {
    p.style.zoom = 1;
    const h = p.scrollHeight;
    if (h > hauteurPage) {
      const echelle = Math.max(0.62, hauteurPage / h);
      /* on ne reduit que si la section tient alors sur sa page ; sinon elle coule sur plusieurs pages proprement */
      if (echelle >= 0.62) p.style.zoom = Math.round(echelle * 100) / 100;
    }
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
  const nettoyer = () => {
    document.body.classList.remove("impression-multi");
    document.title = ancienTitre;
    _impressionEnCours = false;
    window.removeEventListener("afterprint", nettoyer);
    fermerAtelier();
  };
  window.addEventListener("afterprint", nettoyer);
  window.print();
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
  if (provId) {
    const p = PROVINCES.find(x => x.id === provId);
    document.getElementById("h-scope").textContent = p ? p.name : "National";
  } else {
    document.getElementById("h-scope").textContent = "National";
  }
  renderMain();
}

function setMapMode(mode) {
  state.mapMode = mode;
  renderMain();
}
