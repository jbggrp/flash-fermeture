# Code de l'appli

| Site | Page servie | Où modifier |
|---|---|---|
| Prototype | `prototype/index.html` | `sources/prototype/` |
| Prototype, espace Bureau | `prototype/bureau/index.html` | `sources/prototype-bureau/` |
| Équipes | `index.html` | `sources/equipes/` |
| Équipes, espace Bureau | `bureau/index.html` | `sources/equipes-bureau/` |
| Ancienne page Évaluations | `evaluations/index.html` | directement dans la page (pas découpée) |

## Modifier l'appli

1. Modifier le ou les fichiers concernés dans `sources/`, jamais une page `index.html` assemblée.
2. Lancer `python3 outils/assembler.py`.
3. Tester la page, puis enregistrer ensemble les sources et la page assemblée.

`python3 outils/assembler.py --verifier` dit si les pages correspondent aux sources.

## Règles du découpage

- Les morceaux sont mis bout à bout dans l'ordre alphabétique de leur nom : le numéro au début du nom fixe la place.
  01-03 en-tête, styles et écrans fixes ; 10-19 configuration, textes et messages ; 20-29 données et outils communs ;
  30-39 accueil et accès ; 40-49 pages d'info ; 50-59 et 70 siège ; 60-69 formulaire et envois ; 90 démarrage.
- Une nouvelle partie = un nouveau fichier numéroté. Tous les `.js` d'un dossier forment un seul script : ils partagent
  leurs variables (le bloc `{` ouvert au début du fichier `20` se ferme dans le `90`), et un `const` / `let` utilisé dès le chargement doit être placé avant.
- Les fichiers `10` à `15` de `sources/prototype/` et de `sources/equipes/` forment ensemble l'objet `CONFIG` : pris seuls, ils ne sont pas du
  JavaScript complet.
- La page reste volontairement un seul fichier : un téléphone ne peut pas mélanger d'anciens et de nouveaux morceaux.

## Passer une nouveauté du prototype au site des équipes

Seulement après validation. Les fichiers portent le même nom des deux côtés : comparer avec
`diff sources/prototype/<fichier> sources/equipes/<fichier>` et ne reporter que ce qui est validé. Garder côté équipes
`prototype: false`, `baseDemandes: "reel"`, les tuiles validées, et les clés de stockage `flash-jbg-…` (sans `proto`).

## Conflit entre deux branches

Régler le conflit dans `sources/`, puis relancer `python3 outils/assembler.py` : il réécrit la page en entier.

## Dépôt public

Jamais de codes d'accès, d'objectifs ni de numéros personnels dans ce dépôt.
