# Tests clic a clic de las pantallas de Personas y Portal

## Objetivo

Que las tres vistas que se tocaron en el PR #95 tengan un recorrido clic a clic, como ya lo
tiene Trámites. Hoy no lo tienen, y es la deuda anotada al cerrar ese PR.

## Problema

`PersonasListView.tsx`, `PersonaDetailView.tsx` y `PortalPanel.tsx` cambiaron en el #95
(`c1d0bdd`): el panel de Portal pasó a `icon`/`badge`/`collapsedMode="mini"`, el detalle de
persona a `KapiTabs` y la lista a `KapiSegmented`. **Ninguna de las tres tiene test.**

Lo único que las cubre es la regresión visual, y esta sesión demostró cinco veces que eso no
alcanza: la captura se recorta al viewport (930×800), el panel y el rail quedan **fuera** de las
capturas de ruta (`KapiShell.tsx:86,91` dibuja `{panel}` como hermano de `main.kapi-content`, y
`catalog.spec.ts:18` fotografía ese `main`), y el gate de a11y entra por hash en vez de
clickeando. O sea: **el panel de Portal, que es una de las tres cosas que se arreglaron, no está
en ninguna captura.** Una baseline sólo prueba "no cambió"; un recorrido prueba "funciona".

Precedente a copiar: `demo/views/screens/tramites/tramites.test.tsx` (9,7 kB), que recorre
Trámites clic a clic y pone `pnpm check` en rojo si el flujo se rompe.

## Alcance autorizado

Sólo tests nuevos y, si hace falta para poder consultarlos, `data-testid` o nombres accesibles
en las tres vistas del demo.

- `packages/ui/demo/views/screens/personas.test.tsx` (nuevo)
- `packages/ui/demo/views/screens/portal.test.tsx` (nuevo)
- `packages/ui/demo/views/screens/PersonasListView.tsx`, `PersonaDetailView.tsx`,
  `PortalPanel.tsx` — **sólo** si un elemento no se puede consultar por rol y nombre

**No se toca `packages/ui/src/`.** Si un test no se puede escribir sin cambiar el design
system, se reporta y queda afuera.

## Tareas

- [x] **T1 — Mapear las tres vistas.** Qué renderiza cada una, qué estado tiene, qué es
      clickeable y qué cambia al clickear. Qué props recibe cada una y de dónde salen sus datos
      (mocks de `demo/views/mock/`). Si algo no se puede consultar por rol + nombre accesible,
      anotarlo antes de escribir.

- [x] **T2 — `PersonasListView`.** El conmutador de conjunto es `KapiSegmented`: cambiar de
      opción cambia la lista. Cubrir: el valor inicial, que cambiar de opción cambie lo que se
      lista, los contadores (**ojo: el español no agrupa cuatro cifras**, así que `4760` se
      dibuja «4760» y no «4.760» — es `formatCount` del PR #94, no un bug), y elegir una persona.

- [x] **T3 — `PersonaDetailView`.** Las secciones son `KapiTabs`: cambiar de pestaña cambia el
      contenido, la pestaña activa queda con `aria-selected`, y el teclado (flechas) navega.
      Cubrir también que cambiar de persona desde Recientes **remonta** el contenido y resetea
      la pestaña: ese remount por `key={d.persona.id}` es **intencional** (`:496-498`), no un
      bug, y el test lo fija para que nadie lo "arregle".

- [x] **T4 — `PortalPanel`.** Es el que ninguna captura mira. Cubrir: los ítems se dibujan con
      su ícono y su aviso, el ítem activo se marca, elegir un ítem llama a su `onSelect`, y
      **plegado (`collapsedMode="mini"`) los avisos se siguen viendo** — que es exactamente lo
      que el #95 arregló y lo que se puede volver a romper sin que nada chille.

- [x] **T5 — Accesibilidad.** `await axe(container)` → `toHaveNoViolations()` en cada archivo,
      como hacen todos los `*.test.tsx` del repo.

## Restricciones

- Montar con `renderKapi` (`src/test/`, que da la raíz `.kapi` + `user`), como el resto.
- Consultar por **rol y nombre accesible** siempre que se pueda; `data-testid` es el último
  recurso y hay que justificarlo.
- Deterministas: sin `Date.now()` ni azar. Si una vista dibuja una fecha relativa, pasarle `now`.
- `exactOptionalPropertyTypes` activo.
- Los `*.test.tsx` corren en el proyecto `dom` de vitest (jsdom). jsdom no trae `<dialog>`,
  `matchMedia`, `ResizeObserver` ni `scrollIntoView`: los polyfills ya están en
  `src/test/polyfills.ts` (breakpoints con `setMediaMatches`).
- **El contraste no se verifica acá**: `src/test/axe.ts` desactiva `color-contrast` porque jsdom
  no resuelve colores computados. Eso lo cubre `visual/a11y.spec.ts`.
- Identificadores y comentarios en inglés; los textos que se buscan son los de la UI, en español.

## Criterios de aceptación

- Las tres vistas tienen recorrido clic a clic, y romper un flujo pone `CI=true pnpm check` en rojo.
- El aviso del panel de Portal **plegado** está cubierto por un test, no sólo por una captura.
- `CI=true pnpm check` verde.
- `test:visual` verde **sin mover ninguna baseline**: son tests, no cambios de UI. Si alguna se
  mueve, es que se tocó la vista más de lo necesario → medir y explicar.

## Modo TDD

**Resuelto: desactivado.** Ni `CLAUDE.md` ni la configuración del proyecto lo declaran. Acá
además el objetivo *son* los tests, así que la pregunta no aplica: se escriben y tienen que pasar
contra el código que ya existe. **Si un test falla, primero hay que decidir si el bug está en el
test o en la vista, y reportarlo** — no ajustar el test hasta que pase.

## Presupuesto

Estimado ~250-350 líneas, casi todo test. Un solo PR.

## Progreso

Creado 2026-10-27. Rama `test/pantallas-de-personas-y-portal` desde `main` en `3802a47`.
Ruta: **delegada** — lectura que prepara escritura, 3 vistas + sus mocks (disparador de
preparación y de escritura).

## Después de esto

Cortar y **publicar `0.7.0`**: el CHANGELOG ya la tiene armada (contadores formateados,
`selectionPresets`, `toolbar`, `loading`) pero el `package.json` dice `0.6.0`. El release lo
corta un tag, no una persona: subir la versión en un commit propio, mergear, y recién entonces
`git tag ui-v0.7.0 && git push origin ui-v0.7.0`.
