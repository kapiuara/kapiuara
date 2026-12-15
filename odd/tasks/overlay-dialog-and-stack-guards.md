# Overlay-in-dialog portal + offcanvas stack guards — `@kapiuara/ui`

**Objetivo:** arreglar los 2 bugs HIGH del review (2026-10-16) que rompen funcionalidad real. Autorizado por Nico ("dale") tras recomendación.

**TDD:** off (design-system; se valida con `pnpm check` + QA headless en localhost:5174). Runner: vitest.

**Scope autorizado:** sólo estos 2 fixes. No expandir al resto del backlog del review sin nueva autorización.

## Tareas

- [x] T1 — **Overlays portaleados tapados dentro de `<dialog>` nativo.** CAUSA: `resolveSuaveRoot(from)` devuelve siempre `.kapiuara-suave` (padre del dialog); el modal nativo usa `showModal()` (top-layer + todo afuera `inert`) → el menú del select/autocomplete/menuButton/annotation/photoView queda debajo e inert. Los 5 consumidores YA pasan `from` y resuelven al abrir → FIX de 1 función: en `suaveRoot.ts`, preferir `from.closest("dialog[open]")` si existe (el dialog está dentro de `.kapiuara-suave`, así que hereda tokens). Verificar headless: select dentro del split-modal demo abre y es clickeable. Ver [[kapiuara-ui-portal-dentro-de-dialog]].
- [x] T2 — **`KapiuaraOffcanvasStack` saltea `beforeClose`/`onClose`.** `close(id)` sólo chequea el `beforeClose` del target pero el reducer cierra ese + todos los apilados encima → esos se cierran sin guard. `closeAll()` no chequea ninguno. FIX: correr `beforeClose` de todos los paneles afectados (target + los abiertos por encima) top-down; si alguno veta, abortar el cierre completo (all-or-nothing) y no cerrar nada; si pasan todos, dispatch + `onClose` de cada uno. Idem `closeAll` con todos los abiertos.

## Follow-ups anotados (NO en scope ahora)

- `panelsRef` se actualiza en layout effect → `push()` + `close()` en el mismo evento no ve la entrada nueva (MED).
- Toasts/Tour/FAB usan `useSuaveRoot()` sin `from` → un toast disparado con un modal abierto no sube al top-layer (edge case).

## Evidencia

- T1: headless con select dentro del split-modal demo → menú abre, `insideDialog: true`, hitIsMenuOrChild: true, inert: false, z 1500. Caso normal (select fuera de modal) sin cambios.
- T2: headless en DialogsDemo → limpio: closeAll cierra todo (dialogs 2→0); con cambios: closeAll llama a beforeClose (confirm mostrado 1x) y NO cierra (queda en 2). De paso se arregló un stale closure del demo (beforeClose capturaba `dirty` viejo) usando un `dirtyRef` para poder demostrar el guard.
- `pnpm check` verde (581 tests, 0 errores, 3 warnings baseline).
- Archivos: `src/hooks/suaveRoot.ts` (T1), `src/components/overlays/KapiuaraOffcanvasStack.tsx` (T2), `demo/views/DialogsDemo.tsx` (fix del stale closure del demo para T2).
