# @kapiuara/tokens

Fuente única de verdad de los design tokens del ecosistema: **149 tokens** `--kapi-*`, de los
cuales **83** cambian con el tema y tienen su override oscuro.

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

## Scope

Los tokens se declaran bajo `.kapi` y `.kapi[data-theme="dark"]`, nunca en `:root` ni en `<body>`:
así el design system convive con cualquier app host sin pisarle nada. Los tests lo verifican.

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

tokens["--kapi-primary"]; // "#5457e0"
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
