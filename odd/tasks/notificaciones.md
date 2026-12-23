# Notifications for apps — `@kapiuara/ui` 2.56.0 onwards

Inbox, preferences and template tools that a consumer needs to bring its notifications to the library. Branch `feat/notificaciones` (on top of `feat/armador`), delivery: one release per group. Runner: vitest, only the focused files; visual suite in Docker.

## Specs

Shape rules for all: controlled, no transport, no storage, no institution or product names; every text in `labels`; keyboard and touch; light, dark and 360 px; no `style` needed from the app. Quoted fragments are the consumer's request.

- **S1 One item, two places.** `KapiNotificationList` and `KapiNotificationBell` draw the same internal item from the same type `KapiNotification`. New optional fields: `source` («ícono o color del sistema de origen», with its name), `reason` («"por qué te llega" en texto secundario con enlace») and `actions` («acciones rápidas por ítem (marcar leída, abrir, dejar de recibir) usables con teclado y en táctil»). An existing bell without them does not change. `dateText` replaces the relative text when the app already has it written («conviene poder pasar ese texto en lugar de la relativa»); `date` still groups by day.
- **S2 `KapiNotificationList`.** «Bandeja a página completa (la lista de la campana, en grande)»: «leído/no leído», «agrupada por día» (own headings, `now` for tests), «selección múltiple con KapiBulkBar» (the app draws the bar; the list has `selectedIds` / `defaultSelectedIds` / `onSelectedIdsChange`), «cargar más», «estados vacío/cargando/error» (error with retry). The item is never a link or button that contains other buttons. After loading more, the focus stays in place and the number of new items is announced.
- **S3 `KapiNotificationBell`.** «pestañas Todas / Sin leer» (opt-in, controlled or not), «acción por ítem, sistema de origen, motivo, y un segundo enlace al pie (Preferencias) además de "Ver todas"». The arrows keep working across items, and the actions of each one are reachable.
- **S4 `KapiSettingsMatrix`.** «filas = tipos de aviso agrupados por sistema, columnas = canales (campanita, correo, push), celda = interruptor; filas obligatorias bloqueadas con explicación, prender/apagar una columna o un grupo entero, descripción por fila, y en celular cada fila apilada» and «evento x canal con un select en la celda (prioridad), así que convendría celda personalizable». `KapiMatrix` is for answering a survey (radios or checkboxes in a fieldset) and does not change. A row can also carry a general switch, with its channels «solo si está prendido».
- **S5 `KapiPushNotice`.** «sin activar, activado, bloqueado por el navegador (con cómo desbloquearlo) y no compatible». It receives the state; it never asks for a permission by itself.
- **S6 `KapiVariableText`.** «insertar {{variable}} desde una lista y verla como ficha dentro del texto, marcando las desconocidas. Valor de entrada y salida: texto plano.» Each variable has a name, a visible label, a group, an example (for a preview) and whether it is required.
- **S7 `KapiMailPreview`.** «HTML aislado, ancho de escritorio y de celular, claro y oscuro, asunto y remitente arriba». Isolated means a sandboxed iframe without scripts.
- **S8 `KapiVersionHistory`.** «quién, cuándo, ver, comparar (KapiDiff) y restaurar con confirmación», composed from the timeline, the diff and the confirm that exist.
- **S9 `KapiBlockEditor`.** «Editor de plantillas por bloques (título, párrafo, botón, imagen, separador, espaciador): agregar, reordenar, editar, errores por bloque». The app defines the block types and draws the fields of each one; the component owns the list. It takes the interaction of the questionnaire builder of `@kapiuara/forms`, not its code, which depends on the questionnaire model.

## Tasks

- [x] N1 item, inbox and bell: S1–S3 — delegated (context backstop) — ui 2.56.0 — PR 259
- [x] N2 settings matrix and push notice: S4, S5 — delegated (context backstop) — ui 2.57.0
- [ ] N3 variables, mail preview and version history: S6–S8 — ui 2.58.0
- [ ] N4 block editor: S9 — ui 2.59.0

## Log

- L1 (2026-12-23, consumer session, on behalf of the user): asks for eight components for notifications, in the priority order S1–S3, S4, S9, S6, S7, S8, S5, with the fragments quoted above. «No nos frena: el Portal arranca con lo que ya hay y después cambiamos.» «Antes de crear algo nuevo, fijate si alcanza con ampliar uno de esos; vos conocés la librería y decidís la forma.»
- L2: the block editor goes last because it is the biggest and uses S6 in its text blocks.
- L3 (2026-12-23, consumer session; its own proposal, the user has not reviewed it): data shapes. Notice: `{ id, title, description, date, read, href, source: { id, label }, reason }`, plus the date already written by the API. Preference row: `{ id, label, description, group, locked, lockedReason, values: { campana, correo, push } }`; a second kind of row («Novedades») has «un interruptor general por fila y, solo si está prendido, los canales». «"Dejar de recibir" actúa al instante, sin confirmar, con aviso y Deshacer. En los obligatorios la acción no aparece.» Variable: `{ name, label, group, example, required }`. S1, S4 and S6 were updated.
- L4 (2026-12-23): N1 written (RED: 17 bell tests; the list and logic files could not import their modules). 555 visual checks pass, no baseline of the existing bell moved, `check:package` green on 2.56.0. Known: «Marcar todas como leídas» keeps its small touch height; the sticky `KapiBulkBar` can cover the focused item on a phone.
- L5 (2026-12-23): native review of the N1 commit approved with 5 advisories, all fixed. Three with a test seen failing first (retry followed only with `retrying`; pages left with an empty list; focus after the retry above goes away) and two of readability (explicit `row`, README example). 601 focused tests pass.
- L6 (2026-12-23): ui 2.56.0 on npm. N2 written (RED: 43 of 44 tests against empty stubs). 561 visual checks pass, no existing component moved. The gzip ceiling of `kapi.css` goes from 61,000 to 63,600 (measured 61,770). Consumer: the preferences matrix is what unblocks it the most.
- L7 (2026-12-23): native review of the N2 commit approved with 6 advisories; 5 fixed (mixed box after a click without effect and late focus of the push notice, both with a test seen failing first; `renderCell` with values that are not boolean, documented; shared track width). Left open: a custom cell does not get the lock and saving descriptions, because `KapiSelect` does not accept `aria-describedby`.
- L8 (2026-12-23, consumer session): the matrix shape works for them. Push notice: the four states are enough, and «necesitamos que el aviso se pueda descartar (onDismiss)». Added as `onClose`, the name the library uses everywhere (RED seen first).
