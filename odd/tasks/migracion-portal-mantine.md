# Migración del Portal UCU de Mantine a `@kapiuara/ui`

Objetivo: el Portal UCU deja de depender de Mantine y se dibuja con `@kapiuara/ui`.

**El objetivo cambió a mitad de camino, y está bien que haya cambiado.** Arrancó como «sin cambiar
un píxel», con el gate visual de árbitro. Decisión del dueño el 2026-11-30: _«la idea es que quede
bien y quede estándar; no importa si hay unos pequeños cambios, por ejemplo gap 7 o gap 8, no hay
taaanta diferencia, cosa de no hacer tanto quilombo. A no ser que sean variantes del botón y demás,
cosa de que dé bien y que quizás podemos tenerlo como en la librería»_. O sea: la diferencia chica
de espaciado se acepta; la diferencia de comportamiento o de variante **se arregla en la librería**,
no con CSS de compatibilidad en el consumidor.

- **Repos**: `ucu/portal` (rama `feature/20430-piloto-kapiuara`, ticket Redmine #20430) y éste.
- **Estado de la librería**: **`0.42.0` publicada** (2026-12-02). Lo de este tramo salió en la
  `0.31.0`, y encima hay once minors más. El Portal todavía pide `^0.30.0`.
- **Gate**: `frontend/e2e/baseline-visual.spec.js`, 21 capturas, viewport 1366×900, tolerancia
  **120 píxeles absolutos**, `workers: 1`.

## Dónde está

**Mantine ya no existe en el portal.** Cero imports en todo `src/`; los seis paquetes
desinstalados del `package.json`. Lo único que queda son comentarios que documentan qué reemplaza
cada cosa.

|                                              |                                                          |
| -------------------------------------------- | -------------------------------------------------------- |
| Archivos del portal que importan Mantine     | **0** (eran 34 al empezar)                               |
| Paquetes `@mantine/*` instalados             | **0** (eran 6)                                           |
| Suite del portal                             | **357 / 357**                                            |
| `eslint --max-warnings 0` (`src e2e public`) | limpio                                                   |
| `vite build`                                 | OK                                                       |
| Gate visual                                  | 21 / 21 contra la línea base **resellada** el 2026-11-30 |

### La línea base se reselló, a propósito

La línea base estaba sellada **contra Mantine**, así que medía contra un diseño que ya no es el
objetivo. Se reselló entera el 2026-11-30, con la librería `0.30.0` de verdad en el contenedor (ver
la trampa de abajo) y Mantine ya fuera.

**A partir de acá el gate significa «no cambió desde la migración», no «idéntico a Mantine».** Es el
uso para el que está hecho: las capturas **no se versionan** a propósito
(`.gitignore:40`) porque se sellan con el Chrome de cada máquina y dependen de su versión, sus
fuentes y su DPI. Cada quien sella antes de tocar y compara después.

### Qué quedó distinto de Mantine, mirado y aceptado

- Los controles quedan un poco **más compactos**: `/perfil` pasó de 943px de alto a 900. Es la
  escala de control de la librería.
- El botón de tema de la cabecera ahora es `KapiButton iconOnly variant="ghost"`. Era
  `KapiIconButton`, que **no acepta `variant` ni `tone`** y por eso salía siempre con fondo y borde
  (hueco 9 de la librería).
- La paginación es la tira numerada nueva de `KapiPagination` (`variant="numbered"`), no el
  `Pagination` de Mantine.

## Pendientes en el portal

Los cinco pendientes que listaba este documento están **cerrados**: el bloque de infraestructura
(`main.jsx`, `theme.js`, `PuenteDeTemaKapi`, `ColorSchemeToggle`, `render.jsx`), `Paginacion.jsx`,
los 11 archivos de test, los píxeles y la desinstalación. Lo que queda:

### 1. Los anchos de columna, si alguna vez molestan

`KapiSheet` y la `Table` de Mantine repartían el ancho de columna distinto: en `/admin/usuarios` el
contenido de cada columna arrancaba en otra `x` (~6px). Con la línea base resellada **ya no es un
fallo del gate**, y con el objetivo nuevo tampoco es un defecto. Queda anotado por si se decide que
`KapiSheet` necesita control de anchos: sería una feature de la librería, no un parche del portal.

### 2. `data-mantine-color-scheme` murió

Se escribía en el `<html>` como gancho de especificidad para reglas viejas de `ucu.css`. Esas
reglas se borraron (25 reglas, 159 líneas), la única que quedaba usando el gancho pasó a
`:root[data-theme]`, y el atributo ya no lo escribe nadie: ni `PuenteDeTemaKapi.jsx`, ni
`public/tema-inicial.js`, ni `ucuVars.js`.

**Y había un defecto real escondido ahí**: `e2e/accesibilidad.spec.js` fijaba
`localStorage['mantine-color-scheme-value']` para elegir el esquema. Al irse Mantine nadie leía esa
clave, así que **la mitad oscura del gate de contraste venía midiendo el tema claro**. Ahora fija
`kapi:theme`, que es la que leen la librería y `tema-inicial.js`.

De la misma familia: `quieta()` en el gate visual esperaba a que se fuera `.mantine-Skeleton-root`,
una clase que ya no dibuja nadie — o sea, no esperaba nada. Ahora espera `.kapi-sk`.

## Pendientes en la librería

### Huecos encontrados usándola en serio

Lista completa en `packages/ui/docs/huecos-migracion-mantine.md`. De los de este tramo:

- ✅ **Botón-enlace subrayado** — arreglado (`64c9f683`): `.kapi-btn` apaga el subrayado.
- ✅ **No había paginación numerada** — arreglado (`1e7ec62d`): `KapiPagination variant="numbered"`,
  con `siblings`, `boundaries` y `showRange`.
- ✅ **`KapiTooltip` no tiene flecha** — arreglado (`8c015a5`): prop `arrow`, del lado resuelto.
- ✅ **`span.kapi-tip` rompe layouts** — arreglado (`8c015a5`): con un único elemento y sin
  `className`/`style`, el envoltorio es `display: contents` y la burbuja mide al hijo.
- ✅ **`KapiMenuButton` no expone ranura para su `<button>` interno** — arreglado (`4917494`):
  `triggerClassName`.
- ✅ **`KapiIconButton` no acepta `variant` ni `tone`** — arreglado (`7680d52`): con alguna, se
  dibuja como `KapiButton iconOnly`; sin ninguna, igual que antes.
- ✅ **Su chevron era `size={15} strokeWidth={2.2}`** — arreglado (`4917494`): 16 / 2, los
  defaults de lucide y la medida de los chevrons de navegación de la librería.
- ✅ **`KapiInput` y sus dos formas** — documentado en "Formularios" del README y en el JSDoc.
- ✅ Ya estaban arreglados antes de escribir la lista (`4a0c682`, `5c222e0`): `fieldClassName` sin
  etiqueta, `help` en casilla/radio/interruptor, `--kapi-border-control` (3:1) y `KapiVisuallyHidden`.
- Fuera de alcance, con el motivo en el doc de huecos: `List`, `Burger`, `Image` y `NavLink`.

### ✅ Publicar — hecho, y el Portal se quedó atrás

La `0.31.0` salió con los diez huecos cerrados, y después once minors más hasta la **`0.42.0`**.
Las capturas de la librería también se regeneraron (`6bb0d79e` y anteriores), así que
`visualFingerprint.test.mjs` ya no está en rojo.

**Consecuencia para el Portal: el enlace local a mano ya no hace falta.** Basta subir
`frontend/package.json` de `^0.30.0` a `^0.42.0` y `pnpm install`. Son doce minors de diferencia
en una librería que no mantiene compatibilidad, así que eso **va a mover píxeles** y es su propia
tarea, con la línea base resellada después.

### Lo que falta para que el Portal sea de la familia

Esto es lo que queda, y es lo único que cambia algo de fondo. Medido el 2026-12-02:

|                                        |                                                       |
| -------------------------------------- | ----------------------------------------------------- |
| `frontend/src/theme/ucu.css`           | 3349 líneas                                           |
| Reglas que pisan clases de la librería | **87** (27 sólo color/tipografía, 60 tocan geometría) |
| Reglas gateadas por `.ucu-mantine`     | **75**                                                |
| Usos de la clase `.ucu-mantine`        | **387**, en 56 archivos `.jsx`                        |
| Tokens `--ucu-*` propios               | 43, con 248 usos en `ucu.css`                         |

`.ucu-mantine` existe con un propósito literal: que la librería se vea como Mantine. Bajo la
dirección del dueño —_«que quede como eso: tipo como Google, que aunque hasta el color es idéntico
siempre parte de la misma familia»_— esa capa **se borra, no se porta**.

El criterio para desarmar cada regla es una sola pregunta: **¿es identidad del Portal, o es un hueco
de la librería?** Si es identidad, va a `brandTheme` (la puerta ya está cableada en
`frontend/src/main.jsx:72`) o a un token `--kapi-*`. Si es un hueco, va a la librería, como fueron
los diez de arriba. Hoy no son ninguna de las dos: son un parche que recibe sólo el Portal y que el
próximo front de la UCU vuelve a escribir desde cero.

### Los consumidores están en tres generaciones

Seis consumidores de `@kapiuara/ui`, y ninguno en la última:

| Consumidor                   | Pide      |
| ---------------------------- | --------- |
| `ucu/portal/frontend`        | `^0.30.0` |
| `ucu/wiki-ucu/demo-kapiuara` | `^0.28.0` |
| `ucu/ucugestion-v2`          | `^0.28.0` |
| `ucu/DEMO-portal`            | `^0.28.0` |
| `ucu/DEMO-ucugestion`        | `^0.28.0` |
| `kapiuara-site`              | `^0.28.0` |

En `0.x` el caret sólo admite **parches** (`^0.28.0` resuelve `>=0.28.0 <0.29.0`), así que los cinco
en 0.28 no van a ver la 0.42 nunca por `pnpm update`: hay que subir el rango a mano. Tres
generaciones vivas es, por definición, tres estéticas — justo lo contrario de «la misma familia».

## Cómo retomar desde otra PC

```bash
# 1. El portal, en la rama
cd ucu/portal && git checkout feature/20430-piloto-kapiuara

# 2. La librería YA está publicada (0.42.0): alcanza con subir el rango del consumidor.
#    El enlace local de abajo (pasos 4) sólo hace falta para probar algo sin publicar.

# 3. Levantar el portal. DOS compose distintos, y no dan lo mismo:
cd ucu/tilt && tilt up            # el stack completo: sirve https://portal.ucu.local por Traefik
cd ucu/portal && docker compose -f docker/compose.yaml up -d   # sólo el portal, en localhost:5173
# NUNCA con -v en ninguno de los dos: el Postgres de dev hospeda SEIS bases

# 4. Enlazar la librería a mano en los DOS node_modules (ver la trampa)
cd ucu/portal/frontend
DEST=$(readlink -f node_modules/@kapiuara/ui) && rm -rf "$DEST/dist" \
  && cp -r ../../../kapiuara/packages/ui/dist "$DEST/dist"
DESTC=$(docker exec portal-frontend readlink -f /app/node_modules/@kapiuara/ui) \
  && docker exec portal-frontend rm -rf "$DESTC/dist" \
  && docker cp ../../../kapiuara/packages/ui/dist "portal-frontend:$DESTC/dist" \
  && docker restart portal-frontend

# 5. Sellar la línea base en ESTA máquina (las capturas no se versionan) y después comparar
E2E_BASE_URL=http://localhost:5173 npx playwright test e2e/baseline-visual.spec.js -u

# 6. El resto
npx vitest run && npx eslint src --max-warnings 0 && npx vite build
```

En este repo: una sola corrida de `pnpm check` o `pnpm test:visual` a la vez.

## Trampas que ya costaron tiempo

- **El contenedor puede estar corriendo otra versión de la librería que la que declara el repo.**
  Pasó: `package.json` decía `^0.30.0` y el contenedor tenía **0.21.0**, nueve minors atrás. Toda
  medición de píxeles anterior a descubrirlo midió contra una librería vieja. Verificar SIEMPRE
  antes de creerle a una medición:
  `docker exec portal-frontend cat /app/node_modules/@kapiuara/ui/package.json | grep version`.
- **El enlace local es una copia manual de `dist` en DOS lugares** (el `node_modules` del host y el
  del contenedor). Cualquier `pnpm install` deshace las dos. Resolver el destino con
  `readlink -f node_modules/@kapiuara/ui`, nunca escribiendo la ruta `.pnpm` a mano.
- **`portal.ucu.local` devuelve 404 cuando el portal se levanta con su propio compose, y Traefik
  está bien.** Hay dos stacks: `ucu/tilt/base-ucu/portal/compose.yaml` levanta
  `ucu-dev-portal-front` con las etiquetas de Traefik y en la red `traefik-public`, y ahí el
  hostname funciona. `ucu/portal/docker/compose.yaml` levanta `portal-frontend` en su propia red,
  **sin etiquetas**, así que Traefik no tiene nada que rutear y contesta su 404. El `baseURL` por
  defecto del gate es `https://portal.ucu.local`, así que con el segundo stack arriba hay que
  correrlo con `E2E_BASE_URL=http://localhost:5173`; si no, mide ~98000 píxeles contra la página de
  error de Traefik y parece una regresión de CSS que no existe.
- **Correr una sonda de Playwright borra `test-results/`.** Los PNG de diferencia que se usan para
  medir se van con ella; hay que copiarlos a otro lado antes.
- **El `*-diff.png` de Playwright no es una máscara negra**: es la imagen esperada con las
  diferencias resaltadas, así que todos sus píxeles son distintos de negro. Para medir hay que
  comparar `*-expected.png` contra `*-actual.png` directamente.
- **Al limpiar CSS con un script, enmascarar los comentarios antes de partir el selector por comas.**
  Un comentario con comas («Tablas: cabecera teñida, filas separadas por divisores») deja reglas
  muertas vivas, y uno con llaves corrompe el parser de bloques. Síntoma de corrupción: el conteo de
  `{` deja de coincidir con el de `}`.
- **Una caja de línea más chica empuja el texto hacia ABAJO** cuando el ítem es flex centrado con
  alto fijo. Va al revés de lo que parece. Barrido en `.ucu-sidenav`: 1.4 → 2054, **1.45 → 151**,
  1.5 → 151, 1.55 → 2054.
- **Mapear los tokens en bloque empeora todo.** `.kapi { --kapi-ink: var(--ucu-text); … }` subió las
  cuatro rutas de admin a la vez (151→334, 139→321, 2146→2350, 5518→5715): Kapi usa esas tintas
  donde la línea base no tiene `--ucu-text`. Las anulaciones van por componente.
- **Mantine 7 compila los nombres de clase a hashes** (`m_4addd315`), así que `.mantine-NavLink-*`
  no se puede grepear en el `styles.css` compilado. Lo único legible ahí son las custom properties.
- **Medir, no estimar.** Leer los PNG con PIL y agrupar las filas contiguas en bandas
  `(y0-y1, x0-x1, cantidad)` ordenadas por tamaño nombra al culpable en una corrida. Y para saber
  qué regla gana, recorrer `document.styleSheets` en Playwright filtrando por
  `e.matches(r.selectorText)`: razonar sobre especificidad falló tres veces, la sonda acertó siempre.

## Lo que NO hay que hacer

- **No desplegar el portal nuevo en kapiuara**: el dueño lo quiere ver y testear antes.
- **No publicar `@kapiuara/ui`** hasta que la migración esté completa; va todo junto.
- **No `npm`**, siempre `pnpm`.
- **No tocar `ucugestionfront`.**
- En el portal: nunca `git add -A` ni `git add .`; el mensaje de commit es exactamente `ref #20430`.
