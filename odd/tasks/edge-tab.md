# KapiEdgeTab — marcador de borde

Objetivo: un marcador anclado al borde de la ventana que descansa medio escondido y se asoma entero al apuntarlo, como el señalador de un libro.
Rama: `feat/contrato-de-familia` · Estrategia de entrega: `single-pr` · Runner: `pnpm --filter @kapiuara/ui test`

## Specs

- **S1** El componente queda pegado al borde de la ventana y en reposo **sobresale hacia afuera**, de modo que se ve sólo una parte. Pedido textual: *"se pone en el borde de la pantalla y parece como que sale de la pantalla"*.
- **S2** Al apuntarlo con el mouse se mueve **hacia el lado contrario** (hacia adentro) y queda entero a la vista. Pedido textual: *"al hacer hover como que se mueve al lado contrario, tipo marcador de página que al hacer hover se mueve y así lo veo mejor"*.
- **S3** El reposo tiene que ser usable **sin hover**: en un dispositivo táctil (`hover: none`) el marcador se dibuja entero desde el principio, porque ahí el hover no existe y un control que sólo se revela al apuntar nunca se revela.
- **S4** El teclado llega igual: `:focus-visible` provoca lo mismo que el hover, para que no sea un control exclusivo del mouse.
- **S5** El movimiento respeta el gate de la librería: bajo `prefers-reduced-motion` o `data-motion="reduced"` el marcador aparece entero sin desplazamiento. El `transform` de hover entra en las dos listas de excepción de `kapi.css`, como exige `motionLifts.test.ts`.
- **S6** `side` es lógico (`start`/`end`) y sigue la dirección del texto: en RTL, `start` es la derecha.
- **S7** Sigue las convenciones del repo: prefijo `Kapi`, sólo exports nombrados, `ref` como prop, passthrough de `className`/`style`/`id` con `{...rest}` antes de las props propias, tokens `--kapi-*` sin valores sueltos, lógica pura en `edgeTabLogic.ts`, CSS co-locado, y su entrada en el barril, en `slotCatalog` y en `publicApi.test.ts`.

## Tasks

| ID | S# | Ruta | Estado | Evidencia |
|---|---|---|---|---|
| T1 | S6, S7 | inline | | `edgeTabLogic.ts` + su test |
| T2 | S1–S4, S7 | inline | | `KapiEdgeTab.tsx` + slots + CSS co-locado |
| T3 | S5 | inline | | listas de excepción de `kapi.css` + `motionLifts.test.ts` en verde |
| T4 | S7 | inline | | barril, `slotCatalog.ts`, `publicApi.test.ts` |
| T5 | S1–S4 | inline | | `KapiEdgeTab.test.tsx` con axe |

## Log

**L1** (pedido original, verbatim): *"algo que me gustó en su momento era por ejemplo un flotante que estaba siempre pero que estaba en una posición y en base a esa posición pintada todo full, por ejemplo se pone en el borde de la pantalla y parece como que sale de la pantalla y al hacer hover como que se mueve al lado contrario por ejemplo tipo marcador de página que al hacer hover se mueve y así lo veo mejor al menú no? o cómo se haría?"*

**L2** Aclaración del usuario: *"¿por qué lo rompe si te hablo de un nuevo componente? no del flotante dragable sino otro"*. Es un componente nuevo, no una modificación de `KapiContextSlot` ni de `KapiFab`.

**L3** El riesgo que se señaló no venía del botón existente: el hover no existe en touch, y eso vale para cualquier componente nuevo. Por eso S3 es requisito, no mejora.

**L4** Medido en `kapi.css`: el bloque `@media (prefers-reduced-motion: reduce)` cubre `.kapi, .kapi *` y apaga también los `transform` de `:hover`/`:active`, no sólo las duraciones. De ahí S5.
