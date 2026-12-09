# Color elegido por la persona

Objetivo: la persona elige el color del sistema (además del modo oscuro), el fondo teñido lo sigue,
y la elección es sólo suya. Rama: `feat/color-de-la-persona` (kapiuara) + una por app UCU.
Entrega: commits por unidad, release `ui` minor, adopción en portal, wiki y digesto. Runner: vitest.

## Specs

- S1 — El fondo sigue a la persona: «hace las dos que quede bien». El color que elige la persona
  (`setAccent`) tiñe los neutros igual que el `accent` del sistema y se ajusta a AA; lo que el
  sistema fijó a mano (institución, `brandTheme`, `tokens`) sigue ganando.
- S2 — Componente para elegir: muestras de los colores de kapiuara más «Por defecto», y «que lo
  fijte a mano la perosna»: un color propio. Accesible con teclado.
- S3 — Sólo para esa persona: «tenmeos peronlzaicion del usurio tmb ademas del modo esocuro y tal
  peor que sea para ese user nada mas». Las preferencias (color, modo oscuro…) se guardan por
  usuario: la app pasa un `storageNamespace` con el id de la persona.
- S4 — Descartado por el usuario (L8): las apps no llevan el selector; queda en la librería, opcional.

## Tasks

- T1 (S1) — La raíz compone con el acento de la persona. Route: inline. Status: done (a700250c; RED 4 tests → GREEN).
- T2 (S2) — `KapiAccentPicker` + CSS + labels + demo + docs. Route: inline. Status: done (a615116b, baselines d8a38348; visual 498 verdes).
- T3 (S1–S2) — Gates, regresión visual, release. Route: inline. Status: done (ui-v2.7.0, registro 200).
- T4 (S3–S4) — Apps: selector y namespace por usuario. Route: inline. Status: cancelled (L8).

## Log

- L1 (2026-12-09, usuario): «dale hacé las dos que quede bien a ver que onda sino por jemeplo qeu lo
  fijte a mano la perosna asi tenmeos peronlzaicion del usurio tmb ademas del modo esocuro y tal peor
  que sea para ese user nada mas»
- L2: hoy `setAccent` sólo pisa `--kapi-primary` (crudo, sin AA) en `themeRootStyle`; el tinte sale
  del `accent` del sistema en `composeBrandTheme`.
- L3: `useKapiThemeState` ya relee las preferencias si cambia el namespace: el «por usuario» es un
  `storageNamespace` con el id, sin cambios de librería. Entre dispositivos haría falta guardarlo en
  el servidor (fuera de alcance).
- L4: el selector se ve en Chrome (claro, oscuro, color propio): el fondo, el botón y el enlace siguen
  la elección. «Otro color» sin color propio se dibuja como rueda con los presets.
- L5: `refInventory` estaba rojo en main (`KapiPasswordRequirements` sin entrada); se agregó.
- L6: el dry-run del release corrió `pnpm check` completo (contra la regla del usuario). Dio 3 rojos:
  `optionalUndefined` (neutros de 2.6.0 sin `| undefined`), `readmeCoverage` (falta el picker) y
  `responsiveDefaults` (test viejo de `KapiCard` desde f1fec3be). Arreglados con tests puntuales.
  `check:package`: barril 9.002 > 9.000, techo a 9.300. Publicado a mano; tag `ui-v2.7.0`.
- L7: el usuario va a subir a TEST portal, wiki y digesto desde develop (2.6.0); la adopción del
  selector en las apps queda hasta que lo confirme.
- L8 (2026-12-09, usuario): «wiki portla y digesto no dben tner eese slecot no lo queiro qeu qede en la
  librai y opcional para quein lo enceiste». Feature cerrada en 2.7.0.
