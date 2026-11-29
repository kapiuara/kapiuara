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

## Contraste

El borde de la casilla sin marcar es `rgb(231, 227, 244)` sobre blanco: ~1.2:1, muy por debajo del
3:1 que pide un control. Mantine usa `rgb(123, 135, 148)`. Esto no es cuestión de gusto, es un
control que no se ve.
