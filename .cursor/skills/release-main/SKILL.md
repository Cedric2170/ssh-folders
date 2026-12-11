---
name: release-main
description: >-
  Squash la branche dev vers main en un commit vX.Y.Z pour une release
  Marketplace, sans réécrire l'historique détaillé de dev. Utiliser quand
  l'utilisateur demande de pousser une version sur main, release:main,
  publier une release propre, ou préparer la publication Marketplace /
  Open VSX depuis SSH-Folders.
---

# Release main (squash vX.Y.Z)

## Objectif

Sur **SSH-Folders** : `dev` garde le détail (`src/`, tests, `release-main*.sh`, …) ;
`main` = **exactement ce qui part dans le VSIX** + MD publics + **4 scripts publish**
(jamais empaquetés : `.vscodeignore` → `scripts/**`).
Ces `.js` doivent être présents sur `main` : `scripts/vsix-readme.js`, `scripts/prepackage-check.js`, `scripts/vscode-prepublish.js`, `scripts/verify-main-package.js`. La release échoue s'ils manquent.

**Jamais sur `main`** : `src/`, `test/`, `out/test/`, `scripts/release-main*.sh`, bac à sable dev.

**Tag Git** = `v` + `package.json` version.

## Alignement main ↔ VSIX

| Sur `main` (Git) | Dans le VSIX |
|------------------|--------------|
| `out/*.js`, l10n, media, docs, examples, schemas, package.json, README, CHANGELOG | oui |
| `scripts/vsix-readme.js`, `prepackage-check.js`, `vscode-prepublish.js`, `verify-main-package.js` | non (`scripts/**`) |
| `src/`, `test/`, `out/test/` | non |

Publication **recommandée depuis `main`** après `npm ci` : `prepackage-check` + `verify-main-package` refusent `src/` ou `test/` présents.

## Docs publics — règle absolue (tolérance zéro)

`README.md` (What's New) et `CHANGELOG.md` sont **uniquement** pour le public Marketplace :

- Résumé **propre**, orienté utilisateurs / fonctionnalités.
- **Interdit** : messages de commit (`fix:`, `chore:`, …), listes `git log`, `todo.md`, notes perso, jargon de release interne (`release:main`, `read-tree`, …).
- Rédiger **à la main** (ou avec l’agent) la section `## x.y.z` dans `CHANGELOG.md`, puis aligner What's New sur **ce même texte**.
- `vsix/README.md` = journal **interne** seul endroit où les commits peuvent apparaître.
- `npm run package` / `scripts/vsix-readme.js` : recopient What's New **depuis** `CHANGELOG.md` ; **ne génèrent jamais** le public à partir du git log. Si `CHANGELOG.md` n’a pas `## x.y.z`, le package doit **échouer**.

Avant toute release : relire What's New et CHANGELOG comme un utilisateur Marketplace — zéro note interne.

## Version / tag (obligatoire)

1. Si l’utilisateur **n’a pas indiqué** de version (`0.3.0`, `v0.3.0`, etc.) : **lui demander** avant toute action.
2. Normaliser : chiffres seulement `x.y.z` (enlever un `v` initial si présent). Refuser `x.y.z-1`.
3. Le tag sera **`vX.Y.Z`** — même numéro que la version, pas un autre nom.
4. Lire `package.json` → `version` :
   - si différente de la version choisie : **demander confirmation** avant de la modifier, puis aligner `package.json` (et vérifier `CHANGELOG` / What's New **publics**) ;
   - si déjà égale : continuer.
5. Ne jamais inventer de version ni publier sans demande explicite.

## Prérequis (vérifier avant d’exécuter)

1. Version / tag obtenus (étape ci-dessus)
2. Branche courante = `dev` pour **release:main** uniquement
3. Arbre Git propre (pas de modifications non commitées suivies)
4. `package.json` → `version` = **`x.y.z`** choisie
5. `CHANGELOG.md` + **What's New** du `README.md` : résumé public pour cette version (pas de commits / todo)
6. Demande **explicite** de l’utilisateur pour release / push `main` (et pour publish)

## Commandes

Avant toute release réelle : **`npm run release:check`** sur `dev` (préflight + VSIX test, `main` intacte).

```bash
# dev — contrôle sans push main
npm run release:check

# dev — commit vX.Y.Z sur main (worktree) + tag ; branche dev inchangée
npm run release:main -- --tag

# dev — + publish depuis dev (recompile) si demandé
npm run release:main -- --publish

# main — publication (recommandé, arbre = release)
git checkout main && git pull && npm ci
npm run package          # vsix-readme + vsce, sans tsc
npm run publish:vscode
npm run publish:openvsx
```

Scripts : `release-main.sh` + `release-main-tree.sh` — copie vers `main` via worktree
`.release-main-worktree/` ; **interdit** `checkout main` / `git clean` dans le clone
dev (fichiers locaux intouchables). Les scripts `vsix-readme.js`, `prepackage-check.js`,
`vscode-prepublish.js` et `verify-main-package.js` sont copiés sur `main` (hors VSIX).
Après release, vérifier qu'ils sont bien présents sur `main`.

## Workflow agent

```text
Progression:
- [ ] 1) Version fournie ? Sinon demander (tag = v + version)
- [ ] 2) Aligner package.json si besoin (avec accord)
- [ ] 3) Rédiger CHANGELOG.md ## x.y.z (public) + What's New = même contenu
- [ ] 4) Vérifier branche dev + git status propre (fichiers suivis)
- [ ] 5) npm run release:check (sur dev)
- [ ] 6) npm run release:main -- --tag  (publish marketplace depuis main ensuite)
- [ ] 7) Nettoyer todo.md
- [ ] 8) Sur main : npm ci && publish:vscode + publish:openvsx
```

## Nettoyage `todo.md`

Fichier **local** (gitignore). Ne pas le committer. **Jamais** le coller dans README / CHANGELOG.

### Contenu attendu (entre deux releases, sur `dev`)

Ne garder que :

1. **Fait depuis le dernier commit `main`** — cases `[x]` des travaux pas encore livrés sur `main`.
2. **Pas encore fait** — cases `[ ]` ou items ouverts sans case.

**Conserver tous les titres de section** existants (`# Bug`, `# Modifications`, `# Fonctionnalités`, `# Tri`, `# Color`, etc.). Ne pas aplatir le fichier en une seule liste. Ne jamais supprimer un titre, y compris lorsqu'une section n'a plus d'item. Retirer les `[x]` déjà inclus dans la dernière release `main` (changelog / What's New de cette version).

### Après un `release:main` réussi

1. Supprimer toutes les cases `[x]` (désormais livrées avec `vX.Y.Z`).
2. Conserver les items non faits.
3. **Conserver tous les titres de section**, même si la section est vide. Ne pas supprimer les titres.

## Après release

- Continuer le développement sur `dev`
- Nettoyer `todo.md` comme ci-dessus
- Publication : **`main`** + `npm ci` + `npm run publish:vscode` + `npm run publish:openvsx`
- Ne pas force-push `main` ni squash `dev`