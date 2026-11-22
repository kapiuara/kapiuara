# Changelog — @kapiuara/tokens

## No publicado

### Cambiado

- `--kapi-font`: `"Roboto Variable", "Roboto", system-ui, sans-serif` (antes Nunito). La app carga la fuente
  con `@fontsource-variable/roboto`.

### Agregado

- **Paleta de datos** para gráficos (149 → 163; con override oscuro, 83 → 95): `--kapi-series-1` a
  `--kapi-series-8` para categorías, `--kapi-seq-1` a `--kapi-seq-5` para una escala continua, y
  `--kapi-chart-surface` para el fondo. `--kapi-series-1` es `var(--kapi-primary)`, así que la
  primera serie sigue al tema; `--kapi-chart-surface` es `var(--kapi-card)` y por eso no necesita
  override oscuro. Los otros siete colores están elegidos para seguir distinguiéndose con
  daltonismo, y eso **lo verifica un gate**, no la buena voluntad: `checkSeriesPalette` en
  `@kapiuara/ui` mide la separación sobre la PEOR de protanopía y deutanopía —no sobre el
  promedio—, más croma mínimo, banda de luminosidad por tema y colores repetidos;
  `checkSequentialRamp` exige que la rampa no vuelva atrás ni tenga dos pasos que se lean como uno.
- `--kapi-shadow-footer` (163 → 164; con override oscuro, 95 → 96): la sombra hacia arriba de una
  barra de acciones al pie, pareja de `--kapi-shadow-header`. La usa el pie de `KapiModal size="full"`.

## 0.2.0

### Agregado

- **Cuatro tokens de radio nuevos** (145 → 149), todos sin override oscuro, así que los 83 que
  cambian con el tema no se mueven:
  - `--kapi-radius-surface` (18px): el radio de las superficies flotantes (modal, toast, caja de
    carga), que es un tier aparte de la escala de controles.
  - `--kapi-radius-squircle` (32%): la forma de los controles cuadrados de lado fijo (avatares,
    botón flotante). En porcentaje escala con el control, y un tema puede llevarlo a `50%` para
    volverlos círculos.
  - `--kapi-radius-box` (10px): la forma de los controles que son una caja, donde una pastilla está
    mal. Hoy lo usa el textarea.
  - `--kapi-radius-check` (6px): la esquina de la casilla, que ya no sigue a `--kapi-radius-xs`
    porque ése lo comparten quince esquinas chicas de chrome genérico.
- Este CHANGELOG, que no existía. La `0.1.0` se publicó sin él.

### Sin cambios

- Ningún token se borró ni cambió de valor: el salto es puramente aditivo. Un consumidor de la
  `0.1.0` puede subir sin tocar nada.

## 0.1.0

Primera publicación: 145 tokens `--kapi-*` (claro y overrides de tema oscuro), el CSS y su espejo
tipado. El detalle de las familias está en el README.
