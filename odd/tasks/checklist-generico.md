# checklist-generico — lista tildable genérica con buscador, Shift + click y teclado

Objetivo: un `KapiChecklist` reutilizable (buscador, marcar varias con Shift + click o Shift + flechas, navegación por teclado) y un helper de selección por tramo que se integre en cualquier lista; primer uso: el menú "Columnas" de KapiTable. Rama `feat/checklist`; sin release (se acumula en «No publicado»). Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1. "el dropdown de la tabla en columnas no tiene un buscador ni opción de marcar varias o desmarcar usando shift + click; en teoría la idea es que sea algo genérico que estos helpers de accesibilidad sean fáciles de integrar en todos lados" → propuesta aceptada ("dale, arrancá con el checklist pero que quede bien en sí de paso podemos reutilizarlo a ese checklist en varias cosas"):
  - Lógica pura de tramo compartida (`rangeBetween`, `applyRangeSelection`, alternar con ancla) + hook `useRangeSelect`, públicos; las filas de KapiTable la usan.
  - `KapiChecklist`: `items`, `value`/`defaultValue`/`onChange(ids)`, buscador (`searchable`, consulta controlable `query`/`defaultQuery`/`onQueryChange`), Shift + click y Shift + Espacio/flechas por tramo, flechas/Home/End, Ctrl+A, "Marcar todo / Desmarcar todo" opcional, ítems deshabilitados, textos por locale.
  - El menú "Columnas" usa `KapiChecklist` por grupo (Mostrar · Fijar a la izquierda · Fijar a la derecha) con un buscador común.
  - `KapiSelect` múltiple acepta Shift + click para marcar un tramo de opciones.
- S2 (pendiente de decisión, no autorizado aún): barra de la tabla con recargar async (`signal`), acciones async y desplegable "Exportar" que reciban el contexto visible de la tabla.
- S3 (pendiente de decisión): `KapiFab` con contenido propio (panel), como el simulador de permisos de gestionfront.

## Tasks

- [x] T1 (S1) Tramo compartido + `useRangeSelect`, `KapiChecklist` (lógica, componente, CSS, tests, demo, README, CHANGELOG), Columnas y KapiSelect múltiple. inline (una unidad de comportamiento; RAM limitada).

## Log

- L1 (2026-11-04) User: "bien que nos queda? veo que por ejemplo el dropdown de la tabla en columnas no tiene un buscador ni opcion de marcar varias o desmarcar usando shift + click en teoria la idea es que sea algo generico que estos helper de accesibilidad sean faciles de integrar en todos lados"
- L2 (2026-11-04) User: "dale, arrancá con el checklist pero que quede bien en si de paso podemos reutilizarlo a ese checklist en varias cosas y tal asi queda ok" (+ preguntas sobre recargar/exportar async con contexto, separadores en Acciones, Fab con contenido propio y filtro dependiente en gestion).
- L3 Relevamiento: `KapiMenuItem` ya soporta `{ sep: true }` y `{ header }`, y `rowMenu` los pasa sin cambios; `toolbar?: ReactNode` es la única extensión de la barra (sin contexto); `KapiFab` solo acción o speed-dial; el filtro Licencia de gestion es un `KapiSelect` independiente (se resuelve en la app con `disabled`).
- L4 T1: RED observado en la lógica (módulos `rangeSelectLogic` / `checklistLogic` inexistentes; `setSidePins is not a function`) y en `KapiSelect` (Shift + click falla contra el código base); los tests DOM de `KapiChecklist` y del panel se escribieron junto con el componente. GREEN: ui 273 archivos / 3131 tests; typecheck, lint y formato OK. Visual: 350 pasan, cambia 1 captura (`light-fundamentos-props`, la referencia suma `KapiChecklist`). Chromium sobre gestion (1280×800): panel con buscador enfocado al abrir, tres listas, Shift + click oculta un tramo, flecha + Espacio alterna, Escape devuelve el foco a «Columnas», sin errores de consola; se corrigió el alto (se salía por abajo) y el buscador aplastado por el flex.
- L5 Risk: item 3 (el menú «Columnas» pasa de `role="menu"`/`menuitemcheckbox` a `role="dialog"` con listas `listbox`; callbacks iguales; no publicado).
