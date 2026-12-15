# kapi-chat — familia de componentes de chat en `@kapiuara/ui`

## Objetivo

Agregar una familia de componentes de chat (estilo WhatsApp Web) a la API pública de
`@kapiuara/ui`, reutilizable desde cualquier app del ecosistema, más una pantalla de
ejemplo en el demo que la componga.

## Problema

El design system no tiene nada para conversación en tiempo real. `KapiComment` cubre
hilos de comentarios (bloque con avatar, autor y fecha, anidado), que es otro patrón:
no hay burbuja, ni agrupación por autor, ni estado de entrega, ni un campo de envío
con Enter.

## Alcance autorizado

Cinco componentes + lógica pura + pantalla demo. **Fuera de alcance, explícito:**
virtualización de historiales largos, transporte en tiempo real, picker de emojis,
notas de voz y visor de media. Son infraestructura de app, no design system.

## Decisión de ubicación

Categoría nueva `src/components/chat/`. Conversación no es un primitivo de `display/`:
es una superficie compuesta. Costo conocido y acotado (4 puntos de contacto, ver T6).

## Análisis de reutilización

Criterio: **reutilizar** si resuelve el problema sin pisarle nada; **extender** si le
falta algo que sirve a todos sus usos, no sólo al chat; **construir** si para reusarlo
habría que pisarle fondo, borde, tipografía y tamaño.

### Se reutiliza tal cual (costo cero)

| Pieza | Export | Para qué |
|---|---|---|
| Avatar | `KapiAvatar`, `initialsFrom`, `colorIndexFrom` | lista de conversaciones y burbujas agrupadas |
| Textarea que crece | `KapiTextarea` (`autosize`, `maxRows`), `autosizeHeight` | el campo de escritura del composer |
| Aviso de no leídos | `KapiNavBadge` | contador en la lista de conversaciones |
| Menú de mensaje | `KapiContextMenu`, `KapiMenuButton`, `KapiMenuItem` | responder, copiar, eliminar |
| Adjuntos | `KapiFileItem`, `KapiFileList`, `formatFileSize`, `KapiPhotoView` | contenido de la burbuja, vía slot |
| Estado vacío | `KapiEmpty` | "elegí una conversación" |
| Carga | `KapiSkeleton` | historial cargando |
| Detección de scroll | `useScrollEdges` (`edges.end === false` ⇒ está al fondo) | decidir auto-scroll y píldora de nuevos |
| Movimiento | `prefersReducedMotion`, tokens `--kapi-ease` / `--kapi-dur-*` | indicador de escritura |

`KapiNavBadge` no es opcional: CLAUDE.md ya fija que todo aviso de navegación lo dibuja
ese componente y que no se arma un `KapiBadge` a mano en `trailing`.

Lo mismo para fechas: `formatRelativeTime` / `formatDate` (`hooks/dateFormat.ts`) son la
única fuente. No se usa `Intl.RelativeTimeFormat` suelto.

### Se extiende

| Pieza | Qué le falta | Por qué es extender y no contaminar |
|---|---|---|
| `isSubmitShortcut` (`display/commentLogic.ts`) | está fijo en Ctrl/Cmd+Enter; el chat necesita Enter envía / Shift+Enter salta línea | un composer necesita elegir su atajo; la distinción sirve a cualquier campo de envío, no sólo al chat. Se agrega un segundo parámetro opcional, retrocompatible |
| `hooks/dateFormat.ts` | no hay etiqueta de día ("Hoy", "Ayer", "miércoles") para el separador del hilo | el repo exige una sola fuente de formato de fecha; el helper va ahí o se duplica el problema |

### Se construye nuevo (y por qué NO se reutiliza lo parecido)

| Nuevo | Lo parecido que existe | Por qué no sirve |
|---|---|---|
| `KapiMessageBubble` | `KapiComment` | un comentario es un bloque alineado a la izquierda con avatar + autor + cuerpo. Una burbuja es asimétrica, teñida, cambia de lado según el autor, se agrupa con la anterior y lleva estado de entrega. Reusar implicaría pisar fondo, borde, alineación, radio y espaciado: el criterio de "construir" en estado puro |
| `KapiComposer` | `KapiCommentComposer` | comparte el 90% del comportamiento, pero el chrome es otro: botón "Comentar", texto de ayuda del atajo debajo del control, sin slots de adjunto. Se reutiliza su **lógica** (`canSubmitComment`, `isSubmitShortcut` extendido) y su textarea; el chrome se escribe nuevo |
| `KapiChatList` | `KapiPanelItem` | `KapiPanelItem` es una fila de una línea (ícono + label + trailing) con modo `mini` que colapsa a sólo ícono. Un ítem de conversación es de dos líneas (nombre + hora arriba, preview + no leídos abajo) con avatar. No hay forma de lograrlo sin pelearle el layout |
| `KapiChatThread` | `KapiScrollArea` | el hilo necesita viewport propio por el pegado al fondo y los separadores de día. Se reutiliza `useScrollEdges`, no el chrome de paginado/fade |
| `KapiTypingIndicator` | `KapiSpinner` | un spinner es un loader, no tres puntos. Es chico, pero necesita `aria-live` y labels con singular/plural, así que es componente y no una clase como `.kapi-kbd` |

### Lo que no existe en el repo y se confirma

Burbuja, composer de chat, lista de conversaciones, pegado al fondo, separador de día,
estado de entrega, indicador de escritura y virtualizador. Nada de esto estaba.

## Modo TDD

El repo no declara un modo TDD en ninguna configuración, y no hubo elección explícita del
usuario. Se aplica la convención del repo: tests junto al código en el mismo commit, y el
gate (`pnpm check`) verde antes de cerrar. **No se afirma RED previo**, porque no se observó.
Runner: `vitest` (`pnpm --filter @kapiuara/ui test`).

## Entrega

Forecast: ~2200 líneas autoradas (altas + bajas), muy por encima del presupuesto de 400.
Estrategia de entrega: PRs encadenados, uno por tarea. Estrategia de cadena elegida:
**`stacked-to-main`** — cada tarea entra a `main` por su cuenta. Es seguro porque el release
lo corta un tag (`ui-vX.Y.Z`), no un merge: `main` sostiene la familia a medio hacer sin
publicar nada.

## Tareas

- [x] **T1 — `chatLogic.ts` + tests.** Agrupar por día, agrupar burbujas consecutivas del
      mismo autor, decidir si corresponde auto-scroll (si el usuario subió a leer, no se
      le tira el scroll al fondo), resolver el separador de no leídos. Extender
      `isSubmitShortcut` con el modo y `dateFormat` con la etiqueta de día.
      Ruta: inline (lógica pura, sin DOM). Checks: `pnpm check`.
- [x] **T2 — `KapiMessageBubble`** + CSS co-locado + test DOM con axe + types test.
      Entrante/saliente, agrupación, hora, estado de entrega, cita de respuesta, slot de
      adjunto. Ruta: delegada (componente + CSS + 2 tests).
- [x] **T3 — `KapiChatThread`** + CSS + tests. Scroll, separadores de día, pegado al
      fondo sobre `useScrollEdges`, píldora de mensajes nuevos. Ruta: delegada.
- [x] **T4 — `KapiComposer`** + CSS + tests. Textarea que crece, Enter envía, slots de
      adjunto, envío con promesa. Ruta: delegada.
- [x] **T5 — `KapiChatList`** + CSS + tests. Avatar, nombre, preview, hora, no leídos
      con `KapiNavBadge`, activa. Ruta: delegada.
- [x] **T6 — `KapiTypingIndicator` + cierre de la familia.** Componente chico, barrel
      `chat/index.ts`, `export *` en `src/index.ts`, `BARRELS` en `publicApi.test.ts`,
      ambas listas de `publicApi.test.ts`, `labelRegistry`, `passthrough.test.tsx`,
      `labelKeys.test.tsx` / `labelLeftovers.test.tsx`, categoría en CLAUDE.md, README,
      CHANGELOG + bump, pantalla demo en el grupo Pantallas, baselines visuales en Docker.

## Seguimiento (las dos deudas se cerraron después de T6, con autorización del usuario)

- **T7 — extraer `useSubmitDraft`. En curso.** `KapiCommentComposer` y `KapiComposer` duplican el
  orquestador de envío. Al abrirlo resultó más que las ~25 líneas anotadas: el helper `isThenable`
  estaba **copiado verbatim en los dos archivos**, y con él el estado del borrador
  controlado/no controlado, `boxRef`, `pending`/`busy`, `canSubmit` y `submit` entero. Eso es un
  hook, no un fragmento.
  Diseño: `hooks/useSubmitDraft.ts`, **interno** (no se agrega a `hooks/index.ts`, así que
  `publicApi.test.ts` no se toca). `hooks/index.ts` es explícito y ya convive con archivos internos
  (`focusLogic.ts`, `hotkeyLogic.ts`, `breakpointOpenLogic.ts`), que es el idioma que se siguió.
  Tipos `UseSubmitDraftOptions`/`UseSubmitDraftResult`, como el resto de los hooks del paquete.
  Sin cambio de comportamiento observable y sin entrada de CHANGELOG: la API pública no se mueve.
  Ruta: delegada (3 archivos, dispara el trigger de escritor).
- **T8 — `resize: none` muerto en `KapiTextarea`. Hecha.** `.kapi-textarea--auto { resize: none }`
  (`inputsExtra.css:8`) perdía contra `textarea.kapi-input { resize: vertical }` (`kapi.css:1617`)
  por especificidad (0,2,0 contra 0,2,1), y como `textareaClasses` envuelve a `inputClasses` el
  elemento **siempre** lleva `kapi-input`: todo `KapiTextarea` con `autosize` del paquete publicado
  mostraba el agarre de redimensionar. El selector ahora lleva el tipo,
  `textarea.kapi-textarea--auto`.
  Ruta: inline (dos archivos CSS mecánicos, ya entendidos). Commit `e85b5a6` en
  `fix/textarea-autosize-resize`, PR #83 contra main. Con su sección de CHANGELOG dentro del
  `0.6.0` sin publicar.
  **Hallazgo de al lado:** `.kapi-textarea { min-height: 76px }`, en el mismo archivo, estaba muerta
  por el mismo motivo (`textarea.kapi-input` declara 64px). Se **quitó** en vez de hacerla efectiva:
  nadie vio nunca esos 76px, así que activarla sería un cambio visual disfrazado de arreglo, y
  estiraría 12px cada textarea del sistema sin ganancia. Si alguna vez hay que cambiar esa altura,
  se cambia el 64 de `kapi.css`, donde viven las alturas de control. El archivo quedó con un
  comentario que explica por qué ahí NO va un `min-height`.
  Evidencia: `CI=true pnpm check` verde (2195 tests); `test:visual:update` movió **una sola**
  baseline, `light-display-adjuntos-comentarios.png`, exactamente la del agarre que desaparece; y
  `test:visual` **sin** `--update` pasó (216 tests) sin mover un píxel, que es la prueba de que la
  regla del `min-height` estaba muerta de verdad y no se estaba borrando algo vivo.

## Criterios de aceptación

- `CI=true pnpm check` verde, `pnpm build` y `pnpm build:demo` verdes.
- `pnpm --filter @kapiuara/ui test:visual` verde **dentro de la imagen fijada**, con las
  baselines nuevas commiteadas.
- El gate de a11y (`visual/a11y.spec.ts`, axe con `color-contrast` en Chromium real) pasa
  en claro y oscuro. **Riesgo identificado:** las burbujas son superficies teñidas; su
  texto tiene que llegar a AA con tokens, nunca con colores sueltos.
- Todo color, espaciado y duración sale de tokens `--kapi-*`.

## Trampas registradas (del mapeo del repo)

- `motionLifts.test.ts`: todo `transform` en `:hover`/`:active` va en las listas del gate
  de movimiento; un loop `infinite` nuevo (los puntos del indicador) va en las **dos**
  listas de excepción.
- `publicApi.test.ts`: los tipos se parsean con una regex sobre bloques
  `export type { … } from`, así que los tipos van siempre en un export aparte.
- El archivo CSS no puede llamarse igual que el `.tsx` (genera nombres de salida raros).
- `readCatalogRoutes()` lee `catalog.tsx` como **texto**: una sección se escribe con
  `id:` y `label:` seguidos y sin `icon:`, o el parseo la pierde sin avisar.
- Las baselines no se generan solas en CI: `test:visual:update` dentro de Docker.
- `*Logic.test.ts` corre en entorno `node`: sin `document`, `localStorage` ni `navigator`.

## Estado: COMPLETA

Las seis tareas entregadas y mergeadas a `main`, una por PR. Queda el tag `ui-v0.6.0` para publicar,
que lo corta el mantenedor sobre el commit de `main`.

## Progreso

**T1 hecha.** Ruta: delegada (11 archivos, por encima del umbral de 2 archivos no triviales).

Entregado:

- `src/components/chat/chatLogic.ts` — `groupChatMessages` y `shouldFollowBottom`, más los
  tipos `KapiChatStatus`, `KapiChatMessage`, `KapiChatGrouping`, `KapiChatEntry` y
  `KapiChatGroupOptions`. Sin imports de React: corre en el proyecto `logic` de vitest.
- `src/components/chat/chatLogic.test.ts` — una prueba por regla del contrato de agrupación.
- Categoría nueva `chat/` cableada: barrel propio, `export *` en `src/index.ts`, `BARRELS` y
  las dos listas de `publicApi.test.ts`, y la palabra en CLAUDE.md.
- `isSubmitShortcut` extendido con `KapiSubmitShortcut` (`"modifier"` default | `"enter"`),
  retrocompatible: `KapiCommentComposer` no cambia de comportamiento.
- `formatDayLabel` en `hooks/dateFormat.ts`, apoyado en `Intl` (sin texto en español a mano).

Evidencia verificada por el orquestador, no sólo reportada por el escritor:

- `CI=true pnpm check`: verde. `@kapiuara/ui` 207 archivos / 2078 tests, `@kapiuara/access`
  40 tests, `@kapiuara/tokens` 25 tests, Prettier limpio en los tres.
- `CI=true pnpm build`: verde, `"use client" verificado en dist (206 módulos)`.
- `CI=true pnpm --filter @kapiuara/ui build:demo`: verde.

Decisiones tomadas durante T1 que no estaban en el plan:

- `isSubmitShortcut` acepta además `shiftKey?: boolean | undefined` en el evento: sin eso el
  modo `"enter"` no puede distinguir Shift+Enter. Es aditivo, los llamadores no cambian.
- `formatDayLabel` cuenta días de **calendario local** con redondeo, no bloques de 24 h, para
  que un día de 23 o 25 h (cambio de hora) no corra la etiqueta.
- `formatDayLabel` no capitaliza, porque ningún helper de fecha del repo lo hace.
- Se corrigieron los conteos de tipos públicos de CLAUDE.md (341/330 → 347/336), que el
  cambio de API dejaba obsoletos.

**T2 hecha.** Ruta: delegada. `KapiMessageBubble` + `chat.css` + test DOM con axe + types test
+ entrada en `passthrough.test.tsx` + labels (`messageBubble`) + grupo `chat` en el demo con la
sección `bubble`.

Cambio de plan aplicado en T2 y para el resto: **cada componente trae su propia sección de demo**,
no se deja todo para T6. Sin una ruta en el catálogo, `visual/a11y.spec.ts` —el único lugar del
pipeline que mide contraste en Chromium real— no ve el componente. Dejarlo para el final sería
enterarse de un fallo de contraste después de escribir cinco componentes.

Colores: **cero tokens nuevos**. Entrante `--kapi-card`, saliente `--kapi-primary-soft`, texto
`--kapi-ink`, meta `--kapi-muted`. Los cuatro ya traen override oscuro, así que `chat.css` no
declara ningún bloque `[data-theme="dark"]`.

Evidencia verificada por el orquestador:

- Los 19 tokens `--kapi-*` que usa `chat.css` existen de verdad (comparados contra
  `packages/tokens/tokens.css` + `kapi.css`). Un `var()` a un token inexistente no falla: se
  evapora en silencio, y ningún test del repo lo caza.
- `CI=true pnpm check`: verde. `ui` 209 archivos / 2096 tests, `access` 40, `tokens` 25.
- `pnpm --filter @kapiuara/ui test:visual:update` dentro de la imagen fijada: **201 pasados**,
  incluido `a11y.spec.ts` con `color-contrast` en claro y oscuro sobre todas las rutas.
- Baseline nueva `light-chat-bubble.png` inspeccionada a ojo, no sólo "verde": las corridas
  agrupan, los radios internos se achican del lado del autor y los estados dibujan su ícono.
- `light-referencia-props.png` se movió, y es esperado: esa vista se genera desde el código y
  ahora hay un componente más.

Anotado, no es defecto: la hora cae en su propio renglón en vez de ir inline al final del texto
como WhatsApp. Es CSS, no estructura; se puede cambiar después sin tocar la API.

**T3 hecha.** Ruta: delegada. `KapiChatThread` + `KapiChatDivider`, sus tests, el types test,
`passthrough.test.tsx`, labels (`chatThread`) y la sección `thread` del demo.

El hilo reutiliza `useScrollEdges` (`edges.end === false` es "al fondo") y delega la decisión de
seguir al fondo en `shouldFollowBottom` de T1, incluso para el caso "mensaje propio", que siempre
da `true`. La regla vive en un solo lugar con su test, no repartida en `if`s por componente.

El punto fino: "estaba al fondo" se guarda en un ref actualizado al commitear `edges`, no leyendo
el scroll dentro del aviso del `ResizeObserver`. Cuando entra un mensaje el contenido crece y el
scroll deja de estar al fondo en ese mismo instante; preguntarlo después siempre contesta que no,
y nunca seguirías al usuario. Funciona por el orden de los observers: el del hook se registra
primero y su `setState` no actualiza el ref sincrónicamente, así que el del hilo corre después en
el mismo lote con el valor previo.

**Defecto de T1 encontrado y corregido acá.** El escritor tuvo que llamar
`groupChatMessages<string, DemoMessage>(…)` en el demo. Funcionaba, pero `CLAUDE.md:64` exige que
el id se infiera de los ítems y **nunca** obligar a escribir el argumento de tipo. La causa:
`firstUnreadId: "m7"` participaba de la inferencia y anclaba `Id` al literal, peleando con el
`string` de los mensajes. Arreglo: `firstUnreadId?: NoInfer<Id> | null | undefined`. El demo ahora
llama sin argumentos de tipo, y el invariante queda fijado en `chatLogic.types.test.tsx` con un
`@ts-expect-error` incluido.

Evidencia verificada por el orquestador:

- `CI=true pnpm check`: verde. `ui` 213 archivos / 2124 tests, `access` 40, `tokens` 25.
- `test:visual:update` en la imagen fijada: **204 pasados**, `a11y.spec.ts` con `color-contrast`
  incluido.
- Baseline `light-chat-thread.png` inspeccionada: los separadores de día salen de `formatDayLabel`
  ("ayer" / "hoy"), el marcador de no leídos cuenta 3, y la regla del hueco se ve en píxeles —
  Lucía aparece nombrada dos veces porque entre 08:41 y 08:55 hay 14 minutos contra un corte de 5.

Honestidad sobre los tests: jsdom no calcula layout, así que `scrollHeight`/`clientHeight` valen 0
y el hilo queda siempre "al fondo". El caso despegado usa una simulación explícita de métricas,
comentada como tal. No se prueban en jsdom el scroll real, el orden de los avisos del
`ResizeObserver` ni el CSS de la píldora; eso lo cubre el gate de Chromium.

**T4 hecha.** Ruta: delegada. `KapiComposer` + sus tests + types test + `passthrough.test.tsx` +
labels (`composer`) + sección `composer` del demo.

Reutilizado sin tocar: `canSubmitComment`, `isSubmitShortcut` (con el modo de T1), `draftAfterSubmit`,
`KapiTextarea` con `autosize`/`maxRows`, `KapiIconButton`, `useKapiField`, `assignRef`, `joinIds` y
`.kapi-sr-only`. Escrito de cero: sólo el chrome (barra, slots, botón de envío) y el orquestador de
envío, que no es lógica pura porque toca estado de React.

El default es `submitOn="enter"`: Enter envía, Shift+Enter salta línea. `KapiCommentComposer` sigue
en `"modifier"` y no cambió de comportamiento.

**Bug de CSS encontrado y acotado.** La regla `.kapi-chatcomposer__input { resize: none }` no hacía
nada: `textarea.kapi-input` en `kapi.css:1617` declara `resize: vertical` con un selector de tipo
(0,2,1 con el anidado) que le gana a cualquier clase suelta (0,2,0), y `textareaClasses` envuelve a
`inputClasses`, así que el elemento sale con `kapi-input` puesto. El campo mostraba el agarre de
redimensionar pese al `autosize`. Arreglado **sólo en el composer**, con el tipo en el selector y un
comentario que explica por qué no se puede simplificar.

Evidencia verificada por el orquestador:

- Los 26 tokens `--kapi-*` de `chat.css` existen.
- `CI=true pnpm check`: verde. `ui` 215 archivos / 2145 tests, `access` 40, `tokens` 25.
- `test:visual:update` en la imagen fijada: **207 pasados**, `a11y.spec.ts` incluido. El riesgo de
  contraste del botón deshabilitado que marcó el escritor no se materializó.
- Baseline `light-chat-composer.png` comparada antes y después del arreglo: el agarre desapareció.

**T5 hecha.** Ruta: delegada. `KapiChatList` + tests + types test + `passthrough.test.tsx` +
labels (`chatList`) + sección `list` del demo.

Reutilizado como exige el repo: `KapiAvatar` (iniciales por `initialsFrom`, no un `slice` a mano),
`KapiNavBadge` para el contador —CLAUDE.md lo fija para todo aviso de navegación— y `KapiEmpty`
para el estado vacío. Teclado y `aria-current` copiados de `KapiPanelItem`: botones en orden
natural de tabulación, sin flechas, para no inventar un modelo distinto al del repo.

**`NoInfer` hizo falta otra vez, ahora en `activeId`.** Sin él, un literal sumaba un candidato a
`Id` y el componente aceptaba un id que no existe en `items`. Es el mismo patrón que `firstUnreadId`
en T1: segunda aparición en la misma feature, así que vale como regla y no como anécdota — **toda
prop opcional que lleve un `Id` ya inferido desde los ítems va en `NoInfer`**. Fijado con dos
`@ts-expect-error` en el types test.

Evidencia verificada por el orquestador:

- Los 32 tokens `--kapi-*` de `chat.css` existen. Cero `!important`, cero `transform` colado.
- `CI=true pnpm check`: verde. `ui` 217 archivos / 2164 tests, `access` 40, `tokens` 25.
- `test:visual:update` en la imagen fijada: **210 pasados**, `a11y.spec.ts` incluido.
- Baseline `light-chat-list.png` inspeccionada: el ellipsis recorta de verdad el nombre y el
  preview largos, el contador topea en "99+", el ítem deshabilitado se ve apagado y el activo
  resaltado. El escritor avisó que no había mirado el layout en un navegador; esto lo cubre.

**T6 hecha. La feature está completa.** Ruta: delegada. `KapiTypingIndicator` + `typingText` puro,
la sección `typing` del demo, la pantalla `pantallas/chat` que compone toda la familia, README,
CHANGELOG `0.6.0`, bump de `package.json` y la regla de `NoInfer` escrita en CLAUDE.md.

El indicador quedó en **las dos** listas de excepción del gate de movimiento (`kapi.css:52` en el
`@media (prefers-reduced-motion)` y `kapi.css:90` en `.kapi[data-motion="reduced"]`), a 2.4s e
`infinite`. Los loops de carga de este repo no se congelan: un indicador de "escribiendo" congelado
no se ve apagado, se ve colgado.

**Agujero encontrado en el propio gate de la API.** `publicApi.test.ts` comparaba con `Set`, así que
un nombre repetido en la lista fijada pasaba sin ruido; T5 había dejado dos duplicados y el test
estaba verde. Se agregó un guard de duplicados a las dos listas.

**El primer guard que escribí estaba roto y lo encontró el test de mutación**: `Set.prototype.add`
devuelve el Set, no un booleano, así que `!seen.add(name)` es siempre `false` y el filtro nunca
encontraba nada. Pasaba por construcción. Reescrito con `indexOf(name) !== i` y verificado por
mutación en las dos direcciones: limpio pasa, con un duplicado inyectado falla nombrando
`typingText`.

Evidencia verificada por el orquestador:

- `CI=true pnpm check`: verde. `ui` 220 archivos / 2195 tests, `access` 40, `tokens` 25.
- `CI=true pnpm build`: verde, `"use client" verificado en dist (212 módulos)`.
- `test:visual:update` en la imagen fijada: **216 pasados**, `a11y.spec.ts` incluido.
- Baselines nuevas `light-chat-typing.png` y `light-pantallas-chat.png` inspeccionadas: la pantalla
  compone hilo, separadores de día, marcador de no leídos, indicador de escritura y composer.

## Hallazgo lateral (no es parte de esta feature)

El rail del demo scrollea con `overflow-y: auto` y `scrollbar-width: none`. A 1280×800 el
ítem "Pantallas" queda abajo del fold sin ninguna pista de que haya más. Anotado, sin tocar.
