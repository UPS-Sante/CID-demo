"use strict";
/* Carte : taille, zoom, deplacement ; onglets defilants ; barre laterale. */
function currentMapViewBox() {
  if (state.mapZoomProv) {
    const vb = bboxDistricts(state.mapZoomProv);
    if (vb) return vb;
  }
  const parts = MAP_VIEWBOX.split(' ').map(Number);
  const bx = parts[0], by = parts[1], bw = parts[2], bh = parts[3];
  const w = bw / state.mapZoom;
  const h = bh / state.mapZoom;
  const cx = bx + bw / 2 + state.mapPanX;
  const cy = by + bh / 2 + state.mapPanY;
  return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
}

function clampMapPan() {
  const parts = MAP_VIEWBOX.split(' ').map(Number);
  const bw = parts[2], bh = parts[3];
  const w = bw / state.mapZoom;
  const h = bh / state.mapZoom;
  const maxX = (bw - w) / 2;
  const maxY = (bh - h) / 2;
  state.mapPanX = Math.max(-maxX, Math.min(maxX, state.mapPanX));
  state.mapPanY = Math.max(-maxY, Math.min(maxY, state.mapPanY));
}

function applyMapView() {
  const vb = currentMapViewBox();
  document.querySelectorAll('.map-svg').forEach(svg => svg.setAttribute('viewBox', vb));
  document.querySelectorAll('.map-svg-wrap').forEach(w => w.setAttribute('data-size', state.mapSize));
  document.querySelectorAll('.map-tb-zoom-pct').forEach(z => {
    z.textContent = Math.round(state.mapZoom * 100) + '%';
  });
  document.querySelectorAll('[data-map-size-btn]').forEach(b => {
    b.classList.toggle('on', b.dataset.mapSizeBtn === state.mapSize);
  });
  document.querySelectorAll('[data-map-zoom="out"]').forEach(b => b.disabled = state.mapZoom <= 1.001);
  document.querySelectorAll('[data-map-zoom="in"]').forEach(b => b.disabled = state.mapZoom >= 7.999);
  document.querySelectorAll('[data-map-zoom="reset"]').forEach(b => {
    b.disabled = state.mapZoom === 1 && state.mapPanX === 0 && state.mapPanY === 0;
  });
}

function setMapSize(s) {
  state.mapSize = s;
  applyMapView();
}

function mapZoomIn() {
  state.mapZoom = Math.min(state.mapZoom * 1.4, 8);
  clampMapPan();
  applyMapView();
}

function mapZoomOut() {
  state.mapZoom = Math.max(state.mapZoom / 1.4, 1);
  if (state.mapZoom <= 1.001) {
    state.mapZoom = 1;
    state.mapPanX = 0;
    state.mapPanY = 0;
  }
  clampMapPan();
  applyMapView();
}

function mapZoomReset() {
  state.mapZoom = 1;
  state.mapPanX = 0;
  state.mapPanY = 0;
  applyMapView();
}

function mapZoomTowards(svg, px, py, factor) {
  /* px, py : position relative dans le cadre du SVG, entre 0 et 1 */
  const parts = MAP_VIEWBOX.split(' ').map(Number);
  const bx = parts[0], by = parts[1], bw = parts[2], bh = parts[3];
  const w = bw / state.mapZoom;
  const h = bh / state.mapZoom;
  const cx = bx + bw / 2 + state.mapPanX;
  const cy = by + bh / 2 + state.mapPanY;
  const ptX = cx - w / 2 + px * w;
  const ptY = cy - h / 2 + py * h;
  const newZoom = Math.max(1, Math.min(8, state.mapZoom * factor));
  if (newZoom === state.mapZoom) return;
  state.mapZoom = newZoom;
  const newW = bw / state.mapZoom;
  const newH = bh / state.mapZoom;
  const newCx = ptX - (px - 0.5) * newW;
  const newCy = ptY - (py - 0.5) * newH;
  state.mapPanX = newCx - (bx + bw / 2);
  state.mapPanY = newCy - (by + bh / 2);
  clampMapPan();
  applyMapView();
}

/* Onglets et tableaux qui debordent : attributs data-overflow-left/right
   lus par la feuille de style, onglet actif ramene dans le champ. Un seul
   ecouteur de redimensionnement pour toute la page. */
const CID_DEFILANTS = [
  { selector: '.pda-tabs', activeSel: '.pda-tab.on' },
  { selector: '.card-body table', activeSel: null },
];
function majDebordement(el) {
  el.setAttribute('data-overflow-right', el.scrollLeft + el.clientWidth < el.scrollWidth - 1 ? 'true' : 'false');
  el.setAttribute('data-overflow-left', el.scrollLeft > 1 ? 'true' : 'false');
}
function majTousDebordements() {
  CID_DEFILANTS.forEach(({ selector }) => document.querySelectorAll(selector).forEach(majDebordement));
}
function setupScrollableTabs() {
  CID_DEFILANTS.forEach(({ selector, activeSel }) => {
    document.querySelectorAll(selector).forEach(el => {
      majDebordement(el);
      if (!el.__scrollBound) {
        el.__scrollBound = true;
        el.addEventListener('scroll', () => majDebordement(el), { passive: true });
      }
      const active = activeSel ? el.querySelector(activeSel) : null;
      if (active) {
        const aRect = active.getBoundingClientRect();
        const eRect = el.getBoundingClientRect();
        if (aRect.left < eRect.left || aRect.right > eRect.right) {
          el.scrollLeft = Math.max(0, active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2);
        }
      }
    });
  });
}

function setupMapInteractions() {
  document.querySelectorAll('.map-svg').forEach(svg => {
    if (svg.__interactiveBound) return;
    svg.__interactiveBound = true;

    const pointers = new Map();   /* pointerId vers {x, y} */
    let lastPinchDist = null;
    let dragStart = null;          /* {x, y, panX, panY} au debut du deplacement */
    let moved = false;
    let suppressNextClick = false;

    svg.addEventListener('pointerdown', (e) => {
      /* souris : bouton gauche seulement ; toucher et stylet passent */
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      svg.setPointerCapture(e.pointerId);
      if (pointers.size === 1) {
        dragStart = { x: e.clientX, y: e.clientY, panX: state.mapPanX, panY: state.mapPanY };
        moved = false;
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        dragStart = null; /* le pincement remplace le deplacement */
      }
    });

    svg.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2 && lastPinchDist) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (dist > 0) {
          const factor = dist / lastPinchDist;
          const rect = svg.getBoundingClientRect();
          const mx = (pts[0].x + pts[1].x) / 2;
          const my = (pts[0].y + pts[1].y) / 2;
          mapZoomTowards(svg, (mx - rect.left) / rect.width, (my - rect.top) / rect.height, factor);
          lastPinchDist = dist;
          moved = true;
        }
        return;
      }

      if (pointers.size === 1 && dragStart) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        if (!moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
          moved = true;
          svg.classList.add('is-panning');
        }
        if (moved) {
          const rect = svg.getBoundingClientRect();
          const parts = MAP_VIEWBOX.split(' ').map(Number);
          const bw = parts[2], bh = parts[3];
          const scaleX = (bw / state.mapZoom) / rect.width;
          const scaleY = (bh / state.mapZoom) / rect.height;
          state.mapPanX = dragStart.panX - dx * scaleX;
          state.mapPanY = dragStart.panY - dy * scaleY;
          clampMapPan();
          svg.setAttribute('viewBox', currentMapViewBox());
        }
      }
    });

    const endPointer = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
      if (pointers.size < 2) lastPinchDist = null;
      if (pointers.size === 0) {
        svg.classList.remove('is-panning');
        if (moved) {
          suppressNextClick = true;
          /* etat des boutons de zoom a la fin du deplacement */
          applyMapView();
        }
        dragStart = null;
      }
    };
    svg.addEventListener('pointerup', endPointer);
    svg.addEventListener('pointercancel', endPointer);
    svg.addEventListener('pointerleave', (e) => {
      if (pointers.size === 0) { dragStart = null; svg.classList.remove('is-panning'); }
    });

    /* un clic qui suit un deplacement ne selectionne pas de province */
    svg.addEventListener('click', (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    /* Zoom a la molette avec Ctrl (ou Cmd) seulement, ce qui couvre aussi le
       pincement du pave tactile : la molette seule fait defiler la page. */
    svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.85 : 1.18;
      const rect = svg.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      mapZoomTowards(svg, px, py, factor);
    }, { passive: false });
  });
}

/* Etat d'ouverture de la barre laterale annonce sur le bouton menu */
function majBoutonMenu() {
  const b = document.querySelector(".sb-hamburger");
  if (!b) return;
  const ouverte = window.innerWidth <= 900 ? document.body.classList.contains("sb-open") : !document.body.classList.contains("sb-hidden");
  b.setAttribute("aria-expanded", ouverte ? "true" : "false");
}

function toggleSidebar() {
  if (window.innerWidth <= 900) document.body.classList.toggle("sb-open");
  else document.body.classList.toggle("sb-hidden");
  majBoutonMenu();
}

/* La barre laterale reste ouverte sur grand ecran, quelle que soit la vue :
   seul le bouton menu la replie. */
function majBarreCockpit() {
  majBoutonMenu();
}

function closeSidebarOnMobile() {
  if (window.innerWidth <= 900) document.body.classList.remove("sb-open");
  majBoutonMenu();
}

function setMinSection(s) {
  state.minSection = s;
  renderMain();
}
