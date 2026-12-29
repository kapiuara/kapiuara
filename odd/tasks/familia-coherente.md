# Que todo se vea de la misma familia

Objetivo: los defectos de coherencia que el dueño vio recorriendo el demo el 2026-12-03. Rama
`fix/familia-coherente` desde `main` (0.44.0). Runner: vitest (`pnpm check`), visual en Docker.

## Specs

- **S1** — «aunque colores y demás sea distinto la idea es tener algo que digas "ah mirá es de la misma
  familia" tipo "esto es kapiuara"».
- **S2** — Marco institucional: «los botones aparezcan en cualquier lado o sea eso de acciones no sé ni qué
  es». Causa medida: `.kapi-appbar { height: 100% }` estira la barra al alto de su contenedor y empuja el
  resto afuera (tarjeta 122px, barra 120, botón 56px por fuera).
- **S3** — Cabecera del panel: «el panel con el título mira pero no tiene fondo queda así mira re mal todo
  solapado no parece un header real».
- **S4** — Panel plegado: «son los paneles vacíos … eso te dije mil veces que por lo menos por defecto haya
  algo». El default de `collapsedMode` pasa de `hidden` a `mini` (íconos, o iniciales sin ícono).
- **S5** — «esto que son enlaces no debieran ir con kapilink o algo así? porque si no queda muy desentonado
  con la librería».
- **S6** — «grilla-columnas qué diferencia tiene con primitivas? es lo mismo o no?» → es `KapiGrid` en dos
  modos: una sola página.
- **S7** — «qué tiene que ver la navegación mobile en el celular? eso es algo de navegación, no un componente
  que va en producto» + «no tiene la misma animación que tiene el rail … si el rail no era que soportaba
  mobile??». Decisión pendiente del dueño (una sola barra inferior).

## Tasks

- [x] T1 (S2) `KapiAppBar` mide lo que su contenido. inline. `8b3b7f8`.
- [x] T2 (S3) Cabecera del panel con fondo, sobre la lista, y divisor al scrollear. inline. `8b3b7f8`.
- [x] T3 (S4) `collapsedMode` default `mini`. inline. RED 2 tests → GREEN. `8b3b7f8`, `fda1600`.
- [x] T4 (S5, S6) Demo: links con `KapiAnchor`, una sola página de grilla, barra inferior
      fuera de «producto» (sigue, va con T5), muestras del marco sin el botón suelto. inline. `8b3b7f8`.
- [x] T5 (S7) Barra inferior: quedan las dos, cada una con su caso (`KapiRail` con rail, `KapiBottomNav` sin rail). Documentado en el README, 2.62.0.
- [x] T6 Integración y release (tag `ui-v2.62.0`). Subir la versión en cada sistema es de su repo.

## Log

- **L1** (2026-12-03) Pedidos de S1–S7 textuales. Medido en Chromium sobre el demo (S2, S3).
- **L2** (2026-12-03) `pnpm check` 6246 verdes; visual `--update` 492 verdes (`0116ce3`). Un `@keyframes`
  anidado en `.kapi {}` pasa `pnpm check` pero rompe `vite build` (lightningcss): va a nivel de archivo.
  El gate `collapsedFocus` asumía el default viejo; ahora usa un ejemplo explícito de `hidden`.
