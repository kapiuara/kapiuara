# El objetivo táctil está parcheado en el demo, no resuelto en la librería

**Estado:** investigación abierta, sin implementar. Encontrado el 2026-12-18 a partir de un
reporte sobre `KapiWizard`, mientras se leía su CSS.

## Lo que está probado

`demo/demoScreens.css` tiene un bloque `@media (pointer: coarse)` que le pone
`min-height: var(--kapi-tap)` a **23 clases de la librería**. Es CSS del demo: el consumidor
del paquete no lo recibe.

De esas 23, `src/styles/touch.css` nombra **una** (`.kapi-tab`).

Medido en Chromium a 390×844 **con `hasTouch`** (que es lo que activa `pointer: coarse`, el mismo
contexto que usa `visual/mobile.spec.ts`), sobre el demo compilado **con el bloque quitado**:

| clase | alto de caja sin el parche |
| --- | --- |
| `.kapi-check` | 19px |
| `.kapi-seg__btn` | 29px |
| `.kapi-ctxsearch` | 32px |
| `.kapi-ctxitem` | 34px |
| `.kapi-rail__item` | 44px ✅ |
| `.kapi-tab` | 44px ✅ |

Las otras **16 no tienen instancia visible** en las rutas que se recorrieron: viven detrás de una
interacción (abrir un menú, abrir un select, abrir la paleta). No están medidas.

## Lo que NO está probado, y es lo que decide si esto es un defecto

**Si esas cuatro clases tienen área táctil invisible.** La librería usa ese patrón a propósito
—un elemento conserva su tamaño visual y agranda el área con un pseudo-elemento—, y el
CLAUDE.md lo documenta como el motivo por el que un control así **no** deriva su alto de
`--kapi-ctl-h*`. Un `.kapi-check` de 19px con 44px de área invisible está **bien**.

Se intentó medir el área real barriendo con `elementFromPoint` desde el centro del control, y
**la sonda falló**: devolvió 1px para los dos casos que alcanzó, o sea que el punto a ±1px ya
caía en un nodo que la comparación no reconocía como propio. Eso es un defecto del script, no
una medición. **No se puede concluir nada de esos 1px.**

## Por qué importa igual, aunque las cuatro resulten estar bien

El parche del demo hace que **el gate de accesibilidad mida algo que el consumidor no recibe**.
Es exactamente el defecto que se corrigió en la 2.33.0 con `.kapi-filterchip`: el demo lo subía
a 44px, la captura de celular fotografiaba el parche, el gate daba verde y el consumidor recibía
32px. Acá el mismo patrón está aplicado a 23 clases a la vez.

O sea que el riesgo no es «estas cuatro están mal». El riesgo es que **no hay forma de saber
cuáles están bien**, porque la única herramienta que mira la librería en un teléfono está
midiendo el demo parcheado.

## Cómo seguir

1. **Arreglar la sonda primero.** Sin una medición confiable del área táctil real, todo lo demás
   es opinión. Comparar contra un control que ya se sabe correcto (`.kapi-rail__item`, 44px) para
   validar que la sonda mide lo que dice medir, antes de usarla sobre los dudosos.
2. Medir las 16 que faltan, abriendo cada overlay.
3. Para cada clase que de verdad quede corta: resolverlo en la librería —derivando de
   `--kapi-ctl-h*`/`--kapi-tap`, o con área invisible si el tamaño visual tiene que quedarse—
   y recién entonces sacarla del bloque del demo.
4. Sacar el bloque del demo **sólo** a medida que cada clase se arregla. Sacarlo entero antes
   deja el demo peor sin arreglar nada.
5. Cuando esté, el gate que falta es el espejo de `controlHeightSource.test.ts` pero para el
   objetivo táctil: que ninguna clase de la librería saque su alto táctil de CSS del demo.

## Fuera de alcance

No se tocó nada. La rama de la medición se borró y `demo/demoScreens.css` quedó como estaba:
quitar el parche sin el arreglo de la librería empeora el demo y mueve capturas sin motivo.
