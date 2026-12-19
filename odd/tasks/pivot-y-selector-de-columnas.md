# KapiPivot y KapiColumnPicker (2.42.0)

Objetivo: dos componentes genéricos para reportes. Rama `feat/pivot-y-selector-de-columnas`, sobre la 2.41.0. Entrega: un PR después del de la 2.41.0. Tests: vitest enfocado; visual en Docker.

## Specs

- **S1** Panel de campos «(dimensiones y medidas, con buscador) y cuatro zonas: Filas, Columnas, Medidas, Filtros».
- **S2** «Se arrastra un campo a una zona, se reordena dentro de la zona y se pasa de una a otra. Con teclado y en el teléfono tiene que poder hacerse lo mismo con un menú "Agregar a…".»
- **S3** «Tabla con encabezado de columnas agrupado por nivel (celdas unidas), filas jerárquicas que se abren y cierran, subtotal en el padre, fila Total y primera columna fija.»
- **S4** «Filtro por dimensión: lista de valores con buscador, elegir varios, todos o ninguno.»
- **S5** «Controlado: value = { rows, columns, measures, filters } por clave de campo, onChange; data, dimensions [{key,label}], measures [{key,label}]; toolbarActions para exportar; emptyMessage; labels. Rendimiento con unas 50.000 filas.»
- **S6** «Chips ordenables. Cada chip es una columna elegida; al tocarlo se abre su filtro según el tipo: texto (contiene, es igual, vacío), número y fecha (desde, hasta), opciones (varias).»
- **S7** «El chip muestra el filtro puesto, por ejemplo "Ciclo lectivo: 2026, 2027". Buscador para agregar columnas, quitar, y reordenar arrastrando o con teclado.»
- **S8** «Controlado: value = [{ key, filter? }], columns = [{ key, label, type, options? }]. Más una función pura exportada que aplique los filtros a las filas.»
- **S9** «Sin textos propios de» una institución «ni dependencias» de la app que lo pide.

## Tasks

- [x] T1 Lógica del cubo y de los filtros de columna (S3, S4, S5, S8) · en línea
- [x] T2 Chip arrastrable compartido y `KapiPivot` (S1–S5, S9) · en línea
- [x] T3 `KapiColumnPicker` (S6–S9) · en línea
- [x] T4 Contratos del repo, demo, README, changelog, capturas · en línea

## Log

- L1 (2026-12-19) Pedido de la sesión que migra los reportes de un consumidor; las specs citan su texto.
- 2026-12-19 La otra sesión confirmó el contrato y sumó: el texto ignora mayúsculas y acentos, y una clave vieja en `value` no rompe.
- 2026-12-19 Hallazgo: un select dentro de un popover lo cerraba; corregido en `useDismiss` con `nestedDismiss.test.tsx`.
- 2026-12-19 Se probó en Chrome: arrastre con mouse, filtro, y el ancho de 390px sin desborde.
- Pendiente: revisión, publicación (la decide el dueño del repo) e integración en el consumidor.
- 2026-12-19 La 2.42.0 se publicó. El consumidor la probó y pidió cinco ajustes, que van en la 2.43.0: comillas configurables, más operadores y «vacío» en números y fechas, ordenar por encabezado, esconder los campos con la cuenta «N de M» en cada filtro, y la misma dimensión en filas y en columnas.
