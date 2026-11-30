#!/usr/bin/env bash
# Squash de dev → main en un commit vX.Y.Z, puis retour sur dev.
# Usage:
#   npm run release:main
#   npm run release:main -- --check
#   npm run release:main -- --tag
#   npm run release:main -- --publish
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DO_TAG=0
DO_PUBLISH=0
DO_CHECK=0
for arg in "$@"; do
  case "$arg" in
    --check) DO_CHECK=1 ;;
    --tag) DO_TAG=1 ;;
    --publish) DO_TAG=1; DO_PUBLISH=1 ;;
    -h|--help)
      echo "Usage: npm run release:main [-- --check] [-- --tag] [-- --publish]"
      echo "  --check    préflight + diff dev/main + npm run package (sans toucher main)"
      echo "  --tag      crée et pousse le tag vX.Y.Z"
      echo "  --publish  tag + npm run publish:vscode + publish:openvsx"
      echo ""
      echo "Raccourci: npm run release:check  (= release:main -- --check)"
      exit 0
      ;;
    *)
      echo "Option inconnue: $arg" >&2
      exit 1
      ;;
  esac
done

if [[ "$DO_CHECK" -eq 1 && ( "$DO_TAG" -eq 1 || "$DO_PUBLISH" -eq 1 ) ]]; then
  echo "Incompatible: --check n'utilise pas --tag ni --publish." >&2
  exit 1
fi

VERSION="$(node -p "require('./package.json').version")"
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Version publiable requise (x.y.z). Actuelle: $VERSION" >&2
  echo "Les builds locaux x.y.z-1 ne doivent pas partir sur main." >&2
  exit 1
fi

BRANCH="$(git branch --show-current)"
if [[ "$BRANCH" != "dev" ]]; then
  echo "Être sur la branche dev (actuelle: $BRANCH)." >&2
  exit 1
fi

# Ignorer les non suivis (todo local, etc.) : seuls les fichiers suivis bloquent.
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "Arbre de travail non propre. Commit ou stash d'abord." >&2
  git status -sb >&2
  exit 1
fi

if ! git rev-parse --verify main >/dev/null 2>&1; then
  echo "Branche main introuvable." >&2
  exit 1
fi

MSG="v${VERSION}"

if [[ "$DO_CHECK" -eq 1 ]]; then
  echo "→ Contrôle release $MSG (aucun push sur main)"
  git fetch origin

  MAIN_CMP="main"
  if git rev-parse --verify origin/main >/dev/null 2>&1; then
    MAIN_CMP="origin/main"
  fi

  if git diff --quiet "${MAIN_CMP}^{tree}" "dev^{tree}"; then
    echo "Arbres identiques : rien à squash sur main ($MAIN_CMP)."
  else
    echo ""
    echo "Fichiers qui changeraient sur main (dev vs $MAIN_CMP) :"
    git diff --stat "$MAIN_CMP" dev || true
    echo ""
    if git merge-base --is-ancestor "$MAIN_CMP" dev 2>/dev/null; then
      echo "Commits sur dev absents de $MAIN_CMP (aperçu) :"
      git log --oneline "${MAIN_CMP}..dev" | head -25
      if [[ "$(git rev-list --count "${MAIN_CMP}..dev")" -gt 25 ]]; then
        echo "  … ($(git rev-list --count "${MAIN_CMP}..dev") commits au total)"
      fi
    else
      echo "(Historiques non liés : seul le diff fichier ci-dessus reflète le squash read-tree.)"
    fi
  fi

  echo ""
  echo "→ Génération VSIX + synchro CHANGELOG → README (What's New) + vsix/README"
  npm run package

  VSIX="vsix/ssh-folders-${VERSION}.vsix"
  echo ""
  echo "✓ Contrôle terminé. Branche courante: dev."
  if [[ -f "$VSIX" ]]; then
    echo "  Artefact: $VSIX ($(du -h "$VSIX" | cut -f1))"
  else
    echo "  Artefact attendu: $VSIX (fichier absent — vérifier vsce)." >&2
    exit 1
  fi
  if [[ -n "$(git status --porcelain README.md vsix/README.md 2>/dev/null)" ]]; then
    echo "  README.md et/ou vsix/README.md modifiés : committer sur dev avant release:main."
  fi
  echo "  Puis: npm run release:main -- --tag  (ou --publish)"
  exit 0
fi

echo "→ Release $MSG (squash dev → main)"

git fetch origin
git checkout main
git pull --ff-only origin main

# Remplace l'arbre de main par celui de dev (1 commit), sans merge.
# Les historiques n'ont souvent plus d'ancêtre commun après des squash
# successifs : `merge --squash` échoue ou produit des conflits add/add.
if git diff --quiet "main^{tree}" "dev^{tree}"; then
  echo "Rien à squash : main a déjà le même contenu que dev."
  git checkout dev
  exit 0
fi

git read-tree -u --reset "dev^{tree}"
git commit -m "$MSG"
git push origin main

if [[ "$DO_TAG" -eq 1 ]]; then
  if git rev-parse "refs/tags/v${VERSION}" >/dev/null 2>&1; then
    echo "Tag v${VERSION} existe déjà (local) — non recréé."
  else
    git tag -a "v${VERSION}" -m "v${VERSION}"
  fi
  git push origin "v${VERSION}"
fi

git checkout dev

if [[ "$DO_PUBLISH" -eq 1 ]]; then
  echo "→ Publication Marketplace + Open VSX"
  npm run publish:vscode
  npm run publish:openvsx
fi

echo "✓ main mis à jour ($MSG). Branche courante: dev."