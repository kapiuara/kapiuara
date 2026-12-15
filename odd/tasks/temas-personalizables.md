# Temas personalizables: otro producto sobre el mismo design system

## Objetivo

Que un consumidor defina **diez colores** y obtenga un sistema completo y coherente, para levantar
otro producto con otra identidad sobre `@kapiuara/ui` sin forkear el CSS ni mantener una copia del
design system por producto.

## Problema

Hoy lo único personalizable es el acento. `themeRootStyle`
(`packages/ui/src/hooks/useKapiTheme.ts:128-132`) inyecta exactamente dos variables inline en la
raíz `.kapi`: `--kapi-font` y, si hay acento, `--kapi-primary`. Todo lo demás —fondo, superficies,
tinta, los cuatro colores semánticos— sale de `tokens.css` y es inamovible.

Quien quiera otra identidad hoy tiene dos caminos y los dos son malos: forkear el CSS, o pisar
variables a mano sin ninguna garantía de que el resultado se lea.

## Lo que ya funciona, y conviene no romper

Doce tokens **ya** derivan solos del acento, porque están declarados con `color-mix()` sobre
`var(--kapi-primary)` dentro del mismo bloque `.kapi`: `primary-ink`, `primary-soft`, `primary-bg`,
`primary-border`, las cinco sombras teñidas y los tres anillos de foco. Un valor inline en el
`.kapi` les gana al bloque del tema y se recalculan en el acto. Ese mecanismo queda tal cual.

## Decisiones de diseño (el porqué)

- **La derivación NO va en `tokens.css`.** La rampa de tinta y las superficies del tema claro están
  afinadas a mano, no son mezclas. Medido: si `--kapi-ink-2: #4a4766` fuera `color-mix` de
  `--kapi-ink: #342f4a` con `--kapi-bg: #f4f2fb`, el porcentaje sería el mismo en los tres canales;
  da 11,5% en rojo, 12,3% en verde y 15,8% en azul. Hay corrimiento de tono deliberado, y
  `tokens.css:61-64` lo documenta: la banda es estrecha porque los tres tienen que pasar 4.5:1 sobre
  la superficie más luminosa. Reemplazar esos literales por `color-mix()` cambiaría los dos temas
  que **hoy** pasan el gate de contraste. No se tocan.
- **La derivación es una función pura de JS que corre sólo para temas del usuario.** Los temas que
  entrega el repo quedan byte a byte como están: cero riesgo para quien ya instaló el paquete, cero
  baselines movidas, gate de contraste intacto, y la derivación se testea en el proyecto `logic` de
  vitest sin levantar un navegador.
- **Un tema del usuario declara sobre qué base se para**: `{ base: "light" | "dark", colors }`. Lo
  que no se deriva —sombras, z-index, radios, espaciado, tipografía— sale del tema base, que ya está
  afinado, en vez de inventarse. Diez valores encima de algo sólido, no un tema desde cero.
- **`deriveTheme` NO reproduce el tema claro del repo**, y es a propósito: el del repo está hecho a
  mano. La derivación apunta a ser *coherente y legible*, no a imitar un ajuste manual. Un test lo
  deja escrito para que nadie lo "arregle" después.
- **Cero dependencias de runtime, sin excepción.** `@kapiuara/tokens` es **devDependency** de
  `@kapiuara/ui`. Por eso la derivación sólo puede importar `KapiTokenName` como **tipo** (se borra
  al compilar) y lleva sus nombres escritos. La deriva contra `tokens.css` la cierra un test que sí
  importa el objeto —en tests la devDependency es legítima— y verifica que cada nombre emitido
  exista.
- **El contraste se verifica en runtime, porque CI no puede.** `visual/a11y.spec.ts` corre
  `color-contrast` sólo sobre los dos temas que entrega el repo. Un tema del usuario queda fuera de
  toda cobertura, así que la librería tiene que poder decir "este par no llega a 4.5:1". Sin eso,
  la feature entrega una forma cómoda de volver la UI ilegible.
- **Las parejas `-fg` se calculan por luminancia.** Hoy son literales (`#fff` en claro, casi negro
  en oscuro) elegidos a mano contra el color sólido. Para un color que elige el usuario hay que
  calcularlas, o el texto del botón queda blanco sobre amarillo.

## Alcance autorizado

Los diez de la base: `--kapi-bg`, `--kapi-card`, `--kapi-line`, `--kapi-primary`, `--kapi-ink`,
`--kapi-success`, `--kapi-info`, `--kapi-warning`, `--kapi-danger` y `--kapi-font`.

Fuera de alcance: tocar `tokens.css`, un modo avanzado con los 54 tokens, y temas por componente.

## Entrega: tres PRs encadenados a `main`

La feature entera no entra en 400 líneas. Estrategia `stacked-to-main`: cada entrega apunta a `main`
y se mergea antes de empezar la siguiente, porque cada una sirve sola.

- **E1 — la matemática.** Color (parseo, luminancia relativa, mezcla, razón de contraste, frente
  legible), `deriveTheme(theme)` y `checkThemeContrast(tokens)`. Todo puro, todo en el proyecto
  `logic`. Sirve sola: es lo que permite validar una paleta.
  Estimado ~550 líneas con tests, por arriba de la heurística de 400. Se asume: partirla dejaría un
  PR de utilidades de color que nadie usa y otro con la derivación sin sus cimientos.
- **E2 — el cableado.** `KapiShell` y `useKapiThemeState` aceptan el tema, lo persisten y lo
  inyectan; `themeRootStyle` pasa de devolver 2 variables a devolver el mapa completo. README y
  CHANGELOG.
- **E3 — la pantalla.** Configuración gana los diez controles, vista previa en vivo, el informe de
  contraste y exportar/importar el tema como JSON. Baselines visuales.

## Tareas de E1

- [x] **T1 — color puro.** `parseColor` (hex de 3/6/8 dígitos y `rgb()`), `relativeLuminance`
      (WCAG 2.1), `contrastRatio`, `mixColors(a, b, pct)` y `readableForeground(bg, candidates)`.
      Checks: tests contra valores de la especificación WCAG, no contra lo que devuelva el código.
- [x] **T2 — `deriveTheme`.** De los diez colores al mapa completo de overrides: superficies, rampa
      de tinta con tope por contraste, `-bg`/`-border`/`-fg` de los cuatro semánticos y del primario,
      neutral, tooltip y scrims. Los doce que ya derivan en CSS **no** se emiten.
      Checks: un test fija que `deriveTheme` no emite ningún nombre que `tokens.css` no declare
      (importando `@kapiuara/tokens` sólo en el test), y otro que toda la rampa de tinta pasa 4.5:1
      contra **todas** las superficies que llevan texto del tema derivado.
- [x] **T3 — `checkThemeContrast`.** Devuelve los pares que no llegan al umbral, con su razón
      medida. Es lo que E3 va a mostrar.
      Checks: un tema deliberadamente malo (primario amarillo) tiene que salir reportado.

## Criterios de aceptación de E1

1. `tokens.css` no cambia ni un byte.
2. Ningún import de valor desde `@kapiuara/tokens` en `src/` fuera de tests.
3. `deriveTheme` da una rampa de tinta que pasa 4.5:1 contra todas las superficies con texto,
   verificado por test.
6. `deriveTheme` emite **sólo** las familias cuyas entradas fijó el usuario. Fijar sólo el acento
   tiene que seguir cambiando el acento y nada más.
4. Un tema malo sale reportado por `checkThemeContrast`, no en silencio.
5. `CI=true pnpm check` verde.

## TDD

No hay modo TDD configurado; la convención es test junto al cambio, en el mismo commit. Runner:
`CI=true pnpm check`. Todo E1 va al proyecto `logic` (entorno node, sin jsdom).

## Correcciones al diseño, encontradas al implementar

- **El tope de la rampa estaba al revés en este documento.** Decía "la superficie más luminosa", y
  es falso: la tinta es oscura, así que contra una superficie **más clara** el contraste es *mayor*.
  El peor caso es la superficie más oscura. Implementado contra **todas** las superficies que llevan
  texto (`bg`, `card`, `surface`, `soft`, `tab`), que es estrictamente más estricto y cubre las dos
  lecturas. El comentario de `tokens.css:61-64` usa la lectura permisiva; no se tocó.
- **`deriveTheme` emite por familia, no todo siempre.** La primera versión emitía el mapa completo
  aunque el usuario fijara un solo color, y eso **regresaba** una feature que ya funciona: hoy fijar
  sólo el acento cambia `--kapi-primary` y los doce que derivan de él en CSS, y deja intactas las
  superficies y la rampa afinadas a mano. Emitir de más pisa valores afinados que nadie pidió
  cambiar. Ahora cada familia se emite sólo si el usuario fijó alguna de sus entradas, y la rampa
  además se recalcula si cambiaron las superficies, porque su tope depende de ellas.

## Restricción que hereda E3

`checkThemeContrast` saltea los tokens que no son un color plano (`color-mix()`, `var()`). Para
medirlos, la pantalla de Configuración tiene que pasarle un mapa **ya resuelto** por el navegador
(`getComputedStyle`), no los valores declarados. Sin eso, los doce que derivan en CSS quedan sin
medir justo cuando más importa.

## Progreso

**E1 hecha.** Cuatro commits: `f823c7e` (color puro), `b5751b8` (`deriveTheme`), `f6ff45c`
(`checkThemeContrast`) y `27252aa` (emisión por familia, el arreglo de la regresión de arriba).

Exports nuevos: `parseColor`, `relativeLuminance`, `contrastRatio`, `mixColors`,
`readableForeground`, `formatHex`, `deriveTheme`, `checkThemeContrast`, más los tipos
`KapiRgbColor`, `KapiCustomTheme`, `KapiThemeColors`, `KapiThemeContrastFailure` y
`KapiThemeContrastOptions`.

Qué familia sale con qué entrada: superficies con `bg`/`card`/`line`; rampa de tinta con `ink` o con
cualquier entrada de superficies (su tope depende de ellas); cada estado con su propio color;
`--kapi-primary-fg` con `primary`; tooltip con `ink`; scrims con `ink` y **sólo en base clara**
(en oscura son negro neutro y coinciden con el tema base, así que emitirlos sería ruido); neutro
sigue a `muted-2`, o sea sale con la rampa.

### Hallazgo lateral

Los conteos de `src/publicApi.test.ts` ya estaban desfasados **antes** de este cambio: decía 165
helpers y 349 tipos cuando los reales eran 166 y 350. Se recalcularon al insertar. El número que
`CLAUDE.md` cita en la raíz ("360 tipos públicos, 349 con prefijo") también quedó viejo; no se tocó
acá para no mezclar, va aparte.

## Evidencia verificada por el orquestador

- `CI=true pnpm check`: verde, corrido por el orquestador. `ui` 226 archivos / **2290** tests (eran
  223 / 2240: entraron 50), `access` 40, `tokens` 25.
- `git diff --stat main..HEAD -- packages/tokens`: **vacío**. `tokens.css` no se tocó, que era el
  criterio de aceptación 1.
- Imports desde `@kapiuara/tokens`: en `src/` sólo `import type { KapiTokenName }`
  (`themeDeriveLogic.ts:15`); los dos imports de valor están en archivos `*.test.ts`. La regla de
  cero dependencias de runtime queda intacta.
- Los tests de color van contra **referencias externas de la WCAG**, no contra lo que devuelve el
  código: negro sobre blanco 21:1, `#767676` sobre blanco 4.54:1, `#777777` 4.48:1 (el borde de AA)
  y luminancia del rojo puro 0.2126.
- El test de no-regresión del acento usa igualdad exacta sobre las dos bases
  (`themeDeriveLogic.test.ts:232`): sólo `--kapi-primary` devuelve
  `["--kapi-primary", "--kapi-primary-fg"]` y nada más.
- Sin capturas visuales: E1 no toca ningún componente, CSS ni el demo, así que no hay baseline que
  pueda moverse. Correrlas no probaría nada.

## E2 — el cableado

Cuatro commits: `fdb7a8f` (`useKapiThemeState` persiste un tema propio y `themeRootStyle` emite lo
derivado), `9afa3ed` (`KapiShell` acepta `brandTheme`, el acento pasa por `deriveTheme`), `cc8d0d2`
y `8b4819b` (los dos arreglos de abajo).

**Precedencia, de menor a mayor:** default < tema de marca (`brandTheme`) < acento < tema propio
(`customTheme`). Es el modelo de Chrome y es lo que se pidió: identidad del producto, ajustes de la
persona encima. La fuente sigue la misma idea: default < `brand.font` < la que eligió la persona
(`fontChosen`) < `customTheme.font`.

La base de `deriveTheme` sale del tema visible, así que alternar claro/oscuro recalcula lo derivado
con los mismos colores del usuario.

### Dos regresiones que el escritor reportó y se corrigieron

- **La fuente estaba invertida.** El `font` de la marca le ganaba a `setFont`, o sea la marca pisaba
  una elección explícita de la persona. El escritor diagnosticó bien el problema (`state.font`
  siempre tiene valor, así que no se distingue "elegida" de "por defecto") pero la señal ya existía
  y él mismo la escribía: **la clave `kapi:font` en localStorage**. Ahora esa clave sólo se escribe
  después de un `setFont`, y `fontChosen` la lee.
- **Un acento que `parseColor` no entiende se descartaba.** `setAccent("red")` andaba antes y dejó
  de andar: `red` es un color CSS perfectamente válido, el que no lo entiende es nuestro parser,
  que sólo hace hex y `rgb()`. Eso convertía una limitación nuestra en pérdida de datos del
  consumidor. Se degrada con elegancia: el valor se emite tal cual —el navegador lo entiende y los
  doce derivados siguen funcionando porque `color-mix` los resuelve él— y se saltea **sólo** el
  `--kapi-primary-fg` calculado, que es lo único que necesita los números.
  La segunda vuelta cerró la asimetría: la regla vale venga del acento, de la marca o del tema
  propio, resuelta **una sola vez** después de apilar las capas, en vez de tres casos especiales.
  Está escrita en un solo lugar, el JSDoc de `themeRootStyle`.

### Cambio de comportamiento visible, a propósito

`--kapi-primary-fg` se calcula por luminancia. Antes era `#fff` fijo, así que un acento claro daba
texto blanco ilegible sobre el botón. Es un arreglo, pero se ve. Con el violeta por defecto no
cambia nada.

### Efecto de arrastre, documentado y sin migración

Quien ya tenga la app instalada tiene `kapi:font` escrita aunque nunca haya elegido fuente, así que
para esa gente `fontChosen` da `true` y la fuente de una marca nueva no aplica hasta que elija una o
limpie el storage. **No se arregla con una migración a propósito:** borrar la clave cuando coincide
con el default también borraría la elección deliberada de quien eligió el default, y no hay forma de
distinguirlas. Un arreglo que pisa decisiones reales es peor que la molestia que resuelve.

### Deuda que hereda E3

El acento y `customTheme.primary` son dos almacenes para el mismo dato, y lo mismo pasa con la
fuente. Quien tenga un acento guardado y después fije un primario propio deja el acento como estado
muerto, que reaparece al resetear el tema. La pantalla de Configuración tiene que resolverlo: al
fijar un primario propio corresponde limpiar el acento con `setAccent(null)`. Queda anotado en el
JSDoc, el README y el CHANGELOG.

**E3 no arranca hasta que E2 esté mergeada.**

## E3 — la pantalla

Editor en `packages/ui/demo/views/ThemeEditor.tsx` (lógica pura en `themeEditorLogic.ts`, lectura de
colores del navegador en `resolveTokenColors.ts`), montado en `ConfigDemo`. Reemplaza las tarjetas
"Color de acento", "Tipografía" y "Vista previa".

- **Un solo almacén por dato.** El control de marca escribe `customTheme.primary` y llama
  `setAccent(null)`; la tipografía va por `setFont` y el editor descarta cualquier `font` guardado en
  `customTheme`. Importar un JSON reemplaza el tema entero y también limpia el acento.
- **Contraste medido sobre colores resueltos.** `getPropertyValue` de una custom property devuelve el
  texto declarado (`color-mix(...)`), no el color. Los no planos se resuelven con un elemento sonda
  (`color: var(--token)`) y un canvas de 1px para normalizar `oklab()`/`color()` a `rgb()`. Sin
  valores resueltos el informe dice "No se pudo medir"; los tokens sin resolver se cuentan y se avisan.
- Verificado en Chromium real: el estado inicial mide los 27 tokens, y un primario amarillo sobre
  tarjeta blanca sale reportado (1,07:1).
- Pendiente del orquestador: `test:visual:update` en Docker para la ruta `config/apariencia`.

## Evidencia de E3 verificada por el orquestador

- `CI=true pnpm check`: verde, corrido por el orquestador. `ui` 229 archivos / **2353** tests (eran
  227 / 2332), `access` 40, `tokens` 25.
- `test:visual:update` en la imagen fijada: **216 pasados** en las dos pasadas, y se movió **una
  sola** baseline, `light-config-apariencia.png`, que es la ruta que cambió. `a11y.spec.ts` incluido,
  o sea la pantalla nueva pasa el gate de contraste real en Chromium.
- Captura inspeccionada a mano: los nueve colores con muestra, hex y marca de "por defecto", más
  tipografía. El copy dice "El color de marca reemplaza al antiguo acento", así que la dualidad que
  heredó E3 queda resuelta también en la UI, no sólo en el código.
- El informe no miente cuando no puede medir: `ThemeEditor.test.tsx:130-131` afirma que aparece
  "No se pudo medir el contraste" **y** que NO aparece "Sin fallos de contraste". La segunda mitad
  es la que importa: descarta el falso "todo bien".

### El escritor corrigió el encargo, y tenía razón

El encargo decía resolver los tokens con `getPropertyValue`. Es insuficiente: sobre una custom
property devuelve el texto **declarado** (`color-mix(...)`), no el color computado, así que
`checkThemeContrast` los habría salteado igual. Se resuelve con un elemento sonda (`color:
var(--token)`) y un canvas de 1px que normaliza `oklab()` y `color()` a `rgb()`. Verificado en
Chromium real: mide los 27 tokens, y un primario amarillo sobre tarjeta blanca sale reportado en
1,07:1.

### Segunda aparición de la misma trampa de build

El demo pasó a importar `tokens`/`tokensDark` como **valor** para los defaults de los controles, así
que `build:demo` quedó necesitando el `dist` de `@kapiuara/tokens`. Lo traicionero: el job `check`
del CI **habría pasado**, porque `pnpm check` ya construye tokens; sólo reventaba el job `visual`,
que compila el demo en un contenedor limpio. Una falla en un único job y sin relación aparente con
el cambio.

Se detectó **antes de empujar**, reconociendo el patrón (dependencia nueva hacia un paquete que hay
que construir) y reproduciéndolo en veinte segundos: borrar `packages/tokens/dist` y correr
`build:demo`. Arreglado igual que la vez anterior y documentado en `CLAUDE.md`.

