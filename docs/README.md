# Documentación de kapiuara

Índice de todo lo que está escrito sobre el monorepo: lo que ya se hizo, lo que viene y las guías para
usarlo. Las reglas para trabajar en el repo están en [`CLAUDE.md`](../CLAUDE.md); el layout de
paquetes y los comandos, en [`MONOREPO.md`](../MONOREPO.md).

Parte de esto se recuperó de una historia vieja del repo (2026-12-14). Al recuperarlo se quitaron los
nombres de la institución y de sus sistemas (la librería no nombra a ninguna: ver `CLAUDE.md`), y lo
que dice «falta» se verificó contra `main`: cada documento de «Lo que viene» abre con una tabla que
marca qué ya está hecho.

## Guías

- [`integracion.md`](./integracion.md) — integrar `@kapiuara/ui` en una app: hojas, fuentes, lienzo, dueño de la navegación, isla o app entera.
- [`../packages/ui/README.md`](../packages/ui/README.md) — la referencia de `@kapiuara/ui`: instalación, componentes, temas y marco institucional.
- [`../packages/ui/docs/personalizar.md`](../packages/ui/docs/personalizar.md) — cómo personalizar la librería sin pelear su CSS.
- [`../packages/tokens/README.md`](../packages/tokens/README.md) — `@kapiuara/tokens`, la fuente única de los design tokens.
- [`../packages/access/README.md`](../packages/access/README.md) — `@kapiuara/access`, el motor de permisos headless.
- [`../packages/forms/README.md`](../packages/forms/README.md) — `@kapiuara/forms`, el motor de cuestionarios y su recorrido.
- [`../packages/ui/RELEASE.md`](../packages/ui/RELEASE.md) — cómo se publica una versión.
- [`identidad.md`](./identidad.md) — qué hace que una pantalla se reconozca como kapiuara, medido sobre consumidores reales.
- [`ux-guidelines/`](./ux-guidelines/README.md) — catálogo de pautas de UX (MIT, de UI UX Pro Max) y la auditoría de la librería contra ellas.
- [`../BRANDING.md`](../BRANDING.md) — el nombre: significado, fuentes y candidatos descartados.

## Lo que viene

- [`pendientes.md`](./pendientes.md) — lo que falta en la librería: decisiones, casos de uso y mejoras. Corto a propósito.
- [`roadmap-app-de-gestion.md`](./roadmap-app-de-gestion.md) — qué le pide a la librería migrar una app de gestión (y un portal, una wiki y un digesto), con la cobertura al día.
- [`../packages/ui/docs/huecos-migracion-mantine.md`](../packages/ui/docs/huecos-migracion-mantine.md) — huecos que deja migrar un front de Mantine a kapiuara.
- [`identidad.md`](./identidad.md#lo-que-falta) — lo que falta para que la identidad se vea en uso real.

## Lo hecho

- [`../packages/ui/CHANGELOG.md`](../packages/ui/CHANGELOG.md) — qué entró en cada versión de `@kapiuara/ui` (también el de [`tokens`](../packages/tokens/CHANGELOG.md) y el de [`access`](../packages/access/CHANGELOG.md)).
- [`../packages/ui/PROGRESS.md`](../packages/ui/PROGRESS.md) — snapshot archivado del 2026-10-14, anterior al renombre.
- [`../odd/cuerpos-de-los-pr.md`](../odd/cuerpos-de-los-pr.md) — los cuerpos de los seis PR apilados de la cadena de cierre de la librería.
- [`../odd/tasks/`](../odd/tasks/) — un documento por feature (objetivo, specs, tareas, evidencia). Son registros históricos: describen la API de su momento, no la de hoy.

### Accesibilidad

- [`a11y-backlog`](../odd/tasks/a11y-backlog.md) — backlog de accesibilidad, tanda 2 de la hoja de ruta completa.
- [`a11y-gate-de-contraste`](../odd/tasks/a11y-gate-de-contraste.md) — cerrar el agujero de contraste y las violaciones de axe.
- [`dom-a11y-and-storage`](../odd/tasks/dom-a11y-and-storage.md) — tests DOM y de a11y, y almacenamiento con espacio de nombres.
- [`huecos-ux-048`](../odd/tasks/huecos-ux-048.md) — los huecos de la auditoría de UI UX Pro Max, cerrados en la 0.48.0.

### API y contratos

- [`api-normalization`](../odd/tasks/api-normalization.md) — normalizar la API pública antes de la 1.0.
- [`api-overlays`](../odd/tasks/api-overlays.md) — un solo contrato de abrir/cerrar para overlays y paneles.
- [`api-selection`](../odd/tasks/api-selection.md) — nombres coherentes de selección y valor, e ids genéricos.
- [`api-estable`](../odd/tasks/api-estable.md) — cerrar los huecos de API pública de la auditoría completa.
- [`api-estable-2`](../odd/tasks/api-estable-2.md) — segunda pasada de endurecimiento antes de migrar apps.
- [`access-and-locale`](../odd/tasks/access-and-locale.md) — mejoras de acceso, lint compartido y proveedor de locale.
- [`ds-forms`](../odd/tasks/ds-forms.md) — un mismo contrato de campo en todos los controles de formulario.
- [`ds-conventions-sweep`](../odd/tasks/ds-conventions-sweep.md) — todos los componentes siguen las convenciones de passthrough y locale.
- [`noinfer-ids-inferidos`](../odd/tasks/noinfer-ids-inferidos.md) — `NoInfer<Id>` en toda prop opcional.
- [`props-docs`](../odd/tasks/props-docs.md) — tabla de props de cada componente en el demo, generada del código.
- [`mejoras-de-api-tras-uso-real`](../odd/tasks/mejoras-de-api-tras-uso-real.md) — nueve mejoras salidas de usar la librería un día entero.
- [`defectos-de-uso-real`](../odd/tasks/defectos-de-uso-real.md) — defectos que destapó usar la librería de verdad.
- [`sin-compatibilidad-borrar-deprecados`](../odd/tasks/sin-compatibilidad-borrar-deprecados.md) — sin compatibilidad entre versiones: borrar los deprecados.

### Componentes

- [`colors-badge-card`](../odd/tasks/colors-badge-card.md) — colores semánticos, `Badge`, `Avatar` y densidad «card» de la tabla.
- [`kapiuara-components-parity`](../odd/tasks/kapiuara-components-parity.md) — paridad de componentes para completar el design system.
- [`kapiuara-menu-button`](../odd/tasks/kapiuara-menu-button.md) — el botón de menú.
- [`kapiuara-bulkbar-collapsing-header`](../odd/tasks/kapiuara-bulkbar-collapsing-header.md) — barra de acciones masivas y encabezado de página colapsable.
- [`kapiuara-liveness-select-portal`](../odd/tasks/kapiuara-liveness-select-portal.md) — pasada de vida, `Select` propio y demo de portal.
- [`input-group`](../odd/tasks/input-group.md) — adornos de input y `InputGroup`.
- [`dialogs-async-select`](../odd/tasks/dialogs-async-select.md) — diálogos imperativos y select asíncrono/creable.
- [`alerts-files-notifications`](../odd/tasks/alerts-files-notifications.md) — diálogos imperativos a la par de un front real, visor de archivos y campana de avisos.
- [`tree-taginput`](../odd/tasks/tree-taginput.md) — árbol y campo de varios valores.
- [`checklist-generico`](../odd/tasks/checklist-generico.md) — lista tildable genérica con buscador, Shift + click y teclado.
- [`edge-tab`](../odd/tasks/edge-tab.md) — `KapiEdgeTab`, el marcador de borde.
- [`kapi-chat`](../odd/tasks/kapi-chat.md) — la familia de componentes de chat.
- [`rail-y-composer-de-chat`](../odd/tasks/rail-y-composer-de-chat.md) — rail que avisa que hay más y composer de chat con forma de formulario.
- [`kapi-masonry`](../odd/tasks/kapi-masonry.md) — `KapiMasonry`, grilla de alturas distintas.
- [`hook-zoom-rueda`](../odd/tasks/hook-zoom-rueda.md) — `useWheelZoom`, zoom con Ctrl + rueda.
- [`header-colapsable-animado`](../odd/tasks/header-colapsable-animado.md) — el header colapsable vuelve a animar sin recortar el scroll.
- [`arbol-resaltado-y-desborde`](../odd/tasks/arbol-resaltado-y-desborde.md) — el resaltado sangrado del árbol y el desborde del panel.
- [`panel-mini`](../odd/tasks/panel-mini.md) — panel plegado en modo mini.
- [`nav-badges`](../odd/tasks/nav-badges.md) — badges de atención en el rail y los paneles de navegación.
- [`movil-barra`](../odd/tasks/movil-barra.md) — menús y barra de la tabla en el celular, y peso del CSS.
- [`chrome-familia`](../odd/tasks/chrome-familia.md) — chrome de app compartido para que todos los sistemas sean de la misma familia.
- [`toolbar-y-boton-cargando`](../odd/tasks/toolbar-y-boton-cargando.md) — slot `toolbar` en `KapiTable` y `loading` en `KapiButton`.
- [`select-partes`](../odd/tasks/select-partes.md) — partir `KapiSelect` en partes testeables.

### Tabla y búsqueda

- [`v2table-enhancements`](../odd/tasks/v2table-enhancements.md) — paginación, orden manual, carga y fila expandible en la tabla nativa.
- [`table-row-groups`](../odd/tasks/table-row-groups.md) — grupos de filas en `KapiTable`, y guía de acento y modo oscuro.
- [`tabla-liviana`](../odd/tasks/tabla-liviana.md) — tabla sólo de lectura que no arrastra lo pesado de `KapiTable`.
- [`tabla-partes`](../odd/tasks/tabla-partes.md) — terminar de partir `KapiTable` en partes.
- [`tabla-columnas-fijas`](../odd/tasks/tabla-columnas-fijas.md) — el difuminado respeta las columnas fijas, y el usuario las fija.
- [`tabla-fijado-ambos-lados`](../odd/tasks/tabla-fijado-ambos-lados.md) — fijar columnas al inicio o al final.
- [`seleccion-por-condicion`](../odd/tasks/seleccion-por-condicion.md) — seleccionar filas por condición.
- [`busqueda-libre-por-campo`](../odd/tasks/busqueda-libre-por-campo.md) — búsqueda libre por el campo elegido.
- [`operadores-en-busqueda-facetada`](../odd/tasks/operadores-en-busqueda-facetada.md) — operadores opcionales en la búsqueda facetada.

### Tokens, tema y marca

- [`css-tokens`](../odd/tasks/css-tokens.md) — endurecer los tokens CSS.
- [`tokens-single-source`](../odd/tasks/tokens-single-source.md) — una sola fuente de verdad de tokens (`@kapiuara/tokens`).
- [`tokens-de-datos`](../odd/tasks/tokens-de-datos.md) — una paleta para gráficos, personalizable como el resto del tema.
- [`temas-personalizables`](../odd/tasks/temas-personalizables.md) — otro producto sobre el mismo design system.
- [`marca-forma-y-tipografia`](../odd/tasks/marca-forma-y-tipografia.md) — forma, tipografía de titulares y huecos de la raíz.
- [`radios-tematizables`](../odd/tasks/radios-tematizables.md) — radios tematizables.
- [`radios-de-caja`](../odd/tasks/radios-de-caja.md) — sacar la casilla y el textarea del tier de controles.
- [`familia-coherente`](../odd/tasks/familia-coherente.md) — que todo se vea de la misma familia.
- [`institucion-abierta`](../odd/tasks/institucion-abierta.md) — la institución es un parámetro, no una lista cerrada.
- [`libreria-sin-institucion`](../odd/tasks/libreria-sin-institucion.md) — la librería no es de ninguna institución (0.44.0).

### CSS, movimiento y rendimiento

- [`css-por-componente`](../odd/tasks/css-por-componente.md) — CSS opt-in por componente.
- [`motion-unification`](../odd/tasks/motion-unification.md) — unificar el movimiento.
- [`positioning-engine`](../odd/tasks/positioning-engine.md) — un solo motor de posicionamiento.
- [`overlay-dialog-and-stack-guards`](../odd/tasks/overlay-dialog-and-stack-guards.md) — portal de overlays dentro de diálogos y guardas de la pila de offcanvas.
- [`perf-and-offline`](../odd/tasks/perf-and-offline.md) — mejoras rápidas de rendimiento y soporte offline.
- [`roboto-rendimiento`](../odd/tasks/roboto-rendimiento.md) — Roboto por defecto, demo liviana y guía de rendimiento.
- [`red-de-geometria-y-estados`](../odd/tasks/red-de-geometria-y-estados.md) — red de tests de geometría y estados.

### Demo

- [`demo-generico`](../odd/tasks/demo-generico.md) — demo genérico.
- [`demo-usa-el-design-system`](../odd/tasks/demo-usa-el-design-system.md) — el demo usa el design system que ya tiene.
- [`demo-con-primitivas`](../odd/tasks/demo-con-primitivas.md) — las pantallas del demo se construyen con primitivas, no con divs.
- [`pantallas-alcanzables`](../odd/tasks/pantallas-alcanzables.md) — pantallas del demo alcanzables navegando.
- [`pantallas-digesto`](../odd/tasks/pantallas-digesto.md) — las dos pantallas de un buscador de normativa en el demo.
- [`tramites-demo`](../odd/tasks/tramites-demo.md) — pantalla de trámites de punta a punta en el demo.
- [`tests-de-personas-y-portal`](../odd/tasks/tests-de-personas-y-portal.md) — tests clic a clic de las pantallas de Personas y Portal.
- [`pulido-tras-prueba-del-demo`](../odd/tasks/pulido-tras-prueba-del-demo.md) — pulido tras la prueba del demo.
- [`segunda-tanda-del-pulido`](../odd/tasks/segunda-tanda-del-pulido.md) — segunda tanda del pulido.

### Tests y CI

- [`ci-and-ds-fixes`](../odd/tasks/ci-and-ds-fixes.md) — gate de CI y arreglos del design system.
- [`dom-coverage`](../odd/tasks/dom-coverage.md) — un test DOM por componente interactivo.
- [`visual-regression`](../odd/tasks/visual-regression.md) — regresión visual del catálogo contra baselines.
- [`gate-de-ancho-de-celular`](../odd/tasks/gate-de-ancho-de-celular.md) — gate de ancho de celular, y el rail que encontró.

### Pulido y backlogs de revisión

- [`ds-hardening`](../odd/tasks/ds-hardening.md) — endurecimiento tras la auditoría, tanda 2.
- [`ds-quick-wins`](../odd/tasks/ds-quick-wins.md) — mejoras rápidas de la auditoría de fronts.
- [`ds-polish`](../odd/tasks/ds-polish.md) — plurales por locale, meses de `Intl` y entrada de CSS por capas.
- [`ui-forms-audit`](../odd/tasks/ui-forms-audit.md) — auditoría de UI, formularios primero.
- [`ui-review-backlog`](../odd/tasks/ui-review-backlog.md) — backlog de la revisión de UI.
- [`review-backlog-closeout`](../odd/tasks/review-backlog-closeout.md) — cierre del backlog de revisión.
- [`ergonomia-kapiuara`](../odd/tasks/ergonomia-kapiuara.md) — ergonomía de la librería y cierre de la migración de un portal.

### Adopción, migración y consumidores

- [`adopcion`](../odd/tasks/adopcion.md) — arreglar lo que encontró la auditoría de adopción.
- [`adopcion-pendientes`](../odd/tasks/adopcion-pendientes.md) — lo que quedaba pendiente de esa auditoría.
- [`adopcion-full-en-prod`](../odd/tasks/adopcion-full-en-prod.md) — dejar la librería en condiciones de usarse completa en cuatro fronts.
- [`libreria-lista-para-adoptar`](../odd/tasks/libreria-lista-para-adoptar.md) — dejar la librería lista para adoptar de verdad.
- [`libreria-reemplaza-los-fronts`](../odd/tasks/libreria-reemplaza-los-fronts.md) — que la librería pueda reemplazar cualquier front de una institución (relevamiento de once fronts).
- [`migracion-portal-mantine`](../odd/tasks/migracion-portal-mantine.md) — migración de un portal de Mantine a `@kapiuara/ui`.
- [`release-0-28-y-consumidores-al-dia`](../odd/tasks/release-0-28-y-consumidores-al-dia.md) — publicar la 0.28.0 y poner los consumidores al día.
- [`huecos-consumidores-049`](../odd/tasks/huecos-consumidores-049.md) — huecos que encontraron tres consumidores reales (0.49.0).

### Renombres

- [`rename-to-kapiuara`](../odd/tasks/rename-to-kapiuara.md) — de `capy` a `kapiuara`, y baja del nombre «Suave».
- [`kapi-code-prefix`](../odd/tasks/kapi-code-prefix.md) — prefijo de código corto: `Kapiuara*` → `Kapi*`.
