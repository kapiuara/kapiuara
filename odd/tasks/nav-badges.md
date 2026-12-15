# nav-badges — badges de atención en rail y paneles de navegación

Objetivo: contador o aviso de atención (vencimientos, pendientes) en `KapiuaraRail`, ítems de panel y grupos plegables, con una sola pieza y un patrón de integración en el demo. Rama `feat/nav-badges`; un PR. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1. Rail: "algun badge de advertencia o contador? por ejemplo si quiero algo tipo vencimiento y notificar en el rail que hay algo? como un llamado de atención".
- S2. Integración: "a nivel de integración a un sistema esto como se haría por ejemplo? debiera en una vista o algo así poder mutar el estado del rail?". Respuesta acordada: el rail no se muta desde las vistas; los items se derivan de una fuente de avisos compartida (hook/store al nivel del shell) que las vistas invalidan. Se demuestra en el demo de Trámites con un `useAvisos` de ejemplo.
- S3. Paneles: "lo mismo sería en el panel desplegable por ejemplo quiero en el panel que se usa de navegación se quiere lo mismo". Aplica a `KapiuaraPanelItem`, `KapiuaraContextPanelItem` y `KapiuaraPanelGroup` (cabecera y subítems).
- S4. API común (decisión): `badge?: number | "dot"`, `badgeTone?: KapiuaraBadgeVariant`, `badgeLabel?: string` (texto accesible). 0 o sin valor no dibuja nada (salvo `count` de PanelGroup, que conserva su comportamiento de mostrar 0); tope "99+" en rail y "999+" en paneles; En `KapiuaraPanelGroup`, `count` (total neutro, muestra 0) y `badge` (atención) conviven (decisión L4).

## Tasks

- [x] T1 (S4) `KapiuaraNavBadge` + `navBadgeLogic.ts` en navigation, con tests. inline. 81cee21
- [x] T2 (S1, S4) Badge en `KapiuaraRailItem` (burbuja sobre el ícono, nombre accesible, compact, móvil). inline. 81cee21
- [x] T3 (S3, S4) Badge en `KapiuaraPanelItem`, `KapiuaraContextPanelItem` y `KapiuaraPanelGroup`. inline. 81cee21
- [x] T4 (S2) Demo Trámites: `useAvisos` derivado del store, badge en el rail y en el panel; README/CHANGELOG; baselines. inline.

## Log

- L1 (2026-10-22) User: "y algu nbadge deadvetia o contador? por jeemplo si queir oalgo tipo venciemto y ntoifar ae nel rail que hay algo? ocmo un laldo de atnecion? eso se peude hcer? a nivel de ntegracion a n sistema esto como se harai por ejemplo ? debiera en uan vista o algo asi poder mutar el estado del rail? o como seria? anaizalo bine"
- L2 (2026-10-22) User: "dale y lo mimso seira en el panel deplelgalbe por ejemplo queir en el palne que se usa de navegacion se queire lo mimos analizalo a eso tmb"
- L3 Route: todo inline (unidades chicas y dependientes de T1; RAM limitada, sin writers en paralelo).
- L4 (2026-10-22) Decisión: en PanelGroup `count` no es alias de `badge`; conviven (total + atención). Texto accesible separado con espacios ("Trámites 3 vencidos 0").
- L5 Evidencia: ui 184 archivos / 1860 tests verdes; typecheck/lint/format OK; visual 65/66 con cambio solo en referencia/props (baseline actualizada). QA headless 5175: burbuja "13" roja sobre Pantallas en escritorio y barra móvil; panel 22 / 13 rojo. Nota: el dev server servía KapiuaraRail viejo (HMR congelado); reiniciado.
