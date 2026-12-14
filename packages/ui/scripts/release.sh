#!/bin/sh
# Release a mano de un paquete de kapiuara, con el MISMO gate que `.github/workflows/release.yml`.
#
# Existe porque el workflow lleva tres releases seguidos sin publicar: sin cuota de Actions los jobs
# mueren en segundos sin asignar runner, y con el PAT devolviendo 404 sobre la org no se pueden ni
# mirar las corridas ni despachar el workflow. Cuando eso pasa, el release se corta a mano — y
# repetir doce pasos de memoria es justo como se publica "lo que había en la máquina de alguien".
# Esto es esa secuencia, escrita una vez.
#
#   pnpm release <paquete> [--dry-run]
#
# `--dry-run` corre TODOS los guards y el gate, y frena justo antes de publicar. Es la forma de
# probar el script sin quemar un número de versión. El gate NO es la suite completa: typecheck, lint,
# formato, build, `check:package` y los tests de lo que cambió desde el tag anterior. Los mismos pasos,
# para hacerlos sin el script, están en `packages/ui/RELEASE.md`: si cambia uno, cambia el otro.
#
# Lo que NO hace, a propósito: no sube la versión, no escribe el CHANGELOG, no crea el tag y no lo
# empuja. Esas son decisiones, y el commit de release ya las dejó tomadas antes de llegar acá.

set -eu

# Tres niveles: packages/ui/scripts -> raíz del monorepo. Vive acá, y no en una carpeta propia de
# la raíz, porque es donde el repo ya guarda sus scripts de alcance monorepo (`rename-brand` y
# compañía) y porque así su test entra en el proyecto `logic` de vitest, que mira `scripts/**/*.test.mjs`.
RAIZ=$(CDPATH='' cd -- "$(dirname -- "$0")/../../.." && pwd)
cd "$RAIZ"

PKG=${1:-}
DRY=${2:-}

if [ -z "$PKG" ]; then
  echo "uso: pnpm release <paquete> [--dry-run]" >&2
  echo "     paquetes: $(ls packages | tr '\n' ' ')" >&2
  exit 2
fi

if [ ! -f "packages/$PKG/package.json" ]; then
  echo "ERROR: no existe packages/$PKG/package.json" >&2
  exit 1
fi

paso() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fallo() { printf '\033[31mERROR: %s\033[0m\n' "$1" >&2; exit 1; }

VERSION=$(node -p "require('./packages/$PKG/package.json').version")
TAG="$PKG-v$VERSION"

paso "Paquete @kapiuara/$PKG · versión $VERSION · tag esperado $TAG"

# ---------------------------------------------------------------- Guard 1: el tag existe y coincide
# El workflow saca la versión DEL TAG y la compara contra el package.json. Acá se hace al revés
# —se parte del package.json y se exige que exista ese tag— porque a mano el riesgo no es taggear
# mal: es publicar un árbol que nadie taggeó, y que después nadie pueda decir qué commit salió.
# En `--dry-run` el tag NO es obligatorio, y la razón salió de usar el script: el gate puede fallar,
# y cada arreglo mueve HEAD e invalida el tag, así que taggear primero quema un número de versión por
# iteración. El orden sano es dry-run hasta verde, taggear, publicar.
paso "Guard 1: el tag $TAG existe y apunta a este commit"
if ! git rev-parse -q --verify "refs/tags/$TAG" >/dev/null 2>&1; then
  [ "$DRY" = "--dry-run" ] \
    || fallo "no existe el tag $TAG. Creálo sobre el commit de main que querés publicar: git tag -a $TAG -m \"@kapiuara/$PKG $VERSION\""
  echo "   (dry-run) todavía no existe el tag $TAG; se verifica el resto igual"
else
  TAG_COMMIT=$(git rev-parse "$TAG^{commit}")
  HEAD_COMMIT=$(git rev-parse HEAD)
  if [ "$TAG_COMMIT" != "$HEAD_COMMIT" ]; then
    [ "$DRY" = "--dry-run" ] \
      || fallo "HEAD ($(git rev-parse --short HEAD)) no es el commit del tag ($(git rev-parse --short "$TAG^{commit}")). Hacé checkout del tag."
    echo "   (dry-run) el tag $TAG apunta a $(git rev-parse --short "$TAG^{commit}") y HEAD es $(git rev-parse --short HEAD)"
  else
    echo "   OK  tag y HEAD son $(git rev-parse --short HEAD)"
  fi
fi

# ------------------------------------------------- El árbol limpio y publicado == lo que está en git
# Sin esto, "se publicó el commit X" es mentira: sale lo que haya en el disco.
paso "El árbol está limpio y sincronizado con el remoto"
if [ -n "$(git status --porcelain)" ]; then
  [ "$DRY" = "--dry-run" ] \
    || fallo "hay cambios sin commitear; un publish local sin esto publica lo que había en la máquina de alguien:
$(git status --short)"
  echo "   (dry-run) AVISO: hay cambios sin commitear, así que lo que se verifica NO es lo que se"
  echo "             publicaría. Sirve para iterar; antes de publicar hay que commitear y repetir."
else
  echo "   OK  árbol limpio"
fi

git fetch -q origin main || fallo "no se pudo traer origin/main del remoto"

# Sin el `else rc=$?` esto confundía dos cosas distintas: `--is-ancestor` devuelve 1 cuando el commit
# NO es ancestro, pero >1 cuando git falló (una ref que no existe, un repo roto). Mandar los dos al
# mismo mensaje hacía que un error de git se reportara como "no está en main", que manda a buscar al
# lugar equivocado.
if git merge-base --is-ancestor HEAD origin/main; then
  echo "   OK  el commit está en origin/main"
else
  rc=$?
  [ "$rc" -eq 1 ] \
    || fallo "git merge-base falló (exit $rc); no se puede saber si el commit está en origin/main"
  [ "$DRY" = "--dry-run" ] \
    || fallo "este commit no está en origin/main. Un release sale de main, no de una rama suelta."
  echo "   (dry-run) este commit todavía no está en origin/main"
fi

# -------------------------------------------------------- Guard 2: la versión no está publicada ya
# Falla cerrado: cualquier respuesta que no sea 404 ni 200 frena. Si no se puede saber, no se publica.
paso "Guard 2: @kapiuara/$PKG@$VERSION no está publicada todavía"
CODE=$(curl -sS -o /dev/null -w '%{http_code}' "https://registry.npmjs.org/@kapiuara%2F$PKG/$VERSION")
case "$CODE" in
  404) echo "   OK  libre en el registro (HTTP 404)" ;;
  200) fallo "@kapiuara/$PKG@$VERSION YA está publicada; las versiones de npm son inmutables" ;;
  *)   fallo "el registro contestó HTTP $CODE; no se puede saber si existe, así que no se publica" ;;
esac

# ------------------------------------------------------------------------------ El gate, acotado
# Decisión del dueño (2026-12-13): el release NO corre la suite completa (`pnpm check`). Corre lo que
# cubre a TODO el paquete y es barato —typecheck, lint, formato, build y `check:package`— y de los
# tests sólo los que tocan lo que cambió desde el release anterior del mismo paquete (el tag
# `<paquete>-v*` alcanzable más reciente que no sea este), más los gates del repo (`scripts/`), que
# leen archivos con `fs` y `vitest related` no los asocia a nada. La suite entera la corre el CI.
# La regresión visual no la corría el script y sigue sin correrla (va con Docker, `test:visual`).
PREV=$(git describe --tags --abbrev=0 --match "$PKG-v*" --exclude "$TAG" HEAD 2>/dev/null) \
  || fallo "no hay un tag $PKG-v* anterior desde donde medir qué cambió; corré los tests a mano"

paso "Gate: typecheck, lint y formato de @kapiuara/$PKG"
pnpm --filter @kapiuara/tokens build
pnpm --filter "@kapiuara/$PKG" typecheck
pnpm --filter "@kapiuara/$PKG" lint
pnpm --filter "@kapiuara/$PKG" format:check

# Sólo fuente que vitest puede seguir por imports. NUNCA `package.json` ni configs de vite/vitest:
# están en los `forceRerunTriggers` de vitest y, pasados a `vitest related`, disparan la suite entera
# (el bump de versión cambia el `package.json` en TODOS los releases).
paso "Gate: tests de lo que cambió desde $PREV"
CAMBIOS=$(git diff --name-only --diff-filter=d "$PREV" HEAD -- "packages/$PKG" \
  | sed "s|^packages/$PKG/||" \
  | grep -E '\.(ts|tsx|mjs|js|css)$' \
  | grep -vE '(^|/)(vite|vitest)[^/]*\.config\.' || true)
if [ -z "$CAMBIOS" ]; then
  echo "   no cambió fuente con tests desde $PREV"
else
  printf '%s\n' "$CAMBIOS" | sed 's/^/   · /'
  # shellcheck disable=SC2086 # una ruta por palabra, a propósito: los nombres no llevan espacios
  ( cd "packages/$PKG" && pnpm exec vitest related --run $CAMBIOS )
fi
if [ -d "packages/$PKG/scripts" ] && ls "packages/$PKG"/scripts/*.test.mjs >/dev/null 2>&1; then
  paso "Gate: los gates del repo (scripts/*.test.mjs)"
  ( cd "packages/$PKG" && pnpm exec vitest run scripts )
fi

paso "Gate: pnpm build"
pnpm build

paso "Gate: check:package sobre el tarball de @kapiuara/$PKG"
pnpm --filter "@kapiuara/$PKG" check:package

# ------------------------------------------------------------------------------------- El publish
if [ "$DRY" = "--dry-run" ]; then
  paso "DRY RUN: todo el gate pasó. NO se publicó nada."
  echo "   Para publicar de verdad: pnpm release $PKG"
  exit 0
fi

# `pnpm publish` desde el directorio del paquete, NUNCA `pnpm --filter … publish`: la forma filtrada
# SALTEA en silencio un paquete cuya versión ya existe ("There are no new packages that should be
# published") y termina en VERDE sin publicar nada. El `prepublishOnly` reconstruye `dist` acá, así
# que no se puede publicar un build viejo. `--no-git-checks` porque el checkout de un tag es un HEAD
# desacoplado y pnpm si no rechaza publicar.
# El 409 de staging NO es un fallo del release, y tratarlo como tal hace perder un número de
# versión por nada. npm publica en dos fases: si la primera entró y falta el commit del lado del
# registro, un intento posterior contesta `409 Cannot publish over previously staged version` — y eso
# significa que la versión YA está en camino, no que haya que republicarla. Pasó en la 0.20.0 y
# volvió a pasar acá con `access@1.0.2`: se resolvió solo. Así que un 409 de staging cae a la
# verificación de abajo, que es la que decide; cualquier otro error sí frena.
paso "Publicando @kapiuara/$PKG@$VERSION"
SALIDA_PUBLISH=$( cd "packages/$PKG" && pnpm publish --no-git-checks --access public 2>&1 ) && PUB_RC=0 || PUB_RC=$?
printf '%s\n' "$SALIDA_PUBLISH"
if [ "$PUB_RC" -ne 0 ]; then
  case "$SALIDA_PUBLISH" in
    *"previously staged version"*)
      echo ""
      echo "   AVISO: npm contestó 409 «previously staged version». Eso quiere decir que la versión"
      echo "   ya entró en su fase de staging y le falta el commit del registro. NO se republica:"
      echo "   se espera y se vuelve a leer, que es lo que hace el paso siguiente."
      ;;
    *) fallo "el publish falló y no es un staging en curso; mirá la salida de arriba" ;;
  esac
fi

# --------------------------------------------------------------------- Verificar contra el registro
# `npm view` NO sirve: después de escribir, el packument sale cacheado de la CDN y `no-cache` no la
# saltea. Se lee la URL de la versión. Un 404 al principio es propagación, no fallo: se espera y se
# relee, NUNCA se republica (las versiones son inmutables y el segundo intento falla por duplicado).
paso "Verificando contra el registro (la propagación puede tardar un par de minutos)"
i=0
while [ $i -lt 40 ]; do
  CODE=$(curl -sS -o /dev/null -w '%{http_code}' "https://registry.npmjs.org/@kapiuara%2F$PKG/$VERSION")
  if [ "$CODE" = "200" ]; then
    printf '\033[32m   OK  @kapiuara/%s@%s visible tras %ss\033[0m\n' "$PKG" "$VERSION" "$((i * 15))"
    curl -sS -H "Accept: application/vnd.npm.install-v1+json" "https://registry.npmjs.org/@kapiuara/$PKG" \
      | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log('   dist-tag latest:', JSON.parse(s)['dist-tags'].latest))"
    exit 0
  fi
  i=$((i + 1))
  sleep 15
done
echo ""
echo "AVISO: npm aceptó el publish pero el registro todavía no sirve la versión tras $((i * 15))s."
echo "Eso es propagación de la CDN. NO republiques: volvé a leer"
echo "  https://registry.npmjs.org/@kapiuara%2F$PKG/$VERSION"
exit 1
