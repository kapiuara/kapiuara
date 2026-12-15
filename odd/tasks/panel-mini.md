# panel-mini — panel plegado en modo mini (íconos + tooltip + avisos)

Objetivo: que el panel de navegación plegado quede como una tira de íconos con tooltip (título y aviso) y badges, en vez de desaparecer. Rama `feat/panel-mini`; un PR. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1. "la idea es que el panel plegado al hacer hover se vea el tooltip con el titulo y el icon o como sea fijate eso bien o como lo harías para que quede bien". Propuesta aceptada ("dale si debe funcionar así entonces que es lo correcto"): modo mini opt-in.
- S2. API: `collapsedMode?: "hidden" | "mini"` en `KapiuaraContextSlot` y `KapiuaraContextPanel` (default `"hidden"`, sin cambios para quien no lo pide). En mini plegado (no móvil): tira angosta con el botón de desplegar arriba, sólo íconos; se ocultan título, etiquetas de sección, buscador y hint; los divisores quedan como línea.
- S3. Ítems en mini (`KapiuaraPanelItem`, ítems de `KapiuaraContextSections`, cabecera de `KapiuaraPanelGroup`): sólo ícono (o iniciales/inicial si no hay ícono), aviso como burbuja en la esquina (`KapiuaraNavBadge` corner), tooltip con hover y foco de teclado con el título y el aviso; el texto sigue siendo el nombre accesible; clic navega sin desplegar.
- S4. Prerrequisito: el tooltip no puede quedar recortado por un contenedor con overflow (panel, zona que scrollea del rail compacto, que hoy lo recorta desde PR #30).
- Fuera de alcance (etapa 2): flyout de subítems de `KapiuaraPanelGroup` al hover en mini.

## Tasks

- [x] T1 (S4) `KapiuaraTooltip` posiciona la burbuja en `position: fixed` con coordenadas medidas al abrir. inline.
- [x] T2 (S2, S3) Modo mini en `KapiuaraContextSlot` + contexto + ítems (`KapiuaraPanelItem`, `KapiuaraContextSections`, `KapiuaraPanelGroup`). inline.
- [x] T3 (S2) `KapiuaraContextPanel` con `collapsedMode="mini"`. inline.
- [x] T4 (S1) Demo de Trámites con mini; README/CHANGELOG/CLAUDE.md; baselines. inline.

## Log

- L1 (2026-10-22) User: "claro analizalo bien porque la idea es que el panel plegado al hacer hover se vea el tooltip con el titloy el icon o comosea fijate eso bien o como lo harias para queuqede bien?"
- L2 (2026-10-22) User: "dale si debe funcionar asi entonce que es lo corecto no asi que si"
- L3 Route: inline (RAM limitada; unidades encadenadas). Hallazgo: `KapiuaraTooltip` usa burbuja `position: absolute` dentro del disparador; `.kapiuara-ctxslot` (overflow hidden) y `.kapiuara-rail__scroll` (overflow-x hidden, PR #30) la recortan → T1.
- L4 T1 31f5d6a: burbuja `fixed` + top layer (`popover="manual"`), porque el panel del offcanvas siempre tiene `transform` + `will-change` (con sólo `fixed` quedaba corrida). QA Chromium: abre a la derecha del disparador (+10px), centrada.
- L5 T2–T4: `KapiuaraPanelMiniContext` + `MiniNavItem` (internos), `resolveMini`/`nodeText`/`miniInitial`/`miniTooltipLabel` puros; en mini se oculta el contenido propio de la app. Tests DOM nuevos escritos después de implementar (no hubo RED previo para ellos). Evidencia: ui 186 archivos / 1873 tests verdes; typecheck OK; lint con los 3 warnings previos. QA 5175: tira de 60px, burbujas 22/13, tooltip "Mi trabajo · 22 esperando tu acción" sin recorte. El dev server volvió a servir un módulo viejo (KapiuaraPanelParts.tsx): reiniciado y anotado en CLAUDE.md.
- L6 Review de 7f5f060 (aprobada, con avisos abiertos) → corrección: el foco sólo mantiene abierto el tooltip si es `:focus-visible` (un clic con el mouse ya no lo deja colgado), `showBubble` lee el estado real con `:popover-open` (respaldo: el ref) y los tests restauran los descriptores originales con stubs que llevan estado. Evidencia: ui 180 archivos / 1851 tests (src + demo) verdes; typecheck y format OK.
