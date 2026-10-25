# Prefijo de código corto: `Kapiuara*` → `Kapi*`

**Objetivo:** separar la **marca** del **prefijo de código**. `kapiuara` queda para el
scope de npm, el dominio, la organización y el repo; el código pasa a escribirse `kapi`.

**Autorizado por Nico** el 2026-10-23: "la abreviación sería kapi no? […] como KapiCard
en vez de KapiuaraCard" → "si dale".

**Rama:** `refactor/kapi-code-prefix` (desde `main` en `8a5e728`).

## Por qué

`Capy` tenía 4 caracteres, `Kapi` tiene 4, **`Kapiuara` tiene 8**. Ese largo ya costó caro
hoy, y es medible, no estético:

- Rompió un `@ts-expect-error` en `KapiuaraSelect.types.test.tsx`: prettier partió en
  cuatro líneas un JSX que con 4 caracteres entraba en una, y el directivo perdió su
  objetivo.
- Movió 39 de 67 baselines visuales, solo por reflow de texto más largo.

Con `Kapi` el codebase vuelve al ancho de nombre para el que fue escrito y formateado.
Además es la norma de la industria por este mismo motivo: `MuiButton`, `MatCard`,
`AntTable`.

**Esta es la única ventana en que sale gratis:** nada está publicado y no hay un solo
consumidor. Después de publicar `@kapiuara/ui`, cambiar el prefijo y la clase raíz es un
breaking change para todo el que lo use.

## El reparto

| Dónde                                     | Token               |
| ----------------------------------------- | ------------------- |
| Scope de npm, dominio, organización, repo | `kapiuara`          |
| Componentes y tipos                       | `Kapi*`             |
| Tokens y clases CSS, clase raíz, `@layer` | `kapi`              |
| Claves de `localStorage`                  | `kapi:*`            |
| Nombres de archivo                        | `Kapi*`, `kapi.css` |

## La trampa

**`kapi` es substring de `kapiuara`.** Es el mismo defecto que documentamos esta mañana,
cuando el renombre convirtió `capybara` en `kapiuarabara`. Dos consecuencias:

1. El reemplazo de la migración no puede ser ciego: tiene que **distinguir el scope**
   (`@kapiuara/…`, que se conserva) de todo lo demás (que pasa a `kapi`), y preservar las
   menciones a la marca en sí (dominio, organización, repo, y los textos de `BRANDING.md`).
2. El tooling de renombre, que hoy asume **una sola** cadena de marca, tiene que pasar a
   dos tokens y resolver el solapamiento con una alternancia ordenada de más largo a más
   corto, o `kapi` le comería el prefijo a `kapiuara`.

## Tareas

- [x] **T1 — Migración `kapiuara` → `kapi` en el código**, protegiendo el scope y las
      menciones a la marca. Excluye `odd/tasks/**` y `PROGRESS.md` (historia).
      HECHO: **15893 reemplazos en 457 archivos, 208 archivos renombrados**. Ruta:
      delegada a un script de migración de una sola vez (dispara el trigger de escritura:
      457 archivos no triviales), con un self-test de 12 casos que cazó el bug de orden de
      protección antes de tocar el repo.
- [x] **T2 — Revisión a mano de los textos de marca** que el reemplazo haya pisado en
      `BRANDING.md`, `CLAUDE.md`, `MONOREPO.md` y el `README`. HECHO: 22 defectos en 5
      archivos. Ruta: delegada (mapeo + escritura: 5 archivos, dispara los triggers de
      mapeo y de escritura), con verificación propia línea por línea después.
- [x] **T3 — Tooling de dos tokens.** `renameBrand.mjs` pasa a conocer marca y prefijo, con
      alternancia ordenada; el guard de capitalización repo-wide cubre los dos; tests al día.
      HECHO: `BRAND`/`PREFIX` exportados, `protectedBy()` enmascara el token más largo,
      `protect()` ordena de más largo a más corto y el CLI agrega `--prefix` con guards de
      colisión. 17 tests verdes, las invariantes corridas sobre **los dos** tokens con
      `describe.each`. Ruta: inline (2 archivos ya entendidos, sin diseño abierto).
- [x] **T4 — Regresión visual.** Las baselines vuelven a moverse (texto más corto en el
      demo). Regenerar **solo dentro de la imagen fijada**. HECHO: 38 de 67 baselines
      movidas, regeneradas dentro de `mcr.microsoft.com/playwright:v1.63.0-noble`.

## Evidencia

**T1 — migración.** Scope intacto en los tres paquetes (`@kapiuara/ui`, `@kapiuara/access`,
`@kapiuara/tokens`, los tres `private: true`). Inventario de las apariciones de `kapiuara`
que quedan fuera de Markdown: **todas** son el scope de npm (imports del demo, alias de
`vite.demo.config.ts` y `vitest.config.ts`, `paths` de `tsconfig.json`, mensajes de ESLint,
títulos del demo de access). Cero en contexto de componente, CSS o storage.

**T1 — el codename "Suave" se fue del código.** Clase raíz `.kapi` (antes `.capy-suave`),
hoja `src/styles/kapi.css`, build `dist/kapi.css` + `dist/kapi.layered.css` con
`@layer kapi`, helper de tests `renderKapi`. Las nueve apariciones de "suave" que quedan en
`src/` son el adjetivo español en JSDoc y comentarios ("fondo suave", "scroll suave"), no el
nombre: `kapi-suave` tiene **cero** apariciones en el repo.

**T3 — el guard muerde, verificado por mutación.** Con un archivo que escribe la marca y el
prefijo con capitalización mezclada (mayúscula en el medio), el test falla nombrando los
dos. Las dos ramas del guard (marca y prefijo) están probadas, no pasan por vacío.

**T3 — el guard no tolera contraejemplos, y eso es intencional.** Escanea el repo en crudo,
así que cualquier archivo que _escriba_ una capitalización mala lo pone en rojo, aunque sea
para documentarla. Este mismo documento lo rompió al citar los dos ejemplos de la mutación:
por eso arriba se describen en palabras en vez de escribirse. Vale la pena saberlo antes de
pelearse con un falso positivo que no lo es.

**T3 — falsa alarma documentada.** El marcador de `protect()` parecía un dígito suelto
(`${i}`), lo que habría corrompido cualquier número del texto (`--kapi-space-2`, `1.5px`).
No lo es: envuelve el índice en **U+E000** (área de uso privado), que `bat` y `cat -n`
dibujan invisible. `od -c` lo muestra (`356 200 200`). Se le agregó un comentario al fuente
porque el próximo que lo lea se va a equivocar igual, y un test que fija la invariante.

**Gate (post-migración).** `CI=true pnpm check` verde: **1984 tests en `@kapiuara/ui`** (193
archivos) y **40 en `@kapiuara/access`**, typecheck + lint + format:check limpios. Hizo falta
`pnpm -r format` antes (121 archivos: el token es 4 caracteres más corto y prettier
reacomoda líneas) — es el paso documentado del renombre en `CLAUDE.md`.
`CI=true pnpm build` verde, con `"use client"` verificado en 204 módulos de `dist`.
`build:demo` verde.

**T2 — qué estaba mal.** El reemplazo es correcto para el código, pero reescribió a ciegas
la **prosa que habla del nombre**, y ahí dejó afirmaciones falsas. Las categorías:

- **La etimología quedó atribuida al token equivocado.** `BRANDING.md` pasó a decir que
  `kapi` significa "comedor de pasto" y que es el nombre original del animal. No lo es:
  el tupí antiguo es `kapi'iûara` y el significado pertenece a `kapiuara`. `kapi` solo es
  un truncamiento sin significado documentado. Era el defecto más grave, porque rompía
  justo lo que el documento existe para registrar.
- **Un token presentado como si cubriera los dos roles.** `BRANDING.md` y `CLAUDE.md`
  decían que la marca se escribe "solo como `kapi`" y después listaban juntos el scope de
  npm **y** el prefijo de componentes **y** el CSS **y** las claves de storage. Ahora cada
  uno dice qué cubre cada token y con qué comando se renombra.
- **La organización de GitHub nombrada como `kapi`.** Es `kapiuara`.
- **Documentación de tooling incompleta.** `CLAUDE.md`, `MONOREPO.md` y el `CHANGELOG`
  documentaban solo `rename-brand`. Ahora los dos comandos, con la aclaración de que solo
  `rename-prefix` cambia las claves de `localStorage`, así que solo ese le cuesta al
  usuario sus preferencias una vez.
- **Hechos vencidos.** Cuatro lugares seguían diciendo que el scope de npm estaba "sin
  confirmar" o "por decidirse". La organización de npm y el scope `@kapiuara` existen desde
  hoy (evidencia en `BRANDING.md`). Los paquetes siguen `private: true`, pero por el motivo
  real: todavía no hay nada publicado.
- **La anécdota del substring, mal en los dos extremos.** `CLAUDE.md` decía que al pasar de
  `capy` a `kapi`, `capybara` quedó como `kapibara`. Fue de `capy` a `kapiuara`, y quedó
  `kapiuarabara`.

**T2 — dos defectos que ningún renombre mecánico podía cazar.** Los encontré mirando, no
buscando el token:

1. **`brand="C"` en `demo/App.tsx`.** La inicial de `capy` en el rail, visible en 38 de las
   67 capturas. Una letra suelta no es una forma del token, así que ningún reemplazo la iba
   a tocar nunca. Ahora es `"K"`.
2. **Dos URLs de fuentes corrompidas en `BRANDING.md`**, por la misma trampa del substring
   que ya está documentada: las URLs contienen `capybara`. Verificadas con `curl`:
   `https://www.wiktionary.com/wiki/capybara` (TLD equivocado, `301` al portal multilingüe,
   no al artículo) y `https://Www.wikipedia.org/wiki/Capybara` (`Www` con mayúscula, `301`).
   Ahora son `en.wiktionary.org` y `en.wikipedia.org`, ambas `200`. La de la RAE devuelve
   `403` a `curl`, pero eso es su bloqueo de bots a un `HEAD`, no un enlace roto: se dejó
   como estaba. Se agregó una nota en `BRANDING.md` para que el próximo renombre las revise.

**T4 — evidencia.** Dos regeneraciones: la primera por el prefijo corto, la segunda por el
`brand="K"`. 67 capturas pasan, 38 baselines movidas. Verificado que es **reflow de texto y
no estilos que no aplican**: se inspeccionó `light-shell.png` y el rail, el panel, los
colores, los radios y el indicador deslizante se dibujan correctos; solo cambió el ancho que
ocupan los nombres. La heurística sigue valiendo: mirar el ratio de píxeles antes de
diagnosticar (~100% = estilos caídos; 1-5% = texto o layout).
