# Tokens de datos: una paleta para gráficos, personalizable como el resto del tema

Objetivo: que `@kapiuara/ui` pueda colorear gráficos sin reusar los colores de estado, y que esa
paleta se personalice desde el tema igual que los demás colores.
Rama `feat/tokens-de-datos`. Entrega: `stacked-to-main`. Runner: `pnpm check` (vitest, proyectos
`logic` y `dom`) + `pnpm --filter @kapiuara/ui test:visual`.

## Specs

- **S1 — Gráficos nativos, sin dependencias.** Pedido del usuario: «hay que ver las cosas para poder
  sorpotar tood tipo de graficos nativos. eso es posible no?». Los gráficos se dibujan con SVG
  propio; no entra ninguna dependencia de runtime (regla de CLAUDE.md: cero dependencias).
- **S2 — La paleta es parte de la personalización del tema.** Pedido del usuario: «la idea es tener
  mas lo del os oxclores o sea poder personalzialo y lso grafios entran en esto tmb». La paleta de
  series se personaliza por el mismo camino que los otros colores (`KapiThemeColors` /
  `deriveTheme`), no por un mecanismo aparte.
- **S3 — Los colores de estado NO se reusan como series.** `success`, `warning`, `danger` e `info`
  significan algo; una serie pintada de `danger` dice «esto está mal» cuando no lo está. La paleta
  categórica es una familia nueva.
- **S4 — Orden fijo, nunca ciclado.** La serie N toma siempre el mismo color; un filtro que cambia
  la cantidad de series no repinta a las que quedan. Una novena serie no inventa un color.
- **S5 — Distinguible con daltonismo, verificado por un gate.** Los pares **adyacentes** de la
  rampa categórica se separan con ΔE ≥ 8 en OKLab (×100), medido sobre **la peor de protanopía y
  deutanopía**. Entre 6 y 8 sólo es legal con codificación secundaria, así que el piso duro es 8.
  La **tritanopía se reporta, no se exige**, y la razón es la paleta **clara**: queda en 5,8 contra
  el piso de 8, mientras la **oscura lo pasa** con 8,7. O sea que no es imposible con ocho matices,
  es que la superficie clara no deja lugar. La obligación que genera —etiquetar las series— vive en
  el componente.
  _(Corrige la redacción anterior, que decía que ninguna paleta de ocho matices la pasa. Lo
  encontró el propio gate al endurecer su aserción: el test de tritanopía afirmaba `> 0`, que es
  casi siempre cierto, y al pedirle que fijara el número real salió que el oscuro lo pasa.)_ Para visión normal, el peor par adyacente ≥ 15. Lo verifica un
  test de `pnpm check` sobre la paleta que se publica, no un juicio a ojo.
  _(Corrige la primera redacción de esta spec, que pedía ΔE ≥ 8 bajo los tres tipos: ninguna
  paleta usable lo cumple, y no es lo que exige el método.)_
- **S6 — Claro y oscuro se eligen, no se invierten.** La rampa del tema oscuro son sus propios
  pasos, validados contra la superficie oscura.
- **S7 — Secuencial y divergente.** Además de la categórica: un matiz único claro→oscuro para
  magnitud, y un par divergente con gris neutro al medio para polaridad. Nunca un arcoíris, nunca
  un matiz en el punto medio.
  _(El secuencial entró en T2. El divergente quedó para su propia tarea: necesita su propia pasada
  de validación por brazo y hoy no hay nada que lo use, así que entrar a medio validar sería peor
  que no entrar.)_
- **S8 — Una vista de demo.** Pedido del usuario: «tenems una vista demo de graficos para verlo?».
  Hoy el catálogo tiene 74 rutas y ninguna es de gráficos. La vista entra al catálogo, así que
  entra sola a la regresión visual y al gate de accesibilidad.
- **S9 — El async es del dato, no del gráfico.** Pedido del usuario: «async tmb?». Un gráfico recibe
  filas ya cargadas; el estado de carga se expresa con lo que ya existe (`KapiSkeleton`,
  `aria-busy`). No hay un componente de gráfico async aparte.

## Tareas

- [x] **T1 · Matemática de color: OKLab, simulación de daltonismo y ΔE.** `src/hooks/dataColorLogic.ts`,
      aparte de `colorLogic.ts` porque responde otra pregunta (¿se distinguen dos marcas? contra
      ¿se lee este texto?). OKLab de Ottosson, matrices de Machado-Oliveira-Fernandes (2009)
      severidad 1.0 en sRGB lineal, distancia euclídea ×100. Ruta: inline. Linked: S5.
      RED visto primero; los tests fijan los números que reporta el validador de referencia
      (protan 9.1 y 8.4, mínimo de tritan 5.8), así que un cambio de constante los rompe.
      Ojo: `colorLogic.toLinear` usa el umbral de WCAG (0.03928) y OKLab usa el estándar
      (0.04045); mezclarlos hace los números irreproducibles, y cada módulo usa el de su spec.
- [x] **T2 · Los tokens de datos en `@kapiuara/tokens`.** 8 slots categóricos + 5 pasos
      secuenciales + `--kapi-chart-surface`, claro y oscuro, con el espejo tipado regenerado.
      Ruta: inline. Linked: S3, S4, S6.
      El slot 1 es la marca (`--kapi-primary`), y un test lo fija. La grilla y los ejes NO tienen
      tokens propios: usan `--kapi-divider` y `--kapi-muted`, porque son chrome y no dato — así no
      quedan tokens muertos.
- [x] **T3 · El gate de la paleta.** `src/hooks/seriesPaletteLogic.ts` (reglas puras, sin `node:fs`,
      así un editor de tema puede correrlas sobre una paleta custom) + `seriesPaletteLogic.test.ts`,
      que las aplica a los tokens leídos de disco. 22 tests. Ruta: inline. Linked: S5.
      **Verificado que muerde:** con `--kapi-series-3` cambiado a un amarillo pegado al slot 4, el
      gate falla nombrando «slots 3–4 se juntan con daltonismo: ΔE 0.3, bajo 8». Restaurado.
- [x] **T4 · La paleta dentro de la personalización del tema.** Ruta: inline. Linked: S2.
      Dos piezas. (1) El slot 1 pasó de un hex suelto a `var(--kapi-primary)`: era una copia, así
      que cambiar el acento inline —que es como se personaliza acá— dejaba la serie 1 con el
      violeta viejo. Por referencia la arrastra solo, y como las custom properties resuelven al
      usarse, el bloque oscuro dejó de necesitar su override (95 y no 96 tokens con override).
      (2) `KapiCustomTheme` suma `series?: readonly string[]` y `SERIES_SLOTS`; `deriveTheme`
      emite un `--kapi-series-N` por color dado.
      Dos decisiones que quedaron en el código: un color que no parsea **se saltea y mantiene su
      slot**, porque cerrar el hueco repintaría en silencio las series de atrás, que es justo lo
      que el orden fijo existe para evitar; y `deriveTheme` **no juzga** la paleta —emite lo que
      recibe— porque reportar es de `checkSeriesPalette`, igual que el reporte de contraste no
      esconde el texto ilegible.
      No va en `KapiThemeColors` y es a propósito: ese tipo mapea 1:1 contra `--kapi-<clave>` y
      `COLOR_KEYS` lo recorre asumiendo un color por clave, así que un array ahí rompe el lazo.
      Va al lado de `radii`, que es el otro grupo que no es un color suelto.
      Verificado: 2789 tests y `test:visual` 283/283 con cero baselines movidas.
- [x] **T5 · El primer gráfico (barras) + su ruta de demo.** Ruta: inline. Linked: S1, S8, S9.
      `KapiBarChart` + `barChartLogic.ts` + `KapiBarChart.css`, la vista `ChartsDemo` y la ruta
      `data/graficos` del catálogo (que entra sola a la regresión visual y al gate de axe).
      14 tests de lógica y 14 de DOM, los dos con axe en las dos vistas.
      **Porcentajes y CSS, no SVG:** un gráfico de barras son rectángulos contra una base, y así es
      responsive sin medir el contenedor; un SVG con `viewBox` fijo deforma el texto o pide un
      `ResizeObserver`. Línea y área sí van a necesitar paths.
      El async de S9 no agregó nada: el gráfico recibe filas ya cargadas y el estado de carga se
      expresa con `KapiSkeleton` y `aria-busy`, que ya existen.
- [x] **T6 · El resto de las formas** CERRADA (2026-11-23, `bebe9db`). (línea/área, puntos, sparkline, heatmap). Linked: S1.
      **Tres de las cuatro ya están (auditado el 2026-11-22); queda sólo PUNTOS.**
      - **línea/área — HECHO.** `KapiLineChart` (`24d51dc`), con `area?: boolean` y `areaPath` en
        `lineChartLogic.ts`: el área no es otro componente, es una prop del mismo.
      - **sparkline — HECHO.** `KapiSparkline` (`daa6c47`), con `sparklineLogic.ts` y sus tests.
      - **heatmap — HECHO.** `KapiHeatmap` (`a82c6d4`), con `heatmapLogic.ts` y sus tests.
      - **puntos — FALTA.** No hay dispersión: los `puntos` de `KapiLineChart.tsx:113` son los
        marcadores **sobre la línea** (`linePoints`), no una forma propia, y `KapiLineChart` no
        tiene modo sólo-puntos. Un gráfico de dispersión necesita además dos ejes numéricos, y
        todas las formas de hoy llevan un eje categórico (`categories: readonly string[]`): es
        una forma nueva, no una prop.
      - **HECHO.** `KapiScatterChart` + `scatterLogic.ts`. Su eje **no arranca en cero**, y eso no
        duplica `barScale`: el de una barra TIENE que empezar en cero porque el largo de la barra
        ES el valor; el de una dispersión es una ventana sobre los datos. La tabla trae una fila
        por punto con sus dos coordenadas (para eso el marco acepta ahora `tableRows`).
      - **Torta/dona/radial NO se hicieron, y es la decisión correcta:** la auditoría de T10 midió
        que no aparecen **ni una vez** en `portal`, y el repo ya resuelve «partes de un total» con
        barras apiladas, que además es mejor práctica de dataviz que una torta.

## Log

- **L1 — Pedido original del usuario, verbatim.** «dale si ademas como te digo la idea es tener mas
  lo del os oxclores o sea poder personalzialo y lso grafios entran en esto tmb», después de
  «tenemso buenos graficos ahora? todo tipo de graficos? soportamots todo? async tmb? tenems una
  vista demo de graficos para verlo?» y de aceptar el orden propuesto («¿Arranco por los tokens de
  datos?» → «dale si»).
- **L2 — Estado medido antes de empezar (2026-10-30).** Cero gráficos en el paquete. 74 rutas en el
  catálogo, ninguna de gráficos. 232 tokens en `@kapiuara/tokens`, de los cuales 52 son de color, y
  **cero** de serie o categóricos. Lo más cercano: `KapiStat` (tarjeta de KPI), `KapiProgress`
  (barra y círculo, el único SVG dibujado a mano en `src/`) y `KapiSkeleton`.
- **L3 — Comparación con React Native Paper (MD3), a pedido del usuario.** Su tema MD3 claro tiene
  **32 claves de color** más un `elevation` de 6 niveles, y **cero** claves de gráfico, serie o
  dataviz (fuente: `react-native-paper@5.14.3`, `lib/module/styles/themes/v3/LightTheme.js`). O sea:
  copiar ese modelo no da gráficos. Y en cantidad, kapiuara ya tiene más colores (52 contra 32), así
  que el problema no es el número.
  Lo que MD3 sí tiene y kapiuara no: `secondary` y `tertiary` (tres acentos de marca contra uno),
  los pares `*Container` / `on*` que garantizan contraste por construcción, y los 13 pasos tonales
  por paleta derivados en HCT. kapiuara resuelve lo del contraste por otro lado: `deriveTheme`
  limita la rampa de tinta contra cada superficie que lleva texto, y `buildContrastReport` mide y
  reporta los pares que no cumplen en el editor de tema.
  **Decisión: no se reescribe a tonal de MD3.** Costo: 232 tokens, 74 rutas con baselines, un 0.10.0
  ya publicado que consume ucugestión, más matemática HCT nueva; y lo que compraría —derivación
  coherente con contraste— ya está. Lo que sí se toma de MD3 es la idea de pasos tonales fijos como
  **método interno** de derivación, que no cambia los nombres públicos de los tokens.
  `secondary`/`tertiary` queda **fuera por ahora**: sin un componente que los use son tokens
  muertos. Si el usuario quiere más de una marca personalizable, es su propia tarea.

- **L4 — Cómo se eligió la paleta (2026-10-30).** No a ojo: se partió de los valores de referencia
  ya validados del método de dataviz y se corrió su validador contra las superficies reales de
  kapiuara (la card: `#ffffff` en claro, `#1e1b2b` en oscuro).
  Resultado en claro: todos los checks pasan, con un WARN de contraste — `--kapi-series-3`, `-4` y
  `-5` quedan abajo de 3:1 contra el blanco (2.82, 2.17 y 2.69). **Ese WARN no se descarta:**
  obliga a etiquetas visibles o vista de tabla, y es un requisito del primer componente (T5).
  Resultado en oscuro: todos los checks pasan, sin WARN.
  Se verificó además que poner la marca en el slot 1 y mover el azul al 7 no cambia ninguna de las
  métricas de pares adyacentes, así que la paleta arranca con la marca sin costo.
  La rampa secuencial se buscó por fuerza bruta entre mezclas de la marca y se quedó la primera
  que pasa `--ordinal` en los dos temas con la misma cantidad de pasos (5): en claro el extremo que
  tiene que clarear 2:1 es el más claro, en oscuro el más oscuro.
- **L5 — Lo que queda para la próxima.** T4 (la paleta dentro de `KapiThemeColors` + `deriveTheme`,
  que es S2), T5 (el primer gráfico con su ruta de demo, que es S1 y S8, y que arrastra la
  obligación de etiquetar del WARN de contraste) y T6 (el resto de las formas). El par divergente
  de S7, aparte.
- **L6 — La suite visual y un flake que no era el cambio.** Primera corrida: 275 pasaron y 8
  fallaron, todas con `page.goto: Test timeout of 30000ms exceeded` — los ocho últimos del run,
  consecutivos, todos en tema oscuro, cortando a los 30,1s. No es el cambio (agregar custom
  properties que nadie usa todavía no puede mover un píxel ni alterar el contraste) sino
  contención de recursos con 8 workers. Relanzada limpia: **283/283 con cero baselines movidas**.
  Si vuelve a pasar seguido, el candidato a mirar es la cantidad de workers, no el CSS.
- **L7 — El bug que ningún test podía agarrar, y por qué hay que mirar la captura.** La primera
  baseline de `data/graficos` mostraba el gráfico con las barras aplastadas contra la base, de 2px,
  y las etiquetas de valor pisándose. Causa: `KapiTooltip` envuelve a su disparador en un
  `<span class="kapi-tip">`, así que el `height: N%` de la barra resolvía contra ese span, que tiene
  alto automático. La columna pasó a ser el propio wrapper del tooltip (por su passthrough de
  `className`, que está documentado) y la barra adentro va a `width: 100%`.
  **Los 14 tests de DOM pasaban igual**, y no es que estuvieran mal escritos: jsdom no hace layout,
  así que `bars[0].style.height === "50%"` es verdad mientras el píxel dice otra cosa. Tampoco lo
  habría agarrado la regresión visual, porque era una baseline nueva: habría fotografiado el bug y
  lo habría dado por correcto para siempre. Lo agarró abrir el PNG y mirarlo.
  **Regla para la próxima:** una baseline nueva se mira con los ojos antes de commitearla. Una
  baseline que se mueve se compara; una que nace, se audita.
- **L8 — Lo que encontró el review nativo (2026-10-30).** La lineage `review-e14e0c7853121084`
  cerró **aprobada y acknowledged** con `readability` y `reliability`: la primera de la sesión que
  completa de punta a punta. Sus hallazgos eran todos no bloqueantes, y cinco eran defectos reales,
  ya arreglados con un test cada uno:
  - **CRITICAL, el formateador del eje usado como celda de datos.** La tabla mostraba «1,2 k» en vez
    de 1240, es decir el único lugar donde el número se lee completo perdía precisión — justo el
    canal que existe para que el color no haga falta. Pasó a `formatDataValue`, al lado del
    `formatCount` que ya estaba; el tooltip también.
  - **`aria-labelledby={undefined}` después de `{...rest}`** le borraba al consumidor el suyo. Spread
    condicional.
  - **`key={category}`** colisionaba con dos categorías del mismo nombre.
  - **El spread de matiz no era circular:** `#1baf7a` (162°) y `#0d9488` (−175°) distan 23°, pero
    `máximo − mínimo` daba 337° y marcaba como arcoíris una rampa de un solo matiz.
  - **`barScale` colgaba la pestaña en los extremos de los doubles:** con `MAX_VALUE` el techo
    desborda a `Infinity` y el `for` de los pasos no termina; con `MIN_VALUE` el paso cae a 0 e
    igual. Guarda que cae al eje degenerado.
    Aparte, el parser del gate de la paleta cortaba el bloque en el primer `\n}`: alcanzaba sólo
    porque esos bloques son planos, y una regla anidada cerrando en la columna 0 lo habría truncado
    dejando el gate **en verde sobre una paleta incompleta**. Pasó a contar llaves.
    Verificado: 2826 tests y `test:visual` 286/286 con cero baselines movidas.
- **L9 — Segundo review, y la flake que no era flake (2026-10-30).** La lineage
  `review-790d1e0ae1b04094` cerró aprobada y acknowledged con las dos lentes, y dejó 15 hallazgos no
  bloqueantes. Los sustantivos, arreglados:
  - `display: flex` sobre un `<th>` lo sacaba del contexto de formato de la tabla y dejaba de
    alinear con su columna. El flex se fue a un `<span>` adentro.
  - `barTickLabel` devolvía «NaN» y «Infinity M» en vez de nada.
  - Una novena serie desaparecía en silencio; ahora avisa por consola en desarrollo.
  - `SLOTS` duplicaba `SERIES_SLOTS`: una sola fuente.
  - El comentario de `tokens.css` apuntaba a `seriesPalette.test.ts`, que se había renombrado.
  - La etiqueta del valor se salía del plot cuando el pico tocaba el techo del eje: el plot
    reserva aire arriba.
  - Dos tests no afirmaban nada: el de la función de transferencia (que con canales de 8 bits no
    puede distinguir los dos umbrales, porque entre 10,02 y 10,31 no hay entero) y el de
    tritanopía (`> 0`).
    **El de tritanopía, al endurecerlo, corrigió una afirmación mía**: la paleta oscura SÍ pasa el
    piso de 8 (8,7); la que no llega es la clara (5,8). O sea que no es imposible con ocho matices.
    Quedó corregido acá, en el módulo, en el README de tokens y en el CHANGELOG.
    Y `role="group"` se queda pisando al consumidor **a propósito**: es la convención de passthrough
    del repo, que dice que `{...rest}` no pisa rol, ARIA ni handlers propios. Quedó comentado en vez
    de cambiado.
- **L10 — La suite visual no era frágil: le faltaban recursos.** Cuatro corridas seguidas fallaron
  con 6 a 8 `page.goto` expirando a los 30s, **siempre en la cola del suite y nunca en el medio**,
  que es la firma de inanición y no de un test inestable. Causa: el default de Playwright es la
  mitad de los cores (8 en esta máquina) y todos pegan contra un ÚNICO server de preview.
  `KAPI_VISUAL_WORKERS` lo acota sin tocar lo que corre el CI; con 4 workers la corrida dio
  **287/287 a la primera**. No se resolvió con `retries` a propósito: un reintento también taparía
  una baseline que oscila, que es justo lo que `maxDiffPixels: 0` existe para no tapar.
  Dato operativo que costó tres corridas descubrir: `run.sh --update` **sólo devuelve las baselines
  al repo si Playwright sale en 0**, así que una corrida con flake no actualiza nada y parece que
  el cambio no movió píxeles.
- **L11 — Hueco de cobertura conocido en la pantalla de barras.** La captura del catálogo es la
  PRIMERA pantalla de la ruta, así que de `data/graficos` entran la tarjeta agrupada entera y
  apenas el encabezado de la apilada: **el gráfico apilado no tiene baseline**. Sí lo cubre el gate
  de accesibilidad, que recorre el DOM completo en los dos temas. Se acortaron los textos para
  ganar lugar y no alcanzó; la salida limpia es darle su propia ruta, y eso cuesta corridas de CI
  que hoy no sobran (1.800 de 2.000 minutos al 2026-10-29). Queda anotado para después del reset.
- **L12 — L11 estaba bien visto y mal diagnosticado (2026-10-31).** L11 anotó que el gráfico
  apilado no tenía baseline y propuso darle su propia ruta. Al ir a hacerlo apareció que el hueco
  no era de esa tarjeta: era de **todas**. Las 86 baselines de escritorio medían exactamente
  930x800 y las 14 de celular 390x844 —el alto del viewport, todas— porque `main.kapi-content`
  tiene `overflow-y: auto` y la captura del elemento se corta en su caja visible. Medido: 36 de
  las 78 rutas de escritorio escondían contenido (`data/graficos` el 72%, 2065 de 2865 px) y 9 de
  14 en celular (`pantallas/docente` el 73%). Darle su ruta al apilado habría tapado un síntoma.
  La salida fue `visual/captureContent.ts`, que scrollea y saca una foto por pantalla.
  Segundo agujero del mismo día: el gate de celular pisaba sólo el `viewport` sobre
  `devices["Desktop Chrome"]`, así que el puntero era fino y **`touch.css` entero nunca se
  aplicaba**; `target-size` de axe venía midiendo tamaños de escritorio. Con `hasTouch` el sistema
  de 44px aguanta (medido: `.kapi-tablefoot__btn` 28x28 sin él, 44x44 con él).
  Lo que eso destapó, invisible hasta entonces: el apilado dibujaba **8px de más** (un `gap`
  heredado que en `column-reverse` se suma al alto), o sea que no terminaba en el total de su
  categoría. Lo fija `visual/chartGeometry.spec.ts`, que afirma que la pila mide lo que suman sus
  segmentos. Hizo falta un archivo nuevo porque jsdom no hace layout y una baseline sólo avisa
  cuando cambia: un defecto que nace con la imagen queda en verde para siempre.

## Entrega — la cadena

Estrategia `stacked-to-main`, cacheada arriba. La rama `feat/graficos-completos` acumuló 11
commits y **3767 líneas de autor**, así que se cortó en 8 slices por frontera de commit. Cada PR
apunta a la rama del anterior, de modo que GitHub muestra sólo su slice; al mergear uno, el
siguiente se retarguetea a `main`.

| PR | rama | commits | líneas |
|----|------|---------|--------|
| #125 | `fix/graficos-valor-en-barras` | 9458f86 | 201 |
| #126 | `feat/graficos-linechart` | 24d51dc | 1203 · `size:exception` |
| #127 | `refactor/graficos-custom-property` | 4d3b192 | 128 |
| #128 | `feat/graficos-sparkline-apiladas` | daa6c47, 7f7ee04 | 634 · `size:exception` |
| #129 | `fix/graficos-review-y-suite` | 94cc2d4, fe757ab | 151 |
| #130 | `feat/graficos-heatmap-y-partes` | a82c6d4 | 1178 · `size:exception` |
| #131 | `test/graficos-gate-visual` | 3136f51 | 165 |
| #132 | `fix/graficos-defectos-del-gate` | f5a6ad1, 7a7c175 | 107 |

Los tres que rebasan son un componente con su CSS, sus tests y su pantalla de demo: partirlos
dejaría tests separados de lo que prueban. Van con `size:exception` y aceptación explícita.

El intento de review nativo sobre la rama entera murió en `lens_context_budget_exceeded`
(terminal, sin crear autoridad): 143 archivos y 3463 líneas no entran en el presupuesto de
contexto del reviewer. Reducido el alcance, los cortes dan `medium` + `under_budget`, o sea que
por la regla de entrada del contrato no corresponde review y la verificación por tier ya los
cubrió. Cuando cada PR sea su propio candidato, el review entra donde corresponda.
