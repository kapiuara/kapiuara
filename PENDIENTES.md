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

Arreglarlo es una decisión, no un refactor obvio:

- Una sombra es oclusión de luz. Teñirla con el color de marca funciona con un violeta o un azul y
  se ve mal con un amarillo o un verde lima.
- Los scrims profundos (`rgba(20, 16, 40, 0.4)`) teñidos con un primario claro se lavan.
- Al 6%, derivarlas del primario daría consistencia en el papel y cero cambio visible.

Tres caminos, para elegir uno:

1. **Dejarlas neutras y corregir la documentación.** Hoy `CLAUDE.md` dice "las sombras son violeta",
   lo que promete algo que el token no cumple. El arreglo sería al texto, no al código.
2. **Derivar sólo las sutiles** (tarjeta, menú, popover) del primario y dejar neutros los scrims
   profundos.
3. **Derivar todo** del primario.

Si se toma el camino 2 o 3, el cambio es de tokens y lo cubren los gates existentes; lo que hay que
decidir primero es cuál de los tres.
