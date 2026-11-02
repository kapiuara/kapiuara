# tabla-fijado-ambos-lados — fijar columnas al inicio o al final de KapiTable

Objetivo: que el usuario fije columnas a la izquierda o a la derecha y las pase de un lado al otro fácil; Acciones es la última fija de la derecha y las sombras aparecen solo cuando hay contenido por debajo. Rama `feat/tabla-fijado-derecha`; sin release (se acumula en «No publicado»). Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1. "lo que no me deja es fijar al inicio o final analiza eso entonces Acciones por ejemplo sería en realidad una fila fijada a lo último cuando sea necesario" → propuesta aceptada ("dale hacelo fijate y que quede bien"):
  - `pinnedColumns` pasa a `{ left: string[]; right: string[] }` (también `defaultPinnedColumns` y `onPinnedColumnsChange`); la forma de lista no llegó a publicarse.
  - `sticky` acepta `"left"` / `"right"` (`true` = izquierda); sin props de fijado la tabla no reordena.
  - Orden: fijas a la izquierda · libres · fijas a la derecha · Acciones (siempre última y fija).
  - Desplazamientos de la derecha acumulados desde el borde, empezando por el ancho medido de Acciones.
  - Sombras solo cuando hace falta: la de la izquierda si hay contenido scrolleado por debajo, la de la derecha si queda contenido a la derecha.
- S2. "poder fácil mover de un lado a otro el fijado": el encabezado ofrece "Fijar a la izquierda", "Fijar a la derecha" y "Desfijar" según el lado actual (un clic cambia de lado); el menú "Columnas" tiene dos grupos de fijado excluyentes.

## Tasks

- [x] T1 (S1, S2) Fijado a ambos lados: lógica pura, KapiTable (offsets, medición de Acciones, arrastre, sombras, menús), CSS, tests, demo, README y CHANGELOG. inline.

## Log

- L1 (2026-11-02) User: "l oque no me djea es fijas al incio o final analiza eso  etocnes Accionesp or ejemplo seira en reladiad una fial ifjada a lo ultimo cuando se ndeicto tdemas"
- L2 (2026-11-02) User: "dale is acel ofiajte y uqe uqeude bien y poder facil modver de un lado ao tor el fiajdo"
- L3 Route: inline (una sola unidad de comportamiento; RAM limitada). Risk: item 3 (cambia la forma de `pinnedColumns`, no publicada).
- L4 T1: RED observado en la lógica (17 fallas: offsets derecha, setColumnPin, pinColumns por lado, headerMenuActions, tableWrapClass); los tests DOM nuevos se escribieron después de implementar (sin RED observado). GREEN: ui 270 archivos / 3101 tests; typecheck, lint, formato OK. Chromium sobre gestion (1100px): Persona fijada a la derecha con `right` = ancho medido de Acciones (92,9px), `is-shaded-start` al scrollear, Acciones `is-joined`, sin errores de consola.
- L5 Visual: 11 capturas por las sombras condicionadas. En celular la captura vieja tenía una línea a lo alto de la página: la sombra de Acciones se anclaba a un ancestro porque en modo tarjeta las celdas pierden `position`; se apaga explícito en tarjeta.

