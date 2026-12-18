# @kapiuara/tokens

Fuente única de verdad de los design tokens del ecosistema: **212 tokens** `--kapi-*`, de los
cuales **108** cambian con el tema y tienen su override oscuro.

Esos dos números los verifica `scripts/tokensSync.test.mjs` contra el CSS: si agregás un token y no los
actualizás, `pnpm check` te lo dice.

## Qué es fuente y qué se genera

- **`tokens.css` se escribe a mano.** Es el formato natural de los tokens y sus comentarios son la
  documentación del design system (qué familia es cada bloque, qué rol cumple cada token, por qué un
  valor quedó crudo). Acá se agrega o se cambia un token.
- **`src/tokens.ts` se genera** desde ese CSS con `pnpm --filter @kapiuara/tokens gen`. Da los mismos
  valores como datos tipados (`KapiTokenName`, `tokens`, `tokensDark`), con el comentario de cada
  token como JSDoc. **No se edita a mano:** `pnpm check` falla si quedó desactualizado.

El generador vive en `scripts/tokensFromCss.mjs` (puro, testeado) y el gate de deriva en
`scripts/tokensSync.test.mjs`.

## La paleta de código

`--kapi-code-*` colorea el resaltado de sintaxis: `keyword`, `string`, `number`, `comment`,
`function`, `type`, `property` y `punctuation`, más `--kapi-code-bg` (el fondo del bloque, que es la
superficie). La librería no trae un highlighter: la app usa el suyo y asigna estos colores a sus
clases (`.token.keyword { color: var(--kapi-code-keyword) }`). Cada color pasa AA sobre el fondo del
código y sobre la card en los dos temas, y lo verifica `src/tokens.test.ts`.

## La paleta de datos

Los gráficos tienen su propia familia, y es a propósito que **no** reusa los colores de estado:
una serie pintada de `--kapi-danger` dice «esto está mal» cuando no lo está. Los estados
significan algo; las series sólo se distinguen entre sí.

- `--kapi-series-1` … `--kapi-series-8`: la paleta categórica, de **orden fijo**. La serie N toma
  siempre el slot N, así un filtro que cambia la cantidad de series no repinta a las que quedan.
  No hay slot 9: una novena serie va a «Otros», a múltiplos chicos, o suma una segunda
  codificación. **El slot 1 es `var(--kapi-primary)`**, no una copia: así un acento custom lo
  arrastra solo, y por eso el tema oscuro no lo redefine (la referencia ya cambia con el tema).
- `--kapi-seq-1` … `--kapi-seq-5`: la rampa secuencial para magnitud, un solo matiz de claro a
  oscuro. Un solo matiz, nunca un arcoíris.
- `--kapi-chart-surface`: la superficie sobre la que se dibuja, por defecto la card. La grilla y
  los ejes no tienen tokens propios: usan `--kapi-divider` y `--kapi-muted`, porque son chrome.

**No se editan a ojo.** `@kapiuara/ui` tiene un gate (`src/hooks/seriesPaletteLogic.test.ts`) que
lee estos valores de este CSS y falla si dos slots adyacentes se juntan bajo protanopía o
deutanopía (ΔE < 8 en OKLab ×100), si un slot se sale de la banda de luminosidad o se lee gris, o
si la rampa secuencial vuelve atrás, junta dos pasos o abre matiz. La tritanopía se reporta pero
no se exige, y la razón es la paleta clara: queda en 5,8 contra el piso de 8, mientras la oscura lo
pasa con 8,7. La obligación que genera —etiquetar las series— vive en el componente.

## Scope

Los tokens se declaran bajo `.kapi` y `.kapi[data-theme="dark"]`, nunca en `:root` ni en `<body>`:
así el design system convive con cualquier app host sin pisarle nada. Los tests lo verifican.

Además hay dos bloques de **densidad**, `.kapi:where([data-density="compact"])` y `.kapi:where([data-density="comfortable"])`,
que reasignan los cinco tamaños de control (`--kapi-ctl-h-xs`, `--kapi-ctl-h-sm`, `--kapi-ctl-h`, `--kapi-ctl-h-lg`, `--kapi-ctl-h-xl`). No son tokens nuevos
y por eso no entran al espejo TS ni a los conteos: los lee la prop `density` de `@kapiuara/ui`. `densityScale.test.mjs`
exige que cada densidad mueva los cinco, más `--kapi-row-y` (sangría de fila de tabla) y `--kapi-pageheader-pad-y` (relleno vertical de `KapiPageHeader`), sin faltar ninguno (`--kapi-ctl-h-md` es un alias de `--kapi-ctl-h` y lo sigue solo). `--kapi-pageheader-title-fs` (tamaño del título) existe pero **no** se mueve: es tipografía, no espacio, y vive sólo en el bloque base.

## Consumo

`@kapiuara/ui` lo importa desde `src/styles/kapi.css`:

```css
@import "@kapiuara/tokens/tokens.css";
```

Vite lo inlinea en el build, así que el consumidor final recibe todo en `dist/kapi.css` y **no**
necesita instalar este paquete. Por eso en `@kapiuara/ui` figura como `devDependency`: no es una
dependencia de runtime.

Un consumidor que necesite los valores como datos (sin React, sin CSS) importa el paquete:

```ts
import { tokens, tokensDark, type KapiTokenName } from "@kapiuara/tokens";

tokens["--kapi-primary"]; // "#6c4fdf"
tokensDark["--kapi-bg"]; // "#14121d"
```

Las claves son el nombre del custom property, no un alias camelCase: es lo que se escribe en
`var(…)` y no hay forma ambigua de volver del alias al nombre real (`--kapi-fs-2xs`).

## Comandos

```
pnpm --filter @kapiuara/tokens gen     # regenera src/tokens.ts desde tokens.css
pnpm --filter @kapiuara/tokens check   # typecheck + lint + format + tests (incluye el gate de deriva)
pnpm --filter @kapiuara/tokens build   # dist/tokens.js + dist/tokens.d.ts
```
