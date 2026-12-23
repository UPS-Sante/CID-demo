"use strict";
/* ==============================================================
   QUALIFICATIONS · RELEVE DRHFP 2026
   Le jeu DONNEES_RH donne l'effectif par province et par statut, non
   le metier. Le releve de la direction des ressources humaines et de
   la formation professionnelle le donne : trente-huit qualifications
   pour 12 383 agents.
   Les deux releves viennent de la meme direction et ne concordent pas.
   Aucun n'est corrige par l'autre, les deux sont affiches et l'ecart
   est instruit.
============================================================== */
let RHQ = null;
cidJSON("rh_drhfp.json")
  .then(j => { RHQ = j; if (String(state.sub).indexOf("rh-") === 0) renderMain(); }).catch(() => {});

const RHQ_PAL = ["#1F3B5C", "#4B6A8A", "#7A93AC", "#A9B9C8", "#C6C8CB"];

VIEWS["rh-qualif"] = function () {
  const crumbs = ["Ressources humaines", "Qualifications"];
  const et = '<div class="ph"><div class="ph-tag">Ressources humaines · qualifications</div>'
    + '<div class="ph-title">Qualifications du personnel</div>';
  if (!RHQ) return { crumbs: crumbs, html: et + '<div class="ph-sub">Relevé en cours de chargement.</div></div>' };

  const M = RHQ.meta, C = RHQ.recoupement;
  const nb = x => x == null ? "ND" : Math.round(x).toLocaleString("fr-FR").replace(/\u202f|,/g, " ");
  const d1 = x => x == null ? "ND" : String(Math.round(x * 10) / 10).replace(".", ",");
  const fam = window.__rhqFam || "*";
  const F = RHQ.familles;

  /* Familles de metier en barres empilees : trente-huit lignes ne se
     lisent pas, cinq familles oui, et la famille retenue s'ouvre. */
  const W = 860, H = 62;
  let x = 0;
  const ruban = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%">'
    + F.map(function (f, i) {
        const w = f.n / M.total * W;
        const on = fam === f.nom;
        const g = '<g style="cursor:pointer" onclick="window.__rhqFam=\'' + (on ? "*" : f.nom.replace(/'/g, "\\'")) + '\';renderMain()">'
          + '<rect x="' + x.toFixed(1) + '" y="0" width="' + (w - 1.5).toFixed(1) + '" height="34" fill="'
          + RHQ_PAL[i] + '" fill-opacity="' + (fam === "*" || on ? 1 : .42) + '" rx="2">'
          + '<title>' + f.nom + ' · ' + nb(f.n) + ' agents · ' + d1(f.n / M.total * 100) + ' %</title></rect>'
          + (w > 54 ? '<text x="' + (x + w / 2).toFixed(1) + '" y="22" text-anchor="middle" font-size="12" '
            + 'font-weight="700" fill="#fff">' + d1(f.n / M.total * 100) + ' %</text>' : "")
          + '<text x="' + (x + w / 2).toFixed(1) + '" y="50" text-anchor="middle" font-size="10.5" fill="var(--muted)">'
          + (w > 120 ? f.nom.split(" ")[0] : "") + '</text></g>';
        x += w;
        return g;
      }).join("") + '</svg>';

  const sel = F.filter(f => f.nom === fam)[0];
  const liste = (sel ? sel.metiers : RHQ.qualifications.map(q => ({ lib: q.lib, n: q.n })));
  const maxN = Math.max.apply(null, liste.map(m => m.n));
  const tableau = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th>Qualification</th><th>Agents</th><th>Part du corps</th><th></th></tr></thead><tbody>'
    + liste.map(function (m) {
        return '<tr><td style="text-align:left">' + m.lib + '</td><td>' + nb(m.n) + '</td>'
          + '<td>' + d1(m.n / M.total * 100) + ' %</td>'
          + '<td style="width:30%"><div style="height:9px;border-radius:3px;background:#4B6A8A;width:'
          + (m.n / maxN * 100).toFixed(1) + '%"></div></td></tr>';
      }).join("")
    + '</tbody></table></div>';

  /* Recoupement des deux releves : c'est le sens de l'ecart qui compte,
     pas seulement son ampleur. */
  const CMP = C.provinces.filter(p => p.donnees_rh != null).slice()
    .sort((a, b) => b.ecart_pct - a.ecart_pct);
  const cmpTbl = '<div class="si-mx-wrap"><table class="ec-tbl"><thead><tr>'
    + '<th>Province</th><th>DONNEES_RH</th><th>DRHFP 2026</th><th>Écart</th><th>Écart relatif</th></tr></thead><tbody>'
    + CMP.map(function (p) {
        const c = p.ecart > 0 ? "var(--rag-orange)" : "var(--royal)";
        return '<tr><td style="text-align:left">' + p.nom + '</td>'
          + '<td>' + nb(p.donnees_rh) + '</td><td>' + nb(p.drhfp) + '</td>'
          + '<td style="color:' + c + '">' + (p.ecart > 0 ? "+" : "") + nb(p.ecart) + '</td>'
          + '<td style="color:' + c + '">' + (p.ecart_pct > 0 ? "+" : "") + d1(p.ecart_pct) + ' %</td></tr>';
      }).join("")
    + '</tbody></table></div>';

  return {
    crumbs: crumbs,
    html: et + '<div class="ph-sub">' + nb(M.total) + ' agents répartis en ' + M.n_qualifications
      + ' qualifications. ' + nb(M.total_provinces) + ' sont affectés en province, '
      + nb(M.total_hors_province) + ' aux centres universitaires, en formation ou non classés. '
      + 'Relevé de la direction des ressources humaines et de la formation professionnelle, 2026.</div></div>'
      + '<div class="content">'
      + '<div class="kpi-grid">'
      + kpi("Effectif du relevé", nb(M.total), " agents", M.n_qualifications + " qualifications distinctes", "—", "flat", "", true)
      + kpi("Soins infirmiers et obstétricaux", d1(F[0].n / M.total * 100), " %", nb(F[0].n) + " agents, premier corps", "—", "flat", "", true)
      + kpi("Santé publique et prévention", d1(F.filter(f => f.nom.indexOf("Santé publique") === 0)[0].n / M.total * 100), " %",
          nb(F.filter(f => f.nom.indexOf("Santé publique") === 0)[0].n) + " agents pour nutrition, épidémiologie et assainissement", "—", "flat", "orange", true)
      + kpi("Non classés", d1(1573 / M.total * 100), " %", "1 573 agents sans qualification renseignée", "—", "flat", "red", true)
      + '</div>'
      + card("Cinq familles de métier", "Part de l'effectif · cliquer une famille l'ouvre dans le tableau",
          ruban
          + '<div class="fn-lg">' + F.map(function (f, i) {
              return '<span><i style="background:' + RHQ_PAL[i] + '"></i>' + f.nom + ' · ' + nb(f.n) + '</span>';
            }).join("") + '</div>',
          "")
      + card(sel ? sel.nom : "Les trente-huit qualifications",
          sel ? nb(sel.n) + " agents, " + d1(sel.n / M.total * 100) + " % de l'effectif" : "Classées par effectif décroissant",
          tableau,
          "")
      + card("Comparaison des deux relevés d'effectifs",
          "Effectif par province · DONNEES_RH contre relevé DRHFP 2026",
          ''
          + cmpTbl,
          "")
      + aiBox("Ce que le relevé ne permet pas",
          "Le croisement d'une qualification avec une province n'est pas disponible. Le tableau source le porte, "
          + "mais c'est un document scanné : seuls les totaux de ligne et de colonne sont repris ici, parce qu'ils "
          + "se contrôlent l'un l'autre et tombent tous deux sur les " + nb(M.total) + " imprimés. Transcrire la "
          + "matrice complète de trente-huit lignes par vingt-neuf colonnes ferait entrer des erreurs de lecture "
          + "sans moyen de les détecter. Une reprise depuis le fichier source de la direction lèverait la limite.",
          "Limite de la source")
      + '</div>'
  };
};
