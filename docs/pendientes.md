# Pendientes — kapiuara

Handoff para quien siga. Las reglas del repo están en `CLAUDE.md`; cada feature tiene su plan en
`odd/tasks/`. Este archivo dice qué falta, no repite lo hecho. Cada punto dice qué se midió, para no
volver a discutirlo desde cero.

> **Este es el único archivo de pendientes.** Hubo un `PENDIENTES.md` en la raíz, creado en la rama
> `feat/contrato-de-familia` sin ver que el repo ya tenía este: dos listas de pendientes, una de
> ellas vieja, es peor que ninguna. Se consolidó acá, que es la ubicación que el repo ya usaba.

## Verificación contra `main` (2026-12-14, `@kapiuara/ui` 2.29.2)

Este archivo se escribió al corte del 2026-12-05 (1.0.0) y se recuperó de una historia vieja del
repo. Se rechequeó cada punto contra el código de `main`; lo de abajo del corte original queda tal
cual, como registro. Leyenda: ✅ hecho · 🟡 parcial · ❌ sigue abierto · ➖ fuera del repo (no se
puede verificar desde acá).

| Punto                                                 | Estado | Evidencia en `main`                                                                      |
| ----------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| 1. `KapiEdgeTab` anclado al rail                      | ➖     | Decidido no hacerlo (duplicaría el `reopen` de `KapiContextSlot`)                        |
| 2. `KapiEdgeTab` sin consumidor                       | ➖     | Depende de los consumidores                                                              |
| 3. `KapiEdgeTab` no reserva su espacio                | ❌     | `edgeTabVars` sólo escribe `--kapi-edgetab-offset`; no publica un espacio reservado      |
| 4. Casos de uso reales documentados por sistema       | ➖     | Depende de los consumidores                                                              |
| 5. Qué es tema y qué es marca                         | ❌     | Decisión abierta del dueño                                                               |
| 6. Fuente no cargada cae en silencio                  | ✅     | `src/hooks/useFontCheck.ts`                                                              |
| 6. Nada verifica que un sistema esté en la familia    | ❌     | `institution` sigue opcional                                                             |
| 6. Registro de qué acento usa cada sistema            | ❌     | No existe                                                                                |
| 6. El panel no puede ceder el botón de plegar         | ✅     | `KapiContextSlot hideCollapse`                                                           |
| 7. Sombras de superficie derivadas de `--kapi-ink`    | ✅     | Regla en `CLAUDE.md`, fijada por `src/styles/shadowInk.test.ts`                          |
| 8. Consumidores que todavía no escriben su preset     | ➖     | Depende de los consumidores                                                              |
| 9. `KapiAppFrame` columna flex + `scrollbar-gutter`   | ✅     | `KapiAppFrame.css` (`--kapi-frame-gutter`), `src/styles/frameGutter.test.ts`             |
| 9. `KapiCard` con `tone` y variables de padding/borde | ✅     | `KapiCard tone`, `--kapi-card-padding` / `--kapi-card-border`                            |
| 9. `KapiPinInput` centrado                            | ✅     | `KapiPinInput align` (escribe `--kapi-pin-justify`)                                      |
| 9. Piso táctil en celular angosto                     | ✅     | `touch.css`: `(pointer: coarse), (max-width: 768px)`                                     |
| 9. Nivel de encabezado en títulos                     | ✅     | `KapiCard titleAs`, `KapiAlertTitleElement`; `KapiAuthLayout formTitle` / `formSubtitle` |
| 9. Fila de lista                                      | ✅     | `KapiList`, `KapiActionList`                                                             |
| 9. Tabla «fila como tarjeta» en celular               | ✅     | `KapiTable mobileCards`                                                                  |
| 9. Tarjeta de opción seleccionable                    | ✅     | `KapiCheckCard`                                                                          |
| 9. `KapiStat` como enlace                             | ✅     | `KapiStat href` / `render`                                                               |
| 9. Celda de persona                                   | ✅     | `KapiPerson`                                                                             |
| 9. Checklist de requisitos de contraseña              | ✅     | `KapiPasswordRequirements`, `evaluatePasswordRules`                                      |
| 9. Variante píldora de `KapiNav`                      | ✅     | `KapiNav` con aspecto `pills`                                                            |
| 9. Gate de orden entre modificadores del mismo bloque | ✅     | `src/styles/cssOrder.test.ts` («dos modificadores del mismo bloque en hojas distintas»)  |
| 10. Decisiones de producto del Portal (un consumidor) | ➖     | Son del consumidor, no de la librería                                                    |

Lo que seguía abierto en ese corte: el espacio reservado de `KapiEdgeTab` (3), la frontera
tema/marca (5) y las dos verificaciones de familia (6). Lo demás de la sección 9 ya salió.

## Al día (2026-12-18, `@kapiuara/ui` 2.41.0)

**Salió en la 2.41.0**, y estaba anotado suelto en tareas y en el CHANGELOG: texto y segunda acción en
`kapiConfirm`, `KapiChecklist` en chips y con `collapse`, ícono en `KapiAvatar`, `size` en los cuatro
chips de filtro, menú contextual más alto que la ventana, la tira del panel plegado contra el riel y
el aviso de un `scrollRoot` que no scrollea.

**Abierto, y qué lo destraba:**

| Punto                                                        | Qué falta                                                                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `KapiEdgeTab` no reserva su espacio (3)                      | Un consumidor: hoy nadie lo usa, y el mecanismo depende de dónde se lo ponga                                     |
| Qué es tema y qué es marca (5)                               | Decisión del dueño, sin urgencia                                                                                 |
| `institution` opcional y registro de acentos (6)             | Decisión del dueño: obligarlo rompe a quien no tiene marco, y el registro es de la institución, no de la librería |
| Una sola barra inferior (`odd/tasks/familia-coherente.md`)   | Decisión del dueño                                                                                               |
| Valores que no son texto en `KapiSelect`                     | Decisión de API: cambia el tipo de `value` y `onChange`                                                          |
| Layout de página con la tabla al alto restante               | Un caso de uso concreto que fije cabecera, filtros y pie                                                         |
| El header mide mutando el DOM en los cambios reales          | Rediseñar el cálculo del alto colapsado; un render sin cambios ya no muta nada                                    |

## Estado (corte 2026-12-05)

- **Publicado en npm:** `@kapiuara/ui` hasta la **1.0.0** (2026-12-05, la primera mayor; se publicó a mano porque el workflow no consiguió runner, ver `CLAUDE.md`). Todo por el workflow de release desde un
  tag. La autoridad de cuál es la última es el registro, no este archivo.
- **`KapiEdgeTab` ya salió**, en la 1.0.0: la rama `feat/contrato-de-familia` entró a `main` por fast-forward. Sigue sin consumidor, que es el punto 1.
- **Consumidores:** wiki (`develop`) y digesto en `^0.50.0`; **portal y gestion-v2 en `^0.43.0`**,
  siete minors atrás; la rama del demo de la wiki en `^0.28.0`.

---

## 1. `KapiEdgeTab` anclado al rail

Hoy el marcador es `position: fixed` contra la ventana, como se pidió para arrancar. La captura del
demo mostró el límite de eso: **con `side="start"` cae encima del rail.** Es el comportamiento
correcto —está fijo a la ventana, no al contenido—, pero en una app con rail el lado de inicio pisa
la navegación.

Falta la variante que vive sobre una parte del rail, para plegar y desplegar. Ya no es una
intuición: hay evidencia visual de por qué hace falta.

**Y hay una vuelta de tuerca medida el 2026-12-05 que cambia el planteo:** este punto decía que
«falta la variante anclada al rail», leyendo la colisión como un hueco. Es al revés. El lugar ya está
ocupado: `KapiContextSlot` trae su propio botón de reabrir (`.kapi-ctxslot__reopen`), que en
escritorio vive dentro del riel de 44px y en celular es un flotante abajo. **La colisión no era un
hueco, era duplicación.** Y el `reopen` hace tres cosas que `KapiEdgeTab` no:

|                           | `reopen`                                                                                  | `KapiEdgeTab`             |
| ------------------------- | ----------------------------------------------------------------------------------------- | ------------------------- |
| Reserva su espacio        | publica `--kapi-reopen-space`, y `shell.css` lo suma al `padding` del contenido           | no reserva nada           |
| Área segura y otros fijos | `max(--kapi-bottomnav-space, env(safe-area-inset-bottom))` y piso con `--kapi-rail-bar-h` | sólo los insets laterales |
| Dos anchos                | riel en escritorio, flotante en celular                                                   | igual en los dos          |

Entonces la variante anclada al rail **no se hace**: sería un tercer control para el mismo trabajo.
Lo que le queda propio a `KapiEdgeTab` es lo que el `reopen` no hace: un marcador genérico **con
etiqueta de texto**, para colgar una acción cualquiera, no el panel. Ese caso hoy no tiene consumidor,
y por eso el punto 2 no es urgente.

## 2. El componente está publicado, pero nadie lo usa todavía

La corrida visual **ya se hizo** (2026-12-05, con la máquina en `load average` 2,26): 498 pruebas en
verde dentro de la imagen de Playwright, una captura nueva (`light-estructura-marcador-borde.png`) y
cuatro movidas, todas medidas y miradas antes de aceptarlas. El sello de `visual/.fingerprint` quedó
commiteado, así que el gate de baselines viejas está en verde.

**Lo que encontró esa corrida, y es el motivo por el que conviene no saltearla:** el texto del
marcador era **ilegible**, contraste 1.28:1 donde AA pide 4.5:1, porque el CSS cruzaba el par de
tokens (`--kapi-primary-ink` sobre `--kapi-primary`, violeta sobre violeta). `pnpm check` entero, el
typecheck, el lint y dos revisiones completas habían pasado en verde encima, porque `src/test/axe.ts`
desactiva `color-contrast` (jsdom no resuelve colores computados). Está arreglado y anotado en
`docs/ux-guidelines/README.md`.

**Publicado en `@kapiuara/ui@1.0.0`** (2026-12-05): `feat/contrato-de-familia` se mergeó a `main` y
salió a npm. Lo que sigue abierto no es la publicación sino el consumidor: **ningún proyecto lo usa**
(ver el punto 1), así que el componente está en la librería sin uso real que lo valide.

Y hay una consecuencia del salto a 1.0 que conviene tener presente: los cuatro consumidores lo
declaran con un rango `^0.x`, que **no cruza un major**, así que ninguno va a recibir la `1.0.0` por
su cuenta. Subir cada rango es un paso a mano, proyecto por proyecto. Dos avisos del `CLAUDE.md`
siguen valiendo para la
próxima vez: una sola corrida pesada a la vez, y **bajo carga `captureContent` puede agrandar el
viewport, así que un `--update` en ese estado escribe una baseline equivocada**.

## 3. `KapiEdgeTab` tapa contenido y no reserva su espacio

Pautas 2 y 17 de `docs/ux-guidelines` (ver la tabla de huecos de su README). El marcador es
`position: fixed` y se superpone al contenido. El `reopen` resuelve lo mismo publicando una variable
que el Shell consume, y `KapiEdgeTab` **no puede copiarlo tal cual**: se usa suelto, fuera del Shell,
y una custom property hereda hacia abajo, nunca hacia arriba (`docs/integracion.md`, punto 3).

Cerrarlo pide decidir el mecanismo, y por eso queda acá en vez de resolverse de paso. Lo que sí se
cerró en el componente: la guarda `@media (hover: hover)` (pauta 11), el techo de ancho que hace vivir
al `text-overflow` (116), el área segura lateral (17) y un test del anillo de foco (102).

## 4. Casos de uso reales

El demo tiene pantallas de verdad y se recorren clic a clic, pero eso cubre «la librería sabe armar
esta pantalla», no «un sistema real vive encima». Lo que falta es terminar la migración de
Gestión y dejar escrito, por sistema, qué decidió y por qué.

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

## 7. Las sombras no siguen al acento, y hoy eso se contradice con la regla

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

## 8. Consumidores que todavía NO escriben su preset

Escribir el preset en el código de cada sistema **es el diseño querido**, no el pendiente: la librería
no es de ninguna institución y por eso dejó de traer uno (0.44.0). El pendiente es que estos
consumidores **todavía no lo hicieron**, porque siguen en versiones que aún lo incluían. Lo que daba
el preset está en el CHANGELOG de la 0.43 y en git.

- **Portal** (`portal`): hoy en `^0.43.0`. Al subirlo, su marco pasa a ser el objeto preset y la
  app instala sus `@fontsource`.
- **`DEMO-portal`**: mismo cambio. No es un repo git ni está en esta máquina.
- **Un preset compartido:** si varios sistemas de la misma institución lo usan, va en un paquete de
  esa institución, fuera de este repo (`CLAUDE.md`, «Decisiones»).
- **`portal-go` y `portal-rediseno`** seguían en `^0.31.0` (`odd/tasks/migracion-portal-mantine.md`).
  Subirlos mueve píxeles, así que es una tarea propia con la línea base resellada; después quedan las
  87 reglas que pisan la librería y las 75 de la capa de compatibilidad. **Ojo:** al 2026-12-05 esos
  dos directorios no están en esta máquina, así que el dato viene de este archivo, no de medirlo.

## 9. Próxima tanda de la librería

Lo que un portal real todavía escribe a mano.

**Variables u opciones que faltan:**

- `KapiAppFrame`: contenido como columna flex con el pie abajo, más `scrollbar-gutter`.
- `KapiCard`: `tone` o borde del tono, y `--kapi-card-padding` / `--kapi-card-border`.
- `KapiPinInput`: `align="center"` o `--kapi-pin-justify`.
- Piso táctil en celular angosto: `touch.css` sólo mira `pointer: coarse`; lo necesitan
  `--kapi-ctl-h-sm` y el botón de revelar contraseña.
- Nivel de encabezado en el título de `KapiCard` / `KapiAlert`; título y subtítulo en la tarjeta de
  `KapiAuthLayout`.

**Componentes:** fila de lista, tabla apilada «fila como tarjeta» en el celular, tarjeta de opción
seleccionable, `KapiStat` como link, celda de persona, checklist de requisitos de contraseña y
variante pill de `KapiNav`.

**Gate de orden:** `cssOrder.test.ts` no compara dos modificadores del mismo bloque, y así queda
afuera `KapiModal --grow` contra `--origin` de la base.

## 10. Decisiones abiertas del dueño sobre el Portal

- Unir Inicio y Aplicaciones y llevar Perfil al menú del avatar.
- El lanzador muestra nombre + ícono; la especificación #19928 pedía sólo íconos.

---

# Cerrado

## Sacar toda referencia a una institución de la librería — hecho en la 0.44.0

Era el punto 8 de este documento, y lo pidió el dueño el 2026-12-03:

> "quiero borrar toda referencia a la institución o algún sistema de la librería. No es una librería de la institución,
> es una librería que se va a usar en la institución."

Con la aclaración de por qué no era un refactor grande:

> "cómo va a ser grande si es un principio lógico y base de la librería? ¿por qué te pensás que la
> estoy haciendo aparte? además lo de la institución o cosas así se decidió hace mucho, por eso se dejó
> genérico todo."

Y así fue. Lo cerró `c4459097` («refactor(ui)!: la librería no trae instituciones»): se borraron
`KAPI_INSTITUTIONS`, el tipo `KapiInstitution`, la entrada `fonts-<institución>.css` y sus dos peers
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
mide consumidores reales y `docs/roadmap-app-de-gestion.md` es el plan de migración de uno—, pero el
`CLAUDE.md` tenía una de verdad: su bullet del marco institucional seguía diciendo que el preset
vivía en `@kapiuara/ui`, contradiciendo al bullet siguiente. Corregido.

## Cómo seguir

- **Commits de kapiuara:** Conventional Commits en español, sin `Co-Authored-By`. Release: bump en su
  propio commit, merge y después el tag.
- **Commits del Portal:** el mensaje es exactamente `ref #<nro>`, con
  `git -c user.email=<usuario>@<dominio-de-la-institución> -c core.hooksPath=.husky` y `git add` explícito.
- **Recursos:** una sola corrida pesada a la vez (`pnpm check` o visual). La máquina es compartida y
  ya hubo falsos rojos por carga.
