# Pendientes — kapiuara

Qué falta en la librería, y nada más. Es el único archivo de pendientes: lo hecho está en los CHANGELOG
y en `odd/tasks/`, y la versión larga de este documento (con lo cerrado y sus mediciones), en git antes
del 2026-12-26. Al cerrar un punto se borra de acá.

Verificado contra el código el 2026-12-27 (`@kapiuara/ui` 2.67.0).

## Esperan un caso de uso

- **`KapiEdgeTab` tapa contenido y no reserva su espacio.** Ninguna app lo usa. No puede copiar a
  `KapiContextSlot`, que publica una variable que lee la cáscara: se usa suelto, y una variable CSS
  hereda hacia abajo, nunca hacia arriba (`docs/integracion.md`). La variante anclada al rail está
  descartada: duplicaría el botón de reabrir del panel.
- **Página con la tabla al alto restante.** Falta una pantalla concreta que fije cabecera, filtros y pie.
- **Diagrama de flujo con volúmenes** (el grosor de la línea es la cantidad). Un solo sistema lo dibujó, en
  130 líneas propias: entra cuando lo pida un segundo.
- **Pedidos viejos de una migración, sin nadie que los espere hoy:** `KapiTabs` con aspecto `underline`,
  `KapiToc` con un contenedor de scroll propio, `KapiStack`/`KapiCluster` con `render`, `KapiBadge` con sólo
  borde, `copyText` público y un interruptor de tema suelto.

## Decisiones del dueño

- **Editor de texto enriquecido:** pide sumar una dependencia, y la librería no tiene ninguna. Hoy está
  `KapiBlockEditor`.

## Mejoras

- **El chip de `KapiSelect` con buscador mide de más:** unos 118px sobre su valor en escritorio y 150 al
  tacto. Su campo aporta los ~20 caracteres de un `<input>` aunque tenga `contain: inline-size`. Achicarlo
  a su valor deja 34px para escribir: hay que decidir el ancho del campo mientras se busca.
- **El teclado del celular no se probó en un teléfono real:** si tapa el campo o los botones fijos al pie.
- **El header mide mutando el DOM** en los cambios reales (`odd/tasks/el-header-mide-mutando-el-dom.md`).
  Pide rediseñar el cálculo del alto colapsado.

## Peso del CSS

`kapi.css` mide 63.736 bytes comprimido y su techo es 65.650 (`scripts/check-package.mjs`). El techo es
una alarma: cuando entra un componente que lo justifica se sube ~3% sobre lo medido. Recortar no rinde,
medido el 2026-12-26: unificar los textos ocultos ahorra 173 bytes, y sacar todos los anillos de foco
propios, 466.
