# El header colapsable vuelve a animar sin recortar el scroll

## Objetivo

Que `KapiPageHeader` vuelva a animar su colapso, sin reintroducir el bug que hizo sacar la
animación en `5538959`.

## Problema (reportado y verificado en el código)

Reporte del usuario: «el header colapsable se quedó sin animación, hace un salto y queda muy raro».

Es cierto, y está hecho a propósito. `KapiPageHeader.css` declara, con su comentario:

> Sin transición de `padding` ni `font-size` a propósito: el cambio de TAMAÑO tiene que ser
> instantáneo para que el espaciador (que reserva lo que el header pierde) quede en el mismo frame.

La causa real: al colapsar, el header pierde alto y ese alto **sale del flujo del documento**. El
rango de scroll se achica y el navegador recorta la posición. La reserva
(`--kapi-pageheader-reserve`, un `margin-bottom` del propio header) lo compensa, pero sólo si se
aplica en el mismo frame. Si el header anima y la reserva no, durante la animación la suma no da y
el navegador recorta igual.

## Por qué

El salto instantáneo es la cura, no la enfermedad: se eligió la corrección sobre la suavidad porque
no había una tercera opción a mano. La hay.

## La solución (aritmética, no gusto)

Si el alto va A→B con una curva `e(t)` y la reserva va 0→(A−B) con la **misma** curva y duración:

```
total(t) = A + (B−A)·e(t) + (A−B)·e(t) = A
```

El largo del documento no cambia en **ningún** frame, así que no hay nada que recortar. Y la
igualdad sobrevive a una interrupción: si se corta a mitad, las dos distancias restantes son
iguales y opuestas.

Para que eso funcione el alto tiene que ser una longitud explícita animable (px), no el resultado
de `padding` + `font-size` + `display: none`. De ahí sale medir los dos altos naturales.

## Alcance autorizado

- `pageHeaderLogic.ts`: `pageHeaderBox(heights, isCollapsed)` pura, con el invariante
  `height + reserve === expanded`.
- `KapiPageHeader.css`: `height` y `margin-bottom` a la lista de transiciones con la misma curva y
  duración; `padding` y el `font-size` del título ya pueden animar; `--animating` con
  `overflow: hidden` sólo mientras anima.
- `KapiPageHeader.tsx`: medición de los dos altos, aplicación, y el ciclo de la animación.
- CHANGELOG y README.

Fuera de alcance: cambiar el contrato público del componente, y animar la aparición/desaparición
del subtítulo (sigue en `display: none`, que es lo correcto para el árbol de accesibilidad).

## Criterios de aceptación

1. Al colapsar y al expandir, el tamaño cambia **animado**, no de golpe.
2. El contenido **no salta**: la posición de scroll no se recorta en ningún momento de la
   animación. Medido en Chromium leyendo `scrollTop` antes, durante y después.
3. Interrumpir la animación (scrollear para arriba a mitad) no rompe la suma.
4. Con movimiento reducido el comportamiento queda **idéntico al de hoy**: salto instantáneo sin
   recorte.
5. `pnpm check` verde y la regresión visual con las baselines que corresponda.

## Checks aplicables

TDD **apagado** (el repo no tiene configuración de TDD). Runner: `CI=true pnpm check` desde la raíz;
`CI=true pnpm --filter @kapiuara/ui test:visual` para la regresión visual y el gate de a11y.

## Tareas

- [ ] T1 — `pageHeaderBox` pura + sus tests (invariante, medición fallida, no finitos).
- [ ] T2 — CSS: transiciones con la misma curva y duración, `--animating`, comentario nuevo.
- [ ] T3 — TSX: medir los dos altos, aplicar, ciclo de animación con `transitionend` + red de
      seguridad, primer layout sin transición, movimiento reducido.
- [ ] T4 — Tests de componente en jsdom (sin alto impuesto cuando no hay layout, `--animating` no
      queda pegada).
- [ ] T5 — CHANGELOG y README.
- [ ] T6 — Verificación en Chromium real de los criterios 1–4, `pnpm check` y `test:visual`.

## Ruta y delegación

T1–T5: **delegado** a un writer (3 archivos no triviales + tests + docs, dispara el writer trigger).
T6: del coordinador, en Chromium, porque jsdom no hace layout y la evidencia no se puede inventar.

## Evidencia

(pendiente)

## Estrategia de entrega

`ask-on-risk`. Forecast bajo las 400 líneas autoradas: un solo PR, encadenado sobre el #113.
