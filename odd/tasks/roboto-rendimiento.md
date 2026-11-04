# Roboto por defecto, demo liviana y guía de rendimiento

Branch `feat/roboto-rendimiento` (kapiuara). Sin release. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1 Fuente Roboto por defecto, self-hosted: "me gusto mas Roboto que nunito en la font . podes bajarla y que nos quede roboto". `@fontsource-variable/roboto` (OFL-1.1) como peer opcional; `--kapi-font` y el default de `useKapiTheme` pasan a Roboto; Nunito sigue como opción. La demo deja de pedir Roboto a Google Fonts. gestion también pasa a Roboto.
- S2 Demo liviana: cada vista de la demo se carga al entrar (hoy un solo JS de 271 KB gzip).
- S3 Documentar en la librería cómo usarla optimizada: "de paso documentá en la librería cómo usarlo así queda bien optimizado como buenas prácticas de última".

## Tasks

- [ ] T1 (S1) Roboto por defecto en tokens, useKapiTheme, peers, fonts.css, docs, baselines. inline.
- [ ] T2 (S2) Vistas de la demo con carga diferida. inline.
- [ ] T3 (S3) Sección de rendimiento y buenas prácticas en el README. inline.
- [ ] T4 (S1) gestion: Roboto en lugar de Nunito. inline.

## Log

- L1 (2026-11-04) User: "dale por eso. la idea es que quede bien analizá fijate eso y de paso documentá en la librería cómo usarlo así queda bien optimizado como buenas prácticas de última fijate eso y analizalo bien. además. me gustó más Roboto que nunito en la font . podés bajarla y que nos quede roboto"
