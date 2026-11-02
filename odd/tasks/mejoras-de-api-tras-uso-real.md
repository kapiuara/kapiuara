# Nueve mejoras salidas de usar la librería de verdad

Objetivo: cerrar los defectos y huecos que aparecieron consumiendo `@kapiuara/ui@0.11.0` en una
app real (ucugestion-v3) durante un día entero de trabajo. Rama: a definir. Gate: `pnpm check`.

Nada de esto salió de revisar la API en abstracto: cada ítem tiene un momento concreto en que
frenó el trabajo, y ese momento está escrito al lado.

## Specs

**S1** — `KapiFacetedSearchLabels` tiene una clave llamada `valueOf`, que choca con
`Object.prototype.valueOf`. Con un override parcial —`labels={{ placeholder: "…" }}`— el
compilador compara `() => Object` contra `string` y **rechaza la prop entera**. El contrato de
`KapiLabelsOverride` dice que «cada clave puede faltar»; no se cumple. Renombrar a `valuePrefix`
y dejar un test que impida que vuelva a pasar con cualquier clave de `Object.prototype`.

**S2** — `KapiTable<T>` con un solo argumento de tipo deja `K` en su default `keyof T`, así que
`selectedIds` y `onSelectedIdsChange` quedan tipados como la unión de TODOS los campos. Hay que
escribir `KapiTable<Fila, "idclave">`, que nadie adivina. `keyField` ya dice cuál es la clave.

**S3** — `danger` es el default de `KapiConfirm` y dibuja un tacho de basura con rótulo
«Eliminar». La mayoría de las confirmaciones no son borrados: confirmando «Rechazar un
expediente» —acción reversible— el ícono miente. El default seguro es el neutro.

**S4** — No existe un campo de búsqueda para una fila de filtros. Entre `KapiFacetedSearch`
(potente, para muchos filtros) y un `<input>` a mano no hay nada, y una app consumidora repite el
mismo marcado en **31 pantallas**, poniendo a mano la lupa y su color. Falta `KapiSearchChip`.

**S5** — `KapiBarChart` y `KapiLineChart` no saben decir la unidad del valor. Abrevian bien
(`740,1 k`) pero en un reporte de montos el número se lee y la moneda no.

**S6 — RETIRADA, era un error mío.** Dije que `toolbar` desaparece con el esqueleto y con el
vacío. En la librería NO pasa: la zona de herramientas se dibuja afuera del área de filas y el
vacío es una fila de estado adentro del cuerpo. Comprobado con tres tests que ahora quedan como
guardia en `KapiTable.test.tsx`: con cero filas, cargando, y con el filtro propio, la toolbar sigue
a mano. Lo que sí desaparecía era en la app consumidora, que envuelve la tabla en un chasis propio
que la cambia entera por su vacío. El arreglo es de la app, no de la librería.

**S7** — Con 925 clases y ningún dueño declarado, dos archivos pueden definir la base de la misma
clase y gana el orden del bundle. Ya pasó con `.kapi-filterchip`, durante 13 versiones. El test de
propiedad detecta el síntoma; falta que no se pueda escribir.

**S8** — El CSS llega entero (216 kB, 925 clases) uses 3 componentes o 85.

**S9** — El CHANGELOG de 0.11.0 estaba incompleto hasta que se completó a mano: faltaban
`KapiEventCalendar`, el rename de filterchip (que es BREAKING) y `label`/`icon` en los pickers. Un
CHANGELOG incompleto es lo que hace que un consumidor escriba «esto todavía no está publicado» y
esa nota sobreviva tres versiones. Pasó con los gráficos.

## Tasks

- T1 · S5 · inline · `unit` en los dos gráficos. · hecho
- T2 · S4 · delegada · `KapiSearchChip`. · hecho
- T3 · S1,S3 · delegada · Los dos defectos de API. · hecho
- T4 · S2 · inline · Default de `K` acotado a claves identificables. · hecho
- T5 · S6 · inline · RETIRADA: la librería ya lo hace bien. Quedan 3 tests de guardia. · hecho
- T6 · S7 · inline · NO SE HACE: ver L4. · decidido
- T7 · S9 · inline · CHANGELOG + gate de cobertura. · hecho
- T8 · S8 · inline · NO SE HACE: ver L4. · decidido

## Log

**L1** — Pedido del usuario, verbatim: «dale hacelo entonces completo que quede bien hecho full»,
sobre la lista de nueve mejoras que le propuse.

**L2** — Los briefs de las dos unidades delegadas salieron SIN las convenciones del CLAUDE.md de
este repo, que se cargó recién después de lanzarlas. Se corrigieron en caliente: textos por locale
con registro en `labelRegistry`, copy en tuteo y nunca voseo, JSDoc por prop (lo exige
`propsDocCoverage.test.mjs`), `exactOptionalPropertyTypes`, `ref` como prop, sin `export default`,
passthrough nativo, contrato de campo, y que el gate real es `pnpm check` con tokens construido
primero. Queda anotado porque fue un error de orden mío: leer el CLAUDE.md del repo va ANTES de
delegar, no después.

**L4** — DOS QUE SE DECIDIERON NO HACER, con su motivo:

- **S7, dueño declarado por clase.** El `cssOwnership.test.ts` que ya existe se pone en rojo si dos
  archivos declaran la base de la misma clase, que es el defecto que de verdad mordió. Un mapa
  explícito de 925 clases agrega intención declarada y mucho mantenimiento para cubrir un caso que
  el test ya agarra. Se gana poco y se paga en cada clase nueva.
- **S8, exports por componente.** El JS ya va por módulo (`preserveModules`); lo monolítico es el
  CSS, y partirlo toca el orden de la cascada, justo donde este repo ya tomó una decisión
  documentada sobre `@layer`. Es cirugía de empaquetado con riesgo real y sin un consumidor que hoy
  la necesite: la app que lo motivó es interna y carga una vez.

**L5** — UN DEFECTO PROPIO QUE ENCONTRÓ UNA DE LAS UNIDADES DELEGADAS. Los tres tests de guardia de
la toolbar usaban `rows={[]}`, y con el default nuevo de `K` TypeScript infiere `T = never`, así
que no queda ninguna clave posible para `keyField`. Los tests pasaban igual —vitest no tipa— y
`tsc` quedaba en rojo. Lo detectó el agente de `KapiSearchChip` atribuyendo las fallas del gate con
`git diff` y marcas de tiempo, en vez de asumir que eran suyas. Arreglado con un arreglo tipado y
el motivo escrito al lado.

**L6** — Evidencia de verificación, observada:

    pnpm check (raíz, los tres paquetes)
      @kapiuara/tokens   25 tests
      @kapiuara/access   40 tests
      @kapiuara/ui    3059 tests en 270 archivos
      typecheck, eslint y prettier limpios en los tres

El gate de cobertura del CHANGELOG se probó al revés —sacando `KapiSearchChip` del archivo— y se
puso en rojo nombrándolo. El pin del default de `KapiConfirm` también: revirtiendo el default a
`danger`, el test cae. Un pin que no puede fallar no protege nada.

Las baselines de regresión visual NO se regeneraron: ninguna pantalla del demo cambia de aspecto
—los nueve usos de `KapiConfirm` del demo pasan `variant` explícito— y `KapiSearchChip` todavía no
está compuesto en ninguna pantalla del catálogo. Eso queda pendiente para cuando se le haga su
demo.

**L7** — LA ENTREGA SE PARTIÓ EN SEIS, y no por tamaño: la revisión nativa se detuvo con
`unachievable_lens_slot` sobre el candidato único de 29 archivos y el usuario eligió partirlo. Los
seis commits pasan el gate completo cada uno.

Partir SÍ sirvió, y la primera medición lo confirma: con 10 archivos las tres lentes completaron,
la revisión quedó `approved` y se acreditó (`authority: burned`). Con 29 no había completado nunca.

**L8** — PERO EL PROVEEDOR SE DEGRADÓ DURANTE LA CORRIDA, y eso invalida la conclusión simple de
que el problema era el tamaño:

    candidato 1 (10 archivos)  3 de 3 lentes  -> approved, acreditado
    candidato 2 (8 archivos)   1 de 3 lentes  -> risk completó; las otras dos rechazadas
    candidato 3 (5 archivos)   0 de 3 lentes  -> las tres rechazadas, incluso tras 45s de espera

El candidato más CHICO es el que peor le fue. El rechazo es siempre el mismo —`API Error:
safeguards flagged this message`— y no depende del lente: en el 2 cayeron readability y
reliability, en el 3 también risk, que en los dos anteriores había pasado. Las ranuras quedaron
registradas como inalcanzables con su motivo, así que los linajes están en un estado definido y no
colgados.

Esto NO es un defecto de Gentle AI ni del cambio: es el proveedor del modelo negándose a procesar
la entrada. No hay reporte que hacer ni handoff que ofrecer.

**L9** — LOS HALLAZGOS DEL CANDIDATO 1 eran doce, todos no bloqueantes. Tres eran reales y se
arreglaron en un commit propio, sin tocar los ya revisados:

- El `min-width: 120px` del input contra un comentario que decía `min-width: 0`. El comentario
  mentía Y el campo no podía encoger: en una fila angosta empujaba a los chips de al lado. Dos
  lentes distintas lo vieron desde dos ángulos, una el comentario y la otra la consecuencia.
- Los dos tipos de `KapiSearchChip` quedaron pegados a `KapiFacetedSearchProps` en la lista de
  superficie pública en vez de en su lugar alfabético. También lo vieron dos lentes.

Queda un test que fija el encogimiento, probado al revés: con el `120px` puesto, cae.
