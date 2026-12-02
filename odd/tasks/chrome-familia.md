# chrome-familia — chrome de app compartido para que todos los sistemas se vean de la misma familia

Objetivo: que kapiuara traiga como componentes listos el chrome de una app (cabecera, lanzador de apps, tarjeta de producto, pantalla de acceso, pie, navegación inferior) y que se cierren los bugs que el Portal UCU encontró, así ninguna app escribe CSS propio para su chrome. Rama `feat/chrome-familia`, un PR (escritores en worktrees propios, el coordinador mergea). Runner: vitest.

## Specs

- S1. "la idea es esta. que pueda usarlo en muchos sistemas pero que se siga identificando como parte de lo mismo, tipo google que tiene colores y layout diferentes pero se ve que es de google, ese nivel quiero llegar". Lo invariable (tipo, formas, espaciado, movimiento, foco) ya lo dan los tokens; lo que falta es el chrome compartido.
- S2. "claro la idea es ir por componentes específicos que pueda reutilizar en muchos lados; me pareció tanto no tener nav item cuando habíamos evaluado y revisado a ver si faltaba algo que otras librerías tenían". Cada pieza es genérica: nada de UCU en la API, el copy ni los estilos.
- S3. Bugs confirmados en el navegador por el Portal UCU sobre 0.36.0:
  - `KapiPanelItem` dibujado como `<Link>` del router (vía `render`) sale subrayado; sólo la forma `href` se resetea.
  - Los ítems de `KapiAccountMenu` dibujados como `<Link>` del router salen subrayados (el reset sólo cubre menús contextuales).
  - La zona que scrollea de `KapiAppFrame` no es `position: relative`: un `.kapi-sr-only` abajo de todo hace scrollear la página entera.
  - Los botones de plegar y reabrir de `KapiContextSlot` no tienen `aria-expanded` ni `aria-controls`.
- S4. Cabecera de app: marca (logo + nombre de producto) a la izquierda, navegación opcional (`KapiNav` a alto completo, sin hairline), herramientas y disparador de cuenta a la derecha; en el celular se compacta. Disparador de cuenta (avatar + nombre + chevron) que abre `KapiAccountMenu` fuera del riel.
- S5. Lanzador de apps: botón de grilla (waffle) que abre una grilla de tiles (ícono/imagen + nombre), con estado "no disponible", teclado y foco.
- S6. Tarjeta interactiva: `KapiCard` con elevación al hover y anillo de foco cuando el foco está adentro (focus-within), y área de clic estirada sin impedir controles internos. Tarjeta de producto (logo/ícono, nombre, insignias, acciones).
- S7. Navegación inferior para el celular: barra fija abajo con safe-area, ícono sobre etiqueta corta, activo resaltado, sin depender del riel.
- S8. Página: `KapiPageHeader` con variante hero (banda de marca a todo el ancho, contenido que se monta sobre su borde); layout de pantalla de acceso (login, 2FA, elegir cuenta); enlace de saltar al contenido; pie de app con versión.
- Fuera de alcance de este PR: adoptar las piezas en el Portal (va después, en la rama del Portal); `KapiSheet` apilado; fila de lista; `as` en primitivas; catálogo de capacidades con gate (propuesto por la auditoría, se decide aparte).

## Tasks

- [ ] T1 (S3) Bugs del Portal. delegado (escritor W1, worktree).
- [ ] T2 (S4, S5) Cabecera de app + disparador de cuenta + lanzador de apps. delegado (W2).
- [ ] T3 (S6, S7) Tarjeta interactiva + tarjeta de producto + navegación inferior. delegado (W3).
- [ ] T4 (S8) Hero de `KapiPageHeader`, layout de acceso, saltar al contenido, pie de app. delegado (W4).
- [ ] T5 (S1-S8) Integración: merge de los worktrees, barriles/`publicApi`, CHANGELOG, demo, `pnpm check`, `test:visual` (una sola corrida). inline.

## Log

- L1 (2026-12-02) User: "dale metele hace git pull creo que la otra pc quedó prendida" — respuesta a "primero esos 3 bugs y después el kit de chrome de familia (cabecera, lanzador, tarjeta de producto, pantalla de acceso, pie y navegación inferior). ¿Arranco por eso?".
- L2 Evidencia: auditoría de huecos (solo lectura) y la lista de CSS que quedó en `feature/20957-kapiuara-nativo` (portal, `ucu.css` 1345 líneas), cada regla con el componente que le falta a kapiuara.
- L3 Ruta: 4 escritores en paralelo, superficies disjuntas, cada uno en su worktree; sin `pnpm check` ni visual en paralelo (RAM y timeouts, ver Gotchas de CLAUDE.md); el coordinador es dueño de barriles compartidos, `publicApi.test.ts`, CHANGELOG y baselines.
