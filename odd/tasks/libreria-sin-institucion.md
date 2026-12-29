# La librería no es de ninguna institución

Objetivo: `@kapiuara/*` no nombra a la institución (ni a ninguna institución) en código, tipos, entradas, demo, tests
ni docs del paquete; lo de cada institución vive en su app. Rama `refactor/libreria-sin-institucion` (encima de
`fix/lista-inline`), una release `0.44.0` con las dos cosas. Runner: vitest (`pnpm check`), visual en Docker.

## Specs

- **S1** — Pedido del dueño, 2026-12-03, textual: _«metele algo fijo es que siempre dije que no es [institución] es
  una librería que se va a usar en [institución] pero la librería no es [institución], por eso quedó afuera e independiente
  ¿por qué tenés "institution=<institución>" en algún lado?»_
- **S2** — Se borra el preset `<institución>`: `KAPI_INSTITUTIONS` y el tipo `KapiInstitution` desaparecen y
  `institution` recibe sólo un preset (`KapiInstitutionPreset`) que arma la app. Rompe; va al CHANGELOG
  bajo «Quitado (rompe)» con el reemplazo.
- **S3** — Se borra la entrada `@kapiuara/ui/fonts-<institución>.css` y los peers opcionales
  `@fontsource-variable/public-sans` y `@fontsource-variable/bricolage-grotesque`: la librería sirve sólo
  las fuentes que nombra ella (Roboto). La app que use otra la instala y la importa.
- **S4** — Ejemplos, demo, tests y comentarios neutrales: `navy` → `navy`, el demo del marco con una
  institución ficticia, «el Portal» → «un consumidor real» o equivalente.
- **S5** — «Algo fijo»: un gate en `pnpm check` que falla si un archivo versionado de `packages/` escribe
  el nombre de la institución (sin distinguir mayúsculas), salvo el CHANGELOG (historia); más la regla en `CLAUDE.md`.
- **S6** — El Portal nativo migra: su preset propio (lo que era `KAPI_INSTITUTIONS.<institución>`) y sus fuentes,
  en su repo.

## Tasks

- [x] T1 (S2, S3) API: preset fuera, entrada de fuentes fuera, peers fuera. inline. `c445909`.
- [x] T2 (S4) Neutralizar ejemplos, demo, tests y comentarios. inline. `c445909`.
- [x] T3 (S5) Gate + regla en `CLAUDE.md`. inline. RED 238 apariciones → GREEN. `c445909`.
- [x] T4 Integración: CHANGELOG 0.44.0 (con la lista inline), `pnpm check`, visual, release (tag `ui-v0.44.0`).
- [~] T5 (S6) Portal nativo a 0.44 con su preset propio: es de otro repo, no se sigue desde acá.
- [x] T6 `docs/pendientes.md` al día.

## Log

- **L1** (2026-12-03) S1 textual. Medido: 249 apariciones del nombre de la institución en `packages/` (89 `navy` de
  ejemplo, el preset `KAPI_INSTITUTIONS.<institución>` con colores y fuentes del Portal, `fonts-<institución>.css`, dos peers
  opcionales, comentarios de procedencia). Los consumidores del nombre: el Portal nativo
  (`frontend/src/theme/marco.js`, `INSTITUCION = "<institución>"`) y `DEMO-portal`.
- **L2** (2026-12-03) `pnpm check`: 6242 verdes; sólo la huella visual en rojo, como se esperaba. Visual
  `--update`: 495 verdes, se movieron `display/descripcion-tag` (×2, la lista inline, revisada) y
  `estructura/marco-institucional` (la institución inventada con Roboto, revisada).
