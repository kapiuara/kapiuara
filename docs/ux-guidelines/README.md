# Pautas de UX (documentación adicional)

Catálogo de pautas de UX, movimiento, interfaz de apps y paletas, copiado tal cual del proyecto
[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (licencia MIT, texto en
`LICENSE-ui-ux-pro-max`), fijado en el commit `16ee3db4d23d`. Sirve como **lista de consulta y de
auditoría**, no como autoridad: si una pauta choca con una decisión de kapiuara (`CLAUDE.md`), gana
la decisión, que tiene su porqué y su gate.

| Archivo             | Qué trae                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| `ux-guidelines.csv` | 141 pautas: categoría, problema, plataforma, qué hacer, qué no, ejemplos y severidad            |
| `motion.csv`        | Pautas de animación y movimiento                                                                |
| `app-interface.csv` | Pautas de interfaz de aplicaciones                                                              |
| `colors.csv`        | 194 paletas por tipo de producto (primario, acento, fondo, tarjeta, borde, destructivo, anillo) |

Los CSV no se editan: son la copia de la fuente. Para actualizarlos se vuelven a bajar de un commit
nuevo y se cambia el commit de arriba. Lo propio de kapiuara va en este README.

## Cómo se usa

- **Auditar un componente o una app:** recorrer las categorías que aplican (las de mapas, UI
  espacial, sostenibilidad e IA casi nunca aplican a la librería) y para cada pauta decidir si está
  cubierta, si es un hueco o si no aplica, con evidencia: código, o la ruta del demo en Chromium.
- **Paletas:** `colors.csv` da candidatos de acento por tipo de producto. Un candidato no se usa tal
  cual: pasa por `resolveAccent`, que lo ajusta a AA en cada esquema, y se mira en el navegador.
- **Contraste, movimiento y área táctil no se auditan a mano:** ya los sostienen gates (abajo).

## Estado en kapiuara (auditoría del 2026-12-04, sobre la 0.47.0)

### Ya cubiertas por un gate

| Pautas (No)                       | Gate                                                             |
| --------------------------------- | ---------------------------------------------------------------- |
| 7, 9, 12, 99 movimiento reducido  | gate de movimiento al tope de `kapi.css` + `motionLifts.test.ts` |
| 8, 14 duración y curva            | tokens `--kapi-dur-*` / `--kapi-ease`                            |
| 36, 76 contraste de color         | `visual/a11y.spec.ts` (axe con `color-contrast` en Chromium)     |
| 38, 40, 41, 43 ARIA y teclado     | axe en los tests DOM + `visual/a11y.spec.ts`                     |
| 22, 66, 104 área táctil           | `touch.css` + `controlHeights.test.ts` + `visual/wcag.spec.ts`   |
| 69 scroll horizontal en celular   | `visual/mobile.spec.ts`                                          |
| 15 capas (z-index)                | tokens `--kapi-z-*`                                              |
| 48, 52 peso y división del código | `preserveModules` + techo de bytes de `check:package`            |

### Huecos encontrados

| Pautas (No)  | Componente                                  | Hueco                                                                                          |
| ------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 31, 134      | `KapiButton`                                | No hay estilo genérico de deshabilitado: un botón `disabled` se ve habilitado.                 |
| 32, 100, 109 | `KapiButton` con `loading`, `KapiWizard`    | `loading` pone `disabled` nativo y el foco cae a `body` (login, paso del asistente que falla). |
| 28, 102      | `KapiAppFrame` / `KapiShell`                | El contenido (`tabIndex=-1`) recibe el anillo de foco global: borde de 2px alrededor de todo.  |
| 62           | `KapiInput`                                 | Un campo `readOnly` se ve igual que uno editable.                                              |
| 100, 17      | `KapiContextSlot` (botón de reabrir)        | Oculto sólo con opacidad: queda en el tab; en celular flota encima del contenido.              |
| 120          | `KapiTagInput`, `KapiAutocomplete`          | Enter confirma en plena composición de un IME (sin guarda de `isComposing`).                   |
| 111          | `KapiAlert`, `KapiEmpty`, cuerpo de tarjeta | Una URL larga desborda: la base no declara `overflow-wrap`.                                    |
| 11           | `KapiTable`                                 | El hover de fila no está dentro de `@media (hover: hover)`: queda pegado en táctil.            |
| 116          | `KapiRail` (barra inferior)                 | Las etiquetas largas se cortan con elipsis y sin forma de leerlas enteras.                     |
| 22           | `KapiTabs`                                  | 29px de alto con puntero grueso.                                                               |

Cuando un hueco se cierra, sale de esta tabla en el mismo commit que el arreglo y su test.
