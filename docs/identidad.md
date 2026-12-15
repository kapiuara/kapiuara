# La identidad de Kapiuara

Este documento es sobre **la identidad de la librería**, no sobre la de ninguna institución que la
use. La pregunta que intenta contestar es una sola:

> ¿Qué hace que alguien mire una pantalla y diga «esto está hecho con Kapiuara»?

Una librería que se usa en todos lados y no se reconoce en ninguno es un conjunto de componentes,
no un design system. Y la de acá es pública y MIT, así que la respuesta no puede depender de quién
la esté usando.

> **Recuperado de una historia vieja del repo; verificado contra `main` el 2026-12-14.** Lo que
> cambió desde que se escribió: las sombras de superficie ya **derivan de `--kapi-ink`** (no tienen el
> violeta escrito a mano; ver `CLAUDE.md` y `src/styles/shadowInk.test.ts`), así que la candidata
> «sombras violetas en claro» se lee hoy como «sombras teñidas por la tinta en claro». Los nombres de
> los consumidores son genéricos (Portal, Wiki, Gestión, DEMO-portal).

## Que se pueda pisar no es el problema

Toda librería se puede pisar. Material, Chakra y Ant se tematizan enteras y se siguen reconociendo,
porque su identidad no vive en lo que prohíben: vive en que el default es lo bastante bueno y lo
bastante amplio como para que nadie quiera cambiarlo. Preguntar «qué no se puede tocar» es la
pregunta equivocada.

La pregunta que sí se puede medir es **cuánto la pelean en la práctica**. Ahí se ve dónde el default
no alcanza, y es un número, no una opinión.

## La medición: nadie la está peleando

Los cuatro consumidores de hoy, contando overrides en su propio código:

| Consumidor  | Tokens del sistema pisados | Reglas `.kapi-*` propias | `!important` contra la librería |
| ----------- | -------------------------- | ------------------------ | ------------------------------- |
| Gestión     | 0                          | 0                        | 0                               |
| Wiki        | 0                          | 1                        | 0                               |
| Portal      | 0                          | 1                        | 0                               |
| DEMO-portal | 0                          | 0                        | 0                               |

**Cero tokens del sistema pisados, en los cuatro.** Y la distinción que hace que ese cero valga es
**leer un token no es pisarlo**: el portal nombra 14 `--kapi-*` distintos, pero sólo **redefine 4
declaraciones, de 3 variables** —`--kapi-inputbox-pad` (dos veces), `--kapi-inputbox-ico` y
`--kapi-frame-panel`, todas en `frontend/src/theme/app.css`—, y las tres son variables locales de
componente, que el `CLAUDE.md` del repo declara válidas: _"un `--kapi-*` dentro de la regla de un
componente sigue siendo válido: es una variable local, no un token del sistema"_. O sea, perillas
previstas. Los otros 11 son tokens del sistema que el portal **consume**, que es justo lo contrario
de pelearlos.

(Una versión previa de este párrafo decía «los cinco» y nombraba cuatro variables, una de ellas
—`--kapi-icontile-icon`— inexistente en el portal. Los números de arriba están medidos con
`grep -rnoE '^\s*--kapi-[a-z-]+\s*:'` sobre su fuente, separando redefinición de lectura.)

Los trece `!important` de los consumidores tampoco pelean con nada: son el reset estándar de
`prefers-reduced-motion` y las clases utilitarias propias de cada app (`.app-oculto-desde-sm`).

**La conclusión es que el default ya es lo bastante atractivo y flexible para que lo conserven.** El
único consumidor que armó su propio marco —el Portal, con radio píldora— lo hizo por la vía
sancionada (`KapiInstitutionPreset`), no peleando CSS. Eso es exactamente lo que se buscaba.

Entonces el riesgo real no es que la identidad se pueda pisar. Es que **todavía hay poco uso real
donde se vea**: la wiki corre la librería de fábrica y Gestión no terminó de migrar. Una
identidad se reconoce por acumulación de pantallas, y hoy casi todas las pantallas son del demo.

## Las candidatas: decisiones formales que ya existen

Son distintivas y ya están tomadas. Hoy un consumidor las puede pisar, y eso **no hay que
apurarse a cerrarlo**: la flexibilidad es la razón de que la librería sirva en varios sistemas.
Conviene nombrarlas porque son lo que hay que repetir, no lo que hay que trabar.

- **Sombras violetas en claro, negro neutro en oscuro.** Es la decisión más inusual del sistema:
  casi todos usan sombras negras o grises en los dos esquemas. **Ojo con el paso de más que es fácil
  dar acá** —se dio en una versión previa de este documento—: que sea inusual no la vuelve la firma
  de cada sistema. El violeta está escrito a mano en el token y no sigue al acento, así que es un
  gris frío constante, y a la opacidad de `--kapi-shadow-card` (6%) no se percibe como violeta. Lo
  distintivo es el ESQUEMA (teñida en claro, neutra en oscuro), no el tono. Ver `docs/pendientes.md`
  punto 6, que propone derivarlas de `--kapi-ink` para que el tinte acompañe al marco.
- **Una sombra con nombre por receta** (`--kapi-shadow-card`, `-dialog`, `-fab`…) en vez de una
  escala genérica. Una pantalla que usa la receta correcta se parece a las demás sin esfuerzo.
- **La escala de radios** con `--kapi-radius` = 16px, y las formas derivadas.
- **El rumbo visual que salió de Gestión**, que es el que define cómo se ven hoy las pantallas
  del demo.

Si alguna vez se decide reservar dos o tres como marca, el camino existe y es chico:
`KapiBrandTokens` filtra por prefijo, así que una lista de tokens no pisables es un filtro y un
test. Pero es una decisión del dueño, no una consecuencia de este documento.

---

# Lo que falta

## 1. Casos de uso reales

El demo ya tiene pantallas de verdad —personas, inscripción, especialidad, planilla, responsable,
portal, trámites, chat, compendio— y se recorren clic a clic en los tests. Eso cubre «la librería
sabe armar esta pantalla». Lo que todavía no cubre es «un sistema real vive encima de la librería»,
que es otra cosa: ahí aparecen el router, la sesión, los datos que llegan tarde, el contenido que
no mide lo que el ejemplo suponía.

Los cuatro consumidores de hoy, y qué prueba cada uno:

| Consumidor  | Qué prueba                                                                              | Qué no                                                              |
| ----------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Portal      | Preset propio (píldora, `control: 999px`), modo isla, dos tonos de primario por esquema | Pantallas densas de datos                                           |
| Gestión     | Migración de un front existente, con la librería y la anterior conviviendo              | —                                                                   |
| Wiki        | Montaje de aplicación entera, panel de navegación, contenido largo                      | Que el resultado se vea de la familia: corre la librería de fábrica |
| DEMO-portal | Reproducir una identidad existente token por token                                      | Nada más: es un banco de pruebas                                    |

La wiki es el caso más informativo, porque **salió andando sin que nadie notara que no se parecía
al resto**: tipografía por defecto, sin preset. Un caso de uso real no es sólo una pantalla que
funciona; es una pantalla que alguien mira y reconoce.

**Lo que falta, concreto:** terminar la migración de Gestión y dejar escrito, por sistema, qué
decidió y por qué. Un sistema migrado documentado vale más que tres pantallas de ejemplo.

## 2. Cómo hacer que una pantalla nueva siga pareciendo Kapiuara

Hoy esto no está escrito en ningún lado, y es lo que más se va a necesitar cuando migren los
sistemas. No es una lista de tokens: es qué hacer y qué no, al componer.

1. **Usá la receta de sombra que corresponde**, no una escala por tamaño. Una tarjeta lleva
   `--kapi-shadow-card`, un diálogo `--kapi-shadow-dialog`. Elegir por «cuán grande se ve» es por
   donde una pantalla empieza a desentonar.
2. **No inventes un tamaño.** Todo `size` sale de `KapiSize`, todo `gap`/`pad` de `KapiSpace`, todo
   ancho de overlay de `KapiWidth`. Un alto en px que no derive de `--kapi-ctl-h*` ya pone en rojo
   a `controlHeights.test.ts`; lo mismo vale, sin gate, para una pantalla de aplicación.
3. **Nada se mueve al apuntarlo.** Si una pantalla propia agrega un lift en hover, deja de leerse
   como Kapiuara aunque use todos los tokens: la quietud es parte de la forma.
4. **El contenido entra por props, no por un componente nuevo.** Antes de escribir uno, fijate si
   es un `KapiCard` con otro contenido. La mitad de lo que parece faltar es composición.
5. **El copy en español neutro con tuteo**, como el de la librería. Una pantalla que vosea al lado
   de una que tutea se nota más que un color distinto.
6. **Si necesitás una excepción, que sea una y con su motivo al lado.** El precedente del repo es
   claro: cuando hubo que escribir tres excepciones para cancelar un default, la conclusión fue que
   el default estaba mal, no que faltaba la cuarta.

## 3. El preset de institución no vive acá — resuelto en la 0.44.0

Esta sección planteaba que el preset incluido confundía el mensaje: la primera cosa concreta que un
consumidor nuevo encontraba en la tabla de presets era una institución que no era la suya. **Ya está
hecho**, y es ahora una regla con gate, no una recomendación.

`c4459097` borró `KAPI_INSTITUTIONS`, el tipo `KapiInstitution` y la entrada de fuentes de la
institución. `institution` recibe sólo el preset que escribe la app, y `scripts/noInstitution.test.mjs`
falla si un archivo versionado de `packages/` vuelve a nombrar una.

Vale conservar por qué salir no costó nada: el preset es **un objeto literal**, así que afuera
compone idéntico. Lo que se movió fue la propiedad, no la capacidad — que es la prueba de que
`institution` estaba bien diseñado desde el principio.

Lo que esto deja como pregunta abierta, y es más interesante: **nada verifica que un sistema esté en
la familia.** `institution` es opcional y omitirlo es legal, así que un sistema puede salir andando
con los neutros de fábrica sin que nadie lo note. Es exactamente lo que le pasó a la wiki (ver el
punto 1). Queda en `docs/pendientes.md`.
