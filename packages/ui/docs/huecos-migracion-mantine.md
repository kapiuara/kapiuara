# Huecos encontrados migrando un front de Mantine

Medido migrando un portal real (266 usos de Mantine). Cobertura: **36 componentes con equivalente
(234 usos), 6 sin equivalente (15 usos)**. La librería cubre el 94% por uso; esto es el 6% restante
más los defectos de API que aparecieron al usarla en serio.

## Componentes que faltan

| Mantine                | usos | qué hay hoy                                               |
| ---------------------- | ---- | --------------------------------------------------------- |
| `Code` **en línea**    | 9    | la clase `.kapi-code` (primitiva de texto, sin lógica)    |
| `List` simple (`<ul>`) | 2    | `KapiChatList`, `KapiDescriptionList`                     |
| `Burger`               | 1    | nada                                                      |
| `VisuallyHidden`       | 1    | **`KapiVisuallyHidden`** (ARREGLADO en 0.31.0, `4a0c682`) |
| `Image` simple         | 1    | `KapiImageViewer`, `KapiPhotoView` (visor con lightbox)   |
| `NavLink`              | 1    | `KapiRail`, `KapiMiniNavItem` (otra forma)                |

`VisuallyHidden` era el que más pesaba de los chicos —es accesibilidad, no decoración— y ya está:
`KapiVisuallyHidden` dibuja `.kapi-sr-only`, que la librería usaba por dentro y no exponía.

**Fuera de alcance a propósito, y por qué:**

- **`List` simple.** Un `<ul>` con viñetas no tiene lógica ni estado: es HTML. Un componente que
  sólo reenvía `<ul>`/`<li>` agrega un nombre que aprender sin quitar trabajo, y la convención de la
  librería para eso son clases (`.kapi-code`, `.kapi-kbd`), no componentes. Dos usos no lo justifican.
- **`Burger`.** Un botón de tres rayas es `KapiIconButton` con el ícono `Menu` de lucide (y ahora con
  `variant="ghost"`). La animación de rayas a cruz de Mantine es decoración; el estado lo expresa
  `aria-expanded`, que el consumidor ya pone.
- **`Image` simple.** Es `<img>`. El valor de `Image` de Mantine es `fallbackSrc` y el ajuste
  `object-fit`, que son un atributo y una línea de CSS. Los visores que hay (`KapiImageViewer`,
  `KapiPhotoView`) resuelven otro problema.
- **`NavLink`.** La navegación de la librería es `KapiRail` + paneles (`KapiPanelGroup`,
  `KapiMiniNavItem`) con `activeId` + `onSelect`. Un `NavLink` suelto sería un segundo modelo de
  navegación al lado del que ya existe; un uso no alcanza para abrir esa discusión.

## Defectos de API

1. ~~**`fieldClassName` se descarta en silencio cuando el campo no lleva etiqueta.**~~
   **ARREGLADO en 0.31.0** (`4a0c682`): pedir la clase alcanza para que el envoltorio exista, con o
   sin etiqueta. Lo fija `fieldApi.test.tsx` («`fieldClassName` sin etiqueta»). Sin etiqueta no
   hay envoltorio, y la clase no se aplica en ningún lado. Una prop que a veces no hace nada es
   peor que una que no existe: el consumidor no se entera. Debería caer en el control, o avisar.

2. ~~**`KapiCheckbox` no tiene ranura para una descripción.**~~ **ARREGLADO en 0.31.0**
   (`4a0c682`, `5c222e0`): `help` en `KapiCheckbox`, `KapiRadio` y `KapiSwitch`, con
   `aria-describedby`, la casilla alineada a la primera línea y partes `check.text`/`check.help`.
   Se llama `help` y no `description` porque es el nombre del contrato de campo en todos los controles. Acepta `label` y las props nativas,
   nada más. Si se le pasa el texto igual queda suelto dentro del `<label>`, que no reserva alto y
   se desborda sobre lo que sigue (medido: raíz en 20px donde Mantine mide 68). Es un patrón común
   en formularios de permisos: casilla, etiqueta corta y una línea que explica qué habilita.

3. ~~**`KapiInput` se dibuja de dos formas y sólo una está documentada.**~~ **DOCUMENTADO en
   0.31.0**: las dos formas, qué las dispara y el selector estable están en "Formularios" del README
   y en el JSDoc del componente. No se agregó una clase común: `.kapi-input` en el `<input>` de la
   caja le pondría el borde de la caja adentro, y un nombre nuevo sería otro contrato para lo mismo. Suelto es
   `<input class="kapi-input">`, pero con icono, prefijo o botón de limpiar pasa a ser
   `<div class="kapi-inputbox">` con el campo adentro como `.kapi-inputbox__control`. Quien
   escriba CSS contra `.kapi-input` no toca la segunda forma y no hay nada que se lo diga.

4. ~~**Un botón que se dibuja como enlace queda subrayado.**~~ **ARREGLADO en 0.31.0**:
   `.kapi-btn` apaga el subrayado. `render={<Link/>}` emite un `<a>` y el navegador lo subrayaba,
   así que cada consumidor escribía la misma línea de CSS.

5. ~~**`KapiTooltip` no tiene flecha.**~~ **ARREGLADO en 0.31.0** con `arrow`: sale del lado
   resuelto y se pinta con `--kapi-tip-bg`. Mantine traía `withArrow` + `arrowSize`, y el globo sin flecha
   no apunta a nada cuando hay varios disparadores cerca. No hay prop equivalente ni forma de
   agregarla por CSS sin conocer la colocación resuelta, que la decide el componente.

6. ~~**`KapiTooltip` envuelve al disparador en un `span.kapi-tip` `inline-flex`.**~~ **ARREGLADO
   en 0.31.0** sin que el consumidor haga nada: con un único elemento de disparador y sin
   `className`/`style`, el envoltorio es `display: contents` y la burbuja mide al hijo. Mantine clonaba el
   hijo y le ponía los handlers encima, sin nodo nuevo. Con el `span` en el medio, un hijo que era
   flex item de su contenedor deja de serlo: donde se estiraba, ahora mide su contenido. El
   consumidor lo descubre por el layout roto, no por la API. Si el envoltorio es necesario, debería
   heredar la participación en el flex del padre, o exponerse como `wrapperClassName`.

7. ~~**`KapiMenuButton` no expone ranura para su `<button>` interno.**~~ **ARREGLADO en 0.31.0**
   con `triggerClassName`. `className` cae en la raíz, así
   que ajustar el disparador obliga a escribir `.mi-clase .kapi-btn`, que es acoplarse a la
   estructura interna: el día que el botón deje de ser `.kapi-btn`, el consumidor se rompe sin aviso.
   Falta un `triggerClassName`, como el `fieldClassName` de los campos.

8. ~~**`KapiIconButton` no acepta `variant` ni `tone`, y eso lo vuelve una trampa.**~~
   **ARREGLADO en 0.31.0**: con alguna de las dos se dibuja como `KapiButton iconOnly`; sin
   ninguna, igual que antes. Dibuja siempre
   `.kapi-btn .kapi-btn--icon`, o sea con fondo y borde. Un botón de ícono sin fondo —el de tema en
   una cabecera, por ejemplo— **sí se puede**, pero con `KapiButton iconOnly variant="ghost"`, que
   no es donde nadie lo busca: el componente que se llama "botón de ícono" es el que no puede. O
   acepta las mismas props de aspecto, o sobra.

9. **No había paginación numerada.** `KapiPagination` sólo dibujaba un rango con flechas, que
   sirve para avanzar de a una página pero no para saltar a la 7. **ARREGLADO en 0.31.0** con
   `variant="numbered"`. Lo encontró un front con cinco pantallas que paginan y ninguna podía
   migrar.

10. ~~**El chevron de `KapiMenuButton` mide `size={15} strokeWidth={2.2}` y no se corrige por CSS.**~~
    **ARREGLADO en 0.31.0**: 16 / 2, los defaults de lucide, que es también la medida de los
    chevrons de navegación de la librería (tabla, shell, paginación). Se eligió eso y no una prop
    de tamaño: la diferencia era un default mal elegido, no un caso que necesite configurarse.
    El default de `lucide-react` es 16 / 2, así que un consumidor que ya dibujaba el suyo con lucide
    cambia de ancho al migrar — un píxel de glifo, que con el grupo anclado a la derecha corre todo
    lo que tiene al lado. Y **no se arregla con CSS**: `stroke-width` en un SVG se escala con el
    viewBox, así que pisarlo adelgaza el trazo y empeora la diferencia (medido: 166 → 646 píxeles).
    La única salida hoy es `chevron={false}` y dibujar el ícono a mano. Debería aceptar el tamaño, o
    usar los defaults de lucide.

## Contraste

~~El borde de la casilla sin marcar es `rgb(231, 227, 244)` sobre blanco: ~1.2:1, muy por debajo del
3:1 que pide un control.~~ **ARREGLADO en 0.31.0** (`4a0c682`) con el token `--kapi-border-control`:
claro 3.04:1, oscuro 3.08:1, verificado en los cinco temas de `themeDeriveLogic.test.ts`. Mantine usa
`rgb(123, 135, 148)`. Esto no era cuestión de gusto: era un control que no se veía.
