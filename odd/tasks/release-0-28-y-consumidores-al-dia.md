# Publicar la 0.28.0 y poner los consumidores al día

Rama `release/ui-0.28.0`, sobre `main` en `de895cbc` (13 commits después de `ui-v0.27.0`).
Runner: vitest (`pnpm check`) + `build` + los dos `check:package` + `build:demo`.
Entrega: `single-pr` — el release es un work unit chico; cada consumidor es su propio commit.

## Specs

- **S1 Hacer todo sin preguntar.** "hace todo vos dale metele full todo". El usuario autorizó
  ejecutar el plan que se le propuso: `pnpm install`, cerrar la 0.28.0, subir los pins y migrar
  `DEMO-ucugestion`.
- **S2 Los demos no son sistemas a mantener.** "son demo son apra ver n oson sistmas relaes a
  mantenre". `DEMO-portal`, `wiki-ucu/demo-kapiuara`, `ucugestion-v2` y `DEMO-ucugestion` son demos:
  van a la última versión mecánicamente, sin negociar una migración cuidadosa. Regla previa del
  usuario que esto confirma: "son demos en si, siempre ultima version".
- **S3 El único consumidor real es `ucu/portal`.** Es el piloto (Redmine Portal UCU 119, ticket
  #20430) y tiene 2 call sites expuestos. Ahí sí vale el flujo `ucu-flujo`: commit `ref #20430`,
  autor y committer `@ucu.edu.ar`, nunca a `develop`, nunca `git add -A`.
- **S4 Hay 13 commits sobre `main` posteriores a `ui-v0.27.0`, cuatro de ellos `feat(ui)`, sin
  sección en el CHANGELOG.** Son los lotes 2–5 del catálogo de slots (`chat` 6 componentes,
  los 5 gráficos, `feedback` 10 bloques, `overlays` 9 bloques) más tres `refactor(demo)` y el gate
  de CSS muerto del demo. La convención del repo sí documenta los lotes de slots: están en 0.18.0.
- **S5 El caret en `0.x` sólo permite patch.** `^0.21.0` es `>=0.21.0 <0.22.0`, así que ningún
  consumidor sube solo. Subir el pin es un paso explícito, no un `pnpm update`.

## Alcance explícito: lo que NO entra

**Los 202 commits sin pushear de 18 ramas de UCU no entran.** No estaban en el plan que el usuario
aprobó, y pushear `feature/20129..20132-sql-nativo-pg` (91 commits), `qa/integracion-2026-11-16`
(61) o `feature/20164-acta-circuito` (21) dispara pipelines sobre un sistema real y, por
`ucu-flujo`, necesita ticket y MR con autorización de merge aparte. Queda señalado, no hecho.

## Tareas

- [x] **T1 (S4) Notas de la 0.28.0 y bump.** Sección del CHANGELOG para los 13 commits y
      `packages/ui/package.json` a `0.28.0`. Ruta: inline. Gate: `format:check` dentro de
      `pnpm check`.
      **Evidencia:** Hecho. Commit `0500532e` en `main`.
- [x] **T2 (S1, S4) El gate completo, a mano.** `pnpm check` + `pnpm build` + `check:package` de
      `ui` y de `access`/`tokens` + `build:demo`. A mano porque las Actions están sin cuota desde el
      21/11. Tomar los dos slots del lock: la máquina es compartida y con uno solo los tests
      sensibles al tiempo fallan por timeout, no por aserción.
      **Evidencia:** Hecho, verde: tsc 0 · lint 0 · format 0 · 5320 tests en 462 archivos · build · los dos `check:package` · `build:demo`. Corrido SIN pnpm: el sello visual incluye `pnpm-lock.yaml` y pnpm 12 reescribe el lock en cada invocación, así que el gate se pone rojo con un mensaje de «baselines viejas» que es falso positivo.
- [x] **T3 (S1) Publicar y taggear.** `pnpm publish` desde el directorio del paquete (no
      `pnpm --filter … publish`), tag `ui-v0.28.0`, push de `main` y del tag por SSH (el PAT no
      tiene escritura sobre el repo). Verificar contra el registry, no contra la línea de éxito:
      `npm publish` devuelve `PUT 202` y la versión tarda en ser consumible.
      **Evidencia:** Hecho y verificado contra el registry: `dist-tags.latest` = 0.28.0 a los 115 s (404 en 22 sondeos de 5 s, después 200), `dist.shasum` 9cca68fb7ca7ee2bf4c4cf598f5cee71e8f97448 idéntico al tarball de `pnpm pack` local. `main` en `0500532e`, tag `ui-v0.28.0`, ambos pusheados por SSH.
- [x] **T4 (S2) Los tres demos chicos a 0.28.0.** `DEMO-portal` (1 call site),
      `wiki-ucu/demo-kapiuara` (4), `ucugestion-v2` (2 `KapiDropdown` + 3 `variant`). Los tres
      tienen una subida a `^0.21.0` empezada y sin commitear: se construye sobre eso.
      **Evidencia:** Hecho. `DEMO-portal`: sin cambio de código, build verde. `wiki-ucu`: `6606413 ref #20403`. `ucugestion-v2`: `3c230ff`.
- [x] **T5 (S3) `ucu/portal` a 0.28.0.** 2 `KapiButton` con `variant` de color. Hay trabajo sin
      commitear de otra sesión (`Perfil.jsx` 226 líneas, `docker/frontend.Dockerfile`): se preserva.
      **Evidencia:** Hecho. `c1702c9 ref #20430`. Los 2 `KapiButton` + un `variant="soft"` que NUNCA fue válido en ninguna versión y no tenía CSS. Se preservó el trabajo previo (`Perfil.jsx`, `docker/frontend.Dockerfile`). Lint: 2 errores previos en `public/tema-inicial.js`, archivo no tocado. Tests: 2 fallas en `UsuarioDetalle.test.jsx` medidas tres veces y son flakes por carga (suite completa a carga 13/16 → 2 fallas; el archivo solo → 12/12; suite a carga 11.44 → 1 falla, timeout).
- [x] **T6 (S2) `DEMO-ucugestion` a 0.28.0.** El caro: 251 `variant` de color (128 `KapiAlert`,
      82 `KapiButton`, 34 `KapiBadge`, 7 `KapiConfirm`), 129 `KapiDropdown` en 38 archivos, 64
      `align` `left`/`right`, 157 `color=`, 1 `status="err"`. Hay 18 archivos modificados sin
      commitear (450 líneas): la subida de `^0.11.0` a `^0.21.0` a medio hacer.
      **Evidencia:** Hecho. `a74e992` (adopción de clases, prerrequisito) + `2ed3f59` (migración). 93 archivos, 1890 líneas de autor, size:exception: el pin cambia una vez y los 93 rompen juntos, ningún corte intermedio compila. Verde: tsc 0 · oxlint 0 · build · 369 clases 0 sin definición · 36 archivos de filtros en URL sin doble escritura.

## Log

- L1 (2026-11-28) Pedido del usuario, verbatim: «hace git pull full de todo y reivsa toods ls
  ocambios y fases o cosas qeu queden epndietes y tal», y después «hace todo vos dale metele full
  todo» y «son demo son apra ver n oson sistmas relaes a mantenre».
- L2 (2026-11-28) **El pull trajo 27 commits de otra máquina: la librería había saltado de 0.22.0 a
  0.27.0** en ocho releases, todas tagueadas y publicadas. Tres son breaking: 0.24.0 (un id que no
  existe no compila), 0.26.0 (215 `@deprecated` borrados + `KapiDropdown`) y 0.27.0 (los alias que
  sólo vivían en prosa del JSDoc, y `align` sin `left`/`right`).
- L3 (2026-11-28) **`node_modules` estaba 5 días atrás del lock** (`.modules.yaml` del 23/11, lock
  del pull de hoy, que incluye un `chore(deps)` de 1219 líneas). Cualquier gate corrido antes del
  `pnpm install` habría dado un verde que no valía. Reconciliado a las 14:14.
- L4 (2026-11-28) **Medir la exposición con `grep` por línea mintió por 32x.** En
  `ucu/portal/frontend` el conteo crudo daba 64 `color=` y parecía una migración grande; atribuyendo
  cada ocurrencia a la etiqueta `<Componente` más cercana hacia atrás, son de **Mantine y lucide**
  (32 `AlertCircle`, 11 `Button`, 5 `ThemeIcon`, 5 `ActionIcon`, 4 `Alert`, 3 `Badge`). Exposición
  real a Kapi: **2**. En JSX multilínea la prop no está en la línea de la etiqueta, y el mismo
  nombre de prop lo usan tres librerías distintas. Mismo filo que el error de método de T26: hay
  que anclar la búsqueda al dueño, no al nombre.
- L5 (2026-11-28) **Sospecha falsa, verificada antes de afirmarla.** `kapi-dropdown` sigue en
  `PENDING_BLOCKS` del gate de cobertura aunque `KapiDropdown` se borró en la 0.26.0, y parecía CSS
  huérfano. No lo es: `KapiTableToolbar.tsx:213` dibuja `.kapi-dropdown` a mano y reusa su menú, y
  el comentario de `overlays.css:6` lo dice explícito. El gate incluso tiene una prueba que caza
  justo eso (`las excepciones siguen siendo ciertas`), y pasa.
- L6 (2026-11-28) **Tres roturas de la migración que el typecheck NO podía ver.** En
  `DEMO-ucugestion`, los 266 errores de `tsc` se bajaron a 0 guiando los arreglos por la salida de
  `tsc` (archivo, línea, columna), no por `grep`. Pero quedaban tres clases de rotura que compilan:
  (1) envolver `options` con `String(o)` arregla 84 sitios y ROMPE los dos donde el array ya traía
  objetos, porque `String(objeto)` es un string válido y renderiza `[object Object]`
  (`opcionesComision()` dejaba el selector de comisiones inservible); (2) en modo chip el rótulo es
  `chipLabel`, y `label` existe igual pero envuelve el select en un `KapiField`: 29 chips quedaron
  con `label` y cambiaban la maqueta sin cambiar el tipo; (3) `onChange` emite `string | null` y
  varios sitios coalescían el valor COMPARADO en vez del que se pasa, con lo que el centinela
  «todas» dejaba de matchear. Las tres se cazaron auditando el diff contra los `.d.ts`, no con el
  compilador. **Un typecheck verde no es una migración verificada.**
- L7 (2026-11-28) **Un script que arregla a ciegas se arregla a sí mismo encima.** Dos veces mi
  propio fixer produjo errores de sintaxis (`<(KapiInput ?? "")`, `(onChange ?? "")=`) porque la
  columna que da `tsc` apuntaba al NOMBRE de la prop, no al identificador con el tipo malo. Peor: el
  `tsc -b` se detiene en el error de sintaxis, así que el conteo bajó a 4 y parecía progreso cuando
  en realidad quedaban 31. Hay que chequear `TS1xxx` aparte antes de leer el conteo como avance.

