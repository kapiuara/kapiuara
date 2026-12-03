# Pendientes

Lo que quedó abierto, con el porqué al lado. Cada punto dice qué se midió, para no volver a
discutirlo desde cero.

## 1. `KapiEdgeTab` anclado al rail

Hoy el marcador es `position: fixed` contra la ventana, como se pidió para arrancar. La captura del
demo mostró el límite de eso: **con `side="start"` cae encima del rail.** Es el comportamiento
correcto —está fijo a la ventana, no al contenido—, pero en una app con rail el lado de inicio pisa
la navegación.

Falta la variante que vive sobre una parte del rail, para plegar y desplegar. Ya no es una
intuición: hay evidencia visual de por qué hace falta.

## 2. La wiki no tiene el componente

Consume `@kapiuara/ui@^0.28.0` desde npm, y `KapiEdgeTab` está sin publicar. Para que lo tenga hay
que cortar una versión nueva y subir la dependencia allá. **Es una decisión del dueño**, no algo que
se haga de paso: no hay backports ni versiones paralelas, así que publicar mueve a todos los
consumidores a la vez.

## 3. El preset de institución no debería vivir acá

`CLAUDE.md` marca `KAPI_INSTITUTIONS.ucu` como *"excepción explícita a «lo específico de UCU va a
`@ucu/*`»"*. Esa excepción se tomó cuando `institution` sólo aceptaba un nombre de una tabla
cerrada: era el único modo de compartir marco.

**Desde la 0.43.0 `institution` acepta un `KapiInstitutionPreset` armado por la app**, así que la
razón ya no existe. Hoy los colores y tipografías de una universidad viajan en cada instalación
pública del paquete. Mover el preset rompe, y en este repo eso no es un problema (una sola versión
viva, el renombre va al CHANGELOG bajo «Quitado (rompe)»). Queda como decisión del dueño.

Detalle: ver `docs/identidad.md`.

## 4. Casos de uso reales

El demo tiene pantallas de verdad y se recorren clic a clic, pero eso cubre «la librería sabe armar
esta pantalla», no «un sistema real vive encima». Lo que falta es terminar la migración de
ucugestión y dejar escrito, por sistema, qué decidió y por qué.

El caso más informativo sigue siendo la wiki: **salió andando sin que nadie notara que no se parecía
al resto** (tipografía por defecto, sin preset). Un caso de uso real no es una pantalla que funciona,
es una que alguien mira y reconoce.

## 5. Qué es tema y qué es marca

Medido: los cuatro consumidores pisan **cero tokens del sistema**, y los `!important` que tienen son
el reset de `prefers-reduced-motion` y sus propias utilitarias. Nadie está peleando la librería, así
que **no hay que apurarse a trabar nada**.

Queda pendiente decidir, sin urgencia, si alguna de estas se reserva como marca en vez de quedar
como tema por omisión:

- Sombras violetas en claro y negro neutro en oscuro (la decisión más inusual del sistema).
- Una sombra con nombre por receta, en vez de una escala genérica.
- La escala de radios.

Si algún día se reserva alguna, el camino es chico: `KapiBrandTokens` filtra por prefijo, así que una
lista de tokens no pisables es un filtro y un test.

## 6. Agujeros de la integración que siguen abiertos

De `docs/integracion.md` y `docs/identidad.md`:

- **Declarar la institución no trae sus tipografías.** El preset nombra `font` y `fontHeading`, pero
  los `@font-face` los carga `@kapiuara/ui/fonts-ucu.css`, un import aparte. Si falta, el navegador
  cae a su default **sin un aviso**. Un `document.fonts.check()` en desarrollo cerraría el agujero.
- **Nada verifica que un sistema esté en la familia**: `institution` es opcional y omitirlo es legal.
- **No hay registro de qué acento usa cada sistema.** El test garantiza que los doce presets se
  distinguen entre sí, no que dos sistemas no elijan el mismo.
- **El panel no puede cederle el control a la app.** `KapiContextSlot` dibuja siempre su botón de
  plegar y no hay prop para apagarlo; el rodeo es `collapsedMode="none"`, que apaga el de reabrir
  pero deja el otro.

## 7. Las sombras no siguen al acento, y hoy eso se contradice con la regla

Medido en `packages/tokens/tokens.css`: de unas treinta sombras y scrims, **sólo cuatro derivan del
primario** (`--kapi-shadow-primary`, `-primary-hover`, `-fab`, `-fab-main`, con
`color-mix(in srgb, var(--kapi-primary) N%, transparent)`). Todas las demás tienen el violeta
escrito a mano: `rgba(60, 55, 110, …)` en tarjeta, menú, popup y segmented; `rgba(20, 16, 40, …)` y
`rgba(30, 25, 70, …)` en modales, tooltips y scrims.

**Entonces un sistema con acento verde tiene botones verdes y tarjetas con sombra violeta.** Eso
contradice la regla de que el color es de cada sistema.

Corolario que conviene dejar escrito, porque es fácil equivocarse al revés: **la sombra violeta NO
puede ser la firma de cada sistema**, justamente porque está fija. Es un gris frío constante, y como
`--kapi-shadow-card` está al 6% de opacidad, ni siquiera se percibe como violeta.

### La división actual no es arbitraria: conviene conservarla

Antes de tocar nada, vale ver que el reparto de hoy tiene sentido, y que mirarlo como "unas siguen
al acento y otras no" lo hace parecer peor de lo que es:

- Las cuatro que derivan del primario cuelgan de **elementos coloreados** (botón primario, FAB). Un
  elemento violeta proyectando un halo violeta es correcto.
- Las demás cuelgan de **superficies** (tarjeta blanca, menú, popover). Una tarjeta blanca no
  proyecta el color de marca: su sombra es oclusión de luz.

Teñir las de superficie con el primario (el camino 3 de abajo) rompería esto, y además se vería mal
con un acento amarillo o verde lima, y lavaría los scrims profundos.

### El defecto real es más chico, y más preciso

Las de superficie **no son neutras: están teñidas hacia el violeta base.** `rgba(60, 55, 110, …)` es
la familia de `--kapi-ink: #342f4a`, el neutro de la librería de fábrica. Pero `ink` **cambia por
institución**: el preset `ucu` lo tiene en `#0e1b2c`, azul marino.

Entonces, bajo el marco institucional, los neutros pasan a marino y **las sombras se quedan
violetas**. El marco cambia la tinta y no cambia la sombra que debería acompañarla. Eso sí es un
error, y no se ve porque al 6% el tinte es imperceptible: aparecería al primer preset con un neutro
cálido.

### Recomendado: derivarlas de `--kapi-ink`, no del primario ni de un violeta fijo

Es el nivel correcto. La sombra de una tarjeta pertenece al **marco** (institución), no al **acento**
(sistema), que es exactamente la división que ya tiene la librería. Un `color-mix` sobre
`var(--kapi-ink)` conserva la opacidad de cada receta y hace que el tinte acompañe al neutro de cada
institución, sin tocar las cuatro que siguen al primario, que ya están bien.

Las profundas (`--kapi-scrim*`, modal, tour, visor de foto) **quedan como están**: ahí lo que hace
falta es casi-negro para que el contenido de arriba se lea, y un tinte las lavaría.

El cambio es de tokens y lo cubren los gates existentes. Lo que faltaba era decidir el nivel, y es
este.

### Alternativas descartadas, con el motivo

1. **Dejarlas neutras y corregir la documentación.** Es el más barato y deja de prometer algo que
   el token no cumple, pero no arregla que el marco institucional cambie los neutros y no las
   sombras.
2. **Derivar sólo las sutiles del primario.** Mejor que el 3, pero sigue atando una superficie
   blanca al acento del sistema.
3. **Derivar todo del primario.** Rompe la división elemento/superficie, se ve mal con acentos
   cálidos y lava los scrims.

## 8. Sacar toda referencia a UCU (o a cualquier sistema) de la librería

Decisión del dueño, 2026-12-03:

> "quiero borrar toda referencia a UCU o algún sistema de la librería. No es una librería de UCU,
> es una librería que se va a usar en UCU."

Y la aclaración de por qué esto no es un refactor grande:

> "cómo va a ser grande si es un principio lógico y base de la librería? ¿por qué te pensás que la
> estoy haciendo aparte? además lo de UCU o cosas así se decidió hace mucho, por eso se dejó
> genérico todo."

O sea: la librería ya se construyó genérica a propósito, y lo de UCU son las pocas puntas que
quedaron sueltas, no una trama que haya que desarmar.

Incluye al menos (sin analizar todavía, queda para la próxima sesión):

- `KAPI_INSTITUTIONS.ucu` en `packages/ui/src/hooks/institutionLogic.ts`, y `KapiInstitution` como
  `keyof typeof KAPI_INSTITUTIONS`. Desde la 0.43.0 `institution` ya acepta un
  `KapiInstitutionPreset` propio, así que el preset incluido no es el único camino. Esto reemplaza
  al punto 3 de este documento, que planteaba lo mismo como pregunta abierta: ya está decidido.
- La entrada `@kapiuara/ui/fonts-ucu.css` y `packages/ui/src/styles/fonts-ucu.css`.
- Los tests que fijan el preset y el marco institucional.
- La excepción escrita en `CLAUDE.md` ("excepción explícita a «lo específico de UCU va a `@ucu/*`»")
  y las menciones en `docs/integracion.md` y `docs/identidad.md`, que hoy explican la familia con
  UCU como ejemplo.
- `docs/roadmap-ucugestion.md`.

**Ojo al medir el alcance:** un `grep -i ucu` da falsos positivos por substring, que es el mismo
filo que ya documenta `CLAUDE.md` para los renombres. Contar con límites de palabra antes de
estimar.

Rompe, y en este repo eso está previsto: una sola versión viva, y el removal va al CHANGELOG bajo
«Quitado (rompe)» con el reemplazo nombre por nombre. Lo que se saca no se pierde: el preset es un
objeto literal y afuera (en `@ucu/*`) compone idéntico.
