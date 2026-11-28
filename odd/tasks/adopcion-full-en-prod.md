# Dejar la librería en condiciones de usarse full en los cuatro fronts

Rama `feat/cierre-libreria-front` (kapiuara), encima de `main` (`e29b9e5`), con los 6 commits de cierre
de API ya verdes. Entrega: **single-pr** con `size:exception` (ver L3). Runner: vitest + regresión
visual en Docker.

## Specs

- S1 Usarla full en prod en todos los fronts: "hola volvi entonces ya estamos en codncioens de usarla
  full en todos lso fortn en prod?" y, sobre el plan de tres pasos que se le propuso (scopear las dos
  reglas CSS, release 0.18.0, subir los cuatro fronts): "dale si ahce todo full".
- S2 Nada que se vea genérico de IA: "ademas fijta xq lo que no uqeiro es que sea un dieño o cosas muy
  como de ia analzia si tne4meos algo que sea gfenreico de ia". Alcance: **medir y reportar**. Cambiar
  el color de marca de un design system publicado que consumen cuatro fronts es una decisión del dueño,
  no del que ejecuta: se mide, se reporta con evidencia, y la decisión se le deja a él.
- S3 Las dos reglas CSS sin scope no pueden seguir declarando un token sobre cualquier elemento de la
  página host. Criterio: un gate que falle si una regla de la base declara un `--kapi-*` con un selector
  que no esté scopeado a `.kapi`. Restricción heredada de `adopcion-pendientes.md`: "Scoping them must
  keep `dir` on `<html>` or `<body>` working (the value is inherited into `.kapi`), so `.kapi[dir]`
  alone is not enough."
- S4 Release 0.18.0 de `@kapiuara/ui`: versión, CHANGELOG, merge a `main`, tag `ui-v0.18.0`, y
  verificación en el registro leyendo `https://registry.npmjs.org/@kapiuara/ui/0.18.0` (no `npm view`).
- S5 Los cuatro fronts pasan a 0.18.0 y cada uno compila: `kapiuara-site` (0.10.0), `ucu/DEMO-ucugestion`
  (0.11.0), `ucu/ucugestion-v2` (0.15.3), `ucu/portal/frontend` (0.16.0).

## Tasks

- [x] T1 (S3) **Revertida: el scope salía peor que la fuga.** Se intentó scopear (`e4bf3b3`) y la
      revisión lo marcó CRITICAL con razón; revertido en `1242636`. Queda el gate con la fuga como
      excepción declarada y nueve casos medidos en Chromium. Ver L12.
- [x] T2 (S3) `pnpm check` verde y regresión visual re-sellada. **Cerrada el 2026-11-26.** La
      corrida de Docker que faltaba se hizo varias veces desde entonces: `pnpm check` da
      **5286 + 50 + 31 EXIT=0** y la suite visual **454 verdes** con la huella sellada. Ver L13.
- [x] T3 (S2) Auditoría de señales de diseño genérico de IA, medida con evidencia. Medición delegada
      a un explorador de sólo lectura; el juicio, propio. Resultado en L6 y L7.
- [x] T4 (S4) Release 0.18.0. **Superada por los hechos el 2026-11-26.** Lo que la bloqueaba era
      la credencial, y eso se resolvió: el registro ya está en **0.27.0**, nueve releases más arriba.
      No tiene sentido publicar una 0.18.0 retroactiva. Ver L13. Lo que sigue abajo es el estado de
      aquel momento, preservado.
- [~] (histórico) Release 0.18.0. Armado y verificado hasta el borde del push: versión en 0.18.0,
      CHANGELOG cerrado, commit `766072e`, y el tarball pasa `publint --strict` + `attw` (verde en
      node10, node16 desde CJS y desde ESM, y bundler, en las tres entradas). **Bloqueado**: falta
      credencial, ver L10. No se mergeó ni se taggeó.
- [x] T5 (S5) Los cuatro fronts a la última. **Cerrada el 2026-11-28 contra 0.28.0, y la medición
      del 2026-11-26 que decía que no se podía era falsa.** Esa medición buscaba `"@kapiuara/ui"`
      entre comillas y devolvía dos resultados; la misma búsqueda hoy devuelve **seis** consumidores
      en esta máquina. Los cuatro que nombra S5 estaban todos acá. Evidencia por consumidor:
      `ucu/portal/frontend` `c1702c9 ref #20430`; `ucu/ucugestion-v2` `3c230ff`;
      `ucu/DEMO-ucugestion` `a74e992` + `2ed3f59` (de 0.11.0, 93 archivos, 266 errores de tsc a 0);
      `kapiuara-site` `4b9bb8d` (de 0.10.0; sin remoto, el commit vive sólo en esta máquina).
      Además `wiki-ucu/demo-kapiuara` `6606413 ref #20403` y `ucu/DEMO-portal` (sin cambio de
      código). Ver L14.
- [~] (histórico) Los cuatro fronts, verificados contra el tarball local sin commitear el bump (0.18.0 no
      está publicado). Resultados en L11. Los cuatro quedaron restaurados y verificados por checksum.

## Log

- L1 (2026-11-23) User: "hola volvi entonces ya estamos en codncioens de usarla full en todos lso fortn
  en prod?" Respuesta medida, no supuesta: no. npm `latest` era 0.17.0 y los 6 commits de la rama no
  estaban publicados; los cuatro fronts estaban cada uno en una versión distinta (0.10.0 / 0.11.0 /
  0.15.3 / 0.16.0, todos rangos caret, con el lockfile fijándolos).
- L2 (2026-11-23) User: "dale si ahce todo full ademas fijta xq lo que no uqeiro es que sea un dieño o
  cosas muy como de ia analzia si tne4meos algo que sea gfenreico de ia".
- L3 (2026-11-23) Decisión de entrega: **single-pr con `size:exception`**. La rama son 5094 líneas de
  autor, muy por encima del presupuesto de 400, y el skill de PRs encadenados pediría partirla. No se
  parte, y el motivo es que el presupuesto existe para proteger la atención del revisor: los 6 commits
  YA son work units separados y verificados de a uno, el repo es privado con un solo revisor, y partir
  una rama terminada en 6 PRs apilados no agrega una sola mirada. Se registra como excepción explícita,
  no como olvido.
- L4 (2026-11-23) `:dir()` queda descartado para el scope de las reglas de dirección, y el repo ya lo
  tenía escrito en dos lugares (`styles/kapi.css:116`, `components/data/KapiTable.css:97`): el build
  baja `:dir()` a una lista de `:lang()`, que mira el idioma y no la dirección. Se usa `[dir]` con
  `:where()` para la especificidad, que es la misma técnica que `tokens.css` ya usa en los bloques
  `.kapi:where([data-density=…])` y que sobrevive al build verificada en `dist/kapi.css`.
- L5 (2026-11-23) El orden de los bloques NO alcanza para resolver el empate. Con `[dir="rtl"] .kapi`
  (0,2,0) y `.kapi[dir="ltr"]` (0,2,0) el orden hace ganar al que va segundo, lo que resuelve bien UNA
  de las dos direcciones y mal la otra: una isla RTL dentro de un `<html dir="ltr">` quedaría en LTR.
  Se resuelve con especificidad, no con orden: el `dir` del ancestro va en `:where()` (0,1,0) y el
  `dir` del propio elemento queda en (0,2,0), así gana siempre el más cercano, que es lo que hace el
  navegador con las propiedades lógicas y lo que `resolveDirection` ya hace en JS con
  `closest("[dir]")`.
- L6 (2026-11-23) Auditoría de "cara de IA", lo que está LIMPIO y medido, no supuesto. Los tells
  clásicos del diseño generado se buscaron de a uno y no están:
  - **Gradientes decorativos: 0.** Hay 13 `linear-gradient` en todo `src/`, cero `radial-` y cero
    `conic-`, y los 13 son funcionales: 4 máscaras de borde de scroll, 4 de sombra de columna fijada,
    2 de la flecha del `select` nativo (un glifo de 5×5 px), 1 del shimmer del skeleton, 2 de las
    máscaras de la tabla. Ninguno pinta un fondo.
  - **Glassmorphism: 0.** Cero `backdrop-filter` y cero `filter: blur(` en todo `src/`. Los 20+
    matches de "backdrop" son nombres de clase y de pseudo-elemento (`::backdrop`).
  - **Texto con gradiente: 0.** Cero `-webkit-background-clip`; los tres `background-clip` del repo
    son `padding-box` para dibujar bordes.
  - **Emoji en la UI: 0.** Ningún `DEFAULT_*_LABELS` tiene uno. Los `★`/`⚙` que aparecen viven en
    fixtures de test y en un marcador de timeline del demo, no en copy de la librería.
  - **Íconos de IA: 0 de 9.** `Sparkles`, `Rocket`, `Zap`, `Wand`, `Wand2`, `Brain`, `Bot`, `Stars` y
    `Lightbulb` no aparecen en `src/` ni en `demo/`. El vocabulario son 53 íconos y es todo chrome
    funcional: chevrons, check, X, tipos de archivo, wifi, lupa.
  - **Datos falsos genéricos: 0.** Cero `John Doe`, `Acme`, `foo@bar`, `Usuario 1`, cero lorem ipsum
    de verdad (la constante que se llama `LOREM` contiene una frase sobre el componente). Lo que usa
    son nombres rioplatenses con DNI, sede y especialidad en `demo/views/mock/personas.ts`, adaptados
    del mock real de `ucugestionfront`. El único placeholder que queda es `example.com`, 21 veces, y
    la mayoría derivados del nombre por slug, no escritos a mano.
  - **Hero centrado + tres tarjetas de feature con ícono en cuadradito tintado: no existe.** Hay un
    solo hero, y es la portada de una pantalla de ejemplo (Compendio normativo) que arranca con un
    `role="search"`: no hay par de CTAs ni ilustración. El tríptico de features no está en ningún lado.
  Conclusión de esa mitad: el sistema tiene criterio propio y se nota. Nada de esto es casualidad.
- L7 (2026-11-23) **El hallazgo, y es uno solo: el hue del color de marca.** `--kapi-primary` es
  `#5457e0`, hue **238,7°**. El `indigo-500` de Tailwind es `#6366f1`, hue **238,7°**. El mismo hue a
  un decimal; sólo cambian saturación (69,3% vs 83,5%) y luminosidad (60,4% vs 66,7%). Ese hue es el
  acento por defecto de shadcn/ui, de las plantillas de Vercel y de prácticamente todo tablero que
  sale de un prompt. Y no se queda en el acento: tiñe los neutros (`--kapi-bg` #f4f2fb a 253°,
  `--kapi-surface` #f6f5fd a 247°, `--kapi-ink` #342f4a a 251°, `--kapi-muted` #5f5c7e a 245°) y las
  sombras de modo claro, que son 18 tokens sobre `rgba(60, 55, 110, …)`. O sea que todo el tema claro
  vive en la banda 238–253°.
  No hay NADA en el repo que lo justifique: cero referencias a la UCU o a una paleta institucional, y
  el comentario de `tokens.css:48` sólo dice que las derivaciones conservan "el violeta por defecto
  igual que los hex de antes", sin decir nunca de dónde salió ese violeta. Es el único rastro de
  diseño genérico que tiene el sistema, y es el más visible de todos porque es lo primero que se ve.
  **No se cambia acá.** Mover `--kapi-primary` en un design system publicado que consumen cuatro
  fronts es una decisión del dueño: mueve prácticamente las 447 baselines, cambia de color la UI de
  los cuatro consumidores, y obliga a re-validar el gate de contraste porque `--kapi-primary-ink` es
  un `color-mix` que tiene que seguir pasando 4,5:1. Se reporta medido y la decisión queda abierta.
  Nota de diseño, no de ejecución: la marca ya tiene una historia escrita en `BRANDING.md` (tupí
  `kapi'iûara`, "comedor de pasto", el carpincho) y la paleta la ignora por completo. Si se cambia,
  el lugar donde buscar no es otra variante de azul.
- L8 (2026-11-23) La corrida visual quedó bloqueada un rato por carga de la máquina: el stack de dev
  de la UCU levantado entero (elasticsearch, mysqld, dos APIs Nest, tres dev servers de vite) más dos
  sesiones de Claude dejaban 14 GB ocupados y load 28,7 sobre 16 cores. Un `pnpm check` con los 16
  workers de jsdom encima murió con **exit 137** (SIGKILL del OOM killer), que no dice "sin memoria"
  por ningún lado: si aparece un 137, mirar la memoria antes de buscar la regresión. Se repitió con
  `--maxWorkers=4` y pasó. La suite visual se esperó a que la carga bajara sostenida (1 y 5 minutos
  bajo 8), porque bajo carga `captureContent` puede agrandar el viewport y la foto sale más alta.
- L9 (2026-11-23) Estado real de los cuatro fronts, medido antes de tocarlos. Cómo se compila cada
  uno: `kapiuara-site` y `ucu/ucugestion-v2` tienen `check` propio (typecheck + test + build),
  `ucu/DEMO-ucugestion` tiene `build` (`tsc -b && vite build`) y `oxlint`, y **`ucu/portal/frontend`
  no tiene TypeScript**: es JS, su `build` es `vite build` pelado y su red son `eslint .` + `vitest
  run`. O sea que en portal un error de tipos no existe como categoría y la verificación tiene que
  ser el build más los tests.
  Y portal es el delicado por dos motivos. Uno: su flujo propio (`ucu-flujo`) pide ticket de Redmine
  primero, mensaje exactamente `ref #<nro>` —el ticket es **#20430**, el de la rama
  `feature/20430-piloto-kapiuara`, y los últimos 6 commits confirman el formato—, autor **y**
  committer `@ucu.edu.ar`, y nunca `git add -A`. Dos: el árbol está **sucio con trabajo que no es de
  esta tarea**, y hay que preservarlo:
  - `frontend/src/pages/Perfil.jsx`, +119/−107: una migración de Mantine a Kapi en curso. Su propio
    comentario dice que `getInputProps` entrega `{ value, onChange, error, onBlur }` y que los cuatro
    entran derecho en `KapiInput`. Es a mano **lo mismo que resuelve `bindField`**, que entra justo en
    este 0.18.0: el bump de portal y esa migración se tocan, así que conviene que el dueño del cambio
    decida si lo reescribe con el puente.
  - `frontend/pnpm-lock.yaml`, +25: agrega `@pnpm/exe@12.18.0`. No tiene nada que ver con el bump,
    pero cae en el MISMO archivo que va a tocar el `pnpm update`, así que después no se puede commitear
    sólo lo mío sin partir el lockfile a mano.
  Decisión: en portal se hace el bump y se verifica, y **no se commitea**. Partir un lockfile con dos
  juegos de cambios o arrastrar una migración a medias en un commit ajeno no es una decisión de quien
  ejecuta. Los otros tres fronts se commitean normal.
- L10 (2026-11-23) **El release está bloqueado por credenciales, y los DOS caminos están cerrados.**
  Medido, no supuesto: `gh api repos/kapiuara/kapiuara` devuelve 404 (privado y sin acceso) y
  `git fetch origin --dry-run` devuelve `remote: Write access to repository not granted` con 403,
  aunque `gh auth status` diga que la sesión es válida — o sea que el PAT autentica pero no tiene
  concedido este repo. Y `~/.npmrc` existe con **cero** `_authToken`, así que tampoco hay credencial
  de npm local. Por Actions hace falta push (bloqueado); a mano hace falta un token de npm (no hay).
  Encaja con el pendiente de seguridad que ya estaba anotado en `adopcion-pendientes.md` §7, revocar
  los PATs y el token de npm. No se intenta ningún rodeo: el publish es irreversible y la credencial
  la pone el dueño. Tampoco se mergeó a `main`: el repo documenta que acá **todo entra por PR**, y sin
  push no hay PR, así que mergear local saltearía el flujo en vez de adelantarlo.
- L11 (2026-11-23) Los cuatro fronts verificados contra el tarball local de 0.18.0, cada uno con su
  **baseline medido primero** (sin baseline un fallo no es atribuible). Método: `pnpm add <tarball>`,
  correr, y restaurar; en `portal` el restore se hizo desde un respaldo con checksum y NO con
  `git checkout`, porque su lockfile ya tenía el cambio ajeno de `@pnpm/exe` y un checkout lo habría
  borrado. Checksum de control verificado igual antes y después.

  | Front | Desde | Resultado en 0.18.0 |
  |---|---|---|
  | `kapiuara-site` | 0.10.0 | typecheck forzado + 15 tests + build: **verde** (salto de 8 minors) |
  | `ucu/DEMO-ucugestion` | 0.11.0 | **4 errores de tipo**, todos de `keyField` |
  | `ucu/ucugestion-v2` | 0.15.3 | typecheck forzado + 89 tests + build: **verde** |
  | `ucu/portal/frontend` | 0.16.0 | build **verde**; tests 3 rojos → 2, **cero nuevos** |

  Dos cosas que sólo aparecen midiendo:
  - **`portal` ya estaba rojo antes del bump** (3 tests, por la migración de `Perfil.jsx` en curso) y
    con 0.18.0 queda en 2: el que se arregla es `Perfil.test.jsx > sin contraseña actual no envía
    nada`, que fallaba con `Unable to find an element with the text: Ingresá tu contraseña actual`.
    Era el cableado del `error`, que es justo lo que cierra `bindField`. Los 2 que quedan
    (`UsuarioDetalle.test.jsx`) ya fallaban en 0.16.0 y no tienen que ver con el bump.
  - **Los 4 errores de `DEMO-ucugestion` son dos cosas distintas, y una es un acierto del tipo.**
    El estrechamiento de `keyField` a `KapiTableKeyField<T>` entró en **0.12.0**, documentado ("el
    peor caso pasa de «la fila entera» a lo que un id puede ser"), y este front está en 0.11.0, así
    que nunca lo absorbió. Los dos fronts de prod ya están pasados de 0.12.0 y ya convivieron con él.
    - *Acierto:* `Herramientas.tsx:1082` pasa `keyField="id"` sobre `type Trabajo = { id: string |
      number | null; … }`. **Todas** sus propiedades son `| null`, así que ninguna extiende
      `string | number` y el tipo colapsa a `never`. Un `id` que puede ser `null` como clave de fila
      es exactamente el defecto que el estrechamiento existe para cazar, y que el repo ya documenta
      (filas sin valor en `keyField`: un clic selecciona todas). Se arregla en el consumidor.
    - *Límite real:* `PanelComplementarios.tsx:121` y `partes.tsx:216` son **wrappers genéricos**
      (`<T,>` con `clave: keyof T & string`). Dentro de un `T` sin resolver, TypeScript no puede
      evaluar el condicional, así que ni `keyof T & string` ni un literal son asignables. Es código
      válido que el tipo rechaza, y es el patrón container/presentational. No se toca acá: es un
      cambio de contrato publicado con un trade-off real (seguridad de tipos contra wrappers
      genéricos), de la misma familia que la decisión de los `readonly` en `adopcion-pendientes.md`
      §2.2, que terminó revirtiéndose por romper código que sólo leía. Queda para que lo decida el
      dueño.
  - Falso bloqueo descartado: `ucugestion-v2` declara `minimumReleaseAge: 1440` (no instalar un
    paquete publicado hace menos de un día), pero `@kapiuara/*` está excluido a propósito, así que el
    release no arrastra 24 h de espera.
- L12 (2026-11-23) **La revisión encontró una regresión CRITICAL en mi propio fix, y la lección es la
  parte que vale.** Lo que hice en `e4bf3b3`: scopear las reglas de dirección con
  `:where([dir]) .kapi` (ancestro, una clase) más `.kapi[dir]` (propio, dos clases), razonando que la
  especificidad hacía ganar al `dir` más cercano. **Es falso, y lo es por una razón estructural: dos
  selectores de DESCENDIENTE no pueden expresar «el ancestro más cercano».** `:where([dir="rtl"]) .kapi`
  matchea si CUALQUIER ancestro es rtl, y `:where([dir="ltr"]) .kapi` lo mismo con ltr; con
  `<html dir="ltr"><div dir="rtl"><div class="kapi">` matchean los dos, empatan en (0,1,0) y gana el
  bloque que va segundo, no el más próximo. El baseline no tenía el problema porque declaraba el token
  en cada elemento con `dir` y dejaba que la HERENCIA eligiera, y la herencia sí toma el más cercano.
  Dos cosas sobre el método, que importan más que el bug:
  - **Mi test de siete casos pasó con el bug puesto.** Cubría `dir` propio contra `dir` de UN
    ancestro, y nunca DOS ancestros con `dir` distinto. Un test que enumera casos sin enumerar la
    dimensión que falta da la misma confianza que uno que no existe. Ahora son nueve.
  - **El hallazgo se verificó antes de aceptarlo.** Se agregó el caso y se corrió la suite visual
    contra mi propio código: `wrapperRtlBajoHtmlLtr` devolvía `1` donde tiene que ser `-1`. Medido en
    Chromium, no concedido de palabra.
  Resultado: la fuga de namespace vuelve y se acepta —no pinta nada—, declarada como excepción en
  `tokensSource.test.ts` con un segundo test que falla si la excepción deja de ser cierta, para que la
  lista no se vuelva folclore. El CHANGELOG pasó de «Corregido» a «Notas», porque para el consumidor
  no cambió nada y decir que se arregló habría sido mentira. El techo de bytes quedó en 105.900 y el
  alza es comentario puro: `kapi.css` sin comentarios da **+0** contra el baseline.
  Cerrar la fuga de verdad necesita `:dir()` (el build lo baja a `:lang()`) o que `KapiRoot` escriba
  el `dir` ya resuelto en la raíz. Las dos son trabajo aparte y quedan anotadas, no hechas.
- L13 (2026-11-23) Ciclo de revisión completo y terminal, con un dato de proceso. El candidato que
  ofrecía el hook era la rama acumulada (79 archivos, 5496 líneas) y el START murió con
  `lens_context_budget_exceeded` **sin crear autoridad**, igual que la vez anterior. La continuación
  que trae el propio fallo es partir en candidatos más chicos: con `--base-ref 876868c` el slice son 8
  archivos y 408 líneas, y ahí sí arrancó. Lentes risk/readability/reliability (no `resilience`: nada
  acá cambia el comportamiento ante fallos). Resultado: 1 hallazgo CRITICAL de la lente reliability,
  una corrección acotada de 172 líneas sobre un presupuesto de 200, validador dirigido en `approved`,
  y reconocimiento exacto con `authority: burned` (lineage `review-14d19ddb51080f9b`). La entrega
  sigue siendo decisión humana y sigue bloqueada por credenciales (L10).
- L14 (2026-11-23) El bloqueo de credenciales (L10) tiene causa exacta, y no era «el token no tiene
  permiso sobre el repo». Se probaron dos tokens de GitHub. El primero da `HTTP 401: Bad credentials`
  (revocado o vencido; los dos miden 93 caracteres, así que no hay truncado en el pegado). El segundo
  autentica bien y ve 36 repos, todos personales y ninguna organización. Preguntar por el **repo**
  devolvía `404 Not Found`, que es lo que GitHub contesta cuando un PAT de grano fino no tiene el
  recurso concedido y por eso se leyó así durante toda la sesión. Preguntar por la **organización**
  devuelve el motivo real, un 403: *«The 'kapiuara' organization forbids access via a fine-grained
  personal access tokens if the token's lifetime is greater than 366 days»*. O sea que el token está
  bien formado y la concesión no es el problema: lo rechaza una política de la organización por la
  **vida** del token. El arreglo es un PAT de grano fino con vencimiento ≤ 366 días, con acceso a
  `kapiuara/kapiuara` y permisos Contents: read and write + Pull requests: read and write.
  Lección de método: un 404 de la API de GitHub sobre un recurso que existe no prueba falta de
  concesión. Preguntar por el contenedor (la organización) antes de concluir, porque ahí el mensaje
  viene sin enmascarar.
  Mientras tanto se corrió todo lo que no depende de la credencial, y está verde: `0.18.0` libre en
  el registro (HTTP 404; `latest` sigue en `0.17.0`), `pnpm build` de los tres paquetes en verde, y
  `check:package` verde sobre el tarball real `kapiuara-ui-0.18.0.tgz`, con `attw` en verde en las
  cuatro resoluciones, `node10` incluida (que es la que se había roto en su momento).
  **No se publicó a mano, teniendo el token de npm a mano y funcionando** (autentica como
  `nicolas.arquiel`). El precedente del publish local está documentado en `CLAUDE.md` y su invariante
  es que `HEAD` sea **exactamente** el commit taggeado, con el árbol limpio, para que lo que sale al
  registro siga siendo un commit nombrado en git. Hoy `HEAD` es el tope de `feat/cierre-libreria-front`,
  que no está en `main` y no tiene tag, así que publicar desde acá sería publicar «lo que había en la
  máquina de alguien»: justo el modo de falla que el workflow de release existe para evitar. Queda
  esperando la credencial.
- L15 (2026-11-23) Los 6 commits de feature siguen SIN revisar, y no es olvido: no es expresable con
  los selectores del contrato. El hook volvió a ofrecer la rama acumulada (79 archivos, 5598 líneas)
  y se declinó, que es candidato-scoped y no apaga nada: ese scope ya murió dos veces con
  `lens_context_budget_exceeded` sin crear autoridad, y el protocolo dice que el candidato es un
  commit de trabajo o un slice de PR, nunca la rama acumulada. El slice realmente nuevo desde el
  último límite revisado (`1242636..HEAD`) es un archivo de doc, +60/-2: `assess` lo da `passive` con
  `review_due: false`, así que le toca readback estructural y el límite avanza. Hecho: el bloque son
  25 líneas bien formadas y el doc no escribe ningún secreto (0 coincidencias de `github_pat_`/`npm_`).
  El hueco medido es `e29b9e57..876868c`: 75 archivos, 4991 inserciones, cero revisadas. De a un
  commit caben holgados (440, 749, 534, 920, 980 y 1386 líneas, contra un slice de 408 que pasó bien),
  **pero no se puede pedir**: `gentle-ai review assess --help` declara `--base-ref` como "an immutable
  base-to-HEAD assessment" y no existe flag para fijar la punta del rango. O sea que los candidatos
  disponibles son sólo `<base>..HEAD`, y el más chico que contiene al commit más viejo es la rama
  entera. Encima `assess` sobre la rama completa hoy devuelve `review_due: false` con razón
  `under_budget`, así que por el contrato no hay revisión pendiente.
  Dónde se arregla de verdad: en el PR. Un slice de PR tiene base **y** punta propias, así que cada
  uno vuelve a ser un candidato revisable y dentro de presupuesto. Eso reabre la decisión de entrega
  que estaba cacheada como `single-pr` + `size:exception` (L2), con un dato que entonces no estaba
  sobre la mesa: partir en PRs encadenados no sólo entra en el presupuesto de 400 líneas, además es
  **la única** forma de que esos 6 commits pasen por la revisión nativa. Los 6 commits son unidades
  de trabajo cohesivas y mapean uno a uno a un PR apilado. Decisión del dueño, pendiente.
- L16 (2026-11-23) El dueño contestó «hace todo completo vos», así que la cadena de PRs queda
  decidida y los slices se revisaron de a uno. Y me equivoqué antes: dije que revisar commit por
  commit «no es expresable» y **sí lo es**. El rango es `<base>..HEAD` y `HEAD` es lo que uno tenga
  checkouteado, así que parándose en el tope de cada slice, cada commit es un candidato propio. Lo
  que falta no es un flag para la punta, es mover la base.
  Dos cosas más que aprendí del contrato. `under_budget` **no es tamaño**: es que un candidato
  `medium` no fuerza revisión; sólo la fuerzan `high_risk` o el pedido explícito del usuario, que es
  la autoridad de entrada que se usó acá. Y la base del preflight sin selectores sale de
  `origin/main`, no de `main` local: moví `main` y el candidato siguió saliendo acumulativo
  (1195 líneas en el slice 2, con los hallazgos del slice 1 repetidos). Avanzando
  `refs/remotes/origin/main` slice a slice —local, restaurable, y fiel a que cuando se revisa el PR
  N el N−1 ya está mergeado— los candidatos salen exactos y los hallazgos dejan de duplicarse. El
  SHA original quedó guardado para restaurarlo.
  Las 7 ramas del stack: `feat/cierre-01-bindfield` (0f8cd2d), `feat/cierre-02-spinner-hooks`
  (638e984), `feat/cierre-03-tooltip` (45fc402), `feat/cierre-04-shortcuts-timeline-upload`
  (644e4ad), `feat/cierre-05-scatter-countdown` (bebe9db), `feat/cierre-06-viewport` (876868c) y
  `chore/cierre-07-release-0-18-0`. Estrategia: PRs apilados a `main`, porque cada commit actualizó
  su propio pin de `publicApi.test.ts`, su CHANGELOG y su `.fingerprint`, así que son
  auto-consistentes y pueden aterrizar en orden; la cadena con tracker agregaba complejidad sin
  comprar nada. El gate completo se corrió en el tope de cada slice: 1 a 4 en verde (5131, 5158,
  5171 y 5212 tests).
- L17 (2026-11-23) **Ojo: son CINCO revisiones, no seis.** Se revisaron los slices 1 a 5 y el 6
  (`feat/cierre-06-viewport`, `KapiViewport` + `KapiImageViewer`, 1386 líneas, el más grande de la
  rama) se saltó al pasar del slice 5 directo a recolectar hallazgos. Queda pendiente, y lo mismo
  los 9 commits de arreglo de esta tanda. Acá se reportó «6» una vez y se corrige acá.
  Resultado de las 5 revisiones: **29 hallazgos WARNING únicos** y 16 SUGGESTION,
  todos admitidos como advisorios (los 5 slices cerraron `approved` con `authority: burned`). Cero
  bloqueantes, pero «advisorio» no quiere decir «irrelevante»: varios eran defectos reales que se
  publicaban en la 0.18.0. Los WARNING están todos arreglados, cada uno con su test que falla contra
  el código viejo. Los peores, por orden de gravedad:
  **`KapiShortcutsHelp` iba sin un solo estilo.** Sus seis reglas se habían agregado antes de la
  llave de cierre de `.kapi-ctxmenu--sub`, con indentación de dos espacios que las hacía ver
  hermanas de nivel superior; por anidado CSS cada una se convertía en
  `.kapi-ctxmenu--sub .kapi-shortcuts__*`, y el modal no se dibuja nunca dentro de un submenú
  contextual. No lo cazó nada y no por casualidad: jsdom no aplica CSS, `cssOwnership` mira el dueño
  de la identidad de la clase (correcto), el gate de pertenencia de hojas mira que el componente
  llegue por imports (llega), y no hay baseline con el diálogo abierto. Cerrado con
  `src/styles/cssNesting.test.ts`, que mide anidado bajo un bloque BEM ajeno: 26 casos en todo
  `src/`, 20 del anidado intencional de KapiTable (declarado con motivo) y los 6 del defecto.
  **`KapiTooltip` controlado no se mostraba nunca más** después de un Escape: `dismissed` lo rearman
  sólo `activate`/`deactivate`, que salen temprano cuando `opened` está definida. Y `disabled` sólo
  enmascaraba `open`, así que un tooltip ya abierto seguía mostrado y `.kapi-tip:hover` lo revelaba.
  Y en modo `target` medía con la etiqueta vieja, porque los listeners se cuelgan una vez y
  `label`/`prefer` no están en las dependencias.
  **`scatterAxis` colgaba la pestaña.** Las marcas se acumulaban con `v += paso`, y el ULP de 1e16
  es 2,22: `1e16 + 0.5 === 1e16` es true, así que `v` dejaba de avanzar, el `for` no terminaba y la
  lista crecía hasta quedarse sin memoria. Observado con un timeout: el proceso no vuelve. Además
  `Math.min(...valores)` reventaba con 200.000 puntos (`RangeError`).
  **`useDisclosure` avisaba doble.** Los callbacks se disparaban adentro del updater de `setState`,
  que React corre dos veces bajo StrictMode — y el demo de la librería monta con StrictMode, así que
  pasaba en el uso real. Medido: `called 1 times, but got 2 times`.
  **El `leading` de `useDebouncedValue` valía una sola vez**, porque la rama que publica al toque no
  agendaba el timer que cierra la ráfaga.
  Y tres defectos de confianza falsa: `bindField` perdía `defaultChecked` en silencio, la ayuda de
  atajos mostraba la tecla equivocada para `mod++` (con un test que fijaba el error como buscado), y
  un test de tipos usaba una aserción que **no podía fallar**.
  Lección propia, para no olvidarla: la primera versión de mi test del `now` de `KapiCountdown`
  TAMBIÉN era vacua. Probaba que el texto no se movía, que es cierto aunque el intervalo corra,
  porque `now` gana sobre el estado interno. Lo descubrí mutando el guard, no leyéndolo. Si un test
  nuevo pasa de primera, mutá el código antes de creerle.
- L18 (2026-11-23) La corrida visual encontró algo que el hallazgo no decía, y es peor. Movió una
  sola baseline, `light-overlays-cuenta-regresiva.png`: 2610 píxeles con delta mediano 94 en un
  bloque de 141×19 (una línea de texto), o sea cambio real y localizado, no flake —el criterio del
  repo es que un flake da un puñado de píxeles con delta menor a 4—. Mirando el recorte: el chip
  decía **`Inscripción 54d 00:02:15` en AZUL**, y ahora dice **`Inscripción 00:02:15` en ROJO**.
  El hallazgo decía que ese cuarto `KapiCountdown` sin `now` podía mover la baseline sola. Lo que
  pasaba de verdad es que la tarjeta «Estados por umbral», que existe para demostrar
  `tones={{ near: "danger" }}` con `nearThresholdMs` de 5 minutos, estaba demostrando lo
  **contrario**: contra el reloj real el objetivo de marzo de 2026 quedaba a 54 días, o sea tono
  `info`, azul, lejos. La baseline tenía congelado ese estado equivocado desde que se sacó, y el
  «54d» iba a crecer un día por día hasta romperla sola. Con `now={AHORA}` muestra 2 min 15 s en
  rojo, que es el caso que la tarjeta configura.
  Lección: una baseline prueba «no cambió», nunca «está bien». Esta fotografió un defecto y lo
  defendió. Es exactamente lo que ya documenta `CLAUDE.md` para `.kapi-filterchip`, que se dibujó
  mal durante trece versiones publicadas con la regresión visual en verde todo el tiempo.
- L19 (2026-11-23) Se revisó el slice 6, el que faltaba, y resultó el que más tenía: **9 WARNING**,
  cerrado `approved` con `authority: burned`. Haber estado a punto de saltearlo era el error caro de
  la sesión. Los cuatro del motor `KapiViewport`, los tres primeros invisibles para los 613 tests de
  overlays que pasaban igual:
  **Arrancaba sin ajustar.** `defaultState` promete que sin ella el contenido arranca ajustado al
  marco; el código caía en la identidad (escala 1), o sea tamaño natural. Una foto más grande que la
  pantalla se abría al 100% y recortada —mostrando una esquina, justo lo que el comentario de
  `KapiImageViewer` dice que evita— y había que apretar «Ajustar» a mano.
  **La rueda scrolleaba la página además de hacer zoom.** Iba por el `onWheel` de React, que lo
  registra como listener PASIVO: `preventDefault` no tiene efecto. Un pinch de trackpad (ctrl+rueda)
  encima disparaba el zoom del navegador. `touch-action: none` sólo cubre el táctil.
  **El botón de pantalla completa mentía.** El estado se actualizaba sólo en el `.then` del pedido
  del propio botón, así que salir con Escape o con la UI del navegador dejaba el botón diciendo
  «Salir de pantalla completa» sobre una ventana que ya no lo estaba. Y el pedido no tenía `.catch`:
  uno denegado dejaba una promesa rechazada sin manejar.
  **La cuenta del zoom estaba duplicada**: `escalarA` reimplementaba la fórmula en línea en vez de
  llamar a `zoomAt`, contra lo que dice el docblock del componente, así que la versión testeada no
  la ejercitaba nadie — y ya habían divergido, porque `zoomAt` acota y se defiende de no finitos.
  Y en `KapiImageViewer`: heredaba el tamaño natural de la imagen anterior al cambiar por un `index`
  controlado, tiraba la razón de descarte, y **no tenía ni un test de comportamiento** (lo único que
  lo tocaba era el inventario de refs), en un componente que ya se publica. Van ocho.
  Dato de método que vale guardar: el gate **no puede** avisar de este cambio. Los `.tsx` de `src/`
  quedan fuera de la huella visual a propósito, así que «arranca ajustado» cambia cómo se dibuja el
  viewport y `pnpm check` queda en verde igual. Hay que correr la suite visual a mano y mirar.
  Y la suite visual lo confirmó por partida doble: 448 en verde y **cero fotos movidas**. No es que
  el arreglo no cambie nada, es que no hay baseline que lo cubra. La tarjeta del demo pasa
  `defaultState={{ scale: 1, x: 0, y: 0 }}` explícito, así que nunca ejercita el default ajustado; y
  encima es la quinta tarjeta de su ruta, o sea debajo del fold de la captura de 930×800. Las dos
  cosas están documentadas en `CLAUDE.md` como trampas conocidas. El comportamiento queda fijado por
  el test unitario, que acá es el nivel correcto: la aserción es sobre la escala, no sobre píxeles.
- L20 (2026-11-23) Revisión de mis propios arreglos y plan de entrega.
  **La revisión de los commits de arreglo encontró 7 WARNING, y dos eran regresiones mías.**
  `useDisclosure`: sacar el aviso del updater a un efecto que compara con el estado anterior
  arreglaba el disparo doble bajo StrictMode pero cambiaba el contrato en dos puntos que nadie
  pidió —`open()` seguido de `close()` en el mismo evento no avisaba ninguno, y los avisos pasaban a
  llegar después del paint—. Ahora el aviso sale del handler con un ref que se adelanta al commit:
  queda fuera del updater, que era el defecto real, y conserva las dos cosas. Y el tooltip
  controlado rearmaba el descarte en cada corrida de un efecto que depende de `label`, así que una
  etiqueta que se actualiza sola volvía a mostrar un tooltip ya cerrado con Escape.
  Más una carrera: limpiar el tamaño natural del visor en un efecto deja que una imagen cacheada
  dispare su `load` antes y el efecto borre la medida recién leída —el mismo «para siempre si está
  cacheada» que el arreglo decía evitar—; se limpia durante el render. Y el ajuste automático
  esperaba sólo al marco, no al contenido, así que con una imagen sin medidas declaradas ajustaba
  contra cero y no volvía a ajustar nunca.
  Lección: arreglar un defecto es un cambio como cualquier otro y merece la misma revisión. Tres de
  estos siete los vieron dos lentes por separado.
  **Entrega: seis PRs apilados a `main`, a mergear en orden.** 01-bindfield (442), 02-spinner-hooks
  (757), 03-tooltip (570), 04-shortcuts-timeline-upload (938), 06-viewport (2415, junta dos unidades)
  y el tracker (1638). Los seis pasan las 400 líneas y los seis van con `size:exception`: la pasada
  de corte ya está al grano de unidad de trabajo —componente con sus tests, su CHANGELOG, su pin de
  API pública y sus baselines— y partir más rompe la cohesión. Los cuerpos completos, con el
  diagrama de cadena y la verificación de cada uno, están listos para pegar.
  Dos cosas que el que mergee tiene que saber. El PR 5 junta dos unidades porque el commit de
  `KapiScatterChart` trae un sello de huella visual calculado sobre el árbol final de la rama y como
  punta de PR deja el gate en rojo; el sello correcto se agrega en ese mismo PR, con cero fotos
  movidas. Y el PR 6 va a chocar en `visual/.fingerprint`: se resuelve tomando el de la rama, que es
  el que certifica la corrida visual verde de 448 sobre el árbol que se publica.
  `refs/remotes/origin/main` quedó restaurado a `e29b9e5`, su valor real.

- L13 (2026-11-26) **Cierre del documento.** Lo que lo bloqueaba era la credencial de npm, y eso
  dejó de ser cierto: desde entonces salieron nueve releases y el registro está en **0.27.0**
  (las dos últimas, 0.26.0 y 0.27.0, borraron los alias de compatibilidad). Entonces T2 está hecha
  y T4 no tiene objeto: publicar una 0.18.0 retroactiva no le serviría a nadie, porque la regla del
  dueño es que hay una sola versión viva y es la última.

  **Lo único que sigue abierto es T5, y no se puede cerrar desde acá.** De los cuatro fronts que
  nombra S5 no hay ninguno en esta máquina: `rg -l '"@kapiuara/ui"' --glob package.json` sobre
  `~/Escritorio/prog` devuelve dos resultados, la propia librería y `wiki-ucu/demo-kapiuara`, que ya
  está en 0.27.0. No se deja como «hecha» ni se borra: es trabajo real que espera los clones.

  Ojo con una cosa al retomarla: esos fronts quedaron en 0.10.0–0.16.0, así que entre ellos y la
  0.27.0 hay **dos breaking changes** (0.26.0 y 0.27.0) además de todo lo anterior. La guía de
  migración nombre por nombre está en `packages/ui/CHANGELOG.md`; no es un bump de versión y listo.
- L14 (2026-11-28) **La tarea estuvo abierta cinco días por una medición mal hecha, no por falta de
  acceso.** T5 decía "no se puede hacer desde esta máquina: los cuatro no están acá", apoyada en un
  `rg -l '"@kapiuara/ui"' --glob package.json` del 26/11 que devolvía dos resultados. Corriendo lo
  mismo hoy aparecen seis consumidores, y los cuatro de S5 entre ellos. No cambió el disco: cambió
  que esta vez se miró. Lección: una tarea que se cierra con "no se puede" necesita la misma
  verificación que una que se cierra con "hecho", porque un bloqueo mal medido cuesta más que un
  error visible — nadie vuelve a mirar lo que ya está declarado imposible.
- L15 (2026-11-28) **`kapiuara-site`: una rotura que el typecheck no podía ver, y la puerta nueva
  para la raíz.** `themeRootStyle` dejó de exportarse en la 0.26.0 y hoy es interno de `KapiRoot`,
  que es la puerta prevista. Pero `KapiRoot` **embebe por default**: sin `fullscreen` agrega
  `kapi--embed`, que no ocupa la ventana y mide lo que su contenido. Para una landing eso está mal y
  compila perfecto, porque `fullscreen` es opcional. Lo cazó una sonda al DOM renderizado, no `tsc`.
  Queda fijado con un test que exige `kapi--app` y prohíbe `kapi--embed` (RED 1/10, GREEN 10/10).
  Vale como dato de API: el default de `KapiRoot` es el caso menos frecuente para quien llega desde
  `themeRootStyle`, que siempre fue de página.

