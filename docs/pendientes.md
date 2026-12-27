# Pendientes — kapiuara

Qué falta en la librería, y nada más. Es el único archivo de pendientes: lo hecho está en los CHANGELOG
y en `odd/tasks/`, y la versión larga de este documento (con lo cerrado y sus mediciones), en git antes
del 2026-12-26. Al cerrar un punto se borra de acá.

Verificado contra el código el 2026-12-26 (`@kapiuara/ui` 2.60.0), salvo donde dice lo contrario.

## Decisiones del dueño

Ninguna es urgente ni frena a nadie.

| Decisión                                 | Por qué hace falta decidir                                                                                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Qué es tema y qué es marca               | Si algo se reserva (la escala de radios, las recetas de sombra), alcanza con una lista de tokens no pisables: `KapiBrandTokens` ya filtra por prefijo |
| `institution` obligatorio                | Hoy omitirlo es legal y nada avisa. Obligarlo rompe a quien no tiene marco institucional                                                              |
| Una sola barra inferior                  | `KapiRail` en el celular y `KapiBottomNav` hacen lo mismo (`odd/tasks/familia-coherente.md`, T5)                                                      |
| Valores que no son texto en `KapiSelect` | Cambia el tipo de `value` y de `onChange`                                                                                                             |

El registro de qué color usa cada sistema no va acá: es de la institución, no de la librería.

## Esperan un caso de uso

- **`KapiEdgeTab` tapa contenido y no reserva su espacio.** Ninguna app lo usa. No puede copiar a
  `KapiContextSlot`, que publica una variable que lee la cáscara: se usa suelto, y una variable CSS
  hereda hacia abajo, nunca hacia arriba (`docs/integracion.md`). La variante anclada al rail está
  descartada: duplicaría el botón de reabrir del panel.
- **Página con la tabla al alto restante.** Falta una pantalla concreta que fije cabecera, filtros y pie.

## Mejoras

- **Barra de herramientas fija al scrollear** en `KapiToolbar` (`KapiBulkBar` ya lo hace).
- **Buscador en `KapiTree`** y foco inicial en el buscador de `KapiActionList`.
- **`KapiTimeline` usa el índice como `key`:** al insertar un ítem arriba, los de abajo pierden su estado.
- **`KapiBlockEditor`:** un error que llega mientras se escribe se anuncia sin decir de qué bloque es
  (`@kapiuara/forms` ya lo resolvió con `errorIn`).
- **El header mide mutando el DOM** en los cambios reales (`odd/tasks/el-header-mide-mutando-el-dom.md`).
  Pide rediseñar el cálculo del alto colapsado.

Anotado al publicar cada versión y **sin volver a comprobar**:

- `KapiVariableText`: dos `Ctrl+Z` en menos de 150 ms, y reabrir la lista en menos de 120 ms.
- `KapiVersionHistory`: si se borra una versión mientras se compara, su nombre queda en «…».
- `KapiBlockEditor`: deshabilitarlo con el foco en un botón manda el foco al `body`.
- `KapiSettingsMatrix`: una celda propia no recibe la descripción de su fila.
- «Marcar todas como leídas» en la campana: alto táctil en el celular.

## Peso del CSS

`kapi.css` mide 63.402 bytes comprimido y su techo es 63.600 (`scripts/check-package.mjs`). El techo es
una alarma: cuando entra un componente que lo justifica se sube ~3% sobre lo medido. Recortar no rinde,
medido el 2026-12-26: unificar los textos ocultos ahorra 173 bytes, y sacar todos los anillos de foco
propios, 466.
