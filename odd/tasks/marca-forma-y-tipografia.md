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
Aceptación: una raíz `fullscreen` apila en COLUMNA y sus hijos ocupan el ancho, sin importar
cuántos sean; una raíz embebida y `KapiShell` —que SÍ usa la fila para dibujar el riel al lado del
contenido— no cambian.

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
| T1 | S3 | inline | hecha | RED 2/2 → GREEN 23/23 en `KapiButton.test.tsx` |
| T2 | S4 | inline | hecha | `kapi--app` + columna; gates en `styles/rootFullscreen.test.ts` y `KapiRoot.test.tsx` |
| T3 | S1 | inline | hecha | RED 2 → GREEN 32/32 en `useKapiTheme.test.ts` |
| T4 | S2 | inline | hecha | RED 1 → GREEN 35/35; gate de CSS en `styles/headingFont.test.ts` |
| T5 | S5 | inline | hecha | JSDoc de `brandTheme`, README y CHANGELOG |
| T6 | S1–S5 | inline | hecha | 5342 tests, 451 visuales; medido en navegador en `DEMO-portal` y en la wiki (0 px de diferencia) |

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

**L4 — tres gates del repo que el cambio despertó, y qué dijeron.**
1. `packages/tokens` exige que el README declare el número real de tokens: 164 → 165.
2. `cssRules.test.ts` tiene un techo de BYTES para el CSS base. La regla de `fullscreen` se movió a
   `components/layout/KapiRoot.css`, donde pertenece —al lado de la de `.kapi--embed`—, y el techo
   subió de 105.900 a 106.000 por la regla de titulares, que sí es base. Medido después: 105.927.
3. `visualFingerprint` exige rehacer las baselines cuando cambia el CSS. Se corre comparando
   primero, no actualizando a ciegas: ninguno de los dos cambios de CSS debería mover un píxel
   (`--kapi-font-heading` cae en `--kapi-font`), y si mueve alguno hay que mirarlo.

**L5 — `control` es un ANCLA, no un token suelto.**
El primer test de radios asumía que `radii.control = "999px"` emitía `--kapi-radius-ctl-sm: 999px`.
Salió `899.1px`: el escalón se DERIVA del ancla, que es `--kapi-radius-md`. No es un defecto, es
cómo funciona la escala; la aserción estaba mal.

**L6 — por qué `:only-child` se descartó antes de commitear.**
La primera versión estiraba al hijo único de una raíz a pantalla completa. `KapiToastContainer` y
`KapiDialogHost` se portalean DENTRO de la raíz, así que montar un toast lo volvía uno de varios y
el arreglo se apagaba solo. La columna no depende de cuántos hijos haya. Para distinguir la raíz de
`KapiRoot fullscreen` de la de `KapiShell` hizo falta la clase `kapi--app`: las dos emitían `kapi`
y no había forma de separarlas.

**L7 — tres capturas cambian a propósito.**
`light-fundamentos-props`, `light-fundamentos-props-p2` y `light-fundamentos-playground-p2`. La
vista "Referencia de props" del catálogo se GENERA desde el JSDoc del código, así que agregar
`endIcon` le suma una fila; el Playground arma sus controles desde esa misma doc. Es contenido
nuevo, no un cambio de estilo: ninguna otra de las 451 pruebas se movió.

**L8 — la revisión encontró una regresión real que yo no vi.**
`R3-heading-rule-overrides-host`: la regla de titulares estaba con `:is()`, o sea (0,1,1), y
empataba con un `.host h1` de la app que embebe la librería. Medido en Chromium con la hoja del
host ANTES que la de la librería —el orden normal de dos `<link>`—: un `<h1>` del host dentro de
una raíz embebida perdía su Georgia y salía en Roboto. Antes del cambio eso no pasaba, porque los
titulares sólo HEREDABAN y una regla del host siempre le gana a la herencia. Se pasó a
`:where(.kapi) :where(h1..h6)`, especificidad cero, y se volvió a medir en los dos órdenes.

**L9 — el `:where()` salió roto y el test no lo vio.**
La regla quedó escrita ANIDADA dentro del bloque `.kapi`, y el `&` implícito la compiló a
`.kapi :where(.kapi) :where(h1..)`: exige una raíz DENTRO de otra raíz. Medido en `DEMO-portal`:
los titulares salían en Public Sans en vez de Bricolage; sólo la tarjeta del login los recibía,
porque ésa sí es un `KapiRoot` anidado. El test leía el selector del fuente y pasaba igual. Se
movió la regla fuera del bloque y se agregó el gate que faltaba —falla si queda indentada—, con
RED observado indentándola a propósito.

Las dos correcciones de hoy (`:is()` → `:where()`, y el anidado) las encontró MEDIR en el
navegador, no leer el código: los 5341 tests pasaban en los dos casos.

**L10 — verificado contra los dos consumidores.**
`DEMO-portal` contra el build local: raíz 1360 de 1360 (antes 749), `kapi--app` en columna,
titulares en Bricolage y cuerpo en Public Sans, botón en píldora (899.1px, derivado de
`radii.control`), tarjeta en 22px (`radii.surface`) y el ícono de `endIcon` como último hijo.
La wiki (`ucu/wiki-ucu/demo-kapiuara`), construida contra la 0.22.0 y comparada píxel a píxel con
la 0.21.0: **0 píxeles de diferencia**; lo único que cambia es la clase `kapi--app` en el DOM.
El enlace temporal de la wiki quedó revertido.

**L11 — la revisión encontró que el arreglo de L8 estaba incompleto, y tenía razón.**
`R3-heading-rule-beats-inherited-host-font`, CRITICAL: una regla que apunta al titular le gana a un
valor HEREDADO aunque esté en `:where()`, porque especificidad cero sigue siendo una regla que
coincide, y cualquier regla que coincide le gana a la herencia. El arreglo de L8 sólo cubría al host
que apunta a `h1` directo.

Medido en Chromium, raíz embebida sin declarar titulares: un `<h2>` dentro de un
`.doc { font-family: Georgia }` salía en Roboto mientras el `<p>` hermano conservaba la Georgia; un
`<h3>` dentro de un envoltorio monoespaciado, lo mismo. O sea que la aceptación escrita en S3 y en
el CHANGELOG —«sin declararla nada cambia»— era FALSA para cualquier app que le ponga la fuente a un
contenedor y confíe en la herencia, que es lo normal.

Arreglo: la regla existe sólo si la marca declaró familia de titulares, que es lo que marca
`data-heading-font` en la raíz. El atributo se deriva de `rootStyle`, el MISMO objeto que emite el
token, así que no hay dos lógicas que se desincronicen (si la persona eligió su fuente,
`themeRootStyle` ya le saca las dos ranuras a la marca y el atributo tampoco aparece). Va en
`attrs` del wiring compartido, así que `KapiRoot` y `KapiShell` lo reciben de un solo punto.

Medido después, las tres situaciones:
| situación | `<h2>` en envoltorio Georgia | hermano `<p>` |
|---|---|---|
| sin declarar titulares | Georgia (heredada) | Georgia |
| host con regla sobre `h1` | Georgia | — |
| marca declarando titulares | Bricolage | Georgia |

La otra mitad del hallazgo —que el token pudiera resolverse en un ancestro— NO se sostiene: el
bloque está declarado dentro de `.kapi` (`tokens.css:18`), el mismo elemento que recibe el
`--kapi-font` inline, y medido da `tokenHeading: 'Bricolage Grotesque'` con la marca del Portal.
