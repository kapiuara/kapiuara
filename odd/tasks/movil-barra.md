# movil-barra — menús y barra de la tabla bien en el celular, y revisión de peso del CSS

Objetivo: que menús, popovers, el botón flotante y el panel «Columnas» descuenten la barra de navegación inferior del shell en el celular, que la barra de la tabla no se parta en filas desparejas en pantallas angostas, y medir si conviene optimizar el CSS. Rama `feat/movil-barra`; sin release. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker + Chromium con emulación táctil.

## Specs

- S1. Menús que quedan debajo de la barra inferior en el celular (el menú «Exportar» terminaba debajo de la navegación): el shell publica cuánto ocupa la barra inferior y el posicionamiento lo descuenta (popovers, menús, panel «Columnas», `KapiFab` y su panel).
- S2. Barra de la tabla en el celular: con tres o más botones no se parte en filas desparejas; en contenedores angostos los botones quedan solo con ícono (con su nombre accesible y `title`).
- S3. "si fijate eso de optimizar css y demás en la librería si queda bien": medir el peso del CSS (224 KB minificado, 33 KB gzip) y aplicar la optimización solo si el ahorro justifica el riesgo; si no, dejar la medición y la recomendación.

## Tasks

- [x] T1 (S1) Borde inferior del viewport: lógica pura, KapiRail lo publica en `--kapi-viewport-inset-bottom`, consumidores lo descuentan; tests, docs. inline. Commit 439123d.
- [x] T2 (S2) Barra compacta con container query; tests, docs. inline. Commit cbe43e8.
- [x] T3 (S3) Medición del CSS y decisión. inline. Sin cambios de código (ver L4).

## Log

- L1 (2026-11-04) User: "si dale vamos por eso. que quede bien hecho completo y si fijate eso de optimizar css y demás en la librería si queda bien" (sobre: 1 menús debajo de la barra inferior en el celular, 2 barra de la tabla en el celular, 3 optimizar el CSS).
- L2 (2026-11-04) T1 439123d: RED observado en viewportInsetLogic.test.ts (módulo faltante) → GREEN. El test DOM del rail (KapiRail.inset.test.tsx) se escribió junto con la implementación, sin RED observado. Chromium 390×780: inset 76px, menú Exportar 587–696 (barra en 704), FAB bottom 678. Gate verde 3160 tests.
- L3 (2026-11-04) T2 cbe43e8: RED observado en KapiTable.compact.test.tsx → GREEN. Chromium 390: filtro en su fila, 3 botones de 44px en una fila; 1280 sin cambios. Visual: solo cambió mobile-pantallas-tramites (intencional, baseline actualizada). Gate verde 3161 tests. Mirror Engram pendiente (sesiones activas ambiguas).
- L4 (2026-11-04) T3 medición: dist/kapi.css 224.280 B minificado, 32.228 B gzip -9 (54 archivos fuente). Sacar los CSS opcionales (chat, gráficos, calendario, heatmap, anotación, visor, masonry) ahorra ~16% en fuente gzip → ~5 KB gzip en el bundle para una app que no los usa. Repetición del prefijo `.kapi .kapi-` (1651 veces) y ~11 KB de bloques de declaraciones repetidos: gzip los absorbe casi por completo. Decisión: NO partir el CSS por componente ni reescribir selectores; el costo (contrato `styles.css`, orden y especificidad, soporte de CSS importado desde node_modules en cada bundler, SSR) supera ~5 KB gzip. El JS ya es por módulo (preserveModules). Partir KapiTable.tsx (2169 líneas) es refactor sin beneficio para el consumidor: queda como deuda, fuera de este alcance.
