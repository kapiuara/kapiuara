# Pendientes — kapiuara

Handoff para quien siga. Las reglas del repo están en `CLAUDE.md`; cada feature tiene su plan en
`odd/tasks/`. Este archivo dice qué falta, no repite lo hecho. Cada punto dice qué se midió, para no
volver a discutirlo desde cero.

> **Este es el único archivo de pendientes.** Hubo un `PENDIENTES.md` en la raíz, creado en la rama
> `feat/contrato-de-familia` sin ver que el repo ya tenía este: dos listas de pendientes, una de
> ellas vieja, es peor que ninguna. Se consolidó acá, que es la ubicación que el repo ya usaba.

## Estado (corte 2026-12-08)

- **Publicado en npm:** `@kapiuara/ui` **2.3.2** (2026-12-08) y `@kapiuara/tokens` **1.5.0**. La
  autoridad de cuál es la última es el registro, no este archivo.
- **En camino:** la rama `feat/backlog-diciembre` sale como **ui 2.4.0 + tokens 1.6.0** (ver
  «Cerrado»).
- **Consumidores:** portal, digesto y wiki-ucu (GitLab, `develop`) y ucugestion-v2 (sólo local, sin
  remoto) están los cuatro en `^2.3.2`. En los cuatro los espaciados y tamaños los decide la librería:
  ninguna app escribe espaciado numérico, y cada una tiene su guarda.

---

## 1. `KapiEdgeTab` no tiene consumidor

Salió en la 1.0.0 y **ningún proyecto lo usa** (medido el 2026-12-08 en los cuatro: cero
importaciones), así que está en la librería sin uso real que lo valide.

Lo que le toca y lo que no quedó decidido el 2026-12-05: el marcador es `position: fixed` contra la
ventana, y con `side="start"` cae encima del rail. Eso **no pide una variante anclada al rail**:
`KapiContextSlot` ya trae su botón de reabrir (`.kapi-ctxslot__reopen`), que en escritorio vive en el
riel de 44px y en celular es un flotante abajo, y hace tres cosas que `KapiEdgeTab` no:

|                           | `reopen`                                                                                  | `KapiEdgeTab`             |
| ------------------------- | ----------------------------------------------------------------------------------------- | ------------------------- |
| Reserva su espacio        | publica `--kapi-reopen-space`, y `shell.css` lo suma al `padding` del contenido           | no reserva nada           |
| Área segura y otros fijos | `max(--kapi-bottomnav-space, env(safe-area-inset-bottom))` y piso con `--kapi-rail-bar-h` | sólo los insets laterales |
| Dos anchos                | riel en escritorio, flotante en celular                                                   | igual en los dos          |

Un tercer control para el mismo trabajo sería duplicación. Lo propio de `KapiEdgeTab` es un marcador
genérico **con etiqueta de texto** para colgar una acción cualquiera, no el panel, y ese caso todavía
no apareció.

Lección de su corrida visual que sigue valiendo: el texto salió con contraste 1.28:1 (el CSS cruzaba
`--kapi-primary-ink` sobre `--kapi-primary`) y todo `pnpm check` pasó en verde encima, porque
`src/test/axe.ts` desactiva `color-contrast` en jsdom. Sólo la captura lo vio.

## 2. `KapiEdgeTab` tapa contenido y no reserva su espacio

Pautas 2 y 17 de `docs/ux-guidelines` (ver la tabla de huecos de su README). El marcador se superpone
al contenido. El `reopen` lo resuelve publicando una variable que el Shell consume, y `KapiEdgeTab`
**no puede copiarlo tal cual**: se usa suelto, fuera del Shell, y una custom property hereda hacia
abajo, nunca hacia arriba (`docs/integracion.md`, punto 3).

Cerrarlo pide decidir el mecanismo, y conviene hacerlo con el primer consumidor real (punto 1), no
antes.

## 3. Casos de uso reales

El demo tiene pantallas de verdad y se recorren clic a clic, pero eso cubre «la librería sabe armar
esta pantalla», no «un sistema real vive encima». Los cuatro consumidores ya están en la 2.x; lo que
falta es dejar escrito, por sistema, qué decidió y por qué.

El caso más informativo sigue siendo la wiki: **salió andando sin que nadie notara que no se parecía
al resto** (tipografía por defecto, sin preset). Un caso de uso real no es una pantalla que funciona,
es una que alguien mira y reconoce.

## 4. Qué es tema y qué es marca

Medido: los cuatro consumidores pisan **cero tokens del sistema**, y los `!important` que tienen son
el reset de `prefers-reduced-motion` y sus propias utilitarias. Nadie está peleando la librería, así
que **no hay que apurarse a trabar nada**.

Queda pendiente decidir, sin urgencia, si alguna de estas se reserva como marca en vez de quedar
como tema por omisión:

- Sombras teñidas con la tinta (`--kapi-ink`) en claro y negro neutro en oscuro.
- Una sombra con nombre por receta, en vez de una escala genérica.
- La escala de radios.

Si algún día se reserva alguna, el camino es chico: `KapiBrandTokens` filtra por prefijo, así que una
lista de tokens no pisables es un filtro y un test.

## 5. Agujeros de la integración que siguen abiertos

De `docs/integracion.md` y `docs/identidad.md`:

- **Nada verifica que un sistema esté en la familia**: `institution` sigue siendo opcional y omitirlo
  es legal (`KapiRoot.tsx:51`, `KapiShell.tsx:86`).
- **No hay registro de qué acento usa cada sistema.** El test garantiza que los doce presets se
  distinguen entre sí, no que dos sistemas no elijan el mismo.

## 6. Consumidores que todavía NO escriben su preset

Escribir el preset en el código de cada sistema es el diseño querido: la librería no es de ninguna
institución (0.44.0). Portal ya lo hizo (está en la 2.x, con roles de color `{ action, mark }` de la
2.3.0). Queda:

- **`DEMO-portal`**: mismo cambio. No es un repo git ni está en esta máquina.
- **Un preset compartido:** si varios sistemas de la misma institución lo usan, va en un paquete de
  esa institución, fuera de este repo (`CLAUDE.md`, «Decisiones»).
- **`portal-go` y `portal-rediseno`** seguían en `^0.31.0` (`odd/tasks/migracion-portal-mantine.md`).
  Subirlos mueve píxeles, así que es una tarea propia con la línea base resellada; después quedan las
  87 reglas que pisan la librería y las 75 de la capa de compatibilidad. **Ojo:** al 2026-12-08 esos
  dos directorios siguen sin estar en esta máquina, así que el dato viene de este archivo, no de
  medirlo.

## 7. Próxima tanda de la librería

Lo que un portal real todavía escribe a mano, verificado contra el código el 2026-12-08:

- `KapiAppFrame`: `scrollbar-gutter` (la columna flex y el pie abajo ya están, ver «Cerrado»).
- `KapiPinInput`: `align="center"` o `--kapi-pin-justify`. No existe ninguno de los dos.
- `KapiAuthLayout`: título y subtítulo en la tarjeta del formulario. Hoy tiene `eyebrow`, `headline`
  y `lead` en la banda, nada en la tarjeta.
- Componente: checklist de requisitos de contraseña. No hay ninguno.
- Adopción, no librería: **ninguna app pasa `mobileCards`** a `KapiTable`, que ya apila cada fila
  como tarjeta en el celular. Pantallas como «Personas» de ucugestion-v2 sólo tienen que pasarlo.

**Gate de orden:** `cssOrder.test.ts` no compara dos modificadores del mismo bloque, y así queda
afuera `KapiModal --grow` (`KapiModal.css:54`) contra `--origin` de la base (`kapi.css:869`).

## 8. Decisiones abiertas del dueño sobre el Portal

- Unir Inicio y Aplicaciones y llevar Perfil al menú del avatar.
- El lanzador muestra nombre + ícono; la especificación #19928 pedía sólo íconos.

---

# Cerrado

## Rama `feat/backlog-diciembre` — sale en ui 2.4.0 + tokens 1.6.0

- **`KapiCard` `tone` y `bordered`**, con `--kapi-card-padding` y `--kapi-card-border`.
- **`KapiAlert titleAs`**: el nivel del título (el de `KapiCard` ya estaba, ver abajo).
- **`KapiPerson initials`**: iniciales propias en vez de armarlas del nombre.
- **`KapiContextSlot hideCollapse`**: el panel le cede el control a la app; antes el botón de plegar
  se dibujaba siempre.
- **Aviso en desarrollo** cuando las familias de `--kapi-font` / `--kapi-font-heading` no están
  cargadas. Cierra el agujero de «declarar un preset no trae sus tipografías» y el de la Roboto
  opcional que caía a `system-ui` sin avisar.
- **Piso táctil también con `max-width: 768px`**, no sólo con `pointer: coarse`.
- **Las sombras siguen a la tinta.** Las claras de superficie y los scrims derivan de `--kapi-ink`
  con `color-mix`, así que acompañan al neutro de cada institución; las profundas también, oscurecidas
  un 40% hacia el negro para que el contenido de arriba se siga leyendo. Las cuatro que derivan del
  primario (botón primario y FAB) no cambiaron. Lo cubre `src/styles/shadowInk.test.ts` con un preset
  inventado de neutro cálido.

## Ya estaba antes de la rama (encontrado al verificar, 2026-12-08)

- `KapiNav variant="pills"` (0.33.0) y `KapiTable mobileCards` (fila como tarjeta en el celular,
  mucho antes de la 1.0).
- `KapiStat` como enlace con `href` / `render` y `KapiList` con `divided` (1.1.0); `density` en las
  filas (2.2.0). Es la «fila de lista».
- `KapiAppFrame` en columna flex con `fill` (1.1.0) y `footer` abajo aunque la página sea corta
  (1.2.0).
- `KapiCard titleAs`, `KapiCard selected` con tarjeta como botón (la «tarjeta de opción
  seleccionable») y `KapiPerson` (la «celda de persona»), en la 1.2.0.
- El botón de reabrir de `KapiContextSlot` en el celular se esconde al scrollear hacia abajo
  (2.3.1 / 2.3.2).
- Los cuatro consumidores subieron a `^2.3.2`, con los espaciados decididos por la librería.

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

## Cómo seguir

- **Commits de kapiuara:** Conventional Commits en español, sin `Co-Authored-By`. Release: bump en su
  propio commit, merge y después el tag.
- **Commits del Portal:** el mensaje es exactamente `ref #<nro>`, con
  `git -c user.email=<usuario>@ucu.edu.ar -c core.hooksPath=.husky` y `git add` explícito.
- **Recursos:** una sola corrida pesada a la vez (`pnpm check` o visual). La máquina es compartida y
  ya hubo falsos rojos por carga.
