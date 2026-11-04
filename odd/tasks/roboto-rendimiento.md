# Roboto por defecto, demo liviana y guía de rendimiento

Branch `feat/roboto-rendimiento` (kapiuara). Sin release. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1 Fuente Roboto por defecto, self-hosted: "me gusto mas Roboto que nunito en la font . podes bajarla y que nos quede roboto". `@fontsource-variable/roboto` (OFL-1.1) como peer opcional; `--kapi-font` y el default de `useKapiTheme` pasan a Roboto; Nunito sigue como opción. La demo deja de pedir Roboto a Google Fonts. gestion también pasa a Roboto.
- S2 Demo liviana: cada vista de la demo se carga al entrar (hoy un solo JS de 271 KB gzip).
- S3 Documentar en la librería cómo usarla optimizada: "de paso documentá en la librería cómo usarlo así queda bien optimizado como buenas prácticas de última".

## Tasks

- [x] T1 (S1) Roboto por defecto en tokens, useKapiTheme, peers, fonts.css, docs, baselines. inline. Commit 6e79ddb.
- [x] T2 (S2) Vistas de la demo con carga diferida. inline. Commit bf2b555.
- [x] T3 (S3) Sección de rendimiento y buenas prácticas en el README. inline. Commit a11cfbe.
- [x] T4 (S1) gestion: Roboto en lugar de Nunito. inline. Commit gestion 0756d17 (repo local, sin remoto).

## Log

- L1 (2026-11-04) User: "dale por eso. la idea es que quede bien analizá fijate eso y de paso documentá en la librería cómo usarlo así queda bien optimizado como buenas prácticas de última fijate eso y analizalo bien. además. me gustó más Roboto que nunito en la font . podés bajarla y que nos quede roboto"
- L2 (2026-11-04) T1: RED observado en defaultFont.test.tsx (3 de 4 fallaban) → GREEN. `@fontsource-variable/roboto` 5.3.0 (OFL-1.1) peer opcional + devDependency; la demo dejó de pedir Roboto a Google Fonts. Las 350 capturas cambiaron (fuente), baselines regeneradas en Docker.
- L3 (2026-11-04) T2: RED observado en lazyViews.test.tsx (caso de catálogo); el caso de pantallas se escribió junto con la implementación. Hallazgo: con chunks diferidos el CSS de cada chunk entra después de demo.css y cambia el ganador de reglas de igual especificidad (calendario, external-nav, portal, trámite en la regresión visual). Solución: librería en un chunk propio (`advancedChunks`), `cssCodeSplit: false` y el CSS de las vistas importado estático en su orden original (demo/viewStyles.ts). Se quitaron los envoltorios lazy de Playground/PropsReference (su fallback sin marca dejaba capturar a mitad de carga). Quedan 3 baselines de chat con diferencias de medición al montar (la vista monta con la fuente ya cargada: 13px de scroll inicial) + playground-p2 y tipografia-p2 (alto en el borde de una pantalla). Dos corridas visuales seguidas: 350/350. JS inicial de la demo: 271 → 187 kB gzip; CSS ~40 kB, un archivo.
- L4 (2026-11-04) T3: README «Rendimiento: cómo usarla liviana» con la medición de gestion y 7 prácticas. T4: gestion con Roboto; Chromium: familia "Roboto Variable", solo el archivo latino cargado, 0 pedidos a Google.
- L5 Pendiente observado (fuera de alcance): KapiChatThread calcula su scroll inicial al montar y no lo reajusta si la webfont llega después.
- L6 (2026-11-04) User: "nunito no debe existir por las dudas solo roboto porque es el que me gustó en sí no hay que darle soporte a nunito". KapiFontKey = roboto | system, sin peer de Nunito, menú de cuenta sin fila «Fuente», preferencia vieja `nunito` cae a Roboto (no cuenta como elegida). Fix: isFontKey usaba `in` y aceptaba "toString". RED observado (4 tests) → GREEN. Gate 3169; visual 350/350 tras actualizar apariencia y hooks.
