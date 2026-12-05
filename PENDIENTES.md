# Pendientes

Lo que quedó abierto, con el porqué al lado. Cada punto dice qué se midió, para no volver a
discutirlo desde cero.

Puesto al día contra la 0.50.0: lo que main ya resolvió está al final, en «Cerrado», con la versión
que lo cerró. Un pendiente que se cumplió y sigue escrito como pendiente manda a rehacer trabajo.

## 1. `KapiEdgeTab` anclado al rail

Hoy el marcador es `position: fixed` contra la ventana, como se pidió para arrancar. La captura del
demo mostró el límite de eso: **con `side="start"` cae encima del rail.** Es el comportamiento
correcto —está fijo a la ventana, no al contenido—, pero en una app con rail el lado de inicio pisa
la navegación.

Falta la variante que vive sobre una parte del rail, para plegar y desplegar. Ya no es una
intuición: hay evidencia visual de por qué hace falta.

## 2. El componente no está publicado

`KapiEdgeTab` vive en esta rama y en ninguna versión del registro. Para que un consumidor lo tenga
hay que cortar una versión y subir la dependencia allá. **Es una decisión del dueño**, no algo que
se haga de paso: no hay backports ni versiones paralelas, así que publicar mueve a todos los
consumidores a la vez.

Estado de los consumidores al 2026-12-05: la wiki y digesto ya están en `^0.50.0`, que es la última
del registro; el portal y ucugestión-v2 siguen en `^0.43.0`, siete minors atrás.

## 3. Casos de uso reales

El demo tiene pantallas de verdad y se recorren clic a clic, pero eso cubre «la librería sabe armar
esta pantalla», no «un sistema real vive encima». Lo que falta es terminar la migración de
ucugestión y dejar escrito, por sistema, qué decidió y por qué.

El caso más informativo sigue siendo la wiki: **salió andando sin que nadie notara que no se parecía
al resto** (tipografía por defecto, sin preset). Un caso de uso real no es una pantalla que funciona,
es una que alguien mira y reconoce.

## 4. Qué es tema y qué es marca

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

## 5. Agujeros de la integración que siguen abiertos

De `docs/integracion.md` y `docs/identidad.md`:

- **Declarar un preset no trae sus tipografías.** El preset nombra `font` y `fontHeading`, pero
  servir esas familias es tarea de la app: desde la 0.44 la librería no trae fuentes de ninguna
  institución. Y su propia fuente por defecto (`@kapiuara/ui/fonts.css`, Roboto) es un peer
  **opcional**: si no se importa, el navegador cae a `system-ui` **sin un aviso**. Un
  `document.fonts.check()` en desarrollo cerraría las dos mitades del agujero.
- **Nada verifica que un sistema esté en la familia**: `institution` es opcional y omitirlo es legal.
- **No hay registro de qué acento usa cada sistema.** El test garantiza que los doce presets se
  distinguen entre sí, no que dos sistemas no elijan el mismo.
- **El panel no puede cederle el control a la app.** `KapiContextSlot` dibuja siempre su botón de
  plegar (`KapiContextSlot.tsx:343`) y no hay prop para apagarlo; el rodeo es `collapsedMode="none"`,
  que apaga el de reabrir pero deja el otro. Verificado contra la 0.50.0, que tocó el componente
  para sumarle `footer` y no cambió esto.

## 6. Las sombras no siguen al acento, y hoy eso se contradice con la regla

Medido en `packages/tokens/tokens.css`, reverificado en la 0.50.0: de unas treinta sombras y scrims,
**sólo cuatro derivan del primario** (`--kapi-shadow-primary`, `-primary-hover`, `-fab`,
`-fab-main`, con `color-mix(in srgb, var(--kapi-primary) N%, transparent)`). Todas las demás tienen
el violeta escrito a mano: `rgba(60, 55, 110, …)` en tarjeta, menú, popup y segmented;
`rgba(20, 16, 40, …)` y `rgba(30, 25, 70, …)` en modales, tooltips y scrims.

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
la familia de `--kapi-ink: #342f4a`, el neutro de la librería de fábrica. Pero `ink` **lo pisa
cualquier preset**: es una de las seis claves de `KapiInstitutionColors`, así que una institución con
neutro marino o cálido lo cambia por definición.

Entonces, bajo un marco institucional, los neutros pasan a su familia y **las sombras se quedan
violetas**. El marco cambia la tinta y no cambia la sombra que debería acompañarla. Eso sí es un
error, y no se ve porque al 6% el tinte es imperceptible: aparecería al primer preset con un neutro
cálido.

Nota: esto se midió cuando la librería traía un preset con `ink: #0e1b2c` y se podía ver el salto de
un lado al otro. Ese preset se fue en la 0.44 (la librería no trae instituciones), así que hoy **el
defecto está igual pero ya no hay nada en el repo que lo exhiba**: el caso de prueba lo tiene que
escribir el test, con un preset inventado de neutro cálido.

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

---

# Cerrado

## Sacar toda referencia a una institución de la librería — hecho en la 0.44.0

Era el punto 8 de este documento, y lo pidió el dueño el 2026-12-03:

> "quiero borrar toda referencia a UCU o algún sistema de la librería. No es una librería de UCU,
> es una librería que se va a usar en UCU."

Con la aclaración de por qué no era un refactor grande:

> "cómo va a ser grande si es un principio lógico y base de la librería? ¿por qué te pensás que la
> estoy haciendo aparte? además lo de UCU o cosas así se decidió hace mucho, por eso se dejó
> genérico todo."

Y así fue. Lo cerró `c4459097` («refactor(ui)!: la librería no trae instituciones»): se borraron
`KAPI_INSTITUTIONS`, el tipo `KapiInstitution`, la entrada `fonts-ucu.css` y sus dos peers
opcionales. `institution` recibe sólo el preset que escribe la app; los ejemplos usan instituciones
inventadas (`src/test/institutions.ts`, `demo/marco/institucion.ts`).

**Lo que lo vuelve irreversible es el gate, no el borrado:** `scripts/noInstitution.test.mjs` (parte
de `pnpm check`) recorre los archivos versionados de `packages/` y falla si alguno escribe el
nombre, con el CHANGELOG como única excepción porque es historia. Dos detalles de su diseño que vale
conocer antes de tocarlo: arma el nombre prohibido por partes (`["u", "cu"].join("")`) para no
dispararse a sí mismo, y filtra con `statSync(...).isFile()` porque un worktree anidado aparece como
una entrada de directorio.

Este punto absorbió al viejo punto 3 («el preset de institución no debería vivir acá»), que planteaba
lo mismo como pregunta abierta.

**Lo que quedó afuera del gate, a propósito:** el gate mira `packages/`, así que la raíz del repo no
está cubierta. Ahí todavía hay menciones, y son legítimas por motivos distintos —`docs/identidad.md`
mide consumidores reales y `docs/roadmap-ucugestion.md` es el plan de migración de uno—, pero el
`CLAUDE.md` tenía una de verdad: su bullet del marco institucional seguía diciendo que el preset
vivía en `@kapiuara/ui`, contradiciendo al bullet siguiente. Corregido.
