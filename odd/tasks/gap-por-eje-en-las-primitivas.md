# Gap por eje en las primitivas de layout

## Objetivo

Que un consumidor pueda pedir separaciones distintas por eje (filas apretadas,
columnas con aire) con una prop, en vez de pisar el gap con CSS propio.

## El porqué, y por qué NO es como los otros pedidos de hoy

Los demás pedidos del día eran **huecos**: la librería no tenía cómo expresar algo.
Este es un **límite deliberado** — hay un solo gap por densidad justamente para que
todas las pantallas respiren igual. El dueño no pidió sacarlo: pidió una salida
explícita para el caso donde los dos ejes no significan lo mismo.

El caso real: los datos de un acta. Entre filas es el mismo dato continuando, entre
columnas son datos distintos; por eso quieren 6px de fila y 16px de columna. Hoy eso
se escribe en el CSS de la app.

Entonces el default NO cambia: el gap por densidad se queda, y las props nuevas sólo
existen para quien tenga el motivo.

## Autorizado

`packages/ui/src/components/layout/` (primitivas y su CSS), el gate de gaps, sus
tests, el CHANGELOG, el README y el demo.

## Tareas

- [x] T1 — `rowGap` y `columnGap` en `KapiGrid` y `KapiCluster` (Stack, Center, Split y Masonry quedan afuera: ver CHANGELOG 2.41.0). Ruta: inline directo.
- [x] T2 — nombres en `LENGTH_PROPS`; verificado en rojo con `rowGap="4"` en `AuthLayoutDemo.tsx:186` (revertido).
- [x] T3 — demo (2.3 en LayoutPrimitivesDemo), README, CHANGELOG, versión 2.41.0.
- [x] T4 — verificado en Chrome el 2026-12-29 (demo 2.3): `row-gap` 6px y `column-gap` 16px; las demás grillas, sin cambios.

## Criterios

- `pnpm check` verde.
- El default no se mueve: sin las props nuevas, el gap sigue siendo el de hoy.
- `rowGap="4"` (sin unidad) tiene que poner el gate en ROJO, igual que `gap="4"`.
