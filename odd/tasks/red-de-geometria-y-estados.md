# Red de geometría y estados

Objetivo: cerrar los dos huecos de cobertura que quedaron abiertos el 2026-10-31 —la suite no ve
hover ni animación, y la red de geometría prueba un solo componente— y después arreglar lo que
las redes dejen a la vista. Rama: `feat/red-de-geometria-y-estados`, sobre `main`.
Entrega: `stacked-to-main`. Runner: `pnpm check` y `pnpm --filter @kapiuara/ui test:visual`.

## Specs

S1. «La suite visual sigue sin ver hover ni animación. Hoy tapé el hueco de "abajo del fold", pero
los otros dos límites siguen intactos: todo corre con movimiento reducido y la spec nunca hace
hover. En un design system eso es enorme — ningún estado :hover, ninguna transición, ningún anillo
de foco está verificado por píxeles.»
Alcance: los estados interactivos de la librería tienen que quedar fotografiados. Criterio: existe
cobertura de píxeles para hover y para foco visible sobre un conjunto representativo de controles,
y un cambio en esos estados mueve una baseline.

S2. «Extender la red de geometría. chartGeometry.spec.ts prueba una invariante de un componente.
La clase de bug que caza vive en toda la librería.»
Alcance: invariantes geométricas que valgan para toda la librería, no para un componente.
Criterio: cada invariante se observa en RED contra un defecto real o inyectado antes de darse por
buena, y corre sobre varias rutas.

S3. «Los cuatro defectos que verifiqué y no toqué, porque cada uno pisa una decisión deliberada:
el botón », los ejes que se tocan, la canaleta de KapiPanelGroup, la sombra derecha de la tabla.»
Alcance: los cuatro, cada uno respetando la decisión que pisa o explicando por qué la cambia.
Criterio: baseline movida que muestra el arreglo, auditada a ojo.

S4. «El demo. Las auditorías encontraron cosas feas ahí: filas de 134px con 123 vacíos en
tabla-tools por una columna fuera de cuadro, la cabecera ACCIONES desalineada 13px, un texto de
ayuda en negrita más oscuro que su propia etiqueta. Importa porque el demo es la documentación.»
Alcance: esos tres, más lo que el resto de las auditorías dejó anotado del demo.
Criterio: baseline movida y auditada.

S5. «hace todo esto en el mejor orden que te parezca»
Orden elegido y su razón: redes antes que arreglos (T1, T2 antes de T3, T4). Es lo que funcionó el
2026-10-31: tapar el hueco del fold destapó que el apilado dibujaba 8px de más. Arreglar primero
los defectos conocidos deja invisible lo que la red todavía no caza.

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
|----|-------|------|--------|-----------|
| T1 | S2, S5 | inline | hecho | RED inyectado: grosor 2.0px en 6 marcas. 303/303 |
| T2 | S1, S5 | inline | hecho | 16 baselines de estado, 311/311 |
| T3 | S3 | inline | hecho | los cuatro; el botón `»` lo decidió el usuario |
| T4 | S4 | inline | hecho | ayuda, panel y fixture de tabla |

T1 · Invariantes geométricas de toda la librería. Dos candidatas, las dos salidas de defectos
reales de esta semana: (a) texto recortado por su caja SIN puntos suspensivos —caza
«geniería en Sistemas» y «Certificado de alumno re»—; (b) objetivos táctiles contra `--kapi-tap`
con puntero grueso, que es la promesa del repo y que `target-size` de axe no cubre porque mide a
24px.

T2 · Hover y foco visible en píxeles, sobre un conjunto representativo.

T3 · Los cuatro defectos de S3.

T4 · El demo de S4.

## Log

L1 — Pedido del usuario, verbatim: «hace todo esto en el mejor orden que te parezca» más la lista
pegada de los puntos 2, 3, 4 y 5 que yo mismo había listado como lo que le falta a la librería.
El punto 1 de esa lista —rotar los cuatro secretos expuestos— NO entra acá: es del usuario, yo no
puedo hacerlo. Sigue abierto y es lo más grave que hay.

L2 — El usuario pidió también no correr el review nativo si no hace falta: «si no es necesario no
lo hagas». Los ocho slices de la cadena anterior dieron `medium` + `under_budget` + `due=False`,
así que por la regla de entrada no corresponde.

L3 — T1 cerrado. Dos correcciones del proceso, que valen más que el resultado:
(a) La primera invariante buscaba marcas de tamaño CERO y el defecto real da 2px. Inyectando
`.kapi-barchart__slot { height: auto }` en acostadas, las barras pasan de 584x22 a 584x2, nunca a
cero. No mordía.
(b) La segunda medía la proporción contra el PADRE y fallaba en gráficos sanos por 33 y 163px:
en apilado el hueco ya viene dimensionado por el porcentaje y la barra es el 100% de él, así que
contaba el dato dos veces. Contra el plot, el peor desvío en sano es 0,02px.
Quedaron dos invariantes complementarias y ninguna ve lo de la otra: con el defecto inyectado la
proporción PASA (el largo estaba bien) y el grosor falla en 6 marcas. Umbral de grosor 8px, con
16,8px de mínimo legítimo medido a 390px.

L4 — T2, T3 y T4. Dos reclasificaciones y un hallazgo nuevo.

(a) La canaleta de `KapiPanelGroup` NO era de la librería: cada grupo es una instancia aparte y el
componente no conoce a sus hermanos, así que el borde dentado venía de que el demo no le pasaba
`icon` al tercero. Arreglo en el demo.

(b) Al revés, apareció uno de librería que yo había puesto en la lista del demo: `.kapi-help`
pesaba 700 y no declaraba color, así que la ayuda de CUALQUIER campo salía más oscura y más gruesa
que la etiqueta que explica. Medido en `config/apariencia`: (52,47,74) contra (74,71,102).

(c) La cobertura de estados destapó, antes de sacar una sola foto, que no hay regla de foco
genérica: `.kapi-btn` sólo tenía anillo propio dentro del pie del tour y en el resto caía al del
navegador (`rgb(16,16,16) auto 1px`, invisible en oscuro). Y que `.kapi-tab`, `.kapi-seg__btn`,
`.kapi-rail__item` y `.kapi-link` no tenían NINGUNA regla de hover.

Tres errores míos en el camino, anotados para no repetirlos: escribí la regla de foco como
`:where(.kapi) :where(...)` sin ver que `kapi.css` usa anidado nativo, así que pedía un `.kapi`
dentro de otro; mi grep `\.kapi-tab[^ ]*:hover` matcheaba `.kapi-tablefoot__btn` porque es
prefijo; y medí tres veces contra un dev server que venía de antes del cambio de rama y servía
280KB de CSS sin una sola de mis reglas.

QUEDAN ABIERTOS, los dos por costo o por ser decisión de producto:
- El botón `»` de reabrir el drawer. Opciones: reservarle 48px de ancho en 390 (caro), moverlo
  abajo (choca con el sistema de FAB), o meterlo en la cabecera plegable (estructural).
- La sombra derecha de la tabla. Camino elegido si se hace: `mask-image` que desvanece los
  últimos 24px cuando desborda, con una clase que el componente calcula en su `onScroll`. Cero DOM
  nuevo, así no se rompen selectores como `.kapi-table-shell--fill > .kapi-tablewrap`.

L5 — El botón `»`, decidido por el usuario: «meetelo en la cabecera plegable debe quedar facil
comoda buena la libreria». Implementado, con un caso que la elección no cubría sola.

`KapiContextSlot` y `KapiPageHeader` NO se contienen: son ramas hermanas de `KapiShell`
(`{panel}` y `<main>{children}</main>`), así que el único ancestro común es la cáscara. De ahí el
bus de `reopenBus.ts`: el slot publica, la cabecera se registra como anfitriona.

EL CASO QUE FALTABA: las pantallas donde se midió el defecto —`digesto`, `personas`— no usan
`KapiPageHeader`, usan el envoltorio propio del demo, y convertirlas es el lote 3 de
`demo-con-primitivas.md`, que está bloqueado por otra decisión. Así que la cáscara lo aloja en el
flujo del contenido cuando ninguna cabecera se ofrece. Verificado: `portal` y `docente` lo ponen
en la cabecera, `digesto` en el flujo, y en los cuatro casos CERO elementos tapados, en reposo y
scrolleado.

DOS ERRORES MÍOS, anotados:
(a) Escribí un comentario falso: que la cabecera es pegajosa y por eso el botón queda siempre a
mano. Medido: `docente` sí (`--sticky`, ancla colapsada a 53px), `portal` no (`position: static`).
Corregido a lo que pasa.
(b) Dejé el arreglo a medias: saqué el `padding-top: 58px` que reservaba el hueco del botón
flotante, pero había OTRA regla igual en el breakpoint de 480px, que es la que manda a 390.

El objetivo táctil se verificó: la caja visible es 30x30 y el `::before` invisible de `touch.css`
le da 44x44, que es la técnica documentada de la librería.

`reopenBus.test.tsx` fija la coordinación, que es lo frágil: si el slot deja de ceder vuelven DOS
botones, y si cede y nadie lo aloja no queda NINGUNA forma de reabrir el panel, que es peor que el
defecto original. Verificado que muerde: romper la cesión da 2 fallos, romper el registro da 1.
