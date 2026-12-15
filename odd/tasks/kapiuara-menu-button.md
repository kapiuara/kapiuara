# KapiuaraMenuButton — `@kapiuara/ui`

**Objetivo:** componente reusable de primera clase: un botón que abre un **menú de acciones anclado** (como el botón "Más" de la app real de trámites). Pedido de Nico el 2026-10-16: "que venga con el componente", no cablearlo en cada pantalla. Decisión explícita: componente nuevo (no reuso ad-hoc en el demo).

**TDD:** off (design-system; valida `pnpm check` + QA headless en localhost:5174). Runner: vitest.

## Alcance

- Botón (reusa el look de KapiuaraButton o un trigger propio) que abre un menú de acciones anclado a él.
- Ítems: reutilizar el tipo `KapiuaraContextMenuItem` de `src/components/overlays/KapiuaraContextMenu.tsx` (`{ sep: true } | { label, icon?, onClick?, danger? }`). No duplicar el modelo.
- Anclado al botón (abre abajo, se da vuelta si no entra), portaleado a `.kapiuara-suave` para escapar overflow (patrón de KapiuaraSelect: `resolveSuaveRoot` + `placeMenu` + `createPortal`).
- A11y: botón `aria-haspopup="menu"` + `aria-expanded`; menú `role="menu"`, ítems `role="menuitem"`; teclado (flechas, Enter, Escape), cierre por click afuera y por seleccionar.
- Motion intrínseco: usar tokens compartidos; el gate global cubre reduced-motion (NO reglas propias).
- Cero deps nuevas. Lógica pura en `menuButtonLogic.ts` + tests vitest. Export en barrels (overlays + src/index.ts).
- Usarlo en `ActaDemo.tsx` (botón "Más", línea ~402) con los ítems de la app real.

## Tareas

- [x] Componente KapiuaraMenuButton + CSS + logic + test. Reusó el tipo `KapiuaraContextMenuItem` y las clases `kapiuara-ctxmenu*` (traen danger, separador y la animación `kapiuara-pop` con tokens) en vez de `.kapiuara-menu` (esas son position:absolute y sin danger/sep). Portaleado a `.kapiuara-suave`, `placeActionMenu`+`clampMenuLeft` (abre abajo, flip arriba, clamp horizontal), re-mide en scroll/resize.
- [x] Barrels: export en overlays/index.ts (`src/index.ts` ya hace `export * from overlays`).
- [x] Wire en ActaDemo "Más" (const MORE_ACTIONS, 10 ítems + 2 sep, Devolver para corregir = danger). Additive, no tocó nada más.
- [x] `pnpm check` verde (574 tests) + QA headless: menú anclado (gap 6px), 10 menuitem + 2 separator en `.kapiuara-suave`, aria-expanded, teclado (↓/Home/End saltan sep, foco inicial 1er ítem), cierra con Escape (foco vuelve al botón)/click afuera/elegir. Toast no confirmado headless (el toaster no se monta en esa carga; el "Ver PDF" existente tampoco lo muestra → consistente, no regresión).
