# Operadores opcionales en la búsqueda facetada

## Objetivo

Que `KapiFacetedSearch` pueda, **de forma opcional**, dejar al usuario elegir *cómo* comparar antes
de elegir *con qué* — y que así reemplace al `advancedFilter` de `ucugestionfront` sin ser otro
componente.

## Problema

El `advancedFilter` de `ucugestionfront` y la búsqueda facetada son **el mismo modelo**: una lista
plana de `{field, operator, value, type}`, AND entre campos y OR dentro de un campo. La única
diferencia es que la facetada tiene el operador clavado en igualdad.

Hoy `KapiFacet.apply` recibe `(value: string)` y nada más. No hay forma de decir "fecha **mayor
que** 2026-01-01" ni "nombre **contiene** pérez": hay que elegir un valor y que coincida exacto.

Lo que **no** es un problema, y conviene dejarlo escrito porque condiciona el diseño: el componente
**no guarda ninguna selección**. Cada faceta trae su `apply` y los chips los arma la pantalla. Así
que los operadores no son estado nuevo del componente — son un paso más en el menú y un argumento
más en `apply`. Eso es lo que mantiene el cambio chico.

## Decisiones de diseño (el porqué)

- **`apply` gana un segundo parámetro, no cambia el primero.** `apply: (value, operator) => void`.
  Un consumidor que hoy escribe `(value) => …` sigue compilando: TypeScript acepta una función que
  ignora parámetros de más. Es la única forma de sumar el dato sin romper a nadie.
- **`facetMenuItems` gana un quinto parámetro opcional**, no cambia los cuatro que ya tiene. Está en
  `publicApi.test.ts`: es API pública y cambiarle la firma sería ruptura. Un parámetro opcional al
  final no lo es.
- **Sin `operators`, nada cambia.** Ausente o vacío equivale a `["eq"]`, el menú no agrega ningún
  paso y el chip se dibuja igual que hoy. La feature es opt-in de verdad, no "opt-in con asterisco".
- **Con un solo operador tampoco se pregunta.** Si la faceta declara `["contains"]`, se aplica sin
  mostrar un menú de una opción sola. Un paso que no ofrece elección no es una elección.
- **Una palabra por operador, no un símbolo.** `≥` no tiene equivalente para `contains`, y un lector
  de pantalla lee los símbolos mal o no los lee. El chip dice "Fecha mayor que: 2026-01-01". Para
  `eq` no dice nada extra: queda "Fecha: 2026-01-01", exactamente como hoy.
- **Los textos van planos en los labels, no anidados.** `operatorEq`, `operatorNe`, … en vez de un
  `operators: Record<…>`. Un `Record` anidado adentro de `KapiLabelsOverride` obligaría al
  consumidor a redefinir las nueve claves para pisar una sola.
- **`between` queda afuera a propósito**: para fechas ya es el `kind: "dateRange"`. Para números
  haría falta un `kind` nuevo, y eso es otra feature.
- **`in` (varios valores) queda afuera a propósito**: el componente elige un valor por vez; varios
  valores de la misma faceta ya son varios chips, y la semántica la pone el consumidor. No cambia.

## Alcance autorizado

- `packages/ui/src/components/inputs/facetedSearchLogic.ts`: tipo del operador, `facetOperators`,
  `facetMenuItems` con el paso nuevo, `facetChipText` consciente del operador.
- `packages/ui/src/components/inputs/KapiFacetedSearch.tsx`: el paso en el menú, el estado en vuelo,
  el teclado (Backspace suelta primero el operador y después la faceta), los labels nuevos.
- `packages/ui/src/components/inputs/KapiFacetedSearch.css`: lo mínimo para el ítem de operador.
- `packages/ui/src/components/inputs/index.ts` y `packages/ui/src/publicApi.test.ts`: los nombres
  nuevos, en el mismo commit que el cambio de API.
- Tests: `facetedSearchLogic.test.ts`, `KapiFacetedSearch.test.tsx`, y un `*.types.test.tsx` nuevo
  para fijar que `apply` de un parámetro sigue compilando.
- `packages/ui/demo/views/FacetedSearchDemo.tsx`: una tarjeta que lo muestre.
- `packages/ui/README.md` y `packages/ui/CHANGELOG.md`.

Fuera de alcance: tocar `ucugestionfront`, el `kind` numérico, `between`, `in`, y la búsqueda libre
por campo elegido (es la otra deuda abierta).

## Tareas

- [x] **T1 — el tipo y la lógica pura.** `KapiFacetOperator`, `KapiFacet.operators`,
      `KapiFacetChip.operator`, `facetOperators(facet)`, el paso de operador en `facetMenuItems` y
      `facetChipText` con el texto del operador ya resuelto (la función es pura: recibe el texto, no
      lo traduce).
      Checks: `facetedSearchLogic.test.ts` cubre faceta sin `operators`, con uno solo, con varios,
      con operador ya elegido, y `facetChipText` con `eq` / sin operador / con otro.
- [x] **T2 — el componente.** Estado en vuelo `{facet, operator}`, el paso en el menú, Backspace que
      suelta primero el operador, los nueve labels nuevos más `pickOperator`, y el `apply` con los
      dos argumentos. Las facetas `flag` con operador aplican apenas se elige la comparación; las
      de fecha muestran el calendario recién después.
      Checks: `KapiFacetedSearch.test.tsx` recorre con teclado y con mouse el camino de dos pasos,
      verifica que una faceta sin `operators` no cambió en nada, y `await axe(container)` limpio.
- [x] **T3 — API pública y demo.** Exports en el barrel, lista de `publicApi.test.ts`, tarjeta en
      `FacetedSearchDemo.tsx` con una faceta de texto (`contains`/`startsWith`) y una de fecha
      (`gte`/`lte`), README y CHANGELOG.
      Checks: `CI=true pnpm check` verde y el demo compila (`build:demo`).

## Criterios de aceptación

1. Una faceta **sin** `operators` se comporta exactamente como hoy: mismo menú, mismo chip, mismos
   pasos. Lo prueba un test, no la lectura del diff.
2. Un `apply: (value) => …` escrito antes sigue compilando. Lo fija un `*.types.test.tsx`.
3. Con dos o más operadores, el menú ofrece el paso; con uno solo, no.
4. El chip de un operador que no es `eq` **dice cuál es**, tanto en pantalla como en su nombre
   accesible.
5. `CI=true pnpm check` verde y `a11y.spec.ts` sin violaciones.

## TDD

No hay modo TDD configurado en el proyecto; la convención es test junto al cambio, en el mismo
commit. Runner: `CI=true pnpm check` (vitest, dos proyectos: `logic` en node y `dom` en jsdom).
`facetedSearchLogic.test.ts` va al proyecto `logic`.

## Entrega

Un solo PR. La estimación es ~450–550 líneas contando tests, por arriba de la heurística de 400:
es un solo comportamiento coherente y partirlo dejaría un PR con el tipo sin el componente que lo
usa. Estrategia: `ask-on-risk`; si al cerrar T2 la cuenta real se va bastante más arriba, se corta
T3 a un PR aparte.

## Progreso

**T1 y T2 van en un solo commit** (`e493d96`), y no es pereza: cambiarle la firma a `apply` deja
las cuatro llamadas del componente en rojo, así que separarlos dejaba un commit que no typechequea
y rompía `git bisect`. Verificado, no supuesto: `tsc --noEmit` sobre `e493d96` sale 0.

**T3 — `2abc39c`**: barrel, `publicApi.test.ts` (dos nombres nuevos: `facetOperators` y
`KapiFacetOperator`), `facetedSearchOperators.types.test.tsx`, la tercera tarjeta del demo, README y
CHANGELOG (bajo 0.7.0, que todavía no salió).

### Decisiones que el doc no había previsto, y que tomó el escritor

- **`loadOptions` espera a que se elija la comparación.** `needsLoad` ahora excluye el paso de
  operador. Pedirle valores al servidor antes de saber cómo se va a comparar es una llamada tirada.
- **Tipear no filtra los operadores.** Son nueve como máximo y las flechas alcanzan; además el campo
  es donde se escribe el valor de una faceta de fecha.
- El nombre accesible del desplegable mientras se elige es `"<faceta>: Cómo comparar"`.
- La etiqueta de la faceta pendiente dice `"Nombre contiene:"`, y nada extra para `eq`.

### Limitación conocida

Un chip **sin valor** y con un operador que no es `eq` queda gramaticalmente al revés en español:
una faceta `flag` llamada "Urgente" con `ne` dibuja `"Urgente no es"`. No se arregla con más código:
arreglarlo bien pide una gramática por operador y por idioma. La guía es no darle `operators` a una
faceta `flag`; dos flags ("Urgente" / "No urgente") dicen lo mismo y se leen bien. El demo no la
ejercita.

## Evidencia verificada por el orquestador

- `CI=true pnpm check`: verde, corrido por el orquestador, no sólo reportado. `ui` 223 archivos /
  **2240** tests (eran 221 / 2209: entraron 31), `access` 40, `tokens` 25.
- `tsc --noEmit` sobre el commit intermedio `e493d96`: exit 0. El historial queda bisectable.
- `build:demo`: lo corre `visual/run.sh` dentro de la imagen fijada, así que la corrida visual lo
  cubre.
