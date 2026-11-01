# Demo genérico

Objetivo: que el catálogo del demo no hable el idioma de un rubro, para que la implementación
sirva para cualquier ámbito. Rama: `feat/demo-generico`, sobre `feat/red-de-geometria-y-estados`.
Entrega: `stacked-to-main`. Runner: `pnpm check` y `pnpm --filter @kapiuara/ui test:visual`.

## Specs

S1. «la idea es limpiar para que quede lo mas generico con cosas genericas y que la implementacion
sirva para cualquier ambito en si»
Alcance: el vocabulario del demo, no su estructura. Las pantallas quedan como están.
Criterio: el bundle compilado no contiene los términos del rubro, y el castellano no se rompe.

S2. Vocabulario destino, elegido por el usuario sobre tres opciones ofrecidas
(«Organización genérica»):
`alumno → participante`, `carrera → programa`, `docente → responsable`, `legajo → expediente`,
`cátedra → curso`, `acta de examen → planilla de asistencia`, `digesto → normativa`,
`norma → reglamento`, `bedelía → administración`, `Consejo Superior → Dirección`.

S3. Lo que YA se hizo y no se rehace (commit `e30442f`): el nombre de la institución salió del
demo y de la página de npm. De 16 apariciones a 0, verificado en el bundle recompilado.

## Riesgo conocido

CINCO de los diez pares CAMBIAN DE GÉNERO GRAMATICAL: `la carrera → el programa`,
`el acta → la planilla`, `la norma → el reglamento`, `el digesto → la normativa`,
`la cátedra → el curso`. Un reemplazo ciego produce «la programa», «el planilla», «un normativa»:
castellano roto, que es peor que el texto original. La tabla de reemplazo tiene que incluir las
formas con artículo y determinante, y el resultado se verifica con un barrido de concordancia
rota, no a ojo.

Segundo riesgo: `norma` es prefijo de `normal`, `normativa` y `normalizar`, y `acta` es sufijo de
`contacta` y `redacta`. Todo reemplazo va con límite de palabra.

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
|----|-------|------|--------|-----------|
| T1 | S1, S2 | inline | hecho | dos pasadas: vocabulario y nombres propios |
| T2 | S1 | inline | hecho | concordancia y contracciones en cero |
| T3 | S1 | inline | hecho | 323/323; 22 nacidas, 22 borradas, 78 movidas |

## Log

L1 — Pedido del usuario, verbatim: «bien claro pro eso la idea es elimpiar para que uqede lo mas
generico con cosas genreicas y que la impetlracion sirva para cualcuar ambito en si».

L2 — Medición del alcance antes de empezar: 63 archivos del demo, 4 de ellos tests que afirman
sobre ese texto. Con límite de palabra: `carrera` 294, `alumn*` 211, `docente` 72, `digesto` 71,
`acta` 68, `inscripci*` 60, `legajo` 38, `bedel*` 16, `cátedra` 9, `aspirante` 9.
(`norma` dio 423 pero está inflado: el patrón matchea `normal`, `normativa` y `normalizar`.)

L3 — Las 13 pantallas se re-tematizan con palabras, sin rediseñar ninguna. Siete ya son genéricas
de concepto (portal, personas, persona, trámites x3, chat); las otras seis aguantan el cambio
porque una planilla de asistencia y un repositorio de reglamentos los tiene cualquier
organización.

L4 — La tabla destino se cambió DESPUÉS de elegirla, y con razón. La primera («programa»,
«reglamento», «normativa», «Dirección») cambiaba de género en 5 de 10 pares, y un ensayo mostró
que eso rompe el adjetivo que viene DESPUÉS del sustantivo: «Una cátedra abierta» → «Un curso
abierta». Eso no lo arregla ninguna regex ni lo encuentra entero ningún barrido. Se ofreció una
variante que conserva el género y el usuario la eligió. Con ella el reemplazo es seguro en 9 de
10 pares; el único que cambia (`cátedra → curso`) son nueve casos, resueltos con sus formas
completas.

L5 — Cinco cosas que una tabla de texto plano NO resuelve, todas encontradas midiendo:
(a) Rutas de import: la primera pasada reescribió `from "../mock/docente"` y rompió el build. Se
    enmascararon; en la pasada de identificadores se dejó que las reescribiera A PROPÓSITO y se
    renombraron los 14 archivos, con `tsc` listándolos uno por uno.
(b) Identificadores que no son palabras: `setCarrera`, `carrera__icon`, `ALUMNO_INICIALES`,
    `NormaView`. El guión bajo es carácter de palabra, así que `\b` no los agarra. Se fue por
    ellos con lookbehind para no romper «contacta», «redacta» ni «normal»: verificado que las
    siete sobreviven.
(c) Una URL con tilde: `norma → política` dejó el id de ruta como `política`, o sea
    `pol%C3%ADtica`. `tsc` lo aceptaba y el href apuntaba a una ruta inexistente. Lo agarró un
    test del demo comparando el href real contra el esperado.
(d) Un identificador con espacio: `Rectorado` era clave y accesor de objeto, y «Gerencia General»
    no es sintaxis válida ahí.
(e) Contracciones: en castellano `a`/`de` se contraen con el artículo masculino (`al`, `del`) pero
    NO con el femenino. Cada par m→f deja la contracción colgada y `al`/`del` no parecen
    artículos, así que la tabla de determinantes no los cubría: «Entrá al sala», «del planilla».
    Cinco casos, encontrados auditando la baseline a ojo y después con un barrido dirigido.

L6 — `gapSource.test.ts` (en `src/`, no en el demo) verifica que su escaneo no mida el vacío
usando un archivo centinela, y el renombre tocó justo ese archivo. El guard funcionó.

L7 — La limpieza llegó a la LIBRERÍA, no sólo al demo: un `@example` de JSDoc en
`KapiOffcanvasStack` decía «Alumno» y otro de `KapiStat` decía «Matriculados». Los JSDoc de
símbolos exportados viajan al `.d.ts` publicado.

L8 — Dos términos que PARECÍAN del rubro y no lo son, verificados por contexto antes de tocarlos:
`adjunto` (75 apariciones) son archivos adjuntos, no cargos; y `sede` e `inscripto` los usa
cualquier organización. Quedan.

L9 — Se mantuvieron los nombres LARGOS largos: un arreglo de esta misma sesión demuestra el
recorte con puntos suspensivos usando «Ingeniería en Sistemas» (22 caracteres), que pasó a
«Tecnología de Sistemas» (22). Acortar todo habría apagado ese caso del demo.
