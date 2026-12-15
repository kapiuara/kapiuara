# Slot `toolbar` en `KapiTable` y prop `loading` en `KapiButton`

## Objetivo

Dos props que el usuario pidió mirando la tabla y que hoy no existen:

- **`loading` en `KapiButton`**, para una acción asíncrona que no se puede disparar dos veces.
- **`toolbar` en `KapiTable`**, para que el consumidor ponga sus acciones en la zona de
  herramientas que la tabla ya dibuja.

## Problema

### `loading` no existe, pero el paquete ya lo implementó dos veces

`KapiButton` no tiene la prop. Su propio test lo dice en el nombre del caso
(`KapiButton.test.tsx:37`): *"estado de carga vía aria-busy + disabled (no hay prop `loading`
propia)"*. Y mientras tanto **dos componentes publicados lo reimplementan a mano**:

- `KapiConfirm.tsx:112-122`: `disabled={loading}` + `aria-busy={loading || undefined}` +
  `icon={loading ? <span className="kapi-spinner kapi-confirm__spinner" aria-hidden/> : undefined}`,
  con su CSS propio en `KapiConfirm.css:24-33`.
- `KapiCanvasForm.tsx:102-111`: lo mismo pero con `kapi-spinner--sm`, **otra clase**.

Dos implementaciones del mismo estado, con spinners de distinto tamaño. Esto no es agregar una
prop: es poner la tercera copia o **absorber las dos**. Se absorben, que es cómo este repo
trata el movimiento, las fechas, el posicionamiento de overlays y el indicador deslizante.

### El chrome de la tabla no tiene slot

`KapiTable.tsx:1044-1110` dibuja `<div className="kapi-tabletools">` con el filtro, el botón de
CSV y el selector de columnas. El contenedor **se omite entero** si no hay ninguno de los tres
(`:1044`). No hay ninguna prop para meter contenido ahí: el único slot de la tabla es
`bulkActions`, que sólo aparece con selección activa.

## Decisiones (el porqué)

### 1. `loading` deshabilita con `disabled` nativo, no con `aria-disabled`

`aria-disabled` conserva el foco, que es la razón por la que suele preferirse. **Pero no frena
el submit de un formulario:** con `type="submit"`, Enter en cualquier campo del form dispara el
botón por el camino nativo, sin pasar por `onClick`. Un botón "cargando" que igual puede
mandar el formulario de nuevo es exactamente el doble submit que la prop existe para evitar.

`disabled` nativo lo frena de raíz, y además es lo que los dos precedentes del paquete ya
eligieron. Costo asumido y documentado: el navegador saca el foco del botón al deshabilitarlo.

### 2. El ancho no salta: el contenido queda en su caja con `opacity: 0` y el spinner se centra encima

Los dos precedentes meten el spinner en la posición del `icon`, así que un botón **sin** ícono
—que es el caso de `KapiConfirm`— **crece** al empezar a cargar y empuja a sus vecinos. Ese
salto ya está publicado hoy.

Una sola regla que nunca salta: el contenido conserva su caja y va a `opacity: 0`, y el spinner
va `position: absolute` centrado. `opacity` **no saca el elemento del árbol de accesibilidad**
(a diferencia de `visibility: hidden` o `display: none`), así que el botón conserva su nombre
accesible mientras carga. El `position: relative` va en `.kapi-btn.is-loading`, **no en
`.kapi-btn`**: así ningún descendiente absoluto de un botón normal cambia de ancla.

Esto **cambia lo que se ve** en `KapiConfirm` y `KapiCanvasForm` (el texto deja de leerse
mientras carga, en vez de convivir con el spinner). Es intencional, lo agarra la regresión
visual y va al CHANGELOG.

### 3. Sin locale nuevo en `KapiButton`

`KapiButton` hoy no declara ningún `DEFAULT_*_LABELS` ni importa `useLabels`, y no hace falta
romper eso: el estado va en `aria-busy`, y el nombre accesible lo sigue poniendo el consumidor
(`children`, o `aria-label` si es `iconOnly`).

Lo honesto es decir dónde queda la responsabilidad: como el botón se deshabilita, **el foco se
va**, así que un texto sr-only adentro del botón no se anunciaría igual. El anuncio pertenece a
una región viva de la app, que es la que sabe qué está pasando. Va en el JSDoc.

### 4. El `toolbar` va después del filtro y antes de los chips propios

El filtro tiene `margin-right: auto` (`KapiTable.css:372-376`), así que empuja todo lo demás a
la derecha. El contenido del consumidor (acciones primarias: "Nuevo", "Importar") importa más
que las utilidades de la tabla (CSV, columnas), así que se lee primero del grupo derecho.

Da igual para las baselines: ninguna tabla de hoy pasa `toolbar`, así que ninguna se mueve.

La condición de `:1044` suma `|| toolbar !== undefined`, para que una tabla con **sólo**
`toolbar` también dibuje el contenedor.

## Alcance autorizado

- `packages/ui/src/components/inputs/KapiButton.tsx` y sus dos tests
- `packages/ui/src/styles/kapi.css` (reglas de `.kapi-btn.is-loading`)
- `packages/ui/src/components/overlays/KapiConfirm.tsx` y `KapiConfirm.css`
- `packages/ui/src/components/overlays/KapiCanvasForm.tsx`
- `packages/ui/src/components/data/KapiTable.tsx` y su test
- `packages/ui/demo/views/ButtonsDemo.tsx` y `demo/views/TableToolsDemo.tsx` (+ tests)
- `packages/ui/src/publicApi.test.ts`
- `packages/ui/CHANGELOG.md`, `packages/ui/README.md`
- Las baselines de `visual/__screenshots__/` que se muevan

**No se toca `packages/tokens`.** No hace falta ningún token nuevo.

## Tareas

- [x] **T1 — `loading` en `KapiButton`.** La prop (`loading?: boolean`, JSDoc con `@default`),
      que: pone `disabled` nativo (sin pisar un `disabled` que ya venga del consumidor: cargando
      **o** deshabilitado), pone `aria-busy`, suma la clase `is-loading` vía `buttonClasses`
      (que es pura y está fijada en `publicApi.test.ts:260`, así que su test de unidad
      `KapiButton.test.ts` crece con el caso), y renderiza el spinner más el contenido envuelto.
      El spinner es `<span className="kapi-spinner …" aria-hidden="true" />`: **tiene que seguir
      llevando `.kapi-spinner`** porque el gate de movimiento de `kapi.css` trata esa clase como
      loop de carga y no la congela (lo dice el comentario de `KapiConfirm.css`).

- [x] **T2 — CSS.** `.kapi-btn.is-loading` con `position: relative`, el contenido en
      `opacity: 0` y el spinner absoluto centrado, dimensionado en `em` y con `currentColor`
      (como ya hace `KapiConfirm.css:24-33`). **`.kapi-btn` no se toca**: hoy no tiene
      `position` ni `min-width` y agregarle `position: relative` cambiaría el ancla de cualquier
      descendiente absoluto de cualquier botón del paquete.

- [x] **T3 — Absorber las dos copias.** `KapiConfirm.tsx:112-122` y
      `KapiCanvasForm.tsx:102-111` pasan a `loading={…}` en vez de armar `disabled` + `aria-busy`
      + `icon` a mano. La clase `.kapi-confirm__spinner` y su regla de `KapiConfirm.css:24-33`
      quedan sin uso: **borrarlas** (son de ese componente, no del design system; distinto del
      caso de `.kapi-persp*`). Verificar que `KapiConfirm` no pierda el `disabled` que ya tenía
      por otra razón.

- [x] **T4 — `toolbar` en `KapiTable`.** `toolbar?: ReactNode | undefined` con JSDoc, renderizada
      dentro de `.kapi-tabletools` después del filtro y antes del chip de CSV, y la condición de
      `:1044` extendida. El tipo no es nuevo (`ReactNode`), así que `publicApi.test.ts` **no**
      cambia por esta tarea; confirmarlo en vez de asumirlo.

- [x] **T5 — Tests.** `KapiButton.test.tsx`: cargando no dispara `onClick`, está `aria-busy`,
      conserva su nombre accesible (`getByRole("button", { name: … })` **con** `loading`), el
      spinner es `aria-hidden`, `loading` y `disabled` juntos no se pelean, y `await axe`.
      `KapiButton.test.ts`: el caso de `is-loading` en `buttonClasses`.
      `KapiTable.test.tsx`: el `toolbar` se dibuja, se dibuja **aunque no haya** filtro ni CSV ni
      columnas, y `await axe`. Más un caso en el test de `KapiConfirm` si ya cubre su `loading`.

- [x] **T6 — Demo.** `ButtonsDemo.tsx:43-53` ("Íconos y estados") suma un botón cargando al lado
      del deshabilitado — con y sin ícono, para que la captura muestre que **ninguno de los dos
      cambia de ancho**. `TableToolsDemo.tsx` suma un `toolbar` con un botón que pase a
      `loading` al apretarlo. Determinista: sin `Date.now()` ni azar en lo que se dibuja; si el
      botón vuelve solo con un `setTimeout`, el estado inicial de la captura tiene que ser
      estable.

- [x] **T7 — Doc y baselines.** CHANGELOG bajo `0.7.0`: `loading` y `toolbar` en "Agregado", y
      el cambio visual de `KapiConfirm`/`KapiCanvasForm` en "Cambiado" (el texto deja de leerse
      mientras carga). README donde corresponda. Después `test:visual:update` en Docker.

## Restricciones

- API pública de un paquete publicado en npm: los nombres son para siempre. Booleanos con
  estilo nativo (`loading`, no `isLoading`). Tipos con prefijo `Kapi`.
- `exactOptionalPropertyTypes` activo: props opcionales reenviables como `?: T | undefined`,
  sin pasar `undefined` a mano (spread condicional).
- **Passthrough nativo:** `KapiButtonProps` es
  `Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {…}`, y el `{...rest}` va **antes**
  de las props propias. `disabled` llega por `rest`, así que el cálculo de "cargando o
  deshabilitado" tiene que quedar después y ganar.
- Nada de duraciones ni `box-shadow` sueltos: todo de tokens `--kapi-*`. El spinner ya tiene su
  animación (`kapi-spin`), no se agrega otra.
- El cambio de la superficie pública va en el **mismo commit** que su línea de
  `publicApi.test.ts`.
- Copy de UI en español neutro con tuteo; identificadores y comentarios en inglés.
- El contraste no se verifica en vitest: lo cubre `visual/a11y.spec.ts`.

## Criterios de aceptación

- Un `KapiButton` con `loading` **no cambia de ancho**, no dispara `onClick`, anuncia
  `aria-busy` y conserva su nombre accesible.
- Un botón `type="submit"` con `loading` no manda el formulario con Enter.
- `KapiConfirm` y `KapiCanvasForm` ya no arman el estado a mano, y `.kapi-confirm__spinner`
  no existe más.
- Una tabla con sólo `toolbar` dibuja la zona de herramientas; una tabla sin `toolbar` queda
  **idéntica** a hoy.
- `CI=true pnpm check` verde.
- `test:visual` verde, con las baselines de botones, diálogos y la tabla de herramientas
  actualizadas.

## Modo TDD

**Resuelto: desactivado.** Ni `CLAUDE.md` ni la configuración del proyecto declaran TDD; que
haya tests no lo activa. Corren los chequeos de siempre: `CI=true pnpm check` y `test:visual`.

## Presupuesto

Estimado ~270-330 líneas autoradas (altas + bajas, sin PNG). Por debajo de las ~400, así que
**un solo PR**, con un commit por tarea. Estrategia de entrega: `ask-on-risk`.

## Progreso

Creado 2026-10-27. Rama `feat/toolbar-y-boton-cargando` desde `main` en `e53daf6`.
Mapa del chrome de la tabla y de `KapiButton` por explorador delegado (disparador: 4+ archivos).
Ruta: **delegada** — T1-T7 tocan 2+ archivos no triviales (disparador de escritura).

**CERRADO, y las casillas estaban mintiendo (auditado el 2026-11-22).** Las siete tareas se
entregaron en la `0.7.0` y nadie volvió a marcar el documento: quedó con 7 abiertas y 0 cerradas
describiendo trabajo que ya estaba en el registro de npm. Se auditó cada una contra el código, no
contra el checkbox, y se marcaron con esta evidencia:

| Tarea | Evidencia |
| --- | --- |
| T1 `loading` en `KapiButton` | `e6ac842` · `KapiButton.tsx:61` (`loading?: boolean \| undefined`), `:88`, `:105` (`is-loading`) |
| T2 CSS | `342f1c4` · la regla vive en `src/styles/kapi.css`, no en el CSS co-locado |
| T3 absorber las dos copias | `KapiConfirm.tsx:76` declara `loading` y `:101` lo consume; la copia a mano no está |
| T4 `toolbar` en `KapiTable` | `23fc68e` · `KapiTable.tsx:211`. Y creció más allá del alcance: `9e6acba` + `:691` le dan **forma de función** (`toolbar(tableContext())`), y `4d9282c` arregló que un `toolbar` `null`/`false` no abra la zona |
| T5 tests | 6 casos en `KapiButton.test.tsx:37-96`, incluido el que el alcance pedía explícitamente: un `type="submit"` con `loading` no envía con Enter, **con su test de control** al lado |
| T6 demo | `ButtonsDemo.tsx:54,57` — cargando con y sin ícono, que era el punto (que no salte el ancho) |
| T7 doc | CHANGELOG `0.7.0`: `loading` y `toolbar` en «Agregado», `KapiConfirm`/`KapiCanvasForm` en «Cambiado». La forma de función se documentó después, en `0.13.0` |

**La lección es del documento, no del código.** Un `- [ ]` no es evidencia de nada: sobrevive a la
entrega porque marcarlo es un paso aparte que nada verifica. Las tres fuentes que no mienten son el
código, el commit y el registro; el checkbox es la única que hay que mantener a mano, y por eso es
la que se desincroniza. Antes de tomar una tarea de un documento viejo, buscá el símbolo.

## Fuera de este lote, anotado

- **Anuncio sr-only del estado de carga.** Necesita locale en `KapiButton`, que hoy no tiene
  nada, y el anuncio probablemente pertenezca a una región viva de la app (ver decisión 3).
- **`loading` en `KapiIconButton`**: existe (`publicApi.test.ts:80`) y no entra en este lote;
  un botón sólo de ícono con el contenido en `opacity: 0` queda vacío, así que necesita su
  propia decisión.
- El resto de la lista diferida vive en `odd/tasks/demo-usa-el-design-system.md`.
