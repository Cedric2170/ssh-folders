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
# shellcheck source=release-main-tree.sh
source "$ROOT/scripts/release-main-tree.sh"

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
      echo "  --check    préflight + aperçu arbre main + npm run package (sans push)"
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

  echo ""
  assert_release_scripts_listed "$(release_paths_from_dev)"
  print_release_tree_summary
  extras="$(list_main_extra_paths "$MAIN_CMP" || true)"
  if [[ -n "$extras" ]]; then
    echo ""
    echo "Sur $MAIN_CMP aujourd'hui mais retiré à la prochaine release :"
    echo "$extras" | head -20
    extra_n="$(echo "$extras" | grep -c . || true)"
    if [[ "$extra_n" -gt 20 ]]; then
      echo "  … ($extra_n fichiers au total)"
    fi
  fi
  echo ""
  echo "Fichiers publics modifiés sur dev (vs $MAIN_CMP) :"
  git diff --stat "$MAIN_CMP" dev -- \
    .vscodeignore CHANGELOG.md README.md LICENSE .gitignore \
    package.json package-lock.json package.nls.json \
    package.nls.de.json package.nls.es.json package.nls.fr.json package.nls.it.json \
    docs examples l10n media schemas 2>/dev/null || true
  echo "(out/ sera régénéré à la release — non versionné sur dev.)"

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

echo "→ Release $MSG (copie vers main via worktree — le clone dev reste intact)"
npm run compile

git fetch origin

WT="$ROOT/.release-main-worktree"
if [[ -d "$WT" ]]; then
  git worktree remove -f "$WT" 2>/dev/null || true
fi
git worktree add -f -B main "$WT" origin/main
git -C "$WT" pull --ff-only origin main

(
  cd "$WT"
  apply_release_tree_from_dev "$ROOT"

  if git diff --cached --quiet && git diff --quiet && [[ -z "$(git status --porcelain)" ]]; then
    echo "Rien à pousser : main déjà à jour."
    exit 2
  fi

  git add -A
  git commit -m "$MSG"
  git push origin main
) || {
  status=$?
  git worktree remove -f "$WT" 2>/dev/null || true
  if [[ "$status" -eq 2 ]]; then
    exit 0
  fi
  exit "$status"
}

git worktree remove -f "$WT" 2>/dev/null || true

if [[ "$DO_TAG" -eq 1 ]]; then
  if git rev-parse "refs/tags/v${VERSION}" >/dev/null 2>&1; then
    echo "Tag v${VERSION} existe déjà (local) — non recréé."
  else
    git tag -a "v${VERSION}" -m "v${VERSION}"
  fi
  git push origin "v${VERSION}"
fi

if [[ "$DO_PUBLISH" -eq 1 ]]; then
  echo "→ Publication Marketplace + Open VSX"
  npm run publish:vscode
  npm run publish:openvsx
fi

echo "✓ main mis à jour ($MSG). Branche courante: $(git branch --show-current) (aucun fichier local dev effacé)."