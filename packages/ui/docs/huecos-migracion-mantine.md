# Huecos encontrados migrando un front de Mantine

Medido migrando el Portal UCU (266 usos de Mantine). Cobertura: **36 componentes con equivalente
(234 usos), 6 sin equivalente (15 usos)**. La librería cubre el 94% por uso; esto es el 6% restante
más los defectos de API que aparecieron al usarla en serio.

## Componentes que faltan

| Mantine                | usos | qué hay hoy                                             |
| ---------------------- | ---- | ------------------------------------------------------- |
| `Code` **en línea**    | 9    | `KapiCodeBlock`, que es de bloque                       |
| `List` simple (`<ul>`) | 2    | `KapiChatList`, `KapiDescriptionList`                   |
| `Burger`               | 1    | nada                                                    |
| `VisuallyHidden`       | 1    | nada                                                    |
| `Image` simple         | 1    | `KapiImageViewer`, `KapiPhotoView` (visor con lightbox) |
| `NavLink`              | 1    | `KapiRail`, `KapiMiniNavItem` (otra forma)              |

`VisuallyHidden` es el que más pesa de los chicos: es accesibilidad, no decoración, y hoy cada
consumidor se escribe su propia clase.

## Defectos de API

1. **`fieldClassName` se descarta en silencio cuando el campo no lleva etiqueta.** Sin etiqueta no
   hay envoltorio, y la clase no se aplica en ningún lado. Una prop que a veces no hace nada es
   peor que una que no existe: el consumidor no se entera. Debería caer en el control, o avisar.

2. **`KapiCheckbox` no tiene ranura para una descripción.** Acepta `label` y las props nativas,
   nada más. Si se le pasa el texto igual queda suelto dentro del `<label>`, que no reserva alto y
   se desborda sobre lo que sigue (medido: raíz en 20px donde Mantine mide 68). Es un patrón común
   en formularios de permisos: casilla, etiqueta corta y una línea que explica qué habilita.

3. **`KapiInput` se dibuja de dos formas y sólo una está documentada.** Suelto es
   `<input class="kapi-input">`, pero con icono, prefijo o botón de limpiar pasa a ser
   `<div class="kapi-inputbox">` con el campo adentro como `.kapi-inputbox__control`. Quien
   escriba CSS contra `.kapi-input` no toca la segunda forma y no hay nada que se lo diga.

4. ~~**Un botón que se dibuja como enlace queda subrayado.**~~ **ARREGLADO en 0.31.0**:
   `.kapi-btn` apaga el subrayado. `render={<Link/>}` emite un `<a>` y el navegador lo subrayaba,
   así que cada consumidor escribía la misma línea de CSS.

5. **`KapiTooltip` no tiene flecha.** Mantine traía `withArrow` + `arrowSize`, y el globo sin flecha
   no apunta a nada cuando hay varios disparadores cerca. No hay prop equivalente ni forma de
   agregarla por CSS sin conocer la colocación resuelta, que la decide el componente.

6. **`KapiTooltip` envuelve al disparador en un `span.kapi-tip` `inline-flex`.** Mantine clonaba el
   hijo y le ponía los handlers encima, sin nodo nuevo. Con el `span` en el medio, un hijo que era
   flex item de su contenedor deja de serlo: donde se estiraba, ahora mide su contenido. El
   consumidor lo descubre por el layout roto, no por la API. Si el envoltorio es necesario, debería
   heredar la participación en el flex del padre, o exponerse como `wrapperClassName`.

7. **`KapiMenuButton` no expone ranura para su `<button>` interno.** `className` cae en la raíz, así
   que ajustar el disparador obliga a escribir `.mi-clase .kapi-btn`, que es acoplarse a la
   estructura interna: el día que el botón deje de ser `.kapi-btn`, el consumidor se rompe sin aviso.
   Falta un `triggerClassName`, como el `fieldClassName` de los campos.

8. **`KapiIconButton` no acepta `variant` ni `tone`, y eso lo vuelve una trampa.** Dibuja siempre
   `.kapi-btn .kapi-btn--icon`, o sea con fondo y borde. Un botón de ícono sin fondo —el de tema en
   una cabecera, por ejemplo— **sí se puede**, pero con `KapiButton iconOnly variant="ghost"`, que
   no es donde nadie lo busca: el componente que se llama "botón de ícono" es el que no puede. O
   acepta las mismas props de aspecto, o sobra.

9. **No había paginación numerada.** `KapiPagination` sólo dibujaba un rango con flechas, que
   sirve para avanzar de a una página pero no para saltar a la 7. **ARREGLADO en 0.31.0** con
   `variant="numbered"`. Lo encontró un front con cinco pantallas que paginan y ninguna podía
   migrar.

10. **El chevron de `KapiMenuButton` mide `size={15} strokeWidth={2.2}` y no se corrige por CSS.**
    El default de `lucide-react` es 16 / 2, así que un consumidor que ya dibujaba el suyo con lucide
    cambia de ancho al migrar — un píxel de glifo, que con el grupo anclado a la derecha corre todo
    lo que tiene al lado. Y **no se arregla con CSS**: `stroke-width` en un SVG se escala con el
    viewBox, así que pisarlo adelgaza el trazo y empeora la diferencia (medido: 166 → 646 píxeles).
    La única salida hoy es `chevron={false}` y dibujar el ícono a mano. Debería aceptar el tamaño, o
    usar los defaults de lucide.

## Contraste

El borde de la casilla sin marcar es `rgb(231, 227, 244)` sobre blanco: ~1.2:1, muy por debajo del
3:1 que pide un control. Mantine usa `rgb(123, 135, 148)`. Esto no es cuestión de gusto, es un
control que no se ve.
