# Grupos de filas en KapiTable + guía de acento y modo oscuro

Objetivo: agrupar filas en `KapiTable` (cliente y servidor) y documentar cómo ajustar el acento y el modo oscuro.
Rama: `feat/table-row-groups`. Entrega: un PR, sin push (decide el dueño). Runner: vitest (tests focalizados, nunca la suite entera).

## Specs

- S1 — «dentro de la misma tabla tener grupos por ejemplo en la tabla que digas algo tipo agrupar por carrera y ver en la tabla como un subtítulo con la carrera y abajo los alumnos». Modo cliente: `groupBy` por columna o función, cabecera de ancho completo, resumen opcional por grupo, plegado opcional con `X`/`defaultX`/`onXChange`.
- S2 — El caso servidor del sistema de referencia: páginas ordenadas por grupo, conteos de todos los grupos desde el servidor, un grupo que cruza el borde repite su cabecera «continúa».
- S3 — HTML semántico (un `<tbody>` por grupo, `<th scope="rowgroup" colSpan>`), teclado, foco y selección intactos, la paginación cuenta solo filas reales, `mobileCards` muestra los grupos.
- S4 — «tenemos como en docs de kapiuara o algo que diga cómo usar eso o tips de cómo ajustarlo?» Guía de acento y modo oscuro, sin nombrar instituciones.

## Tasks

- T1 · S1-S3 · inline · hecho (`a674c967`) · lógica pura (`tableGroupLogic.ts`, RED observado: módulo inexistente), DOM + axe, demo, README, CHANGELOG.
- T2 · S4 · inline · hecho · guía como subsección de «Marco institucional» en `packages/ui/README.md`: el README viaja en el tarball de npm y es lo que lee el consumidor; `docs/` de la raíz no se publica y hoy tiene notas internas (roadmap, pendientes).

## Log

- L1 (2026-12-05, textual): «algo que no sé si tiene la tabla es que dentro de la misma tabla tener grupos por ejemplo en la tabla que digas algo tipo agrupar por carrera y ver en la tabla como un subtítulo con la carrera y abajo los alumnos eso lo soporta la tabla? caja front hace git pull y fijate que tiene algo nuevo de eso en las cuentas o algo ahí de lo nuevo que trajo de la tanstack que usa no sé si deberíamos adaptar eso o soporta eso»
- L2 (2026-12-05, textual): «me gusta como quedó el modo oscuro de digesto … se puede hacer lo mismo con wiki y portal? y tenemos como en docs de kapiuara o algo que diga cómo usar eso o tips de cómo ajustarlo?»
- L3 — Decisiones de T1: el plegado no cambia el corte de páginas (la paginación cuenta filas de datos, plegadas o no); el resumen se ve también con el grupo plegado; sin `virtual`; sin checkbox por grupo (queda abierto); la demo va en la página de totales (`SheetDemo`) y no en una ruta nueva, porque una ruta nueva exige una baseline visual que no se puede generar sin `visual/run.sh`.
