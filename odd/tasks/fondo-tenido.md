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
  CHANGELOG. Route: inline. Status: done (c30ac0d0, 23f09fb5).
- T2 (S1–S3) — Regresión visual (498 verdes, sin capturas movidas), release `ui@2.5.0`
  (9238001b). Route: inline. Status: done.
- T2b (S2, S4) — Neutros opcionales en `KapiInstitutionPreset`, release `ui@2.6.0`. Route: inline.
  Status: done.
- T3 (S4) — Portal !109 (#21251), wiki !43 (#21249), digesto !30 (#21253), tilt !33 (#21250).
  Route: inline. Status: done.

## Log

- L1 (2026-12-09, usuario): «dale hacelo así con el fondo teñido peor ocmo te dije que se pueda
  mdoficar si el sistma que usa la libira lo qeuire cmaibar que lo peudah cer con esto de las
  variables y demas»
- L2: contexto previo del usuario: «la fmaila te dije mil veces els la idntidas de lso comepotens y
  demas» — la familia la dan los componentes, no el fondo.
- L3: mezclar en RGB no reproduce el oscuro ni la tinta (error de hasta 34 de 441); se rota el tono
  en OKLCH conservando L y C de cada neutro base.
- L4: `KapiInstitutionColors` exigía los cuatro neutros, así que un preset no podía fijar sólo
  tipografía y radios; se hicieron opcionales (2.6.0, no rompe).
- L5: verificación en navegador, claro/oscuro: portal #eef4fc/#231d10, wiki #eff4fc/#171e2a,
  digesto #fbf1ed/#281b14; 0 errores. Tinta ≥ 7:1 sobre fondo y tarjeta para los 12 acentos.
  RDD: assess medium, review_due=false (under_budget).
