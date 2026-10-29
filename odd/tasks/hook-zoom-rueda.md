# `useWheelZoom`: zoom con Ctrl + rueda, como hook del design system

## Objetivo

Que el visor del Digesto haga zoom con Ctrl + rueda, y que esa capacidad quede en
`@kapiuara/ui` en vez de en el demo, porque no es específica del Digesto: la quiere cualquier
visor, lienzo, mapa o previsualización.

## Problema (medido, no supuesto)

La pregunta del usuario fue «¿esto sería un hook?». Sí, y no por gusto de abstraer: **un `onWheel`
de React no puede hacerlo**.

React registra `wheel` como listener **pasivo** en el contenedor raíz. Su propio código lo dice:

```js
("touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName) ||
  (listenerWrapper = !0);
```

En un listener pasivo `preventDefault()` se ignora **sin avisar**. Y con Ctrl apretado, lo que el
navegador hace por defecto con la rueda es zoomear la **página entera**. Así que un `onWheel` de
React deja el control zoomeado *y* la página zoomeada encima.

Medido en Chromium con un gesto de rueda real y Ctrl:

| listener | `defaultPrevented` |
|---|---|
| pasivo (el de React) | `false` |
| no pasivo (`addEventListener` a mano) | `true` |

La única forma de recuperar el gesto es atar el listener a mano con `{ passive: false }`, y eso
pide un `useEffect` con un `ref`: exactamente la forma de un hook.

## Por qué

Es la segunda razón por la que el hook existe: el gesto y los botones `+` / `−` del visor tienen
que moverse por los **mismos** pasos. Si cada uno hace su cuenta, se desincronizan y el usuario ve
`113%`. La lógica pura vive en un solo lugar y los dos la llaman.

## Alcance autorizado

- `@kapiuara/ui`: `wheelZoomLogic.ts` (puro), `useWheelZoom.ts`, sus tests, el barril de hooks, el
  gate de superficie pública, README y CHANGELOG.
- El demo: el visor del Digesto usa el hook, y la pista del gesto pasa a `KapiTooltip`.
- `CLAUDE.md`: la cuenta de tipos públicos, que el tipo nuevo mueve.

Fuera de alcance: zoom con pellizco de pantalla táctil (`touch`), zoom anclado al puntero (hoy
centra), y el arrastre para desplazar la hoja.

## Decisiones (el porqué)

- **Un paso por evento, por el SIGNO de `deltaY`, no por su magnitud.** Acumular delta hasta un
  umbral vuelve impredecible cuánto zoom hace un gesto, y los pasos tienen que ser los mismos que
  los de los botones.
- **La grilla está anclada en `min`.** Con `min: 50` y `step: 25`, desde `110` acercar da `125` y
  alejar da `100`: el nivel siempre cae en la misma escala que los botones, nunca en `135`.
- **`EPSILON` de `1e-9`.** `0.1 * 3` no es `0.3` en coma flotante; sin tolerancia un valor que ya
  está sobre la grilla se toma por intermedio y el paso se come a medias.
- **Entrada inválida devuelve `value` tal cual** (`step` no positivo, rango dado vuelta, `NaN`): no
  hay grilla sobre la cual moverse, así que no se inventa un valor.
- **`requireModifier` por defecto en `true`.** Sin Ctrl la rueda tiene que scrollear como siempre;
  robarle el scroll a la página es de las cosas más molestas que puede hacer un componente.

## Criterios de aceptación

1. Con Ctrl, la rueda cambia el nivel por los pasos de los botones; sin Ctrl no cambia nada.
2. El zoom se acota en `min` y `max` y no se pasa.
3. **La página no se zoomea** con el gesto: `devicePixelRatio` no se mueve.
4. El tamaño real de la hoja acompaña al número.
5. `pnpm check` verde y ninguna baseline movida (el gesto no cambia el estado en reposo).

## Tareas

- [x] T1 — Lógica pura `nextWheelZoom` + tests.
- [x] T2 — Hook `useWheelZoom` con listener no pasivo + tests.
- [x] T3 — Barril de hooks, gate de superficie pública, README y CHANGELOG.
- [x] T4 — El visor del Digesto usa el hook.
- [x] T5 — La pista del gesto en `KapiTooltip`, no en un `title` nativo.
- [x] T6 — Verificación en Chromium real y gate completo.

## Ruta y delegación

T1–T4: **delegado** a un writer (writer trigger: 2+ archivos no triviales). T5, T6 y la
justificación del listener pasivo: del coordinador.

## Evidencia

- T1–T4: `64a2574` (hook) y `81fc8b1` (visor). **16 tests nuevos**.
- T2 — la justificación se verificó **dos veces**: leyendo la fuente de React (registra `wheel`
  pasivo) y midiendo el gesto real en Chromium (tabla de arriba).
- T6 — medido en Chromium sobre el demo, con un gesto de rueda de verdad:

  | qué | resultado |
  |---|---|
  | rueda sin Ctrl | el nivel no cambia |
  | Ctrl + rueda hacia arriba | `100 → 125 → 175` (pasos de los botones) |
  | tope inferior / superior | se queda en `50` / `300`, no se pasa |
  | ancho real de la hoja | `459 → 1377`, **×3 exacto** al pasar de 100% a 300% |
  | `devicePixelRatio` | **se queda en 1**: el navegador nunca zoomeó la página |

- T5 — el tooltip va `prefer="bottom"` porque a la derecha tapaba el botón de acercar. Medido: el
  `%` sigue en `top: 59.5` y alto `17`, igual que el texto de página, así que el envoltorio
  `.kapi-tip` (que es `flex`) no corrió la barra.
- T6 — `CI=true pnpm --filter @kapiuara/ui check` verde en esta rama: **247 archivos / 2692 tests**
  (la rama de abajo trae 245/2676).
- T6 — `test:visual`: **230 verdes, ninguna baseline movida**. Era lo esperado: el gesto no cambia
  el estado en reposo y el tooltip sólo existe en hover.

## Estrategia de entrega

`ask-on-risk`, cadena `stacked-to-main`, encima de `feat/pantallas-digesto`. **278 líneas
autoradas**, bajo el presupuesto de ~400, así que va en un PR propio y entero. Sale separado del PR
de las pantallas a propósito: es la **única superficie pública** del lote y se publica en npm,
mientras que lo de abajo es demo. Un revisor de 3571 líneas de demo no mira con cuidado una API
nueva.
