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

- [ ] **T1 — color puro.** `parseColor` (hex de 3/6/8 dígitos y `rgb()`), `relativeLuminance`
      (WCAG 2.1), `contrastRatio`, `mixColors(a, b, pct)` y `readableForeground(bg, candidates)`.
      Checks: tests contra valores de la especificación WCAG, no contra lo que devuelva el código.
- [ ] **T2 — `deriveTheme`.** De los diez colores al mapa completo de overrides: superficies, rampa
      de tinta con tope por contraste, `-bg`/`-border`/`-fg` de los cuatro semánticos y del primario,
      neutral, tooltip y scrims. Los doce que ya derivan en CSS **no** se emiten.
      Checks: un test fija que `deriveTheme` no emite ningún nombre que `tokens.css` no declare
      (importando `@kapiuara/tokens` sólo en el test), y otro que toda la rampa de tinta pasa 4.5:1
      sobre la superficie más luminosa del tema derivado.
- [ ] **T3 — `checkThemeContrast`.** Devuelve los pares que no llegan al umbral, con su razón
      medida. Es lo que E3 va a mostrar.
      Checks: un tema deliberadamente malo (primario amarillo) tiene que salir reportado.

## Criterios de aceptación de E1

1. `tokens.css` no cambia ni un byte.
2. Ningún import de valor desde `@kapiuara/tokens` en `src/` fuera de tests.
3. `deriveTheme` sobre una base oscura da una rampa de tinta que pasa 4.5:1, verificado por test.
4. Un tema malo sale reportado por `checkThemeContrast`, no en silencio.
5. `CI=true pnpm check` verde.

## TDD

No hay modo TDD configurado; la convención es test junto al cambio, en el mismo commit. Runner:
`CI=true pnpm check`. Todo E1 va al proyecto `logic` (entorno node, sin jsdom).

## Progreso

E1 sin empezar. E2 y E3 no arrancan hasta que E1 esté mergeada.
