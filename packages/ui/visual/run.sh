#!/usr/bin/env sh
# Regresión visual de @capy/ui dentro de la imagen fijada de Playwright.
#
#   pnpm --filter @capy/ui test:visual          compara contra las baselines
#   pnpm --filter @capy/ui test:visual:update   regenera las baselines
#
# Fuera del contenedor levanta la imagen con Docker: copia el repo (sin node_modules ni
# builds) a un directorio del contenedor, instala deps Linux ahí, corre Playwright y
# devuelve al repo solo las baselines (con --update), el reporte y los resultados.
# Corre con tu uid, así que no deja archivos de root. Dentro de la imagen (CI, o este
# mismo script ya en Docker) corre Playwright directo.
set -eu

IMAGE="mcr.microsoft.com/playwright:v1.63.0-noble"
UPDATE=""
if [ "${1:-}" = "--update" ]; then UPDATE="--update-snapshots"; fi

if [ -d /ms-playwright ]; then
  exec pnpm exec playwright test $UPDATE
fi

UI_DIR=$(cd "$(dirname "$0")/.." && pwd)
REPO=$(cd "$UI_DIR/../.." && pwd)
STORE="${XDG_CACHE_HOME:-$HOME/.cache}/capy-visual/pnpm-store"
mkdir -p "$STORE"
rm -rf "$UI_DIR/playwright-report" "$UI_DIR/test-results"

docker run --rm --ipc=host --init \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp/home -e CI="${CI:-}" -e UPDATE="$UPDATE" \
  -v "$REPO:/src" -v "$STORE:/pnpm-store" \
  "$IMAGE" bash -euc '
    mkdir -p "$HOME" /tmp/work
    tar -C /src --exclude=./.git --exclude=node_modules --exclude=dist --exclude=dist-demo \
      --exclude=playwright-report --exclude=test-results -cf - . | tar -C /tmp/work -xf -
    cd /tmp/work
    # pnpm de "packageManager" en un prefijo propio (el webServer de Playwright lo invoca).
    npm install --global --silent --prefix "$HOME/.npm-global" \
      "$(node -p "require(\"./package.json\").packageManager")"
    export PATH="$HOME/.npm-global/bin:$PATH"
    pnpm install --frozen-lockfile --store-dir /pnpm-store --reporter=append-only >/dev/null
    cd packages/ui
    status=0
    ./node_modules/.bin/playwright test $UPDATE || status=$?
    for d in playwright-report test-results; do
      if [ -d "$d" ]; then cp -r "$d" /src/packages/ui/; fi
    done
    if [ -n "$UPDATE" ]; then
      rm -rf /src/packages/ui/visual/__screenshots__
      cp -r visual/__screenshots__ /src/packages/ui/visual/
    fi
    exit $status
  '
