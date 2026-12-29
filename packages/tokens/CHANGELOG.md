# Changelog — @kapiuara/tokens

## 1.7.0 — 2026-12-29

### Agregado

- **`--kapi-pageheader-pad-y` (20px) y `--kapi-pageheader-title-fs` (`var(--kapi-fs-4xl)`)**: el
  relleno vertical y el tamaño del título del encabezado de página. El relleno sigue a la densidad
  (16px en `compact`, 24px en `comfortable`); el título no, porque es tipografía y no espacio.
- **Fondo de la página desde el primer momento**: con `data-theme` en el `<html>` (`light`, `dark` o
  `system`), la página toma el fondo y el `color-scheme` del tema antes de que monte la app, sin el
  destello blanco. Sin ese atributo no toca nada, y la especificidad es cero: el fondo propio de la
  app siempre gana.

### Arreglado

- `--kapi-danger` en oscuro pasa de `#f06a8a` a `#f1708f`: sobre `--kapi-surface` daba 4,39:1 y ahora 4,58:1.

## 1.6.0 — 2026-12-08

### Cambiado

- **Las sombras y los velos (`--kapi-shadow-*`, `--kapi-scrim*`, `--kapi-edge-shade`) derivan de
  `--kapi-ink` en claro** (`color-mix` con transparente; las profundas oscurecen antes la tinta al
  40% con negro), en vez de un color fijo. Con la tinta por defecto se ven casi igual; con la de un
  marco institucional toman su matiz. En oscuro siguen en negro neutro, y las de elementos
  coloreados siguen al primario.

## 1.5.0 — 2026-12-07

### Agregado

- **`--kapi-mark` y `--kapi-indicator`**: el color de marca (la franja del marco) y el de los
  indicadores del activo, separados del primario. Valen `var(--kapi-primary)` y `var(--kapi-mark)`,
  así que sin marca propia nada cambia.

## 1.4.0 — 2026-12-06

### Agregado

- **Pasos de sección `--kapi-space-2xl` (48px) y `--kapi-space-3xl` (88px)**: el relleno de una
  portada o una franja de página. `@kapiuara/ui` los baja en un teléfono.
- **`--kapi-height-card` (160px)**: el alto de una espera o un vacío dentro de una tarjeta.

## 1.3.0 — 2026-12-06

### Agregado

- **Anchos con nombre de uso: `--kapi-width-narrow` (420px), `--kapi-width-form` (620px) y
  `--kapi-width-reading` (720px)**: un formulario corto o un aviso, un formulario de una columna y la
  medida de lectura de un texto largo. Los usan los `maxWidth`/`contentWidth` con nombre de
  `@kapiuara/ui`.
- **Altos con nombre de uso: `--kapi-height-row` (64px), `--kapi-height-panel` (`min(52vh, 460px)`)
  y `--kapi-height-viewer` (`min(70vh, 640px)`)**: el piso de una fila de estado, un visor dentro de
  una tarjeta y el visor principal de una página.

## 1.2.0 — 2026-12-06

### Agregado

- **`--kapi-scroll-offset` (12px)**: el aire arriba de un destino de ancla (un título al que salta
  un enlace `#seccion` o el índice), para que no quede pegado al borde ni debajo de una cabecera
  pegajosa. Una app con cabecera sticky lo sube a su alto.
- **Escala de interlineado `--kapi-lh-tight` (1.25), `--kapi-lh-normal` (1.5), `--kapi-lh-relaxed`
  (1.65) y `--kapi-lh-loose` (1.8)**: títulos, interfaz, prosa y lectura larga de un texto normativo.
  No cambian con el tema.
- **`--kapi-code-variable`**: el color de las variables en el código resaltado (`$HOME`, `$x`,
  `--var`), con override oscuro; AA sobre el fondo del código y la tarjeta en los dos temas, como el
  resto de la paleta `--kapi-code-*`.

## 1.1.0 — 2026-12-06

### Agregado

- **`--kapi-fs-5xl` (36px)**: un tamaño de exhibición encima de `--kapi-fs-4xl`, para el título de
  una portada o una página de presentación. No cambia con el tema ni con la densidad, como el resto
  de la escala tipográfica.

## 1.0.2 — 2026-12-05

Igual que la `1.0.1` más los arreglos del script de release y sus tests. La `1.0.0` y la `1.0.1` se
taggearon y **ninguna llegó a publicarse**: el gate corre `pnpm check` sobre los tres paquetes a la
vez, y cada arreglo movía `HEAD` e invalidaba el tag ya creado. Mover un tag no se hace, así que las
dos quedan superadas y el número que sale al registro es este.

La causa de fondo era de orden, y quedó arreglada en el script: taggear antes de saber si el gate
pasa quema un número por iteración. Ahora `--dry-run` corre el gate completo sin exigir el tag, así
que el orden sano es dry-run hasta verde, taggear, publicar.

## 1.0.1 — 2026-12-05

Igual que la `1.0.0` más el arreglo de lint de `KapiTable`. La `1.0.0` se taggeó y **no llegó a
publicarse**: el gate del release corre `pnpm check` sobre los tres paquetes a la vez —comparten
tokens y lockfile— y estaba en rojo desde el 2026-11-28 por un warning en `@kapiuara/ui`. Mover un
tag no se hace, así que la `1.0.0` queda superada y el número que sale al registro es este.

## 1.0.0 — 2026-12-05

**Primera versión mayor.** No cambia ningún token: cambia el contrato de versionado. Desde acá, un
token que se renombra o se borra exige subir el major, que es lo que corresponde cuando lo que se
publica es el vocabulario del que dependen los demás paquetes.

El fundamento es que **este paquete no rompió nunca**: nueve versiones publicadas y ninguna entrada
de «rompe» en este changelog. La 1.0 no promete estabilidad nueva, reconoce la que ya tenía.

Para quien lo consume desde npm, el caret pasa a servir: en `0.x` sólo admitía parches, así que los
minors no llegaban solos. `@kapiuara/ui` no se entera, porque lo toma por `workspace:*` e inlinea su
CSS en el build.

## 0.9.0

### Agregado

- **Paleta de resaltado de sintaxis `--kapi-code-*`:** `keyword`, `string`, `number`, `comment`,
  `function`, `type`, `property` y `punctuation`, con override oscuro, más `--kapi-code-bg` (el
  fondo del bloque de código, `var(--kapi-surface)`). Cada color pasa AA (4.5:1) sobre el fondo del
  código y sobre la card en los dos temas, verificado en `src/tokens.test.ts`. Existe porque los
  consumidores inventaban tokens que no había para colorear su highlighter. Quedan 192 tokens, 107
  con override oscuro.

## 0.8.0

### Cambiado

- **Neutros del tema oscuro más claros**, con más distancia entre capas: `--kapi-bg` `#1e1c29`,
  `--kapi-card` `#292636`, `--kapi-surface` `#332f42`, `--kapi-soft` `#272435`, `--kapi-line`
  `#3f3c51`, `--kapi-border` `#403d54` y `--kapi-border-control` `#7c7790` (sigue en 3:1 sobre las
  superficies). `--kapi-muted` (`#ada8c6`) y `--kapi-muted-2` (`#a6a1c2`) suben para seguir en AA
  sobre las superficies nuevas, incluidas las píldoras de contador, que usan `--kapi-border` de fondo.

### Agregado

- **Banda de marca** `--kapi-band-bg` / `--kapi-band-fg`, con override oscuro: el lado de color de un ingreso o
  una portada. En claro es el acento pleno; en oscuro se hunde en el fondo, sin el corte brusco contra la página.
- **Escala de anchos de columna** `--kapi-width-sm` (640px), `--kapi-width-md` (880px), `--kapi-width-lg`
  (1180px) y `--kapi-width-xl` (1440px), sin override oscuro. La nombran `contentWidth` de `KapiAppFrame` y
  `maxWidth` de `KapiAppBar`. `@kapiuara/ui` 0.41.0 ya la trae inlineada en su CSS.
- **Escala de control de cinco pasos**: `--kapi-ctl-h-xs` (24px) y `--kapi-ctl-h-xl` (56px) a los lados de
  `sm`/`md`/`lg`, con su valor en cada densidad (compact 20/48, comfortable 28/60), y `--kapi-ctl-h-md`, alias de
  `--kapi-ctl-h` para nombrar los cinco pasos igual. `sm`, `md` y `lg` no cambian.
- **Espacios con nombre** `--kapi-space-xs` … `--kapi-space-xl` (10 · 12 · 16 · 20 · 32 px, los de Mantine), alias de la
  escala numérica, y `--kapi-space-16` (32px), el paso que le faltaba a `xl`.

## 0.7.0

### Agregado

- **`--kapi-on-scrim`**: la tinta sobre un scrim (barra y leyenda del visor de imágenes). Los scrims son
  oscuros en los dos temas, así que es blanca en ambos y no lleva override.

## 0.6.0

### Agregado

- **`--kapi-border-control`**: el borde de un control (casilla, radio, interruptor), con su
  override oscuro. `--kapi-border` separa superficies y sobre blanco da 1.13:1; este cruza el 3:1
  que WCAG 1.4.11 pide para un componente que se puede tocar (claro 3.04:1), conservando el tono
  del tema.

## 0.4.0

### Cambiado

- **El color de marca pasa de 238,7° a 252°** (`--kapi-primary`: `#5457e0` → `#6c4fdf` en claro,
  `#8487f2` → `#967ff2` en oscuro), y la rampa secuencial `--kapi-seq-*` se rotó al mismo tono porque
  tenía el primario escrito literal en su parada central. **Cambia la cara de todo lo que consuma
  estos tokens.**

  El tono viejo era el mismo decimal que el `indigo-500` de Tailwind, pero el motivo del cambio no es
  parecerse a algo: 238,7° dejaba al primario FUERA de su propia familia —los neutros (`--kapi-bg`
  253,3°, `--kapi-ink` 251,1°) y las 68 sombras violetas viven en 245–253°— y a sólo 32° de
  `--kapi-info` (206,8°), el par más cercano de la paleta y el que más se cruza en pantalla. A 252°
  queda en el centro de su familia y la separación con `info` sube a 45°.

  La luz no se eligió, se resolvió. En claro, para que el contraste quede igual que antes: 5,50 de
  blanco sobre el primario y 4,96 sobre el fondo. En oscuro manda otra restricción: `--kapi-series-1`
  es `var(--kapi-primary)` y la paleta categórica exige una banda de L OKLab (0,48–0,67), así que el
  valor oscuro iguala la L del anterior (0,6693) y el contraste queda en 5,31.

## 0.3.0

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
