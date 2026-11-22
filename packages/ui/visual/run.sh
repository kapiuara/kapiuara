#!/usr/bin/env sh
# Regresión visual de @kapiuara/ui dentro de la imagen fijada de Playwright.
#
#   pnpm --filter @kapiuara/ui test:visual          compara contra las baselines
#   pnpm --filter @kapiuara/ui test:visual:update   regenera las baselines
#
# Las DOS formas, cuando Playwright termina bien, sellan `visual/.fingerprint` con la huella del
# CSS y del demo que se acaban de fotografiar. De eso vive el gate de `scripts/visualFingerprint`,
# que es lo que impide que una baseline quede vieja en silencio (pasó: ver ese archivo).
#
# No acepta otros argumentos. Fuera del contenedor levanta la imagen con Docker (con tu uid,
# así que no deja archivos de root): copia el repo sin node_modules ni builds a un directorio
# del contenedor, instala las deps Linux ahí y se vuelve a llamar adentro. Devuelve al repo
# el reporte, los resultados y, con --update y solo si Playwright terminó bien, las baselines.
# Dentro de la imagen (CI, o la llamada de adentro) corre Playwright directo.
set -eu

# Misma imagen (por digest) que el job `visual` de .github/workflows/ci.yml.
IMAGE="mcr.microsoft.com/playwright@sha256:eff16c30e6f3f4af0a03fa4b706120d5e9b0891c344a27d64559aff5900a4a27" # v1.63.0-noble

case "$#:${1:-}" in
  0:) UPDATE="" ;;
  1:--update) UPDATE="--update" ;;
  *)
    echo "uso: sh visual/run.sh [--update]" >&2
    exit 2
    ;;
esac

if [ -d /ms-playwright ]; then
  cd "$(dirname "$0")/.."
  if [ -z "$UPDATE" ]; then
    exec pnpm exec playwright test
  fi
  # --update en dos pasadas: (1) desde cero, para saber qué baselines existen (las huérfanas
  # quedan afuera); (2) se reponen las viejas que siguen vigentes y solo se reescriben las que
  # cambiaron, así el ruido por debajo del umbral no ensucia el diff con PNG idénticos a la vista.
  OLD=$(mktemp -d)
  if [ -d visual/__screenshots__ ]; then mv visual/__screenshots__ "$OLD/"; fi
  # Si la primera pasada falla o se interrumpe (Ctrl-C, cierre de la terminal), se devuelven las baselines viejas.
  restore() {
    rm -rf visual/__screenshots__
    if [ -d "$OLD/__screenshots__" ]; then mv "$OLD/__screenshots__" visual/; fi
    rm -rf "$OLD"
    echo "ERROR: la actualización falló; las baselines quedaron como estaban." >&2
    exit 1
  }
  trap restore HUP INT TERM
  pnpm exec playwright test --update-snapshots=all || restore
  trap - HUP INT TERM
  if [ -d "$OLD/__screenshots__" ]; then
    for f in visual/__screenshots__/*.png; do
      old="$OLD/__screenshots__/$(basename "$f")"
      if [ -f "$old" ]; then cp "$old" "$f"; fi
    done
  fi
  rm -rf "$OLD"
  exec pnpm exec playwright test --update-snapshots=changed
fi

UI_DIR=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=visual/seal.sh
. "$UI_DIR/visual/seal.sh"
REPO=$(cd "$UI_DIR/../.." && pwd)
STORE="${XDG_CACHE_HOME:-$HOME/.cache}/kapi-visual/pnpm-store"
mkdir -p "$STORE"
rm -rf "$UI_DIR/playwright-report" "$UI_DIR/test-results"

# La huella se calcula ANTES de levantar el contenedor. Playwright fotografía una COPIA del repo
# tomada al arrancar y la corrida dura minutos: sellar después, desde el árbol del host, certificaría
# como fotografiado un CSS editado mientras corría — justo la obsolescencia silenciosa que el gate
# viene a evitar. Se guarda en un temporal y se mueve a su lugar sólo si Playwright terminó bien.
# El `set -eu` de arriba cubre este paso: si el sellado falla (sin git, fuera de un repo), el script
# corta acá y NO levanta el contenedor, en vez de fotografiar y después copiar un sello vacío.
SEAL=$(mktemp)
trap 'rm -f "$SEAL"' EXIT
node "$UI_DIR/scripts/visualFingerprint.mjs" --write "$SEAL" >/dev/null

docker_status=0
docker run --rm --ipc=host --init \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp/home -e CI="${CI:-}" -e UPDATE="$UPDATE" -e KAPI_VISUAL_WORKERS="${KAPI_VISUAL_WORKERS:-}" \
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
    sh visual/run.sh $UPDATE || status=$?
    for d in playwright-report test-results; do
      if [ -d "$d" ]; then cp -r "$d" /src/packages/ui/; fi
    done
    if [ -n "$UPDATE" ]; then
      if [ "$status" -eq 0 ]; then
        rm -rf /src/packages/ui/visual/__screenshots__
        cp -r visual/__screenshots__ /src/packages/ui/visual/
      else
        echo "" >&2
        echo "ERROR: Playwright falló (exit $status); las baselines del repo NO se tocaron." >&2
        echo "Revisá playwright-report/ y corré test:visual:update de nuevo." >&2
      fi
    fi
    exit $status
  ' || docker_status=$?

# Se sella en las dos formas: con --update porque las fotos son nuevas, y sin él porque una corrida
# verde certifica que las que hay siguen valiendo. `docker_status` se llama distinto del `status` de
# adentro del contenedor a propósito: son shells distintos y sólo se tocan por el código de salida.
#
# La compuerta —sellar SÓLO si la corrida pasó— vive en `visual/seal.sh`, que es lo que prueba
# `scripts/visualFingerprint.test.mjs`: las tres ramas, sin docker y sin tocar el sello del repo.
#
# `exit $?` y NO `exit $docker_status`: si la corrida pasó pero el `cp` falló, el código que
# interesa es el del `cp`. Con `$docker_status` ahí, una corrida verde con el sello sin escribir
# salía 0 y nadie se enteraba.
kapi_sellar_si_paso "$docker_status" "$SEAL" "$UI_DIR/visual/.fingerprint" || exit $?
