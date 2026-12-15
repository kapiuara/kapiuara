# chrome-familia — chrome de app compartido para que todos los sistemas se vean de la misma familia

Objetivo: que kapiuara traiga como componentes listos el chrome de una app (cabecera, lanzador de apps, tarjeta de producto, pantalla de acceso, pie, navegación inferior) y que se cierren los bugs que el Portal encontró, así ninguna app escribe CSS propio para su chrome. Rama `feat/chrome-familia`, un PR (escritores en worktrees propios, el coordinador mergea). Runner: vitest.

## Specs

- S1. "la idea es esta. que pueda usarlo en muchos sistemas pero que se siga identificando como parte de lo mismo, tipo google que tiene colores y layout diferentes pero se ve que es de google, ese nivel quiero llegar". Lo invariable (tipo, formas, espaciado, movimiento, foco) ya lo dan los tokens; lo que falta es el chrome compartido.
- S2. "claro la idea es ir por componentes específicos que pueda reutilizar en muchos lados; me pareció tanto no tener nav item cuando habíamos evaluado y revisado a ver si faltaba algo que otras librerías tenían". Cada pieza es genérica: nada de la institución en la API, el copy ni los estilos.
- S3. Bugs confirmados en el navegador por el Portal sobre 0.36.0:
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

## Specs (segunda tanda, 0.38.0)

- S9. "dale con todo metele todo" — respuesta a la lista de huecos que encontró el Portal al adoptar la 0.37 (L7).
- S10. Accesibilidad: `KapiAuthLayout` con la banda dentro de un landmark; `KapiAccountMenu` abierto dentro de un landmark o con un rol que axe acepte (`region`); `KapiSkipLink` sin sombra visible mientras está oculto.
- S11. `KapiAppLauncher`: nombre accesible de un tile personalizable (p. ej. verbo «Ingresar a X»).
- S12. `KapiAppFrame` le entrega a `KapiAppBar` (slot `leading`) el botón de reabrir del `KapiContextSlot` en el celular, como ya hace `KapiShell` con `KapiPageHeader`.
- S13. `KapiPageHeader variant="hero"`: `maxWidth` alinea el contenido a la columna aunque la banda sea más ancha que su padre; radio de la banda configurable.
- S14. `KapiAuthLayout`: opciones para volanta, titular, bajada, acciones de la banda y superficie de tarjeta del formulario. `KapiProductCard`: `title` no se filtra a `KapiCard`; imagen que llena el área de medios y variable de fondo del área.
- S15. "además la prioridad es mejorar el CSS, que sea fácil hacer cambios o actualizar la librería; por eso no sé si vale atomic design, pero debe ser buena, flexible y tener una identidad en sí buena". Regla para todo lo nuevo: cada decisión visual que una app pueda querer cambiar (fondos, radios, alturas, anchos, sombras, colores de una parte) se expone como variable CSS del componente (`--kapi-<comp>-<prop>`) con default en un token; la app la cambia con una variable o con `brandTheme.tokens`, nunca pisando selectores de la librería. Una app que necesite `.kapi .kapi-x { … }` es un hueco.
- S16. "no me gusta en mobile … ese coso arriba del panel en mobile, ¿no sería mejor un flotante como el que tenemos? siempre presente y que no ocupe espacio arriba" + "dale hacelo así como recomendás, como todas las apps". En el celular el botón de reabrir el panel plegado es SIEMPRE un flotante abajo al inicio (inline-start), encima de la barra inferior (`--kapi-bottomnav-space`) y del safe area, en todas las apps (KapiShell, KapiAppFrame, suelto). Ninguna cabecera lo aloja ni se reserva una fila arriba. El contenido deja espacio al final para que no tape la última línea. Variables S15 para posición/tamaño/fondo.
- S17. Navegación (pedido del dueño, L13): "que el rail se pueda usar con el panel de navegación … que cuando hagas click tenga en el panel los subitems y demás y que sea fácil, si quiero ir por ejemplo de un subitem de un rail a otro, poder hacerlo navegar ahí y que se quede todo active … poder refrescar un título específico, hacer click e ir con todo hecho" + "entrar de una a una tab específica y no a la primera". Un solo árbol de navegación del que se DERIVA todo desde el id actual (sin estado persistido): rail activo, panel a mostrar, grupos abiertos, ítem activo, tab activa y migas. `KapiPanelGroup` se abre solo cuando entra el activo. Memoria en sesión del último subítem por ítem del rail. En el celular, tocar un ítem del rail abre el drawer y elegir un subítem lo cierra. Compatible con `filterNav` de `@kapiuara/access`. Se corrige el ejemplo del router del README (`KapiShell` no tiene `items`/`activeId`/`onSelect`). El demo lo usa (reemplaza su cableado a mano) y sus tabs entran por la URL.
- S18. `KapiDescriptionList inline`: ancho máximo razonable por defecto en la librería (`--kapi-dl-inline-max`), liberable con `none`; el demo deja de envolverlo en `maxWidth: 420`.
- S19. Portal nativo pasa a `@kapiuara/ui` 0.39 (y 0.40 cuando salga): variables `--kapi-authlayout-*`, sin el hueco de 60px de la barra del admin, hero con `bleed`, opciones nuevas de `KapiAuthLayout`/`KapiProductCard`, plantilla `tile` del lanzador; borra el CSS que esas piezas reemplazan.
- S20. El CSS por componente no puede depender de que la base cargue antes: Vite enlaza el CSS de los chunks compartidos ANTES del de la entrada (donde va `base.css`), así que una regla base le gana a un modificador co-locado de igual especificidad (`.kapi-panelcard--flush` perdía su `padding: 0` en el build del Portal; en dev no se ve). Escaneo: 26 pares en 9 hojas (todas las variantes de `KapiButton`, `KapiCard --flush`, `KapiDivider --dashed/--vertical`, `KapiRail --compact`, estados de `KapiInputGroup`, `checkControl --desc`, `KapiDatePicker` rango, `ctxpanel.is-collapsed`). Arreglo en la librería: la identidad de un componente vive en la misma hoja que sus modificadores (o el modificador no empata con la base), y un gate en `pnpm check` lo exige.
- S21. Huecos chicos del Portal en 0.39: variable para alinear el `nav` de `KapiAppBar` (`--kapi-appbar-nav-align`); `bandActions` de `KapiAuthLayout` hereda la tinta de la banda (un botón ghost adentro no la pisa); fuente del nombre de marca de `KapiAuthLayout` por variable; el mínimo de relleno de `bleed` por variable (hoy `--kapi-space-8` fijo, desalinea 4px en celular); la plantilla `tile` del lanzador no se aplica al tile de la app actual (lee «Ingresar a Portal (aplicación actual)»).

## Tasks

- [x] T1 (S3) Bugs del Portal. delegado (W1). f860b87.
- [x] T2 (S4, S5) Cabecera de app + disparador de cuenta + lanzador de apps. delegado (W2). 27e10af, 1964bb8, fcc2aa4; fix a11y del disparador inline.
- [x] T3 (S6, S7) Tarjeta interactiva + tarjeta de producto + navegación inferior. delegado (W3). 704081c, 868b804.
- [x] T4 (S8) Hero de `KapiPageHeader`, layout de acceso, saltar al contenido, pie de app, `KapiBrandLoader`. delegado (W4). 30bdac5, 4ae0dbe.
- [x] T5 (S1-S8) Integración: merge de los worktrees, barriles/`publicApi`, CHANGELOG, demo, `pnpm check`, `test:visual` (una sola corrida). inline.

- [x] T6 (S10, S11) SkipLink, AccountMenu landmark, nombre de tile del lanzador. delegado (W5). En la 0.38.0 (PR #205).
- [x] T7 (S12, S13) AppFrame → AppBar reabrir; hero maxWidth/radio. delegado (W6). En la 0.38.0 (PR #205); el alojamiento del reabrir lo reemplazó T10 en la 0.39.
- [x] T8 (S10, S14) AuthLayout landmarks + opciones; ProductCard title y medios. delegado (W7). En la 0.38.0 (PR #205).
- [x] T9 Integración, release 0.38.0 y adopción en el Portal. inline + escritor del Portal. 0.38.0 publicada (merge edc0d6c, tag sobre 608a9f7); el Portal nativo la adoptó y siguió hasta la 0.41.

- [x] T10 (S16) Reabrir flotante abajo en el celular; se quita el alojamiento por cabeceras. delegado (contexto).

- [x] T11 Tokens fantasma (timeline negro sobre verde, visor oscuro sobre oscuro) + gate `undefinedVars.test.ts`. inline.

- [x] T12 (S17) Modelo de navegación. delegado (W9, paralelo).
- [x] T13 (S18) DescriptionList inline. inline.
- [x] T14 (S19) Portal nativo a 0.39. delegado (W10, paralelo, otro repo).

- [x] T15 (S20) Orden de carga del CSS + gate. después de W9 (toca navigation.css).
- [x] T16 (S21) Huecos chicos del Portal. después de W9.

## Log

- L1 (2026-12-02) User: "dale metele hace git pull creo que la otra pc quedó prendida" — respuesta a "primero esos 3 bugs y después el kit de chrome de familia (cabecera, lanzador, tarjeta de producto, pantalla de acceso, pie y navegación inferior). ¿Arranco por eso?".
- L2 Evidencia: auditoría de huecos (solo lectura) y la lista de CSS que quedó en `feature/20957-kapiuara-nativo` (portal, `app.css` 1345 líneas), cada regla con el componente que le falta a kapiuara.
- L3 Ruta: 4 escritores en paralelo, superficies disjuntas, cada uno en su worktree; sin `pnpm check` ni visual en paralelo (RAM y timeouts, ver Gotchas de CLAUDE.md); el coordinador es dueño de barriles compartidos, `publicApi.test.ts`, CHANGELOG y baselines.
- L4 (2026-12-02) User: "algo que me gustaba es lo que tiene el portal ahora en test que tiene como ese titilante del logo que agrande y achica como lo que lo hace más moderno no?" → `KapiBrandLoader` sumado a T4.
- L5 Integración: 4 merges con conflictos sólo en barriles/`publicApi`/`labelRegistry`/catálogo (unión + recuento). `BASE_MAX_BYTES` 107300 → 107600 por el loop del loader en las listas de excepción del gate de movimiento. `pnpm check`: ui 5894 verdes + sello visual viejo (esperado), tokens 31, access 50. `test:visual --update`: 2 rojos de axe (`label-content-name-mismatch` en `KapiAccountButton`, aria-label fijo) → arreglado con test RED/GREEN; segunda corrida 486 verdes. Baselines movidas: el `<a>` "Inicio" del panel sin subrayado (arreglo T1), shell y props por las rutas nuevas.
- L6 Pendiente: reabrir del panel vía `reopenBus` sin `aria-expanded` (fuera de alcance de W1); `KapiAppFrame` no reserva solo `--kapi-bottomnav-space`; adopción en el Portal.
- L7 (2026-12-02) Huecos de la adopción en el Portal (0.37): SkipLink con sombra oculto; AuthLayout banda fuera de landmarks; hero maxWidth contra el padre; AppFrame no pasa el reabrir a AppBar; tile del lanzador sin nombre personalizable; AccountMenu abierto fuera de landmarks; ProductCard `title` se cuela; faltan opciones de AuthLayout y de medios de la tarjeta.
- L8 (2026-12-02) User: "dale con todo metele todo".
- L9 (2026-12-02) User: "además la prioridad es mejorar el CSS, que sea fácil hacer cambios o actualizar la librería; por eso no sé si vale atomic design, pero debe ser buena, flexible y tener una identidad en sí buena" → S15.
- L10 (2026-12-02) User: "no me gusta en mobile en diseño por ejemplo ese coso arriba del panel en mobile, ¿no sería mejor un flotante como el que tenemos? siempre presente y que no ocupe espacio arriba" (captura: `»` colgado sobre "Shell composable"). Recomendé abajo al inicio sobre la barra inferior, en todas las apps; el viejo flotante arriba tapaba el título.
- L11 (2026-12-02) User: "dale hacelo así como recomendás como todas las apps" → S16, T10. 0.38.0 mergeada (PR #205) y taggeada; el fallo visual de inscripción fue inestable (re-run verde).
- L12 (2026-12-02) User: "en KapiTimeline los colores por ejemplo quedan raros, un color de fondo verde con ícono negro no se ve". Causa: `--kapi-on-primary` no existe; el escaneo encontró 4 tokens fantasma en 8 usos → T11.
- L13 (2026-12-02) User (nav, ver S17) y "por ejemplo saber y entrar de una a una tab específica y no a la primera, eso lo soporta bien, no?". Evaluación: hoy cada app lo cablea a mano (~40–120 líneas); faltan modelo, apertura del grupo activo, memoria, drawer móvil; bug en el ejemplo del README.
- L14 (2026-12-02) 0.38.0, 0.39.0 y tokens 0.7.0 publicadas. User: "dale con todo metele a ver" → S17–S19.
- L15 (2026-12-02) Portal nativo a 0.39 (W10): `745f969 ref #20957` local, app.css 656→557, 415 tests, axe limpio en login/launcher/cuenta. Encontró el bug de orden de CSS (S20) y los huecos de S21. Escaneo: `scratchpad/orderscan-keep.py`.
- L16 (2026-12-02) W9 (modelo de navegación), W11 (orden del CSS: 24 empates, base 106.667→93.303 B, gate cssOrder) y W12 (huecos del Portal) integrados; los 4 empates pendientes cerrados a mano. Queda conocido: `KapiModal --grow` vs `--origin` de la base (dos modificadores del mismo bloque, el gate no los mira).
- L17 (2026-12-02) 0.40.0 publicada (PR #207). Portal nativo a 0.40 (`0838e2b ref #20957`, subido): app.css 557→542; build de producción verificado (flush sin padding, migas centradas, toggle con la tinta de la banda, hero alineado en celular). Huecos que quedan (próxima tanda): contenido del marco como columna flex con pie abajo y `scrollbar-gutter` (`--kapi-frame-content-*`); `KapiCard` con `tone`/borde y `--kapi-card-padding`; `KapiPinInput align`; piso táctil en celular angosto (no sólo `pointer: coarse`) para `--kapi-ctl-h-sm` y el botón de revelar contraseña; componentes que el Portal se escribe solo: fila de lista, tabla apilada, tarjeta de opción seleccionable, `KapiStat` como link, celda de persona, checklist de requisitos de contraseña, `KapiNav` variante pill, nivel de encabezado en el título de `KapiCard`/`KapiAlert`, título/subtítulo de la tarjeta de `KapiAuthLayout`.
- L18 (2026-12-02) User sobre la lista inline con límite de 32rem: "¿el inline está bien que no ocupe todo el espacio? queda con espacio a la derecha en blanco" + "fijate que quede bien con las cosas y que sea lógico y estándar" → container query: angosta etiqueta/valor a los extremos; desde 32rem, columna de etiquetas (`--kapi-dl-label-w`) y el valor al lado. Rama `fix/lista-inline`.
