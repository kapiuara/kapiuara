# movil-barra — menús y barra de la tabla bien en el celular, y revisión de peso del CSS

Objetivo: que menús, popovers, el botón flotante y el panel «Columnas» descuenten la barra de navegación inferior del shell en el celular, que la barra de la tabla no se parta en filas desparejas en pantallas angostas, y medir si conviene optimizar el CSS. Rama `feat/movil-barra`; sin release. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker + Chromium con emulación táctil.

## Specs

- S1. Menús que quedan debajo de la barra inferior en el celular (el menú «Exportar» terminaba debajo de la navegación): el shell publica cuánto ocupa la barra inferior y el posicionamiento lo descuenta (popovers, menús, panel «Columnas», `KapiFab` y su panel).
- S2. Barra de la tabla en el celular: con tres o más botones no se parte en filas desparejas; en contenedores angostos los botones quedan solo con ícono (con su nombre accesible y `title`).
- S3. "si fijate eso de optimizar css y demás en la librería si queda bien": medir el peso del CSS (224 KB minificado, 33 KB gzip) y aplicar la optimización solo si el ahorro justifica el riesgo; si no, dejar la medición y la recomendación.

## Tasks

- [x] T1 (S1) Borde inferior del viewport: lógica pura, KapiRail lo publica en `--kapi-viewport-inset-bottom`, consumidores lo descuentan; tests, docs. inline. Commit 439123d.
- [ ] T2 (S2) Barra compacta con container query; tests, docs. inline.
- [ ] T3 (S3) Medición del CSS y decisión. inline.

## Log

- L1 (2026-11-04) User: "si dale vamos por eso. que quede bien hecho completo y si fijate eso de optimizar css y demás en la librería si queda bien" (sobre: 1 menús debajo de la barra inferior en el celular, 2 barra de la tabla en el celular, 3 optimizar el CSS).
- L2 (2026-11-04) T1 439123d: RED observado en viewportInsetLogic.test.ts (módulo faltante) → GREEN. El test DOM del rail (KapiRail.inset.test.tsx) se escribió junto con la implementación, sin RED observado. Chromium 390×780: inset 76px, menú Exportar 587–696 (barra en 704), FAB bottom 678. Gate verde 3160 tests.
