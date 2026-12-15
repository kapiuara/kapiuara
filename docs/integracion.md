# Integrar `@kapiuara/ui` en una aplicación

Lo que sigue no son recomendaciones de estilo: cada punto nació de una falla real, medida en una
aplicación que ya consumía la librería. Si vas a montar un sistema nuevo, leé los cinco primeros
antes de escribir el `main.tsx`.

## 1. Las hojas, y qué hace cada una

| Import                    | Obligatoria   | Qué hace                                                                                                  |
| ------------------------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| `@kapiuara/ui/styles.css` | sí            | Todo: tokens, componentes, temas.                                                                         |
| `@kapiuara/ui/fonts.css`  | no, es opt-in | La tipografía POR DEFECTO de la librería (Roboto Variable), self-hosteada. Los `woff2` salen de TU build. |
| `@kapiuara/ui/host.css`   | no, es opt-in | Un reset mínimo: `margin: 0` y `height: 100%` en `html, body, body > #root`. **Cero reglas de fondo.**    |

`host.css` es opt-in a propósito: una aplicación que se monta como isla dentro de otra no puede
imponerle `margin: 0` al `body` de su anfitrión.

## 2. Una tipografía que no cargaste cae EN SILENCIO

Es la trampa más cara de todas, porque no se rompe nada: la pantalla se ve «bien», sólo que con la
tipografía del navegador. Nadie avisa.

Medido: una aplicación sin la hoja de fuentes renderizó **Roboto Variable** donde debía decir Public
Sans, y sus títulos en Roboto donde debía decir Bricolage Grotesque. Comparada contra otra que sí la
importa, el esqueleto coincidía (radios de 10px, 18px y 999px, idénticos) y la piel no.

**Hay dos formas de caer acá, y son distintas:**

1. **No importar `@kapiuara/ui/fonts.css`.** Es la tipografía por defecto de la librería:
   `--kapi-font` arranca en «Roboto Variable» y esa hoja es la única que la sirve. Su peer
   (`@fontsource-variable/roboto`) es **opcional**, justamente para que una app con otra tipografía
   no lo instale, así que nadie te obliga a tenerlo y el navegador cae a `system-ui` sin chistar.
2. **Declarar un preset con `font`/`fontHeading` y no cargar esas familias.** Desde la 0.44 la
   librería no trae fuentes de ninguna institución: el preset NOMBRA la familia, servirla es tarea
   de tu app. Nombrar una familia que el navegador no tiene no es un error, es un fallback.

Nunca pongas un `<link>` a Google Fonts para arreglarlo: manda la IP de cada persona que entra a un
servidor ajeno. Las fuentes salen de tu build o no salen — es lo que hace `@fontsource`, que baja
los `woff2` a `node_modules` para que los sirva tu propio build.

Un `document.fonts.check()` en desarrollo, contra las familias que tu preset nombra, cierra el
agujero: convierte una pantalla que se ve bien con la fuente equivocada en un aviso ruidoso.
**Ya está hecho** (verificado contra `main` el 2026-12-14): `KapiRoot` corre `useFontCheck` en
desarrollo sobre `--kapi-font` y `--kapi-font-heading`, y avisa una vez por familia que no cargó.

## 3. La librería NO pinta el lienzo de la página

`--kapi-bg` se declara en `.kapi`. Las propiedades personalizadas de CSS heredan **hacia abajo**,
así que `html` y `body` son estructuralmente ciegos a ella: un `html { background: var(--kapi-bg) }`
es un no-op silencioso.

Y un `div`, por más que ocupe toda la pantalla, **nunca** puede pintar:

- el canal reservado de la barra de scroll (`scrollbar-gutter: stable`),
- el rebote del overscroll,
- el margen que aparece al alejar el zoom.

Medido: una aplicación con `scrollbar-gutter: stable` en `html` y sin nadie pintando el lienzo
mostraba una franja blanca de **15px** contra el borde derecho, en un viewport de 1366.

Si tu página tiene fondo propio, decláralo en `body`, que sí se propaga al lienzo. Reservar un canal
vacío no es el arreglo; pintar el lienzo lo es.

## 4. Quién es dueño del control de la navegación

`KapiContextSlot` dibuja por defecto su propio botón de plegar en la cabecera del panel (se apaga
con `hideCollapse`, ver abajo). Su botón de reabrir vive en el riel de 44px en escritorio y el CSS lo convierte
en un flotante en celular. El comentario del componente lo dice sin vueltas:

> _"el botón de reabrir es SIEMPRE un flotante abajo al inicio […] en cualquier contenedor;
> ninguna cabecera lo aloja."_

Es decir: **la librería asume que ella es dueña de abrir y cerrar.** Si tu cabecera también pone una
hamburguesa, no tenés dos controles: tenés tres (el tuyo, el de plegar y el de reabrir, este último
con `opacity: 0` pero con caja de 30x30 mientras el panel está abierto).

Elegí uno de los dos dueños y respetálo. **La prop para cederle el control a tu cabecera ya existe**
(verificado contra `main` el 2026-12-14): `KapiContextSlot hideCollapse` no dibuja el botón de
plegar, así que tu hamburguesa puede ser la dueña. Sin ella, el camino sin hacks es dejar que el
panel sea dueño.

## 5. `collapsedMode` decide si podés volver

| Valor                | Plegado en escritorio                |
| -------------------- | ------------------------------------ |
| `"hidden"` (default) | lo oculta, **deja botón de reabrir** |
| `"mini"`             | deja una tira de íconos              |
| `"none"`             | **no deja nada**                     |

Con `"none"` el panel plegado desaparece por completo: si tu cabecera no tiene su propio botón, no
queda forma de reabrirlo. Sólo usá `"none"` si otro control, fuera del panel, es dueño del estado.

## 6. La familia es el marco, NO el color

Esto se malinterpreta seguido, así que va explícito: **que dos sistemas tengan primarios distintos
no es un defecto, es la decisión.** El marco compartido —neutros de los dos esquemas, tipografía y
radios— viaja en un `KapiInstitutionPreset` que **escribe tu organización, no la librería**, y se
pasa a `institution` en la raíz. El color lo elige cada sistema con `accent`, justamente para que
muchos sistemas se vean de la misma familia **y aun así se distingan entre sí**. Si todos usaran el
mismo color sobre la misma plantilla, nadie sabría en cuál está parado.

Si varios sistemas comparten el marco, ese preset va en **un paquete de ustedes** que los tres
importen, no copiado en cada repo: es un objeto literal, así que compone igual desde afuera. La
librería no trae ninguno a propósito, y lo sostiene un gate (`scripts/noInstitution.test.mjs`):
nada en `packages/` nombra una institución.

Entonces, al auditar si dos sistemas «son de la misma familia», mirá el marco: neutros, tipografía
y radios. Un primario distinto no prueba nada; una tipografía distinta sí.

`resolveAccent` ajusta el acento por esquema hasta AA. Los doce presets de `KAPI_ACCENTS` los fija
`accentLogic.test.ts`, que además exige distancia OKLab ≥ 0,06 entre cualquier par: oscurecer un
color para llegar a AA acerca tonos vecinos, así que **un preset nuevo puede romper la distancia de
otro**.

`brandTheme` le gana al preset clave por clave y sólo nombra lo que cambia. Sirve para lo que un
`accent` no puede expresar: un `accent` toma un color y lo ajusta por esquema, así que el tono es
el mismo en claro y en oscuro. Si tu primario es marino en claro y ámbar en oscuro, eso son dos
tonos distintos y van en `brandTheme`.

Y si tu sistema redondea distinto del preset —el Portal usa píldora, `control: 999px`, contra los
`10px` del preset— **no es el mismo marco**: armá el tuyo en vez de declarar uno que no es.

## 7. Un `transform` nuevo en `:hover` hay que registrarlo

El bloque `@media (prefers-reduced-motion: reduce)` de `kapi.css` cubre `.kapi, .kapi *` y apaga
también los lifts y los micro-press, no sólo las duraciones. El motivo está en el propio comentario:
apagar la transición no alcanza, porque un `transform` de `:hover`/`:active` se aplicaría igual, de
golpe.

Si agregás un lift nuevo, va a las dos listas de excepción de ese bloque. **Hay un test que lo
exige**: `motionLifts.test.ts`.

## 8. Isla o aplicación entera

La raíz se marca `.kapi--embed` o `.kapi--app` según cómo la montes. Las variables están acotadas a
`.kapi` justamente para que el modo isla funcione: una aplicación embebida no puede desparramar sus
tokens sobre el documento de su anfitrión.

Antes de pedir que «los estilos se impongan siempre», acordate de que el modo isla es un caso que
algún consumidor ya usa.
