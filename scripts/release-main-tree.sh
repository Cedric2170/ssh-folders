#!/usr/bin/env bash
# Arbre « main » = contenu Marketplace (comme le VSIX) + docs utilisateur — pas le dépôt dev.
set -euo pipefail

# Scripts .js requis sur main pour package / publish (hors VSIX via .vscodeignore scripts/**).
release_scripts_on_main() {
  printf '%s\n' \
    scripts/vsix-readme.js \
    scripts/prepackage-check.js \
    scripts/vscode-prepublish.js \
    scripts/verify-main-package.js
}

is_release_script_on_main() {
  local path="$1"
  local allowed
  while IFS= read -r allowed; do
    if [[ "$path" == "$allowed" ]]; then
      return 0
    fi
  done < <(release_scripts_on_main)
  return 1
}

# Échoue si un script package / publish manque dans la liste prévue pour main.
assert_release_scripts_listed() {
  local listed="$1"
  local script
  while IFS= read -r script; do
    if ! printf '%s\n' "$listed" | grep -Fxq "$script"; then
      echo "Script requis absent de l'arbre main : $script" >&2
      exit 1
    fi
  done < <(release_scripts_on_main)
}

# Échoue si un script package / publish manque sur le disque du worktree main.
assert_release_scripts_present() {
  local script
  while IFS= read -r script; do
    if [[ ! -f "$script" ]]; then
      echo "Script requis absent sur main : $script" >&2
      exit 1
    fi
  done < <(release_scripts_on_main)
}

# Chemins versionnés sur dev à recopier sur main (hors out/, produit par compile).
release_paths_from_dev() {
  git ls-tree -r --name-only dev^{tree} | while IFS= read -r path; do
    case "$path" in
      src/*|test/*|.cursor/*|.vscode/*|vsix/*) continue ;;
      scripts/*)
        if is_release_script_on_main "$path"; then
          printf '%s\n' "$path"
        fi
        continue
        ;;
      AGENTS.md|dev.md|tsconfig.json) continue ;;
      .editorconfig|.gitattributes|.cursorignore) continue ;;
      todo.md|todo_*.md) continue ;;
      backup/*) continue ;;
      *) printf '%s\n' "$path" ;;
    esac
  done
}

release_path_count() {
  release_paths_from_dev | wc -l | tr -d ' '
}

# À lancer dans un **worktree `main` dédié** (pas dans le clone dev).
# $1 = racine du dépôt dev (pour copier out/ compilé — sans toucher aux fichiers locaux dev).
# Sur main uniquement : retire les chemins suivis obsolètes de l’index, copie depuis dev^{tree}.
apply_release_tree_from_dev() {
  local dev_root="${1:?racine du dépôt dev}"
  if [[ "$(git branch --show-current)" != "main" ]]; then
    echo "apply_release_tree_from_dev : worktree sur branche main requis." >&2
    exit 1
  fi
  if ! git -C "$dev_root" rev-parse --verify dev >/dev/null 2>&1; then
    echo "Branche dev introuvable dans $dev_root." >&2
    exit 1
  fi

  while IFS= read -r f; do
    [[ -n "$f" ]] || continue
    git rm -rf -- "$f"
  done < <(git ls-files 2>/dev/null || true)

  local planned
  planned="$(release_paths_from_dev)"
  assert_release_scripts_listed "$planned"

  printf '%s\n' "$planned" | while IFS= read -r path; do
    [[ -n "$path" ]] || continue
    git checkout dev -- "$path"
  done

  # Recopie explicite : ces .js doivent rester sur main pour package et publish.
  local script
  while IFS= read -r script; do
    git checkout dev -- "$script"
  done < <(release_scripts_on_main)
  assert_release_scripts_present

  local out_src="$dev_root/out"
  if [[ ! -d "$out_src" ]] || [[ -z "$(find "$out_src" -maxdepth 1 -name '*.js' -print -quit 2>/dev/null)" ]]; then
    echo "out/ manquant sur dev — depuis dev : npm run compile." >&2
    exit 1
  fi

  rm -rf out
  mkdir -p out
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --exclude='test/' --exclude='*.map' "$out_src/" out/
  else
    cp -R "$out_src/." out/
    rm -rf out/test
    find out -name '*.map' -delete 2>/dev/null || true
  fi
  git add -f out/
}

print_release_tree_summary() {
  echo "Contenu prévu sur main (~$(release_path_count) fichiers versionnés + out/*.js) :"
  echo "  extension : package.json, out/, l10n/, media/, schemas/, examples/"
  echo "  docs publiques : README.md, CHANGELOG.md, docs/"
  echo "  scripts : vsix-readme, prepackage-check, vscode-prepublish, verify-main-package"
  echo "  exclu : src/, test/, release scripts, .cursor/, dev.md, AGENTS.md, vsix/, …"
}

# Fichiers présents sur ref mais hors politique main (ex. ancien squash intégral).
list_main_extra_paths() {
  local ref="${1:?ref}"
  git ls-tree -r --name-only "${ref}^{tree}" 2>/dev/null | while IFS= read -r path; do
    case "$path" in
      src/*|test/*|.cursor/*|.vscode/*|vsix/*) printf '%s\n' "$path" ;;
      scripts/*)
        case "$path" in
          scripts/vsix-readme.js|scripts/prepackage-check.js|scripts/vscode-prepublish.js|scripts/verify-main-package.js) ;;
          *) printf '%s\n' "$path" ;;
        esac
        ;;
      AGENTS.md|dev.md|tsconfig.json|todo.md|todo_*.md) printf '%s\n' "$path" ;;
      .editorconfig|.gitattributes|.cursorignore) printf '%s\n' "$path" ;;
    esac
  done
}