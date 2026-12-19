# Bordes de scroll en los overlays, y el panel colapsado que se distinga del riel

Versión objetivo: **2.35.0**. Dos defectos visibles en todas las pantallas, priorizados por
Nico sobre el resto de la cola.

## Lo que se reportó

**Nico, vía la sesión de gestión:** en `KapiOffcanvas` con cuerpo largo no aparece la señal de
que el contenido sigue más abajo, la que sí tienen las listas y paneles. Y el panel de navegación
colapsado «queda sin ningún fondo: los íconos flotan sobre el fondo de la página, entre el riel y
la tarjeta del contenido, y se ve raro: no parece un panel».

## Lo que se verificó antes de aceptar el reporte

**Del borde de scroll: el reporte es correcto, y el alcance es mayor.** No es opt-in —no hay prop
que pasar— y no es del offcanvas en particular: **ningún overlay usa el motor**. `useScrollEdges`
lo usan `KapiScrollArea`, `KapiRail`, `KapiContextSlot`, `KapiTabs` y `KapiChatThread`, todos de
layout o navegación. Scrollean su cuerpo sin señal:

| | cómo scrollea |
| --- | --- |
| `KapiOffcanvas` | `.kapi-offc__body { overflow: auto }` |
| `KapiModal` y el de pantalla completa | `.kapi-modal__body { overflow: auto }` (en `kapi.css:925`) |
| `KapiPopover` | `overflow: auto` |
| `KapiCommandPalette` | `overflow-y: auto` |
| menú de `KapiMenuButton` | `max-height` + `overflow-y: auto` |
| `KapiContextMenu` (y su submenú) | `max-height` + `overflow-y: auto` |

**Del panel colapsado: el reporte NO es exacto, y la queja igual es válida.** Medido en Chromium
sobre el demo compilado, con el panel colapsado:

```
.kapi-ctxpanel  60px  fondo rgb(255,255,255)
.kapi-ctxslot   60px  fondo rgb(255,255,255)  borde 1px rgb(236,232,247)
```

El fondo **está**, y expandido da los mismos valores: sólo cambia el ancho (258 → 60px). Mirando
la captura apareció lo real: **el riel también es blanco**, así que pegados se leen como una sola
columna de 150px con una línea fina en el medio. No le falta superficie, le falta **distinguirse**
de la de al lado. Expandido no se nota porque 258px con títulos ya se leen como zona propia.

Si se hubiera «arreglado» lo que decía el reporte, se habría agregado un `background` donde ya
había uno: se vería idéntico y el defecto seguiría.

**Y una pista falsa que casi rompe gestión, anotada para no repetirla.** Pregunté si el panel
estaba envuelto en un `KapiContextSlot`, y con eso mandé a la otra sesión a buscar un problema de
composición inexistente. `KapiNavPanel` **se envuelve solo**: sus props son
`Omit<KapiContextSlotProps, "title">` y renderiza un `KapiContextSlot` adentro
(`KapiNavPanel.tsx:146`). Pasarlo directo al `panel` del shell es la única forma correcta;
envolverlo da dos paneles anidados. El README (`:1655`) y el demo (`App.tsx:199`,
`NavModelDemo.tsx:77` y `:121`) lo componen así. **Leer qué renderiza el componente va ANTES de
preguntar por la composición.**

## Decisiones

- **D1. El borde va en el motor, no componente por componente.** Si se resuelve sólo en el
  offcanvas quedan cinco iguales y el próximo que lo note vuelve a preguntar lo mismo. Decisión
  de Nico, textual: «que vaya en el motor».
- **D2. El eje es `y`.** Los cinco que ya usan el motor son tiras horizontales (`axis: "x"`); el
  cuerpo de un overlay scrollea en vertical. El hook ya lo acepta.
- **D3. La tira colapsada se distingue del riel: dos planos, con tokens que ya existen.**
  Confirmado por Nico. No se inventa un color: se elige entre `--kapi-surface` y `--kapi-card`,
  que es la distinción que el sistema ya hace.
- **D4. Sin zonas de paginado.** `KapiScrollArea` dibuja además zonas clickeables que scrollean
  una página (`scrollByPage`). En el cuerpo de un overlay eso sobra y compite con el contenido:
  acá va sólo la señal visual.

## Alcance autorizado

`src/components/overlays/` (offcanvas, modal, popover, command palette, menús), el CSS del panel
colapsado, sus tests y el demo. **Fuera de alcance:** el `layout="chips"` del checklist y el
layout de página de la tabla, que van a la 2.36.0 por prioridad de Nico.

## Tareas

- [x] **T1.** Cablear `useScrollEdges({ axis: "y" })` en el cuerpo de los seis overlays, con
      `data-edge-start` / `data-edge-end` como ya lo hacen `KapiScrollArea` y `KapiTabs`.
- [x] **T2.** El CSS de la señal, compartido, derivado de tokens (sin sombras sueltas).
- [x] **T3.** La tira colapsada con superficie distinta del riel.
- [x] **T4.** Tests: que la señal aparezca y desaparezca según la posición del scroll, y axe.
- [x] **T5.** El demo tiene que ejercitar los seis con contenido largo. **Sin eso no hay
      cobertura en navegador**, que es la lección de la 2.34.0.
- [x] **T6.** `pnpm check` y capturas medidas una por una. **Aviso: T3 mueve capturas de todo el
      catálogo**, porque el panel está en la cáscara del demo.

## Checks

TDD: no configurado en el repo. Gate: `pnpm check` (typecheck + lint + formato + 7258 pruebas) y
`sh visual/run.sh --update` dentro de la imagen fijada, de a uno por vez: dos corridas en paralelo
en esta máquina se caen solas por timeout.

## Cola después de ésta

**2.36.0:** `layout="chips"` + `collapse={n}` en `KapiChecklist`, `icon` en `KapiAvatar` (G6), y
`kapiConfirm` con `input?: { label, required, multiline, maxLength }` + `onConfirm(value)` +
`secondaryAction` (G4, con tres casos de uso confirmados y sin planes de sumar campos).
**Sin fecha:** valores no-string en `KapiSelect` (G7a) y el layout de página con la tabla al alto
restante. **Y una que no pidió nadie:** dos equipos distintos pidieron hoy algo que ya existía
(`KapiChecklist` completo, `kapiToast.promise`). Si un componente existe y nadie lo encuentra, el
problema es de la librería.

## Cierre (2026-12-18)

T1, T2, T4, T5 y T6 salieron en la 2.35.0. T3 salió en la 2.41.0, con una separación de 4px de fondo
de página y no con otro relleno. También salió en la 2.41.0 la cola que esta tarea apuntaba a la
2.36.0: chips y `collapse` en `KapiChecklist`, `icon` en `KapiAvatar`, y texto y segunda acción en
`kapiConfirm`. Lo que sigue abierto está en `docs/pendientes.md`.
