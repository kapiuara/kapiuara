# Ids inferidos: `NoInfer<Id>` en toda prop opcional

## Objetivo

Que un id que no existe entre los ítems sea un error de compilación en los 8 componentes
genéricos, no sólo en los 3 que ya lo logran.

## Problema (medido, no supuesto)

`CLAUDE.md` lo dice sin condiciones: «Toda prop opcional que lleve un `Id` ya inferido desde los
ítems va en `NoInfer<Id>`». Lo cumplen `KapiChatList`, `KapiSteps` y `chatLogic`. **No lo cumplen
21 props en 8 componentes.**

La medición, con `tsc --noEmit` sobre sondas descartables (`src/components/__probe.types.test.tsx`):

| Caso | Escritura | ¿Rechaza un id ajeno? |
| --- | --- | --- |
| C | ítems anotados + handler con parámetro **anotado** (`onChange={setV}`) | ✅ sí |
| D | ítems anotados + handler con parámetro **inferido** (`onChange={(id) => …}`) | ❌ **compila** |
| D' | ítems inline, con o sin handler | ❌ **compila** |
| E | los 3 que ya llevan `NoInfer`, sin handler | ✅ sí |

O sea: hoy el tipado sólo protege si el consumidor escribe el handler con el parámetro anotado a
mano. En la forma en que cualquiera escribe un handler —una flecha con el parámetro inferido— el
componente acepta un id que no existe y el error aparece en el navegador, como una pestaña que
nunca se marca activa.

`src/components/selectionApi.types.test.tsx:52` ya fija el caso C en verde, y por eso el agujero
pasó desapercibido: el test que existía probaba justo la escritura que sí protege.

## Costo asumido (rompe tipos, no runtime)

Con `NoInfer`, `value={unString}` deja de compilar: `Id` sale sólo de los ítems. Es un breaking
change **de tipos**, sin un byte de cambio en runtime.

La salida explícita queda abierta y es de una anotación: anotar los ítems con el genérico en
`string` (`const items: KapiTabItem[] = […]`) devuelve `Id = string` y todo vuelve a ser laxo. Se
prefiere estricto por defecto con salida explícita, antes que laxo por defecto con una protección
que depende de acordarse de anotar el parámetro del handler.

`src/components/selectionApi.types.test.tsx:42` documentaba el caso laxo como intencional para
`KapiTabs`; pasa a documentar esa salida explícita.

## Alcance autorizado

- `src/`: las 21 props. Nada de runtime.
- Las llamadas internas que rompan (demo y tests).
- Un test de tipos que fije el **caso D** en los 8 componentes.
- CHANGELOG + versión.

Fuera de alcance: las props que SON la fuente de inferencia (`items`, `tabs`, `children` de
`KapiTreeNode`) y los callbacks (`Id` en posición de salida).

## Tareas

- [x] T1 — `NoInfer<Id>` en las 9 props escalares (Rail, Tabs, ContextPanel, FilterChips, PanelGroup, Segmented)
- [x] T2 — `NoInfer<Id>` en las 12 props de array (Checklist, Accordion, Tree, incluidos los 4 alias deprecados del Tree)
- [x] T3 — arreglar las llamadas internas que rompan
- [x] T4 — `idInference.types.test.tsx`: caso D en los 8, y la salida explícita
- [x] T5 — gate completo: `pnpm check` + `pnpm build` + `check:package` + `test:visual`
- [x] T6 — CHANGELOG 0.24.0, publicar, subir el consumidor

## Verificación

`pnpm check`, `pnpm build`, `pnpm --filter @kapiuara/ui check:package`, y `sh visual/run.sh`
(obligatorio: editar `.tsx` del demo mueve la huella de `visual/.fingerprint`).

## Evidencia

- **T1 + T2 — 21 props.** `NoInfer<Id>` en las 9 escalares y las 12 de array. Los callbacks quedaron
  intactos a propósito: un intento de aplicarlo también ahí rompió 4 llamadas del demo con
  `Dispatch<SetStateAction<…>> is not assignable to (id: string) => void`, porque en un callback el
  `Id` está en posición de salida.
- **T3 — 5 llamadas internas, en todo el demo y 5.354 pruebas.** `TableToolsDemo` angostó el estado
  (`useState<"full" | "narrow">`), `TabsBreadcrumbDemo` y `ThemeEditor` anotaron los ítems con el
  genérico en `string` (el id lo manda la ruta / los datos), y los dos tests de tipos que
  documentaban el caso laxo (`selectionApi` y `consumerTypes`) ahora documentan la salida explícita
  sin perder lo que cada uno probaba.
- **T4 — el test está probado en rojo.** Quitando el `NoInfer` de los 9 archivos, `tsc` reporta
  **17 de 17** `Unused '@ts-expect-error' directive`: los 17 agujeros eran reales.
- **T5 — gate.** `pnpm check`: 5.353 + 50 + 31. La única falla fue `visualFingerprint.test.mjs`,
  esperada por editar `.tsx` del demo, y la cerró `visual/run.sh`. Segunda corrida: **5.354 + 50 +
  31, EXIT=0**. `pnpm build` verde, 0 sourcemaps, `check:package` todo 🟢 incluido `node10`.
- **T5 — visual.** `sh visual/run.sh`: **451 passed, 0 baselines movidas**. Era lo esperado: un
  cambio de tipos no mueve un píxel, y sirve de control de que no se colara nada de runtime.
- **T6 — release.** Commit `1e6f997`, tag `ui-v0.24.0`. Invariante verificado antes de publicar:
  `HEAD == tag == origin/main == 1e6f9975541fe8e740da0097a9a28010fbb9e552`, árbol limpio, en `main`,
  `package.json` en `0.24.0`.
