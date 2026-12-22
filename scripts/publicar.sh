#!/usr/bin/env bash
# Hace PÚBLICO el repositorio y activa GitHub Pages (la web se publica desde GitHub Actions).
# Irreversible en la práctica (el código queda visible): por eso no forma parte de 'make todo'.
set -euo pipefail
command -v gh >/dev/null || { echo "Falta la CLI de GitHub (gh)"; exit 1; }
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)
read -r -p "Se va a hacer PÚBLICO $REPO y activar GitHub Pages. ¿Seguir? [s/N] " r
[[ "$r" == "s" || "$r" == "S" ]] || { echo "Cancelado"; exit 1; }
gh repo edit "$REPO" --visibility public --accept-visibility-change-consequences
# Pages con origen "GitHub Actions" (el job 'pages' de .github/workflows/ci.yml despliega web/)
gh api -X POST "repos/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 \
  || gh api -X PUT "repos/$REPO/pages" -f build_type=workflow >/dev/null
gh workflow run ci.yml --ref "$(git rev-parse --abbrev-ref HEAD)"
echo "Hecho. En unos minutos la web estará en: https://${REPO%%/*}.github.io/${REPO#*/}/"
