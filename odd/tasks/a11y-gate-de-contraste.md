# Accesibilidad: cerrar el agujero de contraste y las violaciones de axe — `@kapiuara/ui`

**Objetivo:** el pipeline nunca verificó contraste de color (los tests DOM desactivan la regla porque jsdom no resuelve colores, y la regresión visual sólo compara píxeles). Un barrido en vivo de las 61 rutas del catálogo en claro y oscuro encontró 6 tipos de violación de axe, dos críticas, y dos tokens por debajo de AA. **Rama:** `fix/a11y-gate-de-contraste`. **Entrega:** un solo PR (previsión ~300 líneas de autor). **Runner:** vitest + Playwright en la imagen fijada.

## Specs

- **S1** — El redimensionador de columnas de `KapiTable` (`role="separator"` enfocable, `.kapi-colresize`) debe exponer siempre `aria-valuenow`. Hoy lo omite cuando la columna no tiene ancho explícito (`now = widths[c.key] ?? c.width` queda `undefined`) pero mantiene `aria-valuemin`, lo que axe reporta como `aria-required-attr` (crítica): *"Required ARIA attribute not present: aria-valuenow"*.
- **S2** — La celda de cabecera de la columna de expandir (`<th className="kapi-expandcol" />`, `KapiTable.tsx:1035`) debe tener texto percibible por lectores de pantalla. axe: `empty-table-header`, *"Element does not have text that is visible to screen readers"*.
- **S3** — La región `role="search"` de `KapiFacetedSearch` debe tener nombre accesible por defecto, porque dos instancias en la misma página son indistinguibles. axe: `landmark-unique`, *"The landmark must have a unique aria-label, aria-labelledby, or title to make landmarks distinguishable"*. El consumidor puede pisarlo con `aria-label`.
- **S4** — Las regiones con scroll propio deben ser alcanzables por teclado: `.kapi-tablewrap` de `KapiTable` cuando recorta (`maxHeight`/`fill`). axe: `scrollable-region-focusable` (seria), *"Scrollable region must have keyboard access"*.
- **S5** — La librería no tiene utilidad de texto solo para lectores de pantalla. Se agrega una primitiva `.kapi-sr-only`, al lado de `.kapi-code`/`.kapi-kbd`, y se documenta en el README como el resto de las primitivas de texto.
- **S6** — En el demo: el `KapiSwitch` de `screens/tramites/parts.tsx:116` no tiene nombre accesible (axe `label`, crítica: *"Form elements must have labels"*), y el contenedor con scroll en línea de `HeaderColapsableDemo` no es alcanzable por teclado.
- **S7** — La regresión visual (único lugar que corre en Chromium real) debe correr axe en cada ruta del catálogo con `color-contrast` ACTIVADA, y fallar ante violaciones. Esto es lo que cierra el agujero: los tests DOM seguirán desactivando la regla con su justificación actual, que es correcta para jsdom.
- **S8** — Los dos tokens que no llegan al 4.5:1 de AA para texto chico deben pasar, conservando el tono: `--kapi-muted: #8b88a3` sobre `#ffffff` da 3.42:1, y `--kapi-muted-2: #807b9c` sobre `#1e1b2b` da 4.20:1.

## Tasks

- [x] **T1** (S5, S2, S3) — inline — primitiva `.kapi-sr-only` + cabecera de expandir con texto + nombre por defecto de la región de búsqueda.
- [x] **T2** (S1) — inline — `aria-valuenow` siempre presente en el redimensionador, midiendo el ancho real cuando no hay valor explícito.
- [x] **T3** (S4, S6) — inline — acceso por teclado a las regiones con scroll (librería y demo) + etiqueta del switch del demo.
- [ ] **T4** (S7) — inline — gate de axe con contraste en la suite visual.
- [ ] **T5** (S8) — inline — tokens de contraste + regeneración de baselines.

## Log

- **L1** (2026-10-25, pedido literal del usuario): "de pas osegu ianalzaicodo mcompelto fgull todo  entiedo que podes levnatar vos la vista  y probar en vivo cada compoente hace eso asi queda bien completo y fiajte que falta o que peuide fallar o mejorar o optimizar"
- **L2** (2026-10-25, autorización literal): "dale hacelo si   y hace todo segun sea mejor y qeude mejor" — dicho después de que se le ofreciera explícitamente dejar los dos tokens de color a su decisión. Se interpreta como autorización para S8 también; se entrega en un commit propio para que revertirlo sea trivial si no era eso.
- **L4** (T1-T3) — La causa del `label` crítico no era descuido del demo: `KapiSwitch` renderiza su propio `<label class="kapi-switch">`, así que envolverlo en otro `<label>` asocia el `<input>` al de adentro —que no tiene texto— y además anida labels (HTML inválido). Pasaba en dos lugares del demo; ambos pasan a `<span>` + `aria-label`, que es lo que el JSDoc del componente ya documentaba.
- **L5** (T3) — `main.kapi-content` también aparece en `scrollable-region-focusable`, pero NO se le pone `tabIndex`: la regla sólo dispara cuando la región no tiene nada enfocable adentro, y agregarle una parada de tabulación a la cáscara se la agregaría a todas las páginas de todos los consumidores. En `layout/primitivas` dispara porque esa vista es sólo texto.
- **L3** — Evidencia del barrido que originó el trabajo: 61 rutas × 2 temas = 122 cargas. Runtime limpio (0 excepciones, 0 errores de consola, 0 pedidos fallidos, 0 scroll horizontal). Violaciones: `color-contrast` 1446 nodos/122 rutas, `landmark-unique` 14/12, `scrollable-region-focusable` 10/10, `empty-table-header` 8/8, `aria-required-attr` 2/2, `label` 2/2.
