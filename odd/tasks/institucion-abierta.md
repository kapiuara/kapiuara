# La institución es un parámetro, no una lista cerrada

Objetivo: que `@kapiuara/ui` se pueda usar **fuera de UCU** sin tocar la librería, y probarlo en
tres consumidores reales con objetivos distintos.
Rama: `feat/institucion-abierta`. Entrega: un PR. Runner: `pnpm check` desde la raíz del monorepo.

## Specs

**S1.** Decisión del dueño (2026-12-02), textual: _«pero ucu es ucu o sea kapiraura no es ucu es
mio que lo voy a suar en cuu en uner en siu en mis proyectos»_ y _«si bien seguro se use mucho mas
en ucu»_. O sea: Kapiuara es del dueño, no de la UCU. UCU va a ser el consumidor más pesado, así
que **el preset `ucu` se queda**; lo que no puede quedar es que sea la ÚNICA puerta.

**S2.** `institution` acepta hoy sólo `KapiInstitution`, que es
`keyof typeof KAPI_INSTITUTIONS`, y `KAPI_INSTITUTIONS` tiene una sola clave: `ucu`. Medido en
`packages/ui/src/hooks/institutionLogic.ts:66` y declarado en `KapiRoot.tsx:50,217` y
`KapiShell.tsx:71`. Consecuencia: UNER, SIU o un proyecto propio **no tienen cómo entrar** salvo
escribiendo `brandTheme` entero a mano, que es justo la capa que el marco institucional vino a
evitar.

**S3.** `institution` debe aceptar también un **preset propio** (`KapiInstitutionPreset`), no sólo
un nombre de la lista. Aditivo: `institution="ucu"` sigue andando igual, así que no rompe a nadie.

**S4.** Probarlo en los tres consumidores que hoy están limpios (0 a 3 reglas que pisen la
librería), cada uno con objetivo distinto y **acento distinto**, para ver si se ven de la misma
familia y aun así se distinguen:

| Consumidor | Qué es | Hoy pide | Identidad a aplicar |
| --- | --- | --- | --- |
| `kapiuara-site` | el sitio de la librería | `^0.28.0` | base Kapiuara (sin institución) |
| `ucu/ucugestion-v2` | gestión | `^0.28.0` | `institution="ucu"` |
| `ucu/DEMO-portal` | el portal rehecho | `^0.28.0` | preset propio (ver L4) |

**S5.** Fuera de alcance a propósito: mover el preset `ucu` afuera de la librería (es una decisión
del dueño, y S1 dice que por ahora se queda), y el portal migrado (doce minors de salto y 75 reglas
de compatibilidad: su propia tarea).

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
| --- | --- | --- | --- | --- |
| T1 | S2, S3 | inline | hecha | `dc4768d0` · RED 1 fallo → GREEN 9/9 · `pnpm check` 530/530 |
| T2 | S4 | inline | hecha | `kapiuara-site bfcafc4` · 16/16, typecheck y build verdes |
| T3 | S4 | inline | hecha | `ucugestion-v2 c45d9ee` · 89/89 · capturas claro y oscuro |
| T4 | S4 | inline | hecha, bloqueada para instalar | typecheck y build verdes con la 0.43 enlazada local |

- **T1** — `institution` acepta un preset además del nombre. Toca `institutionLogic.ts`
  (`KapiBrandLayers` y el resolver de `composeBrandTheme`), los dos sitios de declaración de la
  prop (`KapiRoot.tsx`, `KapiShell.tsx`) con su JSDoc, un caso de test con preset propio, y el
  CHANGELOG.
- **T2** — `kapiuara-site` a `^0.42.0`, identidad base + acento propio.
- **T3** — `ucu/ucugestion-v2` a `^0.42.0`, `institution="ucu"` + acento propio.
- **T4** — `ucu/DEMO-portal` a `^0.42.0`, preset propio (no UCU) + acento propio.

## Log

**L1** — Pedido original del dueño, textual: _«dale arranca por esos tres peor no es ucu o sea la
onda es usar en todo mas alla de los colores por eso xq lso oclreos peuden varia y en 10 sismtras
que la idae es que ande en ucu pero leugo tengo mas cosas donde lo queiro usar fuera de ucu por
eso»_, _«pero ucu es ucu o sea kapiraurano es ucu es mio que lo voy a suar en cuu en uner en siu en
mis proyectos»_, _«si bien sewugo se use mucho mas en ucu»_.

**L2** — Lo que lo motivó, medido el 2026-12-02: seis consumidores de la librería y **cero** usan
`institution` ni `accent`. El marco salió en la 0.41.0 y los seis están entre 0.28 y 0.30. Estaba
probado por tests (AA en los dos esquemas, distancia OKLab ≥ 0,06 entre acentos) pero **por ningún
front real**.

**L3** — La prueba de que la librería aguanta objetivos distintos ya existía y no se había mirado:
`DEMO-portal` es el MISMO producto que el portal, rehecho sobre la librería, y le bastaron 420
líneas de CSS y **cero** reglas que pisen `.kapi-*`, contra 3378 líneas y 173 reglas del portal
migrado. Lo que pesa en el portal no es la librería: es haber arrastrado los píxeles de Mantine.

**L4** — Corrección de S4 al medir, 2026-12-02. A `DEMO-portal` se le había asignado «un preset
propio, NO UCU» para probar el camino de afuera. Al leer su `tema.ts` resultó que **ya escribía el
`brandTheme` entero a mano** —los dos esquemas, las dos tipografías y radios de píldora— y que sus
radios **no son** los del preset `ucu` incluido (`999px` contra `10px`). O sea que su preset propio
no duplica al incluido: es un marco distinto de verdad, y sirve igual para probar el camino del
objeto sin inventar una institución falsa.

**L5** — Hallazgo de diseño, no de código: **`accent` no puede expresar un tono por esquema.** Toma
UN color y lo ajusta hasta que se lea en cada esquema, así que el tono es el mismo en los dos. El
primario del portal es marino en claro y **ámbar** en oscuro: dos tonos distintos, no uno adaptado,
porque sobre el fondo oscuro el marino desaparece. Por eso en `DEMO-portal` el color queda en
`brandTheme` (que le gana al preset clave por clave) y no en `accent`. La capa de marco sí entra
entera por `institution`.

**L6** — Medición de las tres identidades, leída del DOM con Chromium (`--kapi-*` computados sobre
`.kapi`, claro y oscuro, capturas en el scratchpad de la sesión):

| Sistema | `--kapi-primary` claro | `--kapi-primary` oscuro | `--kapi-bg` claro | Tipografía | Radio de control |
| --- | --- | --- | --- | --- | --- |
| `kapiuara-site` | `#6c4fdf` | (su propio estado de tema) | `#f4f2fb` | Roboto Variable | 9px |
| `ucugestion-v2` | `#007d70` | `#21988c` | `#f5f3ee` | Public Sans | 9px |
| `DEMO-portal` | `#0b2545` | `#f2b705` | `#f5f3ee` | Public Sans | 899.1px |

Lo que prueba: los dos sistemas de UCU comparten fondo, neutros y tipografía, y se distinguen sólo
por el color; el sitio sigue siendo la identidad base de Kapiuara. El acento pedido (`teal`) salió
ajustado por esquema a dos valores distintos, que es la máquina de contraste haciendo su trabajo. Y
la píldora del portal llegó a los tokens derivados (`899.1px` es `999px × 0,9`), así que el preset
propio entra igual de hondo que el incluido.

**L7** — Dos defectos de integración que aparecieron **sólo al vestir** `ucugestion-v2`, los dos
invisibles antes porque la identidad base es casi blanca:

1. Ninguna de sus raíces usaba `fullscreen`, y el default de `KapiRoot` es EMBEBER (`kapi--embed`):
   el fondo cálido de la institución quedaba definido en el token y **sin pintar**. Arreglado en las
   cuatro raíces que SON la página.
2. Las dos tipografías del preset **no las carga nadie**, así que la familia cae a Roboto en
   silencio. No se arregló: `DEMO-portal` las trae con un `<link>` a Google Fonts, y eso manda la IP
   de cada usuario a un tercero. Es una decisión del dueño, pendiente.

**L8** — Pendiente que bloquea a T4: `DEMO-portal` declara `^0.43.0` porque pasa un preset de
institución propio, que la 0.42 no acepta. **La 0.43.0 no está publicada.** Hoy corre con la
librería enlazada local (`file:`) en `node_modules` únicamente; `package.json` declara la versión
honesta, así que un `pnpm install` limpio falla al resolver en vez de instalar una versión
equivocada en silencio. `DEMO-portal` no es un repo git, así que no hay commit suyo.
