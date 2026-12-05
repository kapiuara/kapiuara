# KapiEdgeTab — marcador de borde

Objetivo: un marcador anclado al borde de la ventana, siempre entero, con las esquinas de afuera cuadradas contra el borde para que parezca salir de la pantalla. El «se asoma al apuntarlo» del pedido original se descartó por el invariante de movimiento de la librería: ver **L5**.
Rama: `feat/contrato-de-familia` · Estrategia de entrega: `single-pr` · Runner: `pnpm --filter @kapiuara/ui test`

## Specs

- **S1** El componente queda pegado al borde de la ventana y **parece salir de la pantalla**. Pedido textual: *"se pone en el borde de la pantalla y parece como que sale de la pantalla"*. **Reescrita en L5:** el efecto se logra con la forma (las esquinas de afuera cuadradas contra el borde, las de adentro redondeadas) y no sacando el elemento fuera del viewport. El marcador está siempre entero.
- **S2** ~~Al apuntarlo se mueve hacia el lado contrario y queda entero a la vista.~~ **DESCARTADA en L5**, no implementada. El pedido textual era: *"al hacer hover como que se mueve al lado contrario, tipo marcador de página que al hacer hover se mueve y así lo veo mejor"*. En su lugar, el hover cambia **la sombra** (`--kapi-shadow-primary-hover`), igual que `.kapi-btn--primary:hover`. El motivo está en L5 y en la cabecera de `KapiEdgeTab.css`.
- **S3** El marcador es usable **sin hover**: en un dispositivo táctil (`hover: none`) se ve completo. **Se cumple por construcción** al caer S2: no hay un reposo a medias que haya que revelar, así que el caso táctil dejó de necesitar una regla propia.
- **S4** El teclado llega igual: `:focus-visible` hace **lo mismo** que el hover, en la misma regla CSS, para que no sea un control exclusivo del mouse.
- **S5** **Reescrita en L5:** al no haber desplazamiento, no hay nada que el switch de movimiento tenga que apagar, así que el componente **no entra** en las listas de excepción de `kapi.css` y no las toca. Lo único que anima es la sombra (`transition: box-shadow`). El requisito pasa a ser el inverso: que ninguna regla de `:hover`/`:focus-visible` declare algo que desplace, y lo fija un test propio que lee el CSS desde disco (`KapiEdgeTab.test.tsx`), porque jsdom no aplica CSS.
- **S6** `side` es lógico (`start`/`end`) y sigue la dirección del texto: en RTL, `start` es la derecha.
- **S7** Sigue las convenciones del repo: prefijo `Kapi`, sólo exports nombrados, `ref` como prop, passthrough de `className`/`style`/`id` con `{...rest}` antes de las props propias, tokens `--kapi-*` sin valores sueltos, lógica pura en `edgeTabLogic.ts`, CSS co-locado, y su entrada en el barril, en `slotCatalog` y en `publicApi.test.ts`.

## Tasks

| ID | S# | Ruta | Estado | Evidencia |
|---|---|---|---|---|
| T1 | S6, S7 | inline | hecha | `edgeTabLogic.ts` + `edgeTabLogic.test.ts`. `resolveEdgeSide` se borró: el lado lo resuelve el CSS (ver L6) |
| T2 | S1, S3, S4, S7 | inline | hecha | `KapiEdgeTab.tsx`, `edgeTabSlots.ts`, `KapiEdgeTab.css` |
| T3 | S5 | inline | hecha | Ninguna regla de hover desplaza; verificado mutando el CSS (el test da rojo con un `transform` en `:hover`) |
| T4 | S7 | inline | hecha | barril, `slotCatalog.ts`, `publicApi.test.ts` (176 runtime / 717 tipos), `refInventory`, `slots`, `slotCoverage` |
| T5 | S1, S3, S4 | inline | hecha | `KapiEdgeTab.test.tsx`, 7 casos con axe |

## Log

**L1** (pedido original, verbatim): *"algo que me gustó en su momento era por ejemplo un flotante que estaba siempre pero que estaba en una posición y en base a esa posición pintada todo full, por ejemplo se pone en el borde de la pantalla y parece como que sale de la pantalla y al hacer hover como que se mueve al lado contrario por ejemplo tipo marcador de página que al hacer hover se mueve y así lo veo mejor al menú no? o cómo se haría?"*

**L2** Aclaración del usuario: *"¿por qué lo rompe si te hablo de un nuevo componente? no del flotante dragable sino otro"*. Es un componente nuevo, no una modificación de `KapiContextSlot` ni de `KapiFab`.

**L3** El riesgo que se señaló no venía del botón existente: el hover no existe en touch, y eso vale para cualquier componente nuevo. Por eso S3 es requisito, no mejora.

**L4** Medido en `kapi.css`: el bloque `@media (prefers-reduced-motion: reduce)` cubre `.kapi, .kapi *` y apaga también los `transform` de `:hover`/`:active`, no sólo las duraciones. De ahí S5.

**L5** (decisión, 2026-12-04) **S2 se descarta y S1/S5 se reescriben.** La idea del señalador que se asoma al apuntarlo no entra, y no por una limitación técnica: la librería lo prohíbe con un invariante propio, `styles/motionLifts.test.ts` («ningún :hover desplaza»). Ese invariante reemplazó a tres opt-out por componente —`KapiInputGroup`, el «más» del rail y el compositor del chat cancelaban cada uno el lift de 1px del botón— y la conclusión que quedó escrita fue que **tres parches para cancelar un default significan que el default estaba mal**. Sumar una excepción acá sería el cuarto parche.

El argumento de fondo es del propio test: el `:active` puede mover porque dura lo que dura el click, mientras que el hover movería el elemento debajo de un puntero que ya está quieto.

Entonces el marcador está siempre entero y el hover hace lo que la librería permite: sombra. De paso resuelve gratis lo que el escondite obligaba a resolver aparte (S3), porque un reposo a medias no se puede asomar donde el hover no existe.

**L6** (hallazgo durante T1) **El lado se resolvió en CSS, no en JS, y lo forzó un gate.** La primera versión tenía un `resolveEdgeSide` que traducía `start`/`end` a izquierda/derecha leyendo la dirección. `styles/rtlCss.test.ts` la rechazó: resolver el lado en JS obliga a propiedades físicas (`left`/`right`), que ese gate prohíbe fuera de las excepciones documentadas. El diseño se invirtió: `data-side` guarda el lado **lógico** y el CSS lo resuelve con `inset-inline-*` y radios lógicos (`border-start-end-radius`…), así en RTL se da vuelta solo. `resolveEdgeSide` se borró de la API pública. Un gate que rechaza una implementación correcta en apariencia suele estar señalando un diseño mejor, no un obstáculo.

**L7** (revisión RDD, 2026-12-05) **Dos lentes independientes marcaron este documento y un test.** El documento afirmaba S1/S2/S5 como pendientes cuando la implementación había decidido lo contrario — y este archivo es la especificación que lee el próximo que trabaje acá, así que lo habría mandado a «arreglar» la implementación. El test `"no se desplaza al apuntarlo"` era **vacuo**: `expect(tab().style.transform).toBe("")` lee el estilo inline, que el componente nunca escribe, así que pasaba en verde incluso con un `transform` declarado en la regla `:hover`. Reemplazado por uno que lee el CSS desde disco, verificado en rojo con una mutación.
