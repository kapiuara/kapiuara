# El demo usa el design system que ya tiene

## Objetivo

Cerrar cuatro cosas que el usuario reportó probando el demo. Las cuatro se resuelven
**usando componentes y props que `@kapiuara/ui` ya expone**: ninguna necesita tocar
`packages/ui/src/`.

## Problema

El demo reimplementó a mano cosas que el design system ya resuelve, y quedó con la
mitad rota.

El caso más claro: `PersonaDetailView.tsx:437-450` escribe

```tsx
<div className="kapi-tabs" role="tablist">
  <button className={`kapi-tab${on ? " kapi-tab--on" : ""}`}>
```

Copió las clases de `kapi.css` pero no usó `KapiTabs`. Y `kapi.css:543-549` dice:

```css
/* El fondo activo lo provee el indicador deslizante (.kapi-tabs__indicator);
   la tab activa sólo cambia peso y color. */
```

El indicador lo monta `useSlidingIndicator`, que solo corre dentro de `KapiTabs`,
`KapiSegmented`, `KapiRail` y `CtxSlidingList`. Sin componente no hay indicador, así
que la tab activa no tiene fondo y no anima. **"No tiene color" y "no tiene animación"
son el mismo bug.**

## Alcance autorizado

Solo `packages/ui/demo/`. **No se toca `packages/ui/src/` ni `packages/tokens`.**

- `demo/views/screens/PortalPanel.tsx`
- `demo/views/screens/PersonasListView.tsx`
- `demo/views/screens/PersonaDetailView.tsx`
- `demo/views/screens/CarreraPanel.tsx` y `demo/views/screens/screens.css`
- `demo/views/screens/chat/ChatView.tsx` y `demo/views/screens/chat/chat.css`
- Las baselines de `visual/__screenshots__/` que se muevan

## Tareas

- [x] **T1 — El panel de Portal muestra íconos y avisos.**
      `KapiPanelItem` ya acepta `icon`, `badge`, `badgeTone` y `badgeLabel`
      (`src/components/layout/KapiPanelParts.tsx:37-52`). `PortalPanel.tsx:24-31` pasa
      solo `trailing={<KapiBadge/>}`, que **no se dibuja en modo mini**
      (`KapiPanelParts.tsx:67`), y su `KapiContextSlot` (`:35`) no declara
      `collapsedMode`, así que plegado no se ve nada. Seguir el patrón que ya usa
      Trámites en `demo/views/screens/tramites/parts.tsx:55,65-83`:
      `collapsedMode="mini"` + `icon` + `badge`/`badgeTone`/`badgeLabel`.
      Sin `icon`, `MiniNavItem` cae a la inicial de la etiqueta
      (`src/components/navigation/MiniNavItem.tsx:61-66`).

- [x] **T2 — Las tabs son `KapiTabs`.**
      `PersonaDetailView.tsx:437-450` y `PersonasListView.tsx:200-215` (`.kapi-persp`)
      pasan a usar el componente. `KapiTabs` acepta
      `tabs: {id, label, icon?, count?}[]` + `value` + `onChange`, y el `count` cubre
      los contadores ("Alumnos 4.760"). Precedente de `KapiSegmented` con `count` y
      `color`: `tramites/TramitesHomeView.tsx:49-53`.
      Criterio: `KapiTabs` para las secciones de un registro (el detalle de persona);
      para el conmutador de conjunto de Personas, elegir entre `KapiTabs` y
      `KapiSegmented` y **decir en el reporte cuál se eligió y por qué**.

- [x] **T3 — El panel de carrera no anima al cambiar de persona.**
      `PersonaDetailView.tsx:496-498` monta `<Content key={d.persona.id}>`, así que
      cambiar de persona remonta todo. `.scr-carrera` y `.scr-carrera-strip`
      (`screens.css:429-436`, `:494-503`) tienen `animation: kapi-slide-in` de entrada,
      que se reproduce en cada remount. Además `CarreraPanel.tsx:24,64` devuelve árboles
      distintos según `collapsed`, así que también remonta al plegar.
      El remount por `key` es **intencional** (resetea `tab`, `panelCollapsed`, `selOpen`):
      no se quita. Lo que se va es la animación de entrada de ese panel.

- [x] **T4 — El chat ocupa el alto y el composer queda abajo.**
      `.chatscr` (`chat.css:3-5`) solo tiene `min-width: 0`; le falta el
      `flex: 1; min-height: 0` que sí tiene `.scr` (`screens.css:4-11`).
      `.chatscr__box` (`:10-18`) no se estira, y `.chatscr__thread` (`:20-22`) tiene
      alto fijo `clamp(320px, 54vh, 600px)`. Por eso el composer queda a media altura.
      `KapiChatThread` ya está preparado: su raíz es `flex-direction: column;
    min-height: 0` y su zona de scroll es `flex: 1; min-height: 0`
      (`src/components/chat/chat.css:149-161`). Solo necesita un padre que le dé alto.

- [x] **T5 — Baselines visuales.** Ruta: inline (Docker).

## Restricciones

- **No se toca `src/`.** Si algo parece necesitarlo, se reporta y se deja afuera.
- Si `.kapi-persp*` (`kapi.css:1084-1089`) queda sin uso, **no se borra**: vive en el
  design system y sacarlo es otro trabajo. Se reporta.
- El demo tiene que seguir determinista: sin `Date.now()` ni azar en lo que se dibuja.
- Copy de UI en español neutro con tuteo; identificadores y comentarios en inglés.
- `exactOptionalPropertyTypes` activo.

## Criterios de aceptación

- El panel de Portal muestra ícono y aviso, y plegado se siguen viendo.
- Las tabs de Personas y del detalle tienen fondo activo y animan.
- Cambiar de persona desde Recientes no dispara la animación de entrada del panel.
- En el chat, el hilo ocupa el alto disponible y el composer queda al fondo.
- `CI=true pnpm check` verde.
- `test:visual` verde con las baselines actualizadas.

## Fuera de este lote, anotado

- ~~**Seleccionar por condición** en `KapiTable` (estilo Gmail: "todas las Presentada").~~
  **Hecho** en el PR #96 (merge `e0b8a7f`), con la prop `selectionPresets` y el tipo
  `KapiTableSelectionPreset<T>`. Su doc es `odd/tasks/seleccion-por-condicion.md`.
- ~~**Seleccionar todo el dataset** (no solo la página): rompe el contrato de
  `selectedIds`, que no puede representar "todos" sin tener los ids.~~
  **Hecho** en el PR #105 (merge `2b46f31`), con la prop `dataset` y el tipo
  `KapiTableDataset`. **Sin romper el contrato**: la tabla ofrece el gesto y el número, y
  el consumidor es dueño del significado. Aceptar llama a `dataset.onSelect` y
  `selectedIds` no cambia; "todas" es un modo del consumidor, no una lista de ids.
- ~~**Contador por condición** en el menú de `selectionPresets` ("Presentada (12)"): queda
  decidir si el número cuenta lo filtrado o el dataset completo. Salió del PR #96.~~
  **Hecho** en el PR #104 (merge `fbf5c1c`). Cuenta **lo filtrado**, y no por gusto: es
  exactamente el conjunto que el clic va a seleccionar, así que un número que no lo
  describiera sería engañoso.
- ~~Slot `toolbar` en `KapiTable` y prop `loading` en `KapiButton` (hoy no existe).~~
  **Hecho** en el PR #98 (merge `3802a47`).
- ~~Tooltip en texto truncado (no hay helper de truncado en el repo).~~
  **Hecho** en el PR #102 (merge `e7e427b`), con `KapiTruncate` y el helper puro
  `isTruncated`. El truncado multilínea (`-webkit-line-clamp`) queda afuera a propósito:
  necesita medir altura y otro modo de CSS.
- ~~Panel derecho en `KapiShell` (existe `KapiContextSlot side="right"`, pero el shell
  solo acepta un `panel`).~~ **Hecho** en el PR #103 (merge `c414203`), con la prop
  `panelRight`. No hizo falta tocar CSS: `.kapi-ctxslot--right { order: 1 }` ya existía.
- ~~Tratamiento `danger` de `KapiSegmented`: toca un componente publicado en npm.~~
  **Hecho** en el PR #101 (merge `f810911`), como la prop `tone` de cada ítem.

**La lista quedó cerrada.** Los siete ítems salieron en los PRs #96, #98 y #101–#105, y
entran en `@kapiuara/ui` 0.8.0.

## Progreso

**CERRADO, auditado el 2026-11-22: las cinco estaban hechas y el documento no se marcó.** Se
verificó cada una contra el código, no contra la casilla.

| Tarea | Evidencia |
| --- | --- |
| T1 panel de Portal con íconos y avisos | `PortalPanel.tsx:34` declara `collapsedMode="mini"`, y `:24-26` pasa `icon`, `badge`, `badgeLabel` y `badgeTone` — el patrón de Trámites que la tarea pedía copiar |
| T2 las tabs son `KapiTabs` | `PersonaDetailView.tsx` usa `KapiTabs`; `PersonasListView.tsx` eligió **`KapiSegmented`** para el conmutador de conjunto, que era justo la decisión que la tarea dejaba abierta. `kapi-persp` quedó en **0 usos** en las dos |
| T3 el panel no anima al cambiar de persona | Resuelto **en la causa**: `screens.css` tiene hoy **cero** declaraciones `animation:` y `PersonaDetailView` ya no remonta con `<Content key={…}>`. El panel además se renombró (`CarreraPanel` ya no existe; su sucesor es `EspecialidadPanel`) |
| T4 el chat ocupa el alto | `chat/chat.css:5-6` le da a `.chatscr` el `flex: 1; min-height: 0` que le faltaba, `.chatscr__box` quedó `flex: 1` y `.chatscr__thread` perdió su `clamp(320px, 54vh, 600px)` |
| T5 baselines | 24 baselines vivas de esas pantallas, y `test:visual` dio **444 pasadas** el 2026-11-22 sin mover un píxel |


Creado 2026-10-27. Rama `fix/demo-usa-el-design-system` desde `main` en `f8a82e9`.
Diagnóstico por explorador delegado sobre los 8 puntos reportados.
