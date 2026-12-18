# El arrastre para scrollear: disparador configurable y descubrible

**Pedido del dueño, 2026-12-18.** Que el arrastre funcione como en la v1 de su sistema anterior,
que el disparador sea configurable, y que se vea que existe.

## Estado actual, verificado

- `src/hooks/useDragScroll.ts:46` tiene **`if (e.button !== 2) return`** clavado: sólo el botón
  secundario.
- `kapi-grabbing` pone `cursor: grabbing` **sólo mientras se arrastra**. **No hay ninguna pista
  previa de que el gesto exista.**
- Lo usa `KapiTable.tsx:250`. Ningún otro área que scrollea lo usa.

Ese es el problema de fondo: la función existe, está probada y exportada, y **nadie sabe que
está ahí**. El propio mantenedor afirmó que no existía hasta que el dueño lo corrigió usando el
producto.

## Lo que se creía imposible y no lo es

Se planteó que con el botón primario no se podía arrastrar **y** conservar la selección de texto,
porque el navegador empieza a seleccionar desde el primer píxel, antes de cualquier umbral.

**El mecanismo es cierto; la conclusión era falsa**, y lo desmiente una implementación en
producción (la v1: `ucugestionfront src/@core/components/tables/hooks/useDragScroll.js`). El
compromiso que usa:

1. Hasta el umbral de **5px** no toca nada: la selección se comporta normal.
2. Al convertirse en arrastre, pone `user-select: none` y **limpia la selección ya empezada**.
3. Al soltar, **se traga el click de ese gesto en captura**, así no ordena una columna ni abre la
   fila.

Lo único que se pierde es **seleccionar arrastrando de costado**. Doble y triple click siguen
seleccionando, y en producción nadie se quejó. El dueño lo acepta explícitamente.

## Alcance

1. **`trigger` configurable:** primario, secundario o ambos.
2. **Configuración global en `KapiRoot`, con override por área.** No una prop suelta por
   componente: el gesto tiene que ser el mismo en toda la app.
3. **No es sólo de la tabla.** Cualquier área que scrollee —incluido el contenido del marco, que
   es lo que cambia dentro del layout— y en **los dos ejes** que scrolleen.
4. **La manito (`grab`) cuando hay desborde REAL**, no cuando el hook está montado: un área corta
   no debe prometer un gesto que no hace nada.
5. **Las reglas de la v1:** umbral, nunca arrancar sobre un interactivo ni sobre un control con
   arrastre propio (resize de columna, `draggable`), y tragarse el click posterior.

## Default

**Se queda en secundario.** Cambiarlo a primario alteraría el gesto de todos los consumidores
actuales **sin ningún error ni aviso**: un cambio de comportamiento silencioso es peor que uno
que rompe, porque nadie se entera hasta que un usuario se queja. El que lo quiere en primario lo
pide, como va a hacer gestión.

## Tareas

- [x] T1 — El hook: `trigger`, las reglas de la v1 para el primario, y la manito por desborde.
      Evidencia: opción `trigger: "primary" | "secondary" | "both"` (default `"secondary"`);
      decisiones puras en `src/hooks/dragScrollLogic.ts` (+ `dragScrollLogic.test.ts`); hook
      orquesta en `useDragScroll.ts` (+ `useDragScroll.trigger.test.tsx`); `rightClickDrag.test.tsx`
      pasa sin tocarlo. La manito sale de `useScrollEdges` (ahora con opciones `ref` y `enabled`),
      uno por eje, y sólo cuando el disparador incluye el primario. Ruta: delegada no; inline.
- [x] T2 — La preferencia global en `KapiRoot` con override por área, con la precedencia de la
      casa (defaults < provider < prop). Evidencia: prop `dragScrollTrigger` en `KapiRoot` y
      `KapiShell` -> `DragScrollTriggerContext` (`hooks/dragScrollPreference.ts`), una raíz
      anidada sin valor hereda; tests en `useDragScroll.trigger.test.tsx`. Tipo exportado:
      `KapiDragScrollTrigger` (línea en `publicApi.test.ts`).
- [x] T3 — Cablearlo más allá de la tabla: las áreas que scrollean y el contenido del marco.
- [x] T4 — Demo que lo muestre y lo haga descubrible, y CHANGELOG.
- [x] T5 — Verificación: `pnpm check`, capturas, y en Chromium que la selección de texto siga
      funcionando hasta el umbral y que el click posterior no dispare la acción de la fila.

## Checks

`pnpm check` en verde, capturas sin movimientos que no se expliquen, y la verificación en
navegador de T5: sin eso, «no pisa la selección» es una afirmación sin respaldo.

## No verificado (T1/T2)

- `isOutsideClientArea` (no arrancar sobre la barra de scroll nativa) usa `clientLeft`/`clientWidth`:
  **no se probó en RTL ni con scrollbars de overlay** (macOS, móvil). En jsdom sólo se prueba la
  función pura.
- Selección de texto hasta el umbral y click tragado: sólo jsdom; el navegador real es T5.
- Un solo mecanismo de estilo: clases `kapi-dragscroll` (manito) y `kapi-grabbing` (cursor y
  `user-select`) en `kapi.css`, genéricas; la regla atada a `.kapi-tablewrap` se reemplazó. Techo de
  la base subido de 94.550 a 94.870 (medido 94.791).

## T3 — áreas elegidas y descartadas

Cableadas (con `optIn`: inertes sin disparador, así el default no cambia nada): `KapiScrollArea`,
contenido de `KapiAppFrame`, `main.kapi-content` de `KapiShell` (con `onMenu` del menú global). Un
área anidada que toma el gesto lo reclama (WeakSet por evento) y la de afuera no arranca.
Descartadas: menús/popover/select/autocomplete/paleta/date picker/checklist/campana/cuenta/TOC
(listas con teclado o de selección), rail y paneles (navegación), modal/offcanvas (formularios),
`KapiCodeBlock`/`KapiDiff`/prose (ahí se selecciona), chat (seleccionar para copiar), gráficos y
heatmap (hover/puntero propio), tabs (la tira es de botones). Limitación: con `layout="flow"` el
que scrollea es el documento y no el `main`; el hook sólo mueve elementos, así que ahí no hay gesto.
**Verificar en T5** cuál de los dos scrollea en cada layout.

## Evidencia de T5, medida en Chromium (1280x900, demo compilado)

| prueba | resultado |
| --- | --- |
| manito con el default (secundario) | **0 zonas**: no promete un gesto que el botón izquierdo no hace |
| manito con primario | **solo las 2 zonas que desbordan de verdad**; la corta no la muestra |
| mover 3px (bajo el umbral) | no arrastra |
| arrastrar de verdad | mano a la izquierda **+80**, a la derecha **-80**: 1:1 y en la direccion natural |
| click sin mover | **llega** (una fila se abriria, como corresponde) |
| click con 3px de movimiento | **llega** |
| click despues de arrastrar 70px | **no llega: se lo traga** |
| seleccion por doble click | **identica en los dos modos** (control: mismo punto con texto, secundario y primario seleccionan lo mismo) |

La ultima fila es un control, no una medicion suelta: una primera corrida dio "0 caracteres" y
parecia una regresion, pero era que el punto no tenia texto. Repetido sobre un punto con texto y
comparando los dos modos, dan igual.

**Tres veces en esta verificacion la sonda estuvo mal y el codigo bien** (apunte a una zona que no
desborda en X, arrastre contra el tope, y el doble click sobre un punto sin texto). Antes de creerle
a un numero que dice que algo esta roto, hay que probar que el instrumento mide lo que dice medir.

**Sin verificar:** la barra de scroll nativa en RTL y con scrollbars de overlay, y el caso que
marco el escritor: con `layout="flow"` el que scrollea puede ser el documento y no el `main`, y el
hook solo mueve elementos.
