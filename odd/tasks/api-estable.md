Objective: close the public-API gaps from the full-system audit (2026-11-05) before migrating apps, then the internal and growth items, in the order given.
Branch: feat/api-estable (then one branch per block) · Delivery: one PR per block (red, yellow, green), merged on green CI · Runner: vitest (`pnpm check -- --maxWorkers=2`), `pnpm build`, visual regression in Docker when CSS changes.
Policy (assumption, applies to every S#): renames never break. The new name is canonical; the old name stays as a `@deprecated` alias (JSDoc says what replaces it) with the same behavior until 1.0. No tag or release.

## Specs

- S1: "Vocabulario de color. Badge usa variant para el color y tone para sólido/suave; Alert usa variant; Avatar usa color; el resto usa tone. Además Alert dice danger y los toasts dicen error. Propuesta: un solo tone con un único tipo exportado (KapiTone) en todos los componentes."
- S2: "Validación en dos sistemas. Input, Textarea, Autocomplete y NumberStepper usan status="err"; Select, Segmented y Slider usan invalid + KapiField. La clase del contenedor también tiene dos nombres: fieldClassName y wrapperClassName. Para formularios grandes esto es lo más importante."
- S3: "KapiTable no tiene onRowClick ni getRowProps (lo verifiqué). "Clic en la fila y abre el detalle" hoy no se puede hacer."
- S4: "KapiMenuItem no tiene href (links del router), atajo, check ni submenú, y el label es solo texto (verificado). Como es el único tipo de ítem de menú, afecta a todos los menús."
- S5: "KapiAccountMenu tiene los ítems fijos. Agregar algo como "Cambiar organización" obliga a hacer un fork."
- S6: "ref en los tipos. Card, Alert, Tabs, Modal, Offcanvas y varios más no lo declaran, así que TypeScript rechaza pasarlo, aunque el CLAUDE.md lo exige."
- S7: "defaultValue faltante. Rating, Slider, Tabs, Segmented, FilterChips y Dropdown solo funcionan controlados."
- S8: "Nombres sueltos: Tabs usa tabs donde los demás usan items. Tree usa expanded y Table usa expandedIds. Wizard tiene onCancel, que la convención prohíbe. kapiAlert() abre un diálogo pero se llama igual que el banner KapiAlert."
- S9: "Bug real: los toasts no están en la top layer (verificado: es un createPortal común), así que quedan debajo de un modal abierto. Pasa con cualquier "Guardado ✓" que se dispare desde un modal."
- S10: "KapiDropdown es un Select chiquito con su propio teclado y sin contrato de campo. ShapeSheet hace lo mismo que el panel de Fab, pero no es controlado. Convendría unificarlos o deprecarlos."
- S11: "Seis implementaciones a mano de "cerrar con clic afuera o Escape": conviene un useDismiss."
- S12: "Unos 12 estados controlados escritos a mano en lugar de useControllableState."
- S13: "Tres cargadores async copiados; el de Autocomplete no cancela pedidos viejos."
- S14: "Tooltip, Fab y el panel de columnas calculan la posición por fuera de usePlacement."
- S15: "Helpers viejos que ya solo usan los tests."
- S16: "Virtualización con alto de fila variable, y también en el menú de Select y en Tree."
- S17: "RTL, idiomas que no sean español y la semana que hoy siempre arranca el lunes."
- S18: "iframes y shadow DOM."
- S19: "Posible desfasaje de hidratación con SSR en el tema."

## Tasks

Red block (PR 1): T1 S1 · T2 S2 · T3 S3 · T4 S4 · T5 S5 · T6 S6 · T7 S7 · T8 S8 · T9 S9 · T10 S10
Yellow block (PR 2): T11 S11 · T12 S12 · T13 S13 · T14 S14 · T15 S15
Green block (PR 3): T16 S16 · T17 S17 · T18 S18 · T19 S19
Route: inline by default; a bounded writer per unit only past the context backstop (no parallel writers: limited RAM).

- T1 S1 — done a942799 · route: delegated writer · RED: `src/components/tone.test.tsx` 13/19 failing before implementation · GREEN: 19/19; `pnpm check` 3233/3233, `pnpm build` ok
- T2 S2 — done b026d90 · route: delegated writer · RED: `fieldLogic.test.ts` + `validation.test.tsx` 30/71 failing before implementation · GREEN: 71/71; `pnpm check` 3291/3291, `pnpm build` ok
- T3 S3 — done (commit "feat(ui): onRowClick…") · route: delegated writer · RED: `rowClickLogic.test.ts` (module missing) + `KapiTable.rowClick.test.tsx` 7/11 failing before implementation · GREEN: 24/24 + demo test; `pnpm check` 3316/3316, `pnpm build` ok
- T4 S4 — done (commit "feat(ui): ítems de menú…") · route: delegated writer · RED: `menuItemLogic.test.ts` 9/9 + `menuItemFeatures.test.tsx` 20/24 failing before implementation · GREEN: 34/34 (incl. plain-item regression); `pnpm check` 3350/3350, `pnpm build` ok
- T5 S5 — done (commit "feat(ui): KapiAccountMenu con ítems propios…") · route: delegated writer · RED: `KapiAccountMenu.items.test.tsx` 7/10 failing before implementation (3 passing are regression pins: baseline rows, built-in callbacks, axe) · GREEN: 10/10 + 9/9 existing; `pnpm check` 3360/3360, `pnpm build` ok
- T6 S6 — done (commit "feat(ui): ref en todos…") · route: delegated writer · RED: `refInventory.types.test.tsx` (tsc: 75 `Kapi*` exports without `ref`, 70 after excluding the 5 without own element) + `refInventory.test.tsx` 27/118 failing before wiring (ref not reaching the `className` element) · GREEN: 123/123 + `mergeRefs.test.ts` 2/2; `pnpm check` 3487/3487, `pnpm build` ok
- T7 S7 — done (commit "feat(ui): defaultValue…") · route: delegated writer · RED: `src/components/uncontrolledValue.test.tsx` 17/30 failing at runtime before implementation (plus tsc errors for `defaultValue` on Autocomplete, SearchChip, DatePicker, DateRangePicker; the 13 passing were the controlled regression pins) · GREEN: 30/30; `pnpm check` 3517/3517, `pnpm build` ok
- T8 S8 — pending
- T9 S9 — pending
- T10 S10 — pending
- T11 S11 — pending
- T12 S12 — pending
- T13 S13 — pending
- T14 S14 — pending
- T15 S15 — pending
- T16 S16 — pending
- T17 S17 — pending
- T18 S18 — pending
- T19 S19 — pending

## Log

- L1 (2026-11-05) "dale ahce todo esto completo full" + the pasted red/yellow/green list (quoted in S1–S19) + "en roden asi queda bien".
- L2 Deprecation-alias policy chosen so gestion (already linked) keeps compiling while it migrates; the audit had proposed it as the rule for 1.0.
- L3 (2026-11-05) T1 done (uncommitted). `KapiTone` in `src/components/tone.ts` (exported from the root barrel) with the alias helpers `normalizeTone`/`resolveTone`/`resolveBadgeLook`. Canonical: Badge `tone` (color) + `variant` (`KapiBadgeAppearance`, shape), resolved by value so the old swap keeps working; Alert/Confirm/`kapiConfirm`/`kapiAlert` `tone`; Avatar/AvatarGroup `tone`; Segmented item `color` → `activeTone` (active color), `tone` unchanged (permanent tint): two behaviors, one vocabulary; Countdown `badgeTone` → `badgeVariant`; `kapiToast.danger` (`error` alias, item keeps `variant`). Old names `@deprecated`, same classes (`.kapi-toast__icon--danger` added beside `--error`). Internal `src/` and `demo/` migrated.
- L (2026-11-05) T2: `invalid` es el flag de error canónico en todos los controles de `inputs/` más `KapiField` y `KapiInputGroup`; `status="err"` es alias deprecado (gana `invalid`), `ok`/`pending` siguen en `status` sin deprecar porque no tienen otro equivalente. Resolución en `resolveValidation`/`resolveFieldClassName` (`fieldLogic.ts`). `required` directo en NumberStepper, Select, DatePicker, DateRangePicker y Checklist; FileUpload sin `required` (`aria-required` inválido en `role="button"`). `wrapperClassName` → `fieldClassName` (alias deprecado, misma caja) en NumberStepper y Slider. NumberStepper ahora toma id/ayuda/estado del `KapiField`. Fuera de alcance: Calendar, FacetedSearch, SearchChip (no son campos), KapiDropdown (T10). Next: T3.
- L (2026-11-05) T3: `onRowClick(row, event)` y `getRowProps(row, index)` en KapiTable y KapiDataTable (tipo compartido `KapiTableRowHooks<T>`, atributos `KapiTableRowAttributes`). Decisión en `rowClickLogic.ts` (pura): no abre desde controles de la fila (`ROW_INTERACTIVE_SELECTOR`) ni con texto seleccionado en la fila; Enter sobre la fila enfocada (`tabIndex=0` solo con `onRowClick`; la tabla no tenía modelo roving). Con `onRowClick`, `rowSelect` deja de alternar con el clic (la selección queda en el checkbox). `getRowProps`: clases unidas, estilo mezclado (el alto virtual manda), `tabIndex` propio gana, handlers del consumidor primero y su `preventDefault` saltea los propios. Sin `rowClassName`: `getRowProps` lo cubre. CSS `.is-clickable` (cursor + outline-offset hacia adentro). Demo: pestaña «Fila → detalle» con KapiOffcanvas. Visual: pestaña nueva en el demo de tabla → baselines a regenerar. Next: T4.
- L (2026-11-05) T4: un solo renderer de ítems (`overlays/menuList.tsx`, interno) para KapiContextMenu y KapiMenuButton; menú de fila/contextual de KapiTable, toolbar y KapiShell lo heredan vía KapiContextMenu. `KapiMenuItem` suma `href`/`target`/`rel`/`download` (`<a role="menuitem">`; no había adaptador de router: `onClick(event?)` + `preventDefault` es el gancho), `shortcut` (`<kbd>` + `aria-keyshortcuts`), `description` (`aria-describedby`), `checked` + `type` (`menuitemcheckbox`/`menuitemradio`), `keepOpen` (por defecto todo cierra, APG), `items` (submenú con `usePlacement` side right + flip, ArrowRight/Enter abre, ArrowLeft/Escape vuelve, hover 200 ms), `label: ReactNode` + `textValue` (typeahead nuevo en ambos menús, `aria-label` con label nodo) e `id` (`key` + `data-menu-id`). `onClick` ahora recibe el evento opcional (no rompe a quien lo llama sin args). Lógica pura en `menuButtonLogic.ts`. Riesgo de tipos: `label` pasó a `ReactNode` (lo leen como string → rompería; anotado en CHANGELOG). Visual: botón nuevo en el demo de menú contextual → baseline `light-overlays-menu-contextual.png` a regenerar. Next: T5.
- L (2026-11-05) T5: KapiAccountMenu gains `items?: KapiMenuItem[]` (after "Configuración", before theme/logout) and `hideBuiltins?: KapiAccountMenuBuiltin[]` (hide; reorder = hide + re-add in `items`). Built-ins keep rendering without callbacks (changing that would alter visuals). No `children` slot: the panel is `role="menu"`, free content would break arrow navigation. Custom items reuse `MenuEntry` + new `useMenuSubmenus` hook extracted from `menuList.tsx` (no third renderer); account-scoped sizing in new co-located `KapiAccountMenu.css`. Bell vs AccountMenu open API: Bell owns its trigger (open/defaultOpen/onOpenChange, like a composite trigger+panel), AccountMenu is an external-trigger overlay (open+onClose); the documented overlay list does not name the Bell, so left unchanged as ambiguous.
- L (2026-11-05) T6: 70 public components fixed (type + runtime). Rule: `ref` lands on the same element as `className` (flat root; `KapiRootProps` visible surface), form controls keep it on the focusable (NumberStepper → `<input>`). `KapiRootProps<El extends HTMLElement = HTMLElement>` now carries `ref`. Internal `mergeRefs`/`useMergedRefs` (`src/hooks/mergeRefs.ts`, React 19 cleanup-aware, not exported) merges with internal refs (Tabs, Popover, Modal card, Offcanvas/CommandPalette dialog, PageHeader, FacetedSearch, Annotation, CtxSlidingList, ContextMenu, MenuButton, Tooltip, PhotoView, ShapeSheet, Fab, Tour, ContextSlot, AccountMenu, ContextPanel, AccessCard). Modal/SplitModal/Confirm ref → card `<div>` (where `className` lands), not the `<dialog>`. Excluded (no own element): LocaleProvider, DialogHost, OffcanvasStack, OverlayPortal, ContextSections. Pre-existing documented exceptions kept: ChatThread (scroller), Composer/CommentComposer (`<textarea>`), NotificationBell (bell button). Inventory as tests: type-level (new component without `ref` fails `pnpm typecheck`) + runtime table that must list every `Kapi*` function export. No README change (it does not document refs). Next: T7.
- L (2026-11-05) T7: `value?` + `defaultValue?` + optional `onChange` via `useControllableState` in Rating, Slider, NumberStepper, Segmented, Tabs, FilterChips, Dropdown, Autocomplete (text) and SearchChip (also had a required `value`); DatePicker/DateRangePicker now derive the selection from the hook (`value={null}` stays controlled). Behavior change, noted in CHANGELOG: a picker with a fixed `value` the parent never updates now reverts to it instead of keeping the picked date. Fallbacks without either prop: first option (Segmented/Tabs/FilterChips/Dropdown), `min` (Slider), 0 clamped (NumberStepper), `""` (text). Rating with `defaultValue` is interactive without `onChange` (native forms); with `value` and no `onChange` it stays read-only. Already uncontrolled-capable with hand-written state and left for T12: TagInput, Calendar, MaskedInput (DNI/CUIT/currency). Out of scope: KapiTableFilter (data, not a value control). README «Controlado o sin controlar» under Formularios. Next: T8.
- L-T7 DatePicker/DateRangePicker with a fixed `value` the parent never updates now snap back to it (true controlled mode). Accepted: the only consumer (gestion NuevaSolicitudModal) updates value; uncontrolled use moves to `defaultValue`. Flagged in CHANGELOG.
