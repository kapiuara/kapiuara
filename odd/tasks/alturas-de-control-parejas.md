# Alturas de control parejas

Objetivo: que todo control de formulario y de filtro de la librería tenga el MISMO alto por tamaño
(xs/sm/md/lg/xl) y que ese alto no dependa de su contenido ni de si tiene un valor cargado. Rama:
`fix/alturas-de-control-parejas`, sobre `main`. Entrega: `single-pr`.
Runner: `pnpm check` y `pnpm --filter @kapiuara/ui test:visual`.

## El pedido

Nico, desde la sesión de Gestión v2 (consumiendo `@kapiuara/ui` 2.32.0), el 2026-12-17:

> «los inputs y filtros no tienen todos el mismo alto. Ejemplo concreto en gestiontest.ucu.edu.ar/v2,
> Reportes > Mesas de examen: KapiDateRangePicker con `icon` ("Fecha: 14/12/2026 – 14/12/2026") se ve
> más alto que el KapiSelect de al lado ("Estado: Todas (vigentes)"). También algunos inputs crecen
> cuando tienen un valor cargado.»

Pide tres cosas: (1) un alto único por tamaño, compartido por input, select, multiselect, date, date
range, search chip, combobox, textarea de una línea y los botones de filtro; (2) que quede
documentado como regla, con una prueba que lo controle; (3) una versión publicada.

## Causa raíz (verificada en el CSS, 2026-12-17)

`.kapi-filterchip` (`packages/ui/src/styles/kapi.css`) **no declara ni `height` ni `min-height`**.
Su alto sale de `padding: var(--kapi-space-4) var(--kapi-space-6)` + borde de 1,5px + **la caja de
línea de su contenido**. Es la única familia de controles de la librería que no deriva su alto de
`--kapi-ctl-h*`; `.kapi-input`, `.kapi-inputbox` y los botones sí lo hacen.

Los dos síntomas son el mismo defecto:

- **Rango de fechas más alto que el select**: los dos son `.kapi-filterchip`, pero el picker mete un
  `<input>` real y dos íconos y el select mete un `<span>`. Contenido distinto, alto distinto.
- **Crecen al cargarles un valor**: sin alto propio, un chip vacío mide menos que uno lleno.

## Por qué no lo cazó ningún gate

`src/styles/controlHeights.test.ts` exige que **un alto escrito en px** se derive de `--kapi-ctl-h*`
o entre a `rawHeights.ts` con su motivo. Mira `height`/`min-height` con valor en px. Un control que
**no declara alto ninguno** no tiene nada que mirar, así que pasa en verde.

Es el mismo modo de falla que el gate del placeholder de la 2.32.0: lo que no se declara no se
verifica, y jsdom no aplica CSS, así que ningún test DOM lo ve tampoco.

## Decisiones

D1. **El alto va en la base compartida (`.kapi-filterchip`), no en cada consumidor.** Los tres chips
(select, picker, search chip) ya comparten esa clase justamente para verse parejos; arreglarlo en
cada uno repetiría la regla tres veces y dejaría al cuarto que venga afuera.

D2. **`min-height` y no `height`.** Un `height` duro recortaría un chip cuyo contenido legítimamente
mida más (un valor que envuelve, un ícono grande). `min-height` fija el piso, que es lo que hace
falta para que la fila quede pareja, sin romper el caso raro.

D3. **El gate nuevo verifica la AUSENCIA, no el valor.** Un control de la lista que no declare alto
derivado de `--kapi-ctl-h*` pone el test en rojo nombrándolo. Es lo que `controlHeights.test.ts` no
puede hacer por construcción.

## Tasks

- [x] T1. Inventario: de dónde saca el alto cada familia de controles, y cuáles no lo derivan.
- [x] T2. CSS: `.kapi-filterchip` deriva su alto de `--kapi-ctl-h`.
- [x] T3. Gate que falle ante un control de la lista sin alto derivado, verificado mutando.
- [x] T4. Documentar la regla donde vive la escala de tamaños.
- [x] T5. Medir en navegador: altos antes y después, chip por chip. **Necesita máquina libre.**
- [x] T6. `pnpm check` y capturas visuales regeneradas. **Necesita máquina libre.**
- [x] T7. Versión y publicación.

## Lo que apareció que nadie había pedido

H1. **En el celular los chips de filtro no llegaban al objetivo táctil.** `touch.css` sube la escala
a `--kapi-tap` (44px, WCAG 2.5.5) **redefiniendo `--kapi-ctl-h*`**, así que un control que no deriva
de esos tokens no sube. Los chips se quedaban en ~38px. Como efecto lateral feliz, darles el alto
del token arregla esto solo: no hizo falta ninguna regla táctil nueva para el chip.

H2. **La demo tapaba H1 del gate de accesibilidad.** `demo/demoScreens.css` tenía su propio bloque
`@media (pointer: coarse)` que subía `.kapi-filterchip` y `.kapi-filterpill` a 44px **sólo en la
demo**. El gate `visual/wcag.spec.ts` corre contra la demo, así que medía 44 y pasaba en verde
mientras el consumidor recibía 38. El parche se borró: la librería ahora lo cubre de verdad.

H3. **Un comentario de `touch.css` afirmaba lo contrario de lo que hacía el archivo.** Decía que las
dos clases de filtro «están las dos en la lista y no es una duplicación». Ninguna de las dos estaba.
Probablemente por eso nadie lo revisó. Corregido, y `.kapi-filterpill` entró de verdad a la lista.

H4. **`KapiSelect` en modo chip ignora la prop `size`.** El TSX emite `kapi-filterchip kapisel--chip`
en vez de `kapisel--<size>`, así que un chip `sm` y uno `lg` miden lo mismo. No se tocó: es un
cambio de TSX, no de CSS, y el alcance de hoy quedó cerrado en CSS y gate.

H5. **`.kapi-searchtrigger` está fijo en `sm`**, sin variantes de tamaño. Tampoco se tocó, por lo
mismo.

H6. **El techo de bytes del CSS base subió de 94.400 a 94.550.** Es una decisión, no un trámite: la
regla del repo es que bajarlo se hace solo y subirlo se decide. Queda documentado en
`cssRules.test.ts` con su motivo y su medición. El saldo son 134 bytes del alto menos 57 de prosa
falsa borrada (H3).

## Estado

2026-12-17. T1 en curso. **T5, T6 y T7 bloqueados a propósito**, y por dos motivos distintos:

- Máquina: carga 7,32 con tres sesiones trabajando. Medir o fotografiar bajo esa carga da números
  que no valen (ver el aviso de `CLAUDE.md` sobre `--update` bajo carga).
- Decisión: el cambio toca **toda fila de filtros de toda la librería**. La sesión de Gestión le
  recomendó a Nico publicar la 2.33.0 **después** de la salida de la 2.0, el lunes, y quedó
  esperando su confirmación. Hasta entonces, no se publica.

## Cierre (2026-12-18)

T5 a T7 salieron en la 2.33.0: las medidas están en su entrada del CHANGELOG. Lo que había quedado
pendiente ahí (el chip que ignoraba `size`) se cerró en la 2.41.0.
