# Release a mano de un paquete de kapiuara

Lo normal es `pnpm release <paquete> --dry-run` hasta verde, taggear y `pnpm release <paquete>`
(`packages/ui/scripts/release.sh`). Estos son **los mismos pasos que corre el script**, en el mismo
orden, para publicar sin él si vuelve a fallar. Si cambia uno, cambia el otro:
`scripts/release.test.mjs` exige que los comandos clave aparezcan en los dos.

El gate **no es la suite completa** (decisión del dueño, 2026-12-13): typecheck, lint, formato,
build, `check:package` y los tests de lo que cambió desde el release anterior del paquete. La suite
entera la corre el CI.

Los ejemplos usan `PKG=ui` y `VERSION=2.27.1`; cambialos por los tuyos. Todo se corre desde la raíz
del monorepo, en un worktree limpio basado en `origin/main`.

## 1. Partir de main al día

```sh
PKG=ui
VERSION=2.27.1
TAG="$PKG-v$VERSION"
git fetch origin
git rebase origin/main
```

Otro agente puede haber publicado mientras trabajabas: si `origin/main` ya trae tu número, tomá el
siguiente libre.

## 2. Confirmar que la versión está libre

```sh
curl -sS -o /dev/null -w '%{http_code}\n' "https://registry.npmjs.org/@kapiuara%2F$PKG/$VERSION"
```

`404` = libre. `200` = ya existe (las versiones son inmutables: elegí otra). Cualquier otro código:
no se sabe, no se publica.

## 3. Chequeos

```sh
PREV=$(git describe --tags --abbrev=0 --match "$PKG-v*" --exclude "$TAG" HEAD)
pnpm --filter @kapiuara/tokens build
pnpm --filter "@kapiuara/$PKG" typecheck
pnpm --filter "@kapiuara/$PKG" lint
pnpm --filter "@kapiuara/$PKG" format:check
CAMBIOS=$(git diff --name-only --diff-filter=d "$PREV" HEAD -- "packages/$PKG" \
  | sed "s|^packages/$PKG/||" \
  | grep -E '\.(ts|tsx|mjs|js|css)$' \
  | grep -vE '(^|/)(vite|vitest)[^/]*\.config\.' || true)
(cd "packages/$PKG" && pnpm exec vitest related --run $CAMBIOS)
(cd "packages/$PKG" && pnpm exec vitest run scripts)
```

- Con `CAMBIOS` vacío, saltear el `vitest related` (sin archivos corre todo).
- **Nunca** pasar `package.json` ni una config de vite/vitest a `vitest related`: son
  `forceRerunTriggers` y disparan la suite entera.
- `vitest run scripts` son los gates del repo (README, CHANGELOG, API pública, huella visual…): leen
  archivos con `fs` y `related` no los asocia a nada.
- Si tocaste CSS o el demo, el gate de la huella visual (`scripts/visualFingerprint.test.mjs`) pide
  `pnpm --filter @kapiuara/ui test:visual:update` (Docker) y commitear los PNG y el sello.

## 4. Bump y commit de release

Subir `version` en `packages/$PKG/package.json`, pasar la sección del CHANGELOG a `## $VERSION — <fecha>`
y commitear solo eso:

```sh
git add "packages/$PKG/package.json" "packages/$PKG/CHANGELOG.md"
git commit -m "chore($PKG): preparar @kapiuara/$PKG $VERSION para publicar"
```

## 5. Build y paquete

```sh
pnpm build
pnpm --filter "@kapiuara/$PKG" check:package
```

`check:package` verifica el tarball (techos de bytes, `attw`, `/logic`): atrapó defectos que llegaron
en verde hasta el release. Correrlo **antes** de taggear: un tag que no pasa no se mueve, se quema.

## 6. Fast-forward a main por SSH

```sh
git remote get-url origin   # git@github.com:kapiuara/kapiuara.git (SSH; el PAT no tiene escritura)
git fetch origin
git merge-base --is-ancestor origin/main HEAD && git push --no-verify origin HEAD:main
```

Si `--is-ancestor` falla, alguien empujó: volver al paso 1. Nunca `--force`.

## 7. Tag

```sh
git status --porcelain      # tiene que estar vacío
git tag -a "$TAG" -m "@kapiuara/$PKG $VERSION"
git push --no-verify origin "$TAG"
```

`HEAD` == tag == `origin/main`, árbol limpio: lo que sale al registro es el commit que nombra el tag.

## 8. Publicar

```sh
(cd "packages/$PKG" && pnpm publish --no-git-checks --access public)
```

- Desde el directorio del paquete, **nunca** `pnpm --filter … publish` (saltea en silencio una
  versión que ya existe y termina en verde sin publicar).
- `prepublishOnly` reconstruye `dist`: no sale un build viejo.
- El token vive en `~/.npmrc`. No imprimirlo.
- Un `409 Cannot publish over previously staged version` **no es un fallo**: la versión ya está en
  camino. No republicar; seguir al paso 9.

## 9. Verificar el registro

```sh
curl -sS -o /dev/null -w '%{http_code}\n' "https://registry.npmjs.org/@kapiuara%2F$PKG/$VERSION"
curl -sS -H "Accept: application/vnd.npm.install-v1+json" "https://registry.npmjs.org/@kapiuara%2F$PKG" \
  | grep -o "\"$VERSION\"" | head -1
```

- `npm view` no sirve: sale cacheado de la CDN.
- Un `404` en los primeros minutos es propagación, no fallo. Reintentar cada 15 s; la 1.0.0 tardó
  150 s y la 2.26.1 más: **nunca republicar**.
- La URL de la versión puede dar `200` antes de que el packument abreviado (el que lee
  `pnpm add`/`npm install`) la liste: si un consumidor dice `No matching version found`, esperar a que
  la segunda línea imprima la versión y recién entonces instalar.
