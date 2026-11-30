# Ergonomía de @kapiuara/ui + cierre de la migración del Portal

Objetivo: cerrar los huecos de ergonomía que la migración del Portal UCU dejó medidos, y terminar
de sacar Mantine del Portal. Rama: `main` (kapiuara) + `feature/20430-piloto-kapiuara` (portal).
Estrategia de entrega: `ask-on-risk`. Runner: `pnpm check` + `pnpm test:visual` (454 capturas).

## Specs

S1. La alineación de casilla/radio CON ayuda no se aplica nunca. `kapi.css` está scopeado bajo
    `.kapi`, así que `.kapi .kapi-check { align-items: center }` (0,2,0) le gana a
    `.kapi-check--desc { align-items: start }` (0,1,0). Medido en el Portal: la casilla
    «Superadmin» se dibuja centrada verticalmente contra un bloque de 3 renglones de ayuda, en vez
    de alineada con la primera línea de la etiqueta.
    Además `.kapi-check--desc .kapi-check input` es un selector DESCENDIENTE sobre el mismo
    elemento: `.kapi-check--desc` ES el `.kapi-check`, así que nunca matchea.
    Criterio: la casilla con ayuda queda arriba; captura visual que lo fije.

S2. «Renombres que rompen en silencio». `variant="primary"` pasó a `tone="primary"` y el botón
    «Guardar» del Portal quedó contorneado en vez de relleno: sin error, sin warning, sin aviso.
    La librería tiene codemod para migrar DESDE Mantine y no tiene uno para sus PROPIOS renombres.
    Criterio: un codemod que aplique la tabla de renombres del CHANGELOG, con tests.

S3. «El valor por defecto no emite clase». `size="md"` no escribe `kapi-btn--md`, así que
    `.kapi-btn--md` nunca matchea y el consumidor tiene que llegar por `:not()`. Medido: tres
    reglas seguidas no movieron un píxel hasta sondear el DOM.
    Criterio: el tamaño por defecto emite su clase como los demás.

S4. Terminar de sacar Mantine del Portal: 180 usos en 65 archivos al empezar.

S5. El gate del Portal vuelve a 21/21 y la librería se mantiene en `pnpm check` 0 y visual 454/454.

## Tasks

| ID | S# | ruta | estado | evidencia |
| --- | --- | --- | --- | --- |
| T1 | S1 | inline | hecho | `e110b0e7` · visual 454/454, y con el bug repuesto a propósito FALLA (prueba de que el gate ahora lo ve) |
| T2 | S3 | inline | hecho | `1bdc20ed` · suite 4997/4997, visual 454/454 sin mover una captura |
| T3 | S2 | inline | hecho | `b460cd9f` · 21 tests del codemod, probado de punta a punta con el CLI |
| T4 | S4 | inline | pendiente | |
| T5 | S5 | inline | pendiente | |

## Log

L1. Pedido del usuario, verbatim: «dale no pares xq paras dale hace todo y de paso full completo
    hace todo para mejraor la libreria». Antes, en la misma sesión: «como vien es facil la
    perosnalizacion y mas cosas en el sistmea? kapiruara es comodo de usar? sencillo ituitivo?».

L2. 2026-11-29. Diagnóstico de S1 por especificidad, no por lectura: `kapi.css` se scopea bajo
    `.kapi` y los archivos por componente no, de modo que TODA regla modificadora escrita en un
    archivo de componente que intente pisar una base pierde. S1 es un caso; hay que buscar si hay
    más.

L3. 2026-11-29. S1 destapó algo más grande que el bug: el gate visual fotografiaba sólo la pestaña
    por defecto de cada vista del demo. 8 vistas con pestañas, 18 pestañas que ninguna captura
    miraba. Por eso la alineación rota llegó hasta el consumidor. Se arregló el helper y se
    comprobó reponiendo el bug a propósito: ahora FALLA. 86 capturas nuevas, 0 modificadas.

L4. S3 destapó que la librería era INCONSISTENTE, no sólo incompleta: `KapiSelect` emitía
    `kapisel--md` y `KapiBadge`/`KapiTag` tenían tests fijando lo contrario. Eso es el defecto de
    ergonomía: quien consume no puede saber cuál la emite.

L5. En S2 se decidió NO traducir `variant="tonal"`: antes era el tonal primario y ahora es el
    tonal neutro, el mismo texto con dos sentidos. Adivinar sería cambiar un color sin que nadie
    lo pida, así que se reporta con línea y qué decidir.
