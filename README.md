# CID · Environnement de démonstration

Réplique du Centre d'Intelligence des Données destinée aux présentations et aux
démonstrations fonctionnelles.

## Nature des données

**Les valeurs affichées dans cet environnement sont simulées.** Elles servent à
montrer le fonctionnement des modules et à faire tourner des simulations sur
vingt-quatre mois. Elles n'ont aucune valeur officielle et ne doivent être ni
citées, ni exportées, ni transmises comme des résultats du système de santé.

Les données réelles du MSPP se trouvent sur l'environnement de production :
https://ups-sante.github.io/CID/

## Fonctionnement

La couche de simulation est isolée dans `demoValue()`. Elle intervient uniquement
lorsque la source réelle ne renvoie rien. Les modules alimentés par un export réel
présent dans le dépôt continuent d'afficher ces valeurs.

La génération est déterministe : une même métrique, province et période produit
toujours le même nombre, ce qui permet de rejouer une démonstration à l'identique.
Une petite part des couples reste volontairement non renseignée pour que le
traitement ND demeure visible.

Période couverte : juillet 2024 à juin 2026. L'affichage est borné à juin 2026.

## Organisation des fichiers

- `index.html` : coquille de la page (bandeau, en-tête, barre latérale).
- `assets/css/tokens.css` : couleurs et police, source unique ; les
  graphiques lisent ces jetons via `PAL` (`assets/js/00-socle.js`).
- `assets/js/` : modules chargés dans l'ordre de leur numéro, `99-init.js`
  en dernier. Le formatage des nombres passe par `cidNb`, `cidPct` et
  `cidPctTexte` : ND pour toute absence, mention « hors bornes » au-delà de
  100 %.
- `data/` : jeux de données, lus par `cidJSON()` qui applique le plafond de
  période.
- `AUDIT.md` : audit et refonte de décembre 2026 ; détail par module dans
  `docs/audit/`.

Le site est statique : aucune étape de construction. Pour le consulter en
local, servir le dossier avec un serveur web simple (par exemple
`python3 -m http.server`), car les navigateurs bloquent la lecture des
fichiers JSON ouverts directement depuis le disque.

## Retour au réel

Quand un export réel arrive, il suffit de le déposer dans le dépôt de production.
Aucune modification de cet environnement n'est nécessaire.
