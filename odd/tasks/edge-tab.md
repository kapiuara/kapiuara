# KapiEdgeTab — marcador de borde

Objetivo: un marcador anclado al borde de la ventana, siempre entero, con las esquinas de afuera cuadradas contra el borde para que parezca salir de la pantalla. El «se asoma al apuntarlo» del pedido original se descartó por el invariante de movimiento de la librería: ver **L5**.
Rama: `feat/contrato-de-familia` · Estrategia de entrega: `single-pr` · Runner: `pnpm --filter @kapiuara/ui test`

## Specs

- **S1** El componente queda pegado al borde de la ventana y **parece salir de la pantalla**. Pedido textual: _"se pone en el borde de la pantalla y parece como que sale de la pantalla"_. **Reescrita en L5:** el efecto se logra con la forma (las esquinas de afuera cuadradas contra el borde, las de adentro redondeadas) y no sacando el elemento fuera del viewport. El marcador está siempre entero.
- **S2** ~~Al apuntarlo se mueve hacia el lado contrario y queda entero a la vista.~~ **DESCARTADA en L5**, no implementada. El pedido textual era: _"al hacer hover como que se mueve al lado contrario, tipo marcador de página que al hacer hover se mueve y así lo veo mejor"_. En su lugar, el hover cambia **la sombra** (`--kapi-shadow-primary-hover`), igual que `.kapi-btn--primary:hover`. El motivo está en L5 y en la cabecera de `KapiEdgeTab.css`.
- **S3** El marcador es usable **sin hover**: en un dispositivo táctil (`hover: none`) se ve completo. **Se cumple por construcción** al caer S2: no hay un reposo a medias que haya que revelar, así que el caso táctil dejó de necesitar una regla propia.
- **S4** El teclado llega igual: `:focus-visible` hace **lo mismo** que el hover, en la misma regla CSS, para que no sea un control exclusivo del mouse.
- **S5** **Reescrita en L5:** al no haber desplazamiento, no hay nada que el switch de movimiento tenga que apagar, así que el componente **no entra** en las listas de excepción de `kapi.css` y no las toca. Lo único que anima es la sombra (`transition: box-shadow`). El requisito pasa a ser el inverso: que ninguna regla de `:hover`/`:focus-visible` declare algo que desplace, y lo fija un test propio que lee el CSS desde disco (`KapiEdgeTab.test.tsx`), porque jsdom no aplica CSS.
- **S6** `side` es lógico (`start`/`end`) y sigue la dirección del texto: en RTL, `start` es la derecha.
- **S7** Sigue las convenciones del repo: prefijo `Kapi`, sólo exports nombrados, `ref` como prop, passthrough de `className`/`style`/`id` con `{...rest}` antes de las props propias, tokens `--kapi-*` sin valores sueltos, lógica pura en `edgeTabLogic.ts`, CSS co-locado, y su entrada en el barril, en `slotCatalog` y en `publicApi.test.ts`.

## Tasks

| ID  | S#             | Ruta   | Estado | Evidencia                                                                                                        |
| --- | -------------- | ------ | ------ | ---------------------------------------------------------------------------------------------------------------- |
| T1  | S6, S7         | inline | hecha  | `edgeTabLogic.ts` + `edgeTabLogic.test.ts`. `resolveEdgeSide` se borró: el lado lo resuelve el CSS (ver L6)      |
| T2  | S1, S3, S4, S7 | inline | hecha  | `KapiEdgeTab.tsx`, `edgeTabSlots.ts`, `KapiEdgeTab.css`                                                          |
| T3  | S5             | inline | hecha  | Ninguna regla de hover desplaza; verificado mutando el CSS (el test da rojo con un `transform` en `:hover`)      |
| T4  | S7             | inline | hecha  | barril, `slotCatalog.ts`, `publicApi.test.ts` (176 runtime / 717 tipos), `refInventory`, `slots`, `slotCoverage` |
| T5  | S1, S3, S4     | inline | hecha  | `KapiEdgeTab.test.tsx`, 7 casos con axe                                                                          |

## Log

**L1** (pedido original, verbatim): _"algo que me gustó en su momento era por ejemplo un flotante que estaba siempre pero que estaba en una posición y en base a esa posición pintada todo full, por ejemplo se pone en el borde de la pantalla y parece como que sale de la pantalla y al hacer hover como que se mueve al lado contrario por ejemplo tipo marcador de página que al hacer hover se mueve y así lo veo mejor al menú no? o cómo se haría?"_

**L2** Aclaración del usuario: _"¿por qué lo rompe si te hablo de un nuevo componente? no del flotante dragable sino otro"_. Es un componente nuevo, no una modificación de `KapiContextSlot` ni de `KapiFab`.

**L3** El riesgo que se señaló no venía del botón existente: el hover no existe en touch, y eso vale para cualquier componente nuevo. Por eso S3 es requisito, no mejora.

**L4** Medido en `kapi.css`: el bloque `@media (prefers-reduced-motion: reduce)` cubre `.kapi, .kapi *` y apaga también los `transform` de `:hover`/`:active`, no sólo las duraciones. De ahí S5.

**L5** (decisión, 2026-12-04) **S2 se descarta y S1/S5 se reescriben.** La idea del señalador que se asoma al apuntarlo no entra, y no por una limitación técnica: la librería lo prohíbe con un invariante propio, `styles/motionLifts.test.ts` («ningún :hover desplaza»). Ese invariante reemplazó a tres opt-out por componente —`KapiInputGroup`, el «más» del rail y el compositor del chat cancelaban cada uno el lift de 1px del botón— y la conclusión que quedó escrita fue que **tres parches para cancelar un default significan que el default estaba mal**. Sumar una excepción acá sería el cuarto parche.

El argumento de fondo es del propio test: el `:active` puede mover porque dura lo que dura el click, mientras que el hover movería el elemento debajo de un puntero que ya está quieto.

Entonces el marcador está siempre entero y el hover hace lo que la librería permite: sombra. De paso resuelve gratis lo que el escondite obligaba a resolver aparte (S3), porque un reposo a medias no se puede asomar donde el hover no existe.

**L6** (hallazgo durante T1) **El lado se resolvió en CSS, no en JS, y lo forzó un gate.** La primera versión tenía un `resolveEdgeSide` que traducía `start`/`end` a izquierda/derecha leyendo la dirección. `styles/rtlCss.test.ts` la rechazó: resolver el lado en JS obliga a propiedades físicas (`left`/`right`), que ese gate prohíbe fuera de las excepciones documentadas. El diseño se invirtió: `data-side` guarda el lado **lógico** y el CSS lo resuelve con `inset-inline-*` y radios lógicos (`border-start-end-radius`…), así en RTL se da vuelta solo. `resolveEdgeSide` se borró de la API pública. Un gate que rechaza una implementación correcta en apariencia suele estar señalando un diseño mejor, no un obstáculo.

**L7** (revisión RDD, 2026-12-05) **Dos lentes independientes marcaron este documento y un test.** El documento afirmaba S1/S2/S5 como pendientes cuando la implementación había decidido lo contrario — y este archivo es la especificación que lee el próximo que trabaje acá, así que lo habría mandado a «arreglar» la implementación. El test `"no se desplaza al apuntarlo"` era **vacuo**: `expect(tab().style.transform).toBe("")` lee el estilo inline, que el componente nunca escribe, así que pasaba en verde incluso con un `transform` declarado en la regla `:hover`. Reemplazado por uno que lee el CSS desde disco, verificado en rojo con una mutación.

**L8** (2026-12-05, pedido del dueño: _"los docs nuevos que se trajo que son como mejoras ux ui ... fijate y hacelo bien no quiero que se me joda o quede raro todo"_) **Auditoría contra `docs/ux-guidelines`**, que entró al repo en la 0.48 — después de escribirse este componente, así que nunca se había mirado. Cuatro pautas incumplidas, y dos de ellas ya las había señalado la revisión RDD por su cuenta, lo que las confirma:

| Pauta    | Severidad       | Qué pasaba                                                                                     |
| -------- | --------------- | ---------------------------------------------------------------------------------------------- |
| 11       | High            | `:hover` sin guarda de puntero: en táctil el tap deja la sombra pegada                         |
| 116, 113 | High / Critical | el `text-overflow` del label era código muerto (sin techo de ancho, un flex item no se encoge) |
| 17       | Medium          | se pegaba al borde del viewport, no del área segura                                            |
| 102      | Medium          | nada probaba que el anillo de foco del respaldo siguiera llegando                              |

Las cuatro cerradas, con el test de cada una. Queda abierto el hueco de las pautas 2 y 17 —el marcador tapa contenido y no reserva su espacio— porque pide decidir un mecanismo: el `reopen` de `KapiContextSlot` publica `--kapi-reopen-space` y el Shell lo consume, y acá no se puede copiar porque el marcador se usa suelto y una custom property no hereda hacia arriba.

**L9** (hallazgo de la misma auditoría) **El componente se solapa con el botón de reabrir de `KapiContextSlot`, y eso corrige el pendiente que decía «falta la variante anclada al rail».** La captura que mostraba a `side="start"` encima del rail se había leído como un hueco; es duplicación. El `reopen` ya ocupa ese lugar y además reserva su espacio, cuenta el área segura y la barra inferior, y cambia de forma entre los dos anchos. La variante anclada al rail no se hace. Lo que le queda propio a `KapiEdgeTab` es el marcador genérico **con etiqueta de texto** para una acción cualquiera, que hoy no tiene consumidor.

**L10** (misma tanda) Tres defectos puntuales más, todos de la revisión: el demo **perdía el foco** al abrir el panel (desmontaba el marcador en el click; ahora usa `inert`, como el `reopen`); el `?? "50%"` de `edgeTabVars` era una rama **inalcanzable** dado el tipo, y pasó a `|| EDGE_TAB_DEFAULT_OFFSET`, una sola fuente para el default y alcanzable desde JS sin tipos; y el test del movimiento ganó `left`/`right` en su regex y fija ahora los DOS selectores esperados, porque el `:hover` se mudó dentro de un `@media` y una sola regla alcanzaba para pasar.

**L11** (2026-12-05, corrida visual) **El texto del marcador era ILEGIBLE, y ningún test de `pnpm check` lo veía.** `visual/a11y.spec.ts` falló en los dos temas: `color-contrast` midió **1.28:1** donde AA pide 4.5:1, con `#5b42bf` sobre `#6c4fdf` —violeta sobre violeta—. El CSS pintaba `color: var(--kapi-primary-ink)` sobre `background: var(--kapi-primary)`, y ese par está cruzado: `--kapi-primary-fg` (`#fff`) es la tinta del primario **sólido**, que es lo que usa `.kapi-btn--primary`, mientras que `--kapi-primary-ink` es el primario oscurecido al 89% y va sobre `--kapi-primary-bg`, el tinte al 12%. El propio `tokens.css` lo dice en dos comentarios; el nombre «ink» induce al error.

Tres cosas que deja el episodio. **Sólo lo podía cazar Chromium**: `src/test/axe.ts` desactiva `color-contrast` porque jsdom no resuelve colores computados, así que la suite entera, el typecheck, el lint y las dos revisiones RDD pasaron sobre un texto invisible. **`visual/run.sh` falla cerrado y eso lo salvó**: con el gate en rojo no escribió ninguna baseline, en vez de fijar la pantalla defectuosa como correcta. Y **se buscó el mismo cruce en toda la librería: cero casos**, así que no se agregó un gate nuevo —el de a11y ya cubre la clase— y queda la regla anotada en `docs/ux-guidelines/README.md`.

**L12** (misma corrida) **La captura confirmó el punto ciego anotado en los pendientes y mostró un defecto de presentación del demo.** El marcador `side="start"` **no aparece en su propia captura**: es `position: fixed` contra la ventana y `catalog.spec.ts` fotografía `main.kapi-content`, el mismo recorte que ya deja afuera al panel y al rail. Y la tercera sección se veía como un recuadro vacío de más de 200px, porque `KapiContextSlot` está pensado para ser **hermano de `main` dentro de un `KapiShell`** y el demo lo metía suelto en una tarjeta. Se encuadró en un marco rotulado (`EdgeTabDemo.css`) y el panel arranca abierto, así la sección muestra el componente en vez de un hueco; cerrarlo hace aparecer el marcador, que es justo lo que la sección explica.
