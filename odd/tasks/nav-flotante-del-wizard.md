# Nav del wizard: variante de card flotante

**Objetivo:** que `KapiWizard sticky` se pueda usar fuera de una card sin que los botones queden
contra el filo de una franja blanca, **sin romper** el uso dentro de una card.

## El problema, verificado en el código

- `.kapi-wz__nav` base (`src/styles/kapi.css:2458`): `display:flex`, `border-top`, `padding-top`.
  **Nada horizontal.**
- `.kapi-wz--sticky .kapi-wz__nav` (`src/components/navigation/KapiWizard.css:66`): suma
  `position:sticky`, `background: var(--kapi-card)` y `padding-bottom`. **Tampoco horizontal.**

Dentro de una card no se nota: el fondo del nav coincide con el de la card y la card ya da el
margen. Fuera de una card la franja blanca se ve entera y los botones quedan contra el borde.
Reportado desde un portal real, en una inscripción de aspirante.

## La decisión, y por qué no es «agregar padding»

Hoy los botones del nav están **alineados con los campos de arriba**, justamente porque ninguno
de los dos tiene padding horizontal. Agregarle padding al nav los corre hacia adentro y rompe esa
alineación para todos los que lo usan dentro de una card, que es el uso normal.

Se evaluaron dos salidas reales:

1. Que la franja **sangre hacia afuera** (margen negativo + padding igual): el fondo llega a los
   bordes del contenedor y los botones siguen alineados.
2. Una **card flotante**: radio, sombra, sin `border-top`, despegada del borde.

**Elegida la 2, como variante opt-in**, no como cambio del sticky actual (decisión del consumidor
con el dueño, 2026-12-18): así los que usan el wizard dentro de una card siguen alineados, y va
con la dirección pedida para las pantallas completas — card flotante sobre el fondo del sistema,
no franjas blancas.

## Alcance

- Una prop nueva en `KapiWizard` que elige la forma del nav sticky, con el default igual a hoy.
- Su CSS, derivado de tokens que ya existen (radio, sombra, superficie).
- Su cobertura: test de la clase, y el demo mostrando las dos formas.
- CHANGELOG y la línea de `src/publicApi.test.ts` en el **mismo commit**.

**Fuera de alcance:** tocar el nav no sticky, tocar la alineación del sticky actual, y la opción 1
(sangrar hacia afuera), que queda descartada para este cambio.

## Tareas

- [x] T1 — La variante: prop, tipo exportado, CSS, JSDoc, y el default que no cambia nada.
- [x] T2 — Cobertura: test de la variante, demo con las dos formas, CHANGELOG y `publicApi`.
- [x] T3 — Verificación: `pnpm check`, capturas, y medición en Chromium de que dentro de una card
      la alineación del default **no se movió**.

## Checks

`pnpm check` en verde, `sh visual/run.sh` sin capturas movidas que no se expliquen, y la medición
de T3. TDD no está configurado en el repo: van los checks funcionales de siempre, no tests
primero.

## Evidencia

- T1: `navVariant?: KapiWizardNavVariant` (`"bar"` default | `"floating"`), clase `kapi-wz--nav-floating` solo con `sticky`. CSS: `bottom: space-6`, `padding: space-5 space-7`, `border-top: 0`, `radius-xl`, `shadow-sm` (receta de `KapiBulkBar`). Ruta: delegado no, inline.
- T2: tests en `KapiWizard.sticky.test.tsx`, demo en `NavigationDemo` (dos tarjetas), CHANGELOG 2.37.0 (2.36.0 y 2.36.1 ya existian), `publicApi.test.ts` (linea + conteo 807->808).
- T3: `pnpm check`: unico fallo restante `visualFingerprint` (esperado). Medicion en Chromium sobre inscripcion con `sticky` dentro de `KapiCard`: primer boton y primer campo en x=396 antes y despues; padding `14px 0px`, border-top 1px, sin cambios. `sh visual/run.sh --update`: 520 en verde, 0 flakes, y se movio solo `estructura/navegacion` (p2 modificada, p3 nueva), que es la ruta donde entra la tarjeta del demo. Revisado a ojo en Chromium a 1100x900 en los dos temas: radio 14px, sin border-top, sombra de la tinta en claro y negra en oscuro, despegada 12px del borde.
