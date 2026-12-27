# Pendientes — kapiuara

Qué falta en la librería, y nada más. Es el único archivo de pendientes: lo hecho está en los CHANGELOG
y en `odd/tasks/`, y la versión larga de este documento (con lo cerrado y sus mediciones), en git antes
del 2026-12-26. Al cerrar un punto se borra de acá.

Verificado contra el código el 2026-12-26 (`@kapiuara/ui` 2.62.0).

## Dónde quedamos (2026-12-26)

Publicado: `@kapiuara/ui` 2.62.0. **A medio camino: la 2.63.0**, en la rama `feat/fechas-iso`, sin PR ni publicar.

- Hecho en la rama: fechas en texto (`valueType="iso"` en `KapiDatePicker` y `KapiDateRangePicker`,
  `parseIsoDate`, `formatIsoDate`) y el motivo debajo del campo cuando una fecha tipeada no se acepta.
- Para cerrarla: regresión visual con su sello (cambió el demo), PR, CI, tag `ui-v2.63.0` y aviso a los
  sistemas, que pueden borrar sus envoltorios de fecha (hay cuatro en tres sistemas).

## Lo que sigue, por orden

Sale de mirar el código de los sistemas que usan la librería.

1. **Tabla con buscador y filtros propios.** Un sistema la envuelve en 67 archivos: buscador arriba, filtros
   cuyas opciones salen de las filas y «nada coincide» aparte de «no hay datos». `KapiTable` ya filtra por
   texto; faltan los filtros por columna y encontrar las palabras en cualquier orden.
2. **Grupo de tarjetas para elegir una.** Con `KapiCheckCard` cada app arma el grupo, el `name` y la conversión
   del valor a texto.
3. **Diagrama de flujo con volúmenes** (el grosor de la línea es la cantidad). Un solo sistema lo dibujó a mano.
4. **`docs/roadmap-app-de-gestion.md` está viejo:** marca como faltantes cosas que ya existen (la dona es
   `KapiPieChart`; también hay tabla dinámica, `KapiPivot`). Actualizarlo o borrarlo.

## Esperan un caso de uso

- **`KapiEdgeTab` tapa contenido y no reserva su espacio.** Ninguna app lo usa. No puede copiar a
  `KapiContextSlot`, que publica una variable que lee la cáscara: se usa suelto, y una variable CSS
  hereda hacia abajo, nunca hacia arriba (`docs/integracion.md`). La variante anclada al rail está
  descartada: duplicaría el botón de reabrir del panel.
- **Página con la tabla al alto restante.** Falta una pantalla concreta que fije cabecera, filtros y pie.

## Mejoras

- **El header mide mutando el DOM** en los cambios reales (`odd/tasks/el-header-mide-mutando-el-dom.md`).
  Pide rediseñar el cálculo del alto colapsado.

## Peso del CSS

`kapi.css` mide 63.470 bytes comprimido y su techo es 63.600 (`scripts/check-package.mjs`). El techo es
una alarma: cuando entra un componente que lo justifica se sube ~3% sobre lo medido. Recortar no rinde,
medido el 2026-12-26: unificar los textos ocultos ahorra 173 bytes, y sacar todos los anillos de foco
propios, 466.
