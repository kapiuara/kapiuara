# Fondo teñido con el color de cada sistema

Objetivo: los neutros (fondo, card, bordes, tinta; claro y oscuro) toman el tono del acento de cada
sistema, y cada sistema puede pisarlos. Rama: `feat/fondo-tenido` (kapiuara) + una rama por app UCU.
Entrega: commits por unidad, release `ui` minor, adopción en portal, wiki y digesto. Runner: vitest.

## Specs

- S1 — Fondo teñido por sistema: «dale hacelo así con el fondo teñido». Con `accent`, los neutros
  que nadie fijó salen del acento: misma luminosidad y saturación que los de kapiuara, con el tono
  del acento (OKLCH). Un acento con el tono de los neutros base da los neutros base.
- S2 — Modificable: «que se pueda mdoficar si el sistma que usa la libira lo qeuire cmaibar que lo
  peudah cer con esto de las variables y demas». La institución, el `brandTheme` (`bg`, `card`,
  `line`, `ink`) y los `tokens` le ganan al teñido, clave por clave.
- S3 — Sin `accent` (y sin institución) nada cambia: `composeBrandTheme` devuelve el `brandTheme`
  tal cual.
- S4 — Adopción: portal, wiki y digesto dejan de fijar los neutros (conservan tipografía, radios y
  su color) y muestran el fondo teñido con su acento.

## Tasks

- T1 (S1–S3) — `neutralTintLogic.ts` + capa en `composeBrandTheme`, tests, JSDoc de `accent`,
  CHANGELOG. Route: inline. Status: pending.
- T2 (S1–S3) — Regresión visual, release `ui`. Route: inline. Status: pending.
- T3 (S4) — Portal, wiki, digesto (tilt): quitar neutros del preset, subir `ui`. Route: inline.
  Status: pending.

## Log

- L1 (2026-12-09, usuario): «dale hacelo así con el fondo teñido peor ocmo te dije que se pueda
  mdoficar si el sistma que usa la libira lo qeuire cmaibar que lo peudah cer con esto de las
  variables y demas»
- L2: contexto previo del usuario: «la fmaila te dije mil veces els la idntidas de lso comepotens y
  demas» — la familia la dan los componentes, no el fondo.
- L3: mezclar en RGB no reproduce el oscuro ni la tinta (error de hasta 34 de 441); se rota el tono
  en OKLCH conservando L y C de cada neutro base.
