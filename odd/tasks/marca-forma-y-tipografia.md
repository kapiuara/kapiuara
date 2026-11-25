# Marca completa: forma, tipografía de titulares y huecos de la raíz

Objetivo: que una app pueda declarar TODA su identidad por `brandTheme`, no sólo los colores.
Rama: `feat/marca-forma-y-tipografia` · Entrega: `ask-on-risk` · Runner: `pnpm -r test` (vitest).

## Specs

Los cinco huecos salen de reproducir el Portal UCU con la librería (`ucu/DEMO-portal`). Cada uno
se midió con la pantalla real delante, no por lectura de código.

**S1 — `brandTheme` debe poder declarar los radios.**
La identidad del Portal son controles en píldora (`999px`) y tarjetas de `22px`. Hoy esa forma no
entra por `brandTheme`: la única API de radios es `setRadii`, que es la preferencia de LA PERSONA y
se persiste en `localStorage`. Usarla para la marca es escribir en el casillero de otro.
Aceptación: `brandTheme.radii` acepta un `KapiThemeRadii`, vale para los dos esquemas (la forma no
cambia con el esquema), y la preferencia de la persona (`setRadii`) le GANA a la marca.

**S2 — `brandTheme` debe poder declarar una tipografía de titulares.**
El Portal usa dos familias: `'Bricolage Grotesque'` en titulares y `'Public Sans'` en el cuerpo.
`brandTheme.font` es una sola ranura y hereda a todo.
Aceptación: `brandTheme.fontHeading` emite `--kapi-font-heading`, que por defecto vale
`var(--kapi-font)` —sin declararla nada cambia— y se aplica a los titulares `h1`–`h6` bajo `.kapi`.

**S3 — `KapiButton` debe poder llevar un ícono a la derecha.**
La tarjeta de producto del Portal dice `Ingresar →`. `icon` dibuja a la izquierda y no hay otra
ranura, así que la flecha hay que meterla dentro de `children`.
Aceptación: `endIcon` dibuja después del contenido. El nombre es `endIcon` porque es el que ya usa
`KapiInput` para lo mismo; `icon` se conserva tal cual (renombrarlo rompería a todos sin ganancia).

**S4 — `KapiRoot fullscreen` debe estirar a su hijo.**
`.kapi` es `display:flex` sin `flex-direction`, o sea fila. Una app que ocupa la ventana y arma su
propio layout pone un solo hijo, y ese hijo se mide por contenido: medido, 749px de 1360.
Aceptación: en una raíz `fullscreen`, el hijo único ocupa el ancho; una raíz embebida y `KapiShell`
—que SÍ usa la fila para dibujar el riel al lado del contenido— no cambian.

**S5 — Pisar tokens en un subárbol deja los derivados del esquema de afuera.**
Medido: una tarjeta oscura sobre un hero, dentro de un esquema claro. Pisando `--kapi-card`,
`--kapi-ink` y `--kapi-line` en la tarjeta, las etiquetas de los campos quedaron ILEGIBLES, porque
usan `--kapi-ink-2`, un token DERIVADO que se calcula una sola vez por raíz. El camino equivocado
compila, renderiza y se ve roto; nada avisa.
Aceptación: documentar que un subárbol con otro esquema se resuelve con una raíz anidada
(`<KapiRoot theme="dark" brandTheme={...}>`) y no pisando tokens, con el síntoma concreto.

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
|----|-------|------|--------|-----------|
| T1 | S3 | inline | pendiente | |
| T2 | S4 | inline | pendiente | |
| T3 | S1 | inline | pendiente | |
| T4 | S2 | inline | pendiente | |
| T5 | S5 | inline | pendiente | |
| T6 | S1–S5 | inline | pendiente | verificación contra el demo de la wiki y el del Portal |

## Log

**L1 — pedido original, verbatim.**
> arreglá lo del boton y el fullscreen en la libreria anazlai todo ocmepltas y arrelga trodo

> no. queir llo mixmo exacto pero usando kapi apra ver si lo sorpota

> lal ibria sentiocnes e aprada a eso? reivsa full y corregi todo en al liira todo full dale

**L2 — alcance de consumidores (2026-11-24), verbatim.**
> las apps no existe en todo caso cmabiaria la wiki igual que es el uno que medio estmaos aheicno en resio

Consecuencia: el único consumidor real es `ucu/wiki-ucu/demo-kapiuara`. El Portal, `DEMO-portal` y
`DEMO-ucugestion` no están en producción, así que la compatibilidad hacia atrás deja de ser una
restricción dura — pero igual se mantiene, porque los cinco cambios son aditivos y no hay motivo
para romper. La verificación de T6 corre contra la wiki.

**L3 — por qué los radios van arriba del `brandTheme` y no dentro de cada esquema.**
Los colores sí cambian con el esquema (el primario del Portal es marino en claro y ámbar en oscuro).
La FORMA no: una píldora es una píldora en los dos. Meter `radii` dentro de `light`/`dark` invitaría
a declararla dos veces y a que se desincronice.
