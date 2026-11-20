# Que `@kapiuara/ui` pueda reemplazar cualquier front de UCU

Rama `feat/libreria-reemplaza-los-fronts`, sobre `main` en `2c8eef6` (release `ui-v0.15.3`).
Runner: vitest (`pnpm check`) + regresión visual en Docker (`visual/run.sh`).
TDD: resuelto **on** para esta feature — el repo exige RED observado antes de implementar
(convención del repo, no de una config: cada gate y cada arreglo se verifica rompiéndolo).

## Specs

- **S1 Reemplazo completo, no coexistencia permanente.** "la idea es que a futuro todo front
  completo sea reemplazado por esta librería". El objetivo es que cada front pueda quedarse sin
  Mantine / reactstrap / Radix, no que convivan para siempre.
- **S2 Buena.** La librería tiene que aguantar lo que las apps hacen hoy, no una versión simplificada
  de lo que hacen.
- **S3 Rápida.** No regresionar el build por módulo ni el techo de bytes de la base CSS.
- **S4 Flexible, y que NO quede todo igual.** "debe ser buena, rapida y flexible para poder hacer
  cosas diferentes y no quede tampoco todo igual". Once apps sobre una librería, cada una con su
  identidad: color, densidad y retoques por parte, sin forkear.
- **S5 Sin revocar credenciales ahora.** "nada de revocar nada". Queda anotado como pendiente en
  `adopcion-pendientes.md` §7 y no se toca en esta feature.

## La evidencia que define el alcance (auditoría del 2026-11-20)

Seis análisis en paralelo sobre los 11 fronts de `/home/sistemas/Escritorio/prog/ucu/`.
Medido con `rg -o '<Name\b'` (el patrón `<Name[ />]` pierde el JSX multilínea).

**Tres stacks, no uno:**

| Stack | Fronts |
|---|---|
| Mantine 9 | portal, tramites, contable, digesto, convenios_front, notificaciones, sistema_ticket (7) |
| Bootstrap 5 vía reactstrap 9.1.8 (plantilla Vuexy) | ucugestionfront, autogestionfront, arrendatariosfront (3) |
| Radix Themes + `@ucu/ui` | caja_front (1), en **React 18** |

**El bloqueo no es la lista de componentes.** La cobertura es buena. El bloqueo es un choque de
modelo de autoría: Mantine y Radix son sistemas de *style props*, y `@kapiuara/ui` es un sistema de
*component props*.

| Qué usan las apps | Usos | Qué hay en la librería |
|---|---|---|
| Style props (`mt`, `fz`, `c`, `p`, `w`, `bg`) | ~2.600 | nada |
| `Text` / `Title` / `Anchor` / `Box` / `Center` | ~2.500 | sólo 7 clases (`.kapi-muted`, `.kapi-code`, `.kapi-kbd`, `.kapi-strong`, `.kapi-link`, `.kapi-title`, `.kapi-sr-only`) |
| `Table.Tr` / `Table.Td` crudos | ~2.700 tags | `KapiTable` es columns/rows: cada tabla se reescribe |
| `<Col xs md lg>` | 1.687 | `KapiGrid` sólo tiene `cols`, `min`, `responsive` |
| `component={Link}` | ~130 | `render` en 2 de ~126 componentes |
| Tokens de espaciado (`gap="md"`) | ≥784 | `KapiGap` los descarta **en silencio** (gotcha ya documentado) |

**Bloqueos que no son de diseño:**

- `peerDependencies.react` es `^19.0.0` (`packages/ui/package.json:57`) y caja_front está en React
  18.3.1. 90 archivos de `src` usan `ref` como prop (patrón React 19). **caja_front no entra hasta
  que suba a React 19**; no es trabajo de esta librería.
- `peerDependencies.lucide-react` es `^1.57.0` contra 1.24.0 / 1.28.0 / 0.300.0 en las apps.
  Es un bump en la app, no un cambio acá.

**Hallazgo aprovechable:** `ucugestionfront/src/layouts/v2/` ya tiene 21 componentes que espejan los
nombres de Kapi (`V2Modal`, `V2Table`, `V2Select`, `V2Wizard`, `RailNav`, `ContextPanel`…). Es un
prototipo local del mismo design system y la mejor costura de entrada en la app más grande.

## Decisión de diseño D1 — sin style props de CSS

**No se agregan style props** (`fz`, `c`, `mt`, `mb`, `p`, `w`, `h`, `bg`) a ningún componente.

Por qué: duplicaría CSS en el API de ~126 componentes, choca con el gate de convenciones de
`scripts/apiConventions.test.mjs`, y es el mismo lock-in que hoy impide mover estas apps — están
escritas en el dialecto de Mantine, no en React. Reproducirlo con otro prefijo cambia de jaula.

En su lugar, **props semánticas** con la convención que la librería ya usa (`tone`, `variant`,
`size`): `<KapiText size="sm" tone="muted" weight="strong">`.

**Costo asumido y explícito:** los ~2.600 usos de style props no se migran con un script; se
traducen call site por call site. Se paga una vez.

## Decisión de diseño D2 — el espaciado por token se resuelve, no se ignora

`gap="md"` se descarta en silencio hoy. Dos caminos y se elige el segundo:

- (a) aceptar los nombres de Mantine (`"xs"`…`"xl"`) en `KapiGap`. Rechazado: mete un vocabulario
  ajeno en el API público.
- (b) **elegido:** `gapSource.test.ts` ya caza el número pelado (`gap="4"`); se extiende para cazar
  también el token con nombre (`gap="md"`) y nombrar el reemplazo (`gap={8}` o
  `gap="var(--kapi-space-4)"`). El error se vuelve imposible de cometer en silencio, que es la
  regla de la casa.

## Tareas

Orden elegido: primero lo que desbloquea más call sites (S1), y en el medio lo barato que además
sirve a S4. Cada tarea cierra con su commit en la rama y el gate verde.

- [ ] **T1 (S1 S2) Primitivos de texto y caja.** `KapiText`, `KapiTitle`, `KapiAnchor`, `KapiBox`,
      `KapiCenter`. Props semánticas (D1). Reusan las 7 clases que ya existen en vez de duplicar
      CSS. `KapiAnchor` nace con el `render` de T4 para que un `<Link>` entre desde el día uno.
      Desbloquea ~2.500 usos. Ruta: **delegada** (escritor, 2+ archivos no triviales).
- [ ] **T2 (S4) `brandTheme` por esquema + el consejo falso del README.** Hoy `brandTheme` es un
      solo valor para claro y oscuro, y `bg`/`card`/`ink` se aplican en los dos. Y
      **`README.md:2094` miente**: dice que para afinar el oscuro se redefina `--kapi-primary` en
      `.kapi[data-theme="dark"]`, pero `deriveTheme` lo emite por el loop de `COLOR_KEYS`
      (`themeDeriveLogic.ts:236-240`) y `themeRootStyle` lo escribe **inline** en el `.kapi`
      (`useKapiTheme.ts:191-194`): un inline gana a cualquier selector. Verificado leyendo el
      código. Se agrega `brandTheme={{ light: {...}, dark: {...} }}` y se corrige el README.
      Chico, y arregla un bug activo. Ruta: **delegada**.
- [ ] **T3 (S1) Grilla de 12 columnas.** `span` / `offset` / `order` por breakpoint en `KapiGrid`,
      o un `KapiCol` hermano. Breakpoints configurables (hoy 768/480 están fijos en
      `layout-primitives.css:51-61`). Desbloquea 1.687 `Col`. **Ojo:** las props de layout se
      emiten inline cuando se pasan, así que la implementación tiene que ir por custom properties,
      como ya hace `responsive` (`layoutPrimitives.ts:115-125`), no por `style.gridTemplateColumns`.
      Ruta: **delegada**.
- [ ] **T4 (S1) `render` / `as` en los componentes que navegan.** `KapiBreadcrumb` (hoy sólo
      `onClick`), `KapiRail`, `KapiPanelItem`, `KapiPanelGroup`, `KapiTabs`. **`KapiRail href` hoy
      hace carga completa de página** (`KapiRail.tsx:245-247`), no navegación SPA: eso es el defecto
      real, no una falta. Desbloquea ~130 usos y arregla el rail. Ruta: **delegada**.
- [ ] **T5 (S1 S2) Tabla semántica cruda + footer y `colSpan`.** Un primitivo de tabla compuesto
      (`<KapiSheet>` / `KapiSheet.Row`…) al lado de `KapiTable`, más `footer` y `colSpan` en
      `KapiTable` — sin eso **contable no puede dibujar sus reportes patrimoniales**
      (`contable/frontend/src/pages/EstadoSituacionPatrimonialPage.tsx:188-192`). ~2.700 tags.
      Ruta: **delegada**.
- [ ] **T6 (D2) El gate de espaciado caza los tokens con nombre.** Extender
      `src/components/layout/gapSource.test.ts`. Ruta: **inline** (un archivo, mecánico).
- [ ] **T7 (S4) API de densidad.** Knobs para `--kapi-ctl-h*` y `--kapi-space-N`, como los 4 de
      radios que ya existen. **Precondición medida:** quedan ~109 literales px de
      `height`/`min-height` en el CSS, así que el knob no reescala nada hasta tokenizarlos. Esa
      limpieza es parte de la tarea o la tarea no sirve. Ruta: **delegada**.
- [ ] **T8 (S4) Override por partes.** No existe `classNames={{part}}` ni `slotProps` ni
      `data-slot` en ningún lugar de `src`: hoy la única vía es seleccionar clases `.kapi-*`
      internas, que no son contrato público. Convención `classNames` documentada para los compuestos
      grandes (table, modal, select, tabs). Es la pieza central de "que no quede todo igual".
      Ruta: **delegada**.
- [ ] **T9 (S4) Familias de tono propias.** `KapiTone` tiene 6 valores; las apps usan paletas
      propias (`ucuBlue` 142 usos en contable, `ember` en notificaciones,
      `neutro`/`atencion`/`exito`/`vinculo`/`control`/`devuelto` en tramites). Hace falta declarar
      familias nuevas sin tocar la librería. Ruta: **delegada**.
- [ ] **T10 (S1) Los componentes chicos que faltan.** Loader inline (hoy `.kapi-spinner` es sólo
      clase y `KapiLoading` es overlay), `PasswordInput` (toggle de visibilidad),
      `Collapse`, `CopyButton`, `Indicator`, `PinInput`, `ColorInput`, `FileInput`/`FileButton`
      inline, gráfico de torta/dona/radial, y los hooks `useDisclosure` / `useDebouncedValue` /
      `useElementSize`. ~150 usos repartidos. Se puede cortar en varios commits.
      Ruta: **delegada**.
- [ ] **T11 (S1) Puente de formularios.** `@mantine/form` se usa con 147 `getInputProps` sólo en
      sistema_ticket. El `onChange` de Kapi difiere por control (valor en `KapiSelect`/
      `KapiDatePicker`, evento en `KapiInput`/`KapiTextarea`/`KapiSwitch`), así que el spread **no
      migra**. Hace falta decidir: un helper de puente documentado, o `react-hook-form` como la
      ruta oficial (ya está en el README). **Bloqueado por una decisión del usuario.**
- [ ] **T12 (S1) Tooltip por id.** `UncontrolledTooltip target={id}` tiene ~50 usos en los fronts
      Bootstrap; `KapiTooltip` envuelve sus `children` y su `label` es `string` (sin `multiline`,
      `disabled`, `openDelay` ni `opened` controlado). Ruta: **delegada**.
- [ ] **T13 (S1 S3) Piloto medido.** Migrar **un** front chico de punta a punta y publicar el costo
      real: `portal` (el más chico de los Mantine, sin paleta propia ni `postcss-preset-mantine`) o
      `arrendatariosfront` (27 archivos `.jsx`). Sin esto, todo lo de arriba es teoría.

## Entrega

Presupuesto: esto excede holgadamente las ~400 líneas de un PR. Estrategia elegida:
**`feature-branch-chain`** — un PR por tarea contra esta rama, y esta rama contra `main` al final.
T1, T3, T4 y T5 son breaking-adjacent (suman superficie pública), así que **cada uno va con su
línea en `src/publicApi.test.ts` y su entrada en el CHANGELOG, en el mismo commit**, como exige
`CLAUDE.md`.

## Lo que queda bloqueado por una decisión tuya

1. **T11 — formularios.** ¿Helper de puente propio, o `react-hook-form` como ruta oficial y las
   147 llamadas se reescriben?
2. **El piloto de T13.** ¿`portal` (Mantine, el más limpio) o `arrendatariosfront` (Bootstrap, el
   más chico)? Son stacks distintos y miden costos distintos.
3. **caja_front.** Está fuera de alcance hasta que suba a React 19. Confirmar que se acepta.

## Log

- L1 (2026-11-20) Auditoría de los 11 fronts con seis análisis en paralelo. Veredicto: ningún front
  es reemplazable hoy, y el motivo no es la cobertura de componentes sino el choque de modelo de
  autoría. Los números están en la tabla de arriba.
- L2 (2026-11-20) Corrección de una afirmación previa mía sobre los estilos inline de las
  primitivas: es **más angosto** de lo que había dicho. Sin props pasadas no hay estilo inline y el
  default de clase (`.kapi-gridx`, especificidad 0,2,0) sí se puede pisar por CSS. Y `KapiGrid` con
  `responsive` + `cols` NO escribe `gridTemplateColumns`: escribe `--kapi-grid-cols` y
  `--kapi-grid-cols-md` como custom properties y deja que las clases las usen
  (`layoutPrimitives.ts:115-125`). El problema aparece sólo al pasar `gap`/`align`/`justify`/`cols`
  explícitos. Esa misma técnica es la que T3 tiene que usar.
- L3 (2026-11-20) Verificado a mano, no delegado: `deriveTheme` emite `--kapi-primary` en el loop de
  `COLOR_KEYS` (`themeDeriveLogic.ts:236-240`, con `COLOR_KEYS` derivado de `BASE_COLORS.light` en
  `:168`) y `themeRootStyle` lo devuelve dentro del objeto de estilo inline
  (`useKapiTheme.ts:191-194`). Por eso el consejo del README sobre el tema oscuro no puede funcionar
  con `brandTheme`. Es T2.
- L4 (2026-11-20) Decisión D1 (sin style props) y D2 (el gate caza los tokens con nombre) tomadas
  por el asistente ante "de la forma que mejor te parezca", con el costo escrito arriba. Si el
  usuario prefiere style props, T1 se rehace y el costo de migración baja mucho a cambio del
  lock-in.
