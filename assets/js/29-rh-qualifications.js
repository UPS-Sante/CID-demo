"use strict";
/* ==============================================================
   QUALIFICATIONS : RELEVE DRHFP 2026 (rh_drhfp.json)
   Effectif par qualification et totaux par province, rapproches du
   base des effectifs (rh_donnees.json). Aucun des deux releves n'est corrige par l'autre.
============================================================== */
let RHQ = null, RHQ_ABSENT = false;
cidJSON("rh_drhfp.json").then(j => {
  if (j) RHQ = j; else RHQ_ABSENT = true;
  if (String(state.sub).indexOf("rh-") === 0) renderMain();
});

VIEWS["rh-qualif"] = function () {
  const crumbs = ["Ressources humaines", "Qualifications"];
  const tag = "Ressources humaines · qualifications";
  if (!RHQ) return rhiAttente(crumbs, tag, "Qualifications du personnel", RHQ_ABSENT, "Relevé DRHFP");

  const M = RHQ.meta, C = RHQ.recoupement, K = M.controle || {};
  const F = RHQ.familles.slice().sort((a, b) => b.n - a.n);
  const fam = F.some(f => f.nom === window.__rhqFam) ? window.__rhqFam : "*";
  const sel = F.filter(f => f.nom === fam)[0];
  const part = n => cidPct(n / M.total * 100);
  const nonClasse = (RHQ.hors_province || []).filter(h => /^non class/i.test(h.lib))[0];

  const maxFam = F[0].n;
  const barres = '<div class="rh-bars">' + F.map(f =>
    '<div class="rh-bar"><div class="rh-bar-l">' + f.nom + '<span>' + f.metiers.length + ' qualifications</span></div>'
    + '<div class="sup-av-g"><i class="rhi-b1" style="width:' + (f.n / maxFam * 100).toFixed(1) + '%"></i></div>'
    + '<div class="rh-bar-v"><strong>' + rhiNb(f.n) + '</strong><span>' + part(f.n) + '</span></div></div>').join("") + '</div>';

  const liste = (sel ? sel.metiers : RHQ.qualifications).slice().sort((a, b) => b.n - a.n);
  const maxN = Math.max.apply(null, liste.map(m => m.n));
  const tableau = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th class="rhi-l">Qualification</th><th>Agents</th><th>Part de l\'effectif</th><th aria-label="Jauge"></th></tr></thead><tbody>'
    + liste.map(m => '<tr><td class="rhi-l">' + m.lib + '</td><td>' + rhiNb(m.n) + '</td>'
        + '<td>' + part(m.n) + '</td>'
        + '<td class="rhi-jauge-c"><div class="rhi-jauge"><i style="width:' + (m.n / maxN * 100).toFixed(1) + '%"></i></div></td></tr>').join("")
    + '</tbody></table></div>';

  /* Rapprochement par province : ecart = DRHFP moins base des effectifs
     (rh_donnees.json), ecart relatif rapporte a la base des effectifs. */
  const lignes = C.provinces.slice().sort((a, b) =>
    a.ecart_pct == null ? 1 : b.ecart_pct == null ? -1 : b.ecart_pct - a.ecart_pct);
  const app = C.provinces.filter(p => p.ecart_pct != null);
  const abs = app.map(p => Math.abs(p.ecart_pct)).sort((a, b) => a - b);
  const med = abs.length ? (abs.length % 2 ? abs[(abs.length - 1) / 2] : (abs[abs.length / 2 - 1] + abs[abs.length / 2]) / 2) : null;
  const nonApp = C.provinces.filter(p => p.donnees_rh == null);
  const rhProv = id => (typeof RH !== "undefined" && RH) ? (RH.provinces.filter(p => p.id === id)[0] || null) : null;
  const cmpTbl = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th class="rhi-l">Province</th><th>Base des effectifs</th><th>Relevé DRHFP 2026</th><th>Écart</th><th>Écart relatif (%)</th></tr></thead><tbody>'
    + lignes.map(p => '<tr><td class="rhi-l">' + cidProvNom(p.id) + '</td>'
        + '<td>' + rhiNb(p.donnees_rh) + '</td><td>' + rhiNb(p.drhfp) + '</td>'
        + '<td>' + rhiSigne(p.ecart) + '</td><td>' + rhiSigne(p.ecart_pct, 1) + '</td></tr>').join("")
    + '</tbody></table></div>'
    + '<p class="rhi-note">Sur ' + app.length + ' provinces rapprochées, ' + app.filter(p => p.ecart > 0).length
    + ' comptent plus d\'agents au relevé DRHFP et ' + app.filter(p => p.ecart < 0).length + ' en comptent moins. '
    + 'Écart relatif médian en valeur absolue : ' + cidPct(med) + ', maximal : ' + cidPct(abs.length ? abs[abs.length - 1] : null)
    + '. Sur les provinces rapprochées, le relevé DRHFP compte ' + rhiNb(C.total_drhfp) + ' agents et la base des effectifs '
    + rhiNb(C.total_donnees_rh) + ' (' + rhiSigne(C.ecart_pct, 1) + '\u00a0%).</p>'
    + nonApp.map(function (p) {
        const r = rhProv(p.id);
        return '<p class="rhi-note">' + cidProvNom(p.id) + ' n\'est pas rapprochée dans le fichier de recoupement'
          + (r ? ' alors que la base des effectifs compte ' + rhiNb(r.total) + ' agents pour cette province' : '') + '.</p>';
      }).join("");

  return { crumbs: crumbs, html: '<div class="ph"><div class="ph-tag">' + tag + '</div>'
    + '<div class="ph-title">Qualifications du personnel</div>'
    + '<div class="ph-sub">' + rhiNb(M.total) + ' agents répartis en ' + M.n_qualifications + ' qualifications : '
    + rhiNb(M.total_provinces) + ' affectés en province, ' + rhiNb(M.total_hors_province) + ' hors province ('
    + (RHQ.hors_province || []).map(h => h.lib + ' : ' + rhiNb(h.n)).join(" ; ")
    + '). Source : ' + M.source + '.</div></div>'
    + '<div class="content">' + rhFil("rh-qualif")
    + '<div class="kpi-grid">'
    + kpi("Effectif du relevé", rhiNb(M.total), " agents", M.n_qualifications + " qualifications distinctes", "", "flat", "", true)
    + kpi("Première famille de métier", cidPct(F[0].n / M.total * 100), "", F[0].nom + " · " + rhiNb(F[0].n) + " agents", "", "flat", "", true)
    + kpi("Hors province", rhiNb(M.total_hors_province), " agents", part(M.total_hors_province) + " de l'effectif du relevé", "", "flat", "", true)
    + kpi("Non classés", nonClasse ? rhiNb(nonClasse.n) : null, " agents", nonClasse ? part(nonClasse.n) + " de l'effectif, sans qualification renseignée" : "", "", "flat", "", true)
    + '</div>'
    + card("Familles de métier", F.length + " familles regroupant les " + M.n_qualifications + " qualifications", barres, "")
    + '<div class="fn-f">'
    + foncGroupeFiltre("Famille", [{ v: "*", l: "Toutes" }].concat(F.map(f => ({ v: f.nom, l: f.nom }))), "__rhqFam", fam)
    + '</div>'
    + card(sel ? sel.nom : "Les " + M.n_qualifications + " qualifications",
        sel ? rhiNb(sel.n) + " agents, " + part(sel.n) + " de l'effectif" : "Classées par effectif décroissant",
        tableau, "")
    + card("Comparaison des deux relevés d'effectifs", "Effectif par province · base des effectifs de la DRH et relevé DRHFP 2026", cmpTbl, "")
    + card("Limite de la source", M.support,
        '<p class="rhi-note">' + M.note + '</p>'
        + (K.total_imprime != null ? '<p class="rhi-note">Contrôle des totaux : somme des qualifications ' + rhiNb(K.somme_qualifications)
          + ', somme des colonnes ' + rhiNb(K.somme_colonnes) + ', total imprimé ' + rhiNb(K.total_imprime) + '.</p>' : ""), "")
    + '</div>' };
};
