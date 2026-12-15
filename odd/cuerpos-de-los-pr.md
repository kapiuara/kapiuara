# Cuerpos de los PR — cadena `cierre-libreria`

Seis PRs apilados a `main`, a mergear **en orden**. Cada punta tiene `pnpm check` en verde y pasó
por la revisión nativa con `authority: burned`.

Los seis pasan las 400 líneas de presupuesto. La pasada de corte ya está al grano de unidad de
trabajo —un componente con sus tests, su CHANGELOG, su pin de API pública y sus baselines— y partir
más rompería esa cohesión: un PR con el componente y otro con sus tests no es revisable por
separado. Recomendación: `size:exception` en los seis, con el número declarado en cada uno.

---

## PR 1 — `feat/cierre-01-bindfield` → `main`

**Título:** `feat(ui): bindField, puente entre getInputProps y los controles`

### Chain Context

| Campo | Valor |
|---|---|
| Cadena | cierre-libreria (1 de 6) |
| Base | `main` |
| Depende de | nada |
| Sigue | PR 2 |
| Presupuesto | 442 / 400 → `size:exception` |
| Revisión nativa | `approved`, lentes risk/readability/reliability |
| Gate | `pnpm check` verde (5131 tests en `ui`) |

```text
main
 └── 📍 PR 1 · bindField
      └── PR 2 · KapiSpinner y hooks
```

### Alcance
- Incluye: `bindField` y `KapiFieldSource`, su lógica pura, sus tests de runtime y de tipos, y la
  sección «Formularios» del README.
- Deja afuera: adaptadores por librería de formularios. El puente es genérico a propósito.

---

## PR 2 — `feat/cierre-02-spinner-hooks` → `feat/cierre-01-bindfield`

**Título:** `feat(ui): KapiSpinner y los hooks useDisclosure/useDebouncedValue/useElementSize`

### Chain Context

| Campo | Valor |
|---|---|
| Cadena | cierre-libreria (2 de 6) |
| Base | `feat/cierre-01-bindfield` |
| Depende de | PR 1 |
| Sigue | PR 3 |
| Presupuesto | 757 / 400 → `size:exception` |
| Revisión nativa | `approved` |
| Gate | `pnpm check` verde (5158 tests) |

```text
main
 └── PR 1 · bindField
      └── 📍 PR 2 · KapiSpinner y hooks
           └── PR 3 · KapiTooltip
```

### Alcance
- Incluye: `KapiSpinner` (el disco solo, entre la clase suelta y el overlay de `KapiLoading`) y tres
  hooks públicos con sus tests.
- Deja afuera: reemplazar los `.kapi-spinner` escritos a mano que ya hay en las pantallas.

---

## PR 3 — `feat/cierre-03-tooltip` → `feat/cierre-02-spinner-hooks`

**Título:** `feat(ui): KapiTooltip por id, multiline, disabled, openDelay y opened`

### Chain Context

| Campo | Valor |
|---|---|
| Cadena | cierre-libreria (3 de 6) |
| Base | `feat/cierre-02-spinner-hooks` |
| Presupuesto | 570 / 400 → `size:exception` |
| Revisión nativa | `approved` |
| Gate | `pnpm check` verde (5171 tests) |

```text
      └── PR 2 · KapiSpinner y hooks
           └── 📍 PR 3 · KapiTooltip
                └── PR 4 · atajos, timeline y upload
```

### Alcance
- Incluye: modo `target` (no envuelve al disparador), multilínea, `disabled`, `openDelay`, `opened`
  controlado, CSS co-locado y baselines regeneradas.

---

## PR 4 — `feat/cierre-04-shortcuts-timeline-upload` → `feat/cierre-03-tooltip`

**Título:** `feat(ui): KapiShortcutsHelp, timeline con link/icono/marcador, upload con pegar y progreso`

### Chain Context

| Campo | Valor |
|---|---|
| Cadena | cierre-libreria (4 de 6) |
| Base | `feat/cierre-03-tooltip` |
| Presupuesto | 938 / 400 → `size:exception` |
| Revisión nativa | `approved` |
| Gate | `pnpm check` verde (5212 tests) |

```text
           └── PR 3 · KapiTooltip
                └── 📍 PR 4 · atajos, timeline y upload
                     └── PR 5 · viewport
```

### Alcance
- Incluye: `KapiShortcutsHelp`, ítems de timeline con link/ícono/marcador, y subida de archivos por
  pegado con progreso.
- **Ojo para quien revise:** el CSS de `KapiShortcutsHelp` que entra acá quedó anidado dentro de
  `.kapi-ctxmenu--sub` y por lo tanto no aplicaba. Se arregla en el PR 6, junto con el gate que lo
  caza. Se deja así para no reescribir un commit ya revisado.

---

## PR 5 — `feat/cierre-06-viewport` → `feat/cierre-04-shortcuts-timeline-upload`

**Título:** `feat(ui): KapiScatterChart, KapiCountdown con now, KapiViewport y KapiImageViewer`

### Chain Context

| Campo | Valor |
|---|---|
| Cadena | cierre-libreria (5 de 6) |
| Base | `feat/cierre-04-shortcuts-timeline-upload` |
| Presupuesto | 2415 / 400 → `size:exception` |
| Revisión nativa | `approved` (dos revisiones: una por cada unidad) |
| Gate | `pnpm check` verde (5275 tests) |

```text
                └── PR 4 · atajos, timeline y upload
                     └── 📍 PR 5 · gráficos, cuenta regresiva y viewport
                          └── PR 6 · 0.18.0 y arreglos de la revisión
```

### Alcance
- Incluye **dos** unidades de trabajo, y es el único PR de la cadena que junta dos: `KapiScatterChart`
  con `KapiCountdown now`, y el motor único de zoom (`KapiViewport` + `KapiImageViewer`).
- **Por qué van juntas:** el commit de la primera trae un sello de huella visual calculado sobre el
  árbol final de la rama, no sobre el suyo, así que como punta de PR deja `pnpm check` en rojo por el
  gate de baselines viejas. El sello correcto de esta punta se agrega acá (`test(ui): sellar la huella
  visual sobre el árbol de este commit`, cero fotos movidas). Separarlas obligaría a reescribir un
  commit ya revisado.

---

## PR 6 — `feat/cierre-libreria-front` → `feat/cierre-06-viewport`

**Título:** `chore(ui): preparar 0.18.0, y los arreglos que encontró la revisión`

### Chain Context

| Campo | Valor |
|---|---|
| Cadena | cierre-libreria (6 de 6) |
| Base | `feat/cierre-06-viewport` |
| Presupuesto | 1638 / 400 → `size:exception` |
| Revisión nativa | `approved` ×2 (los arreglos, y la corrección de las regresiones) |
| Gate | `pnpm check` verde (5307 tests) + visual 448 |

```text
                     └── PR 5 · gráficos, cuenta regresiva y viewport
                          └── 📍 PR 6 · 0.18.0 y arreglos de la revisión
```

### Alcance
- La preparación de la `0.18.0` (versión, CHANGELOG, gate de tokens sin scopear con su excepción
  declarada, nueve casos RTL en Chromium real) y **los arreglos de los 38 hallazgos** de las seis
  revisiones de slice.
- Deja afuera: el tag. El release lo corta `git tag ui-v0.18.0` sobre el commit de `main`, después
  de que mergee esta cadena.

### Un conflicto esperado, con su resolución
Al mergear va a chocar `packages/ui/visual/.fingerprint`: el PR 5 lo deja sellado sobre su propio
árbol y esta rama lo trae sellado sobre el árbol final. **Se resuelve tomando el de esta rama**
(`6c898862…`), que es el que certifica la corrida visual verde de 448 sobre el árbol que se publica.

---

## Cómo seguir desde otra máquina

El trabajo está espejado en `https://github.com/nicolas-arquiel/kapiuara-wip` (privado), porque el
PAT que había **no puede escribir en la organización**: `kapiuara` rechaza los fine-grained PAT con
vida mayor a 366 días, y lo enmascara como un 404 del repo. El espejo es un respaldo, no el release.

```bash
git clone https://github.com/nicolas-arquiel/kapiuara-wip.git kapiuara
cd kapiuara && pnpm install && pnpm check
```

Para destrabar el release de verdad hace falta un PAT de grano fino con vencimiento **≤ 366 días**,
acceso a `kapiuara/kapiuara` y permisos *Contents* y *Pull requests* en **read and write**. Con eso:

Ojo con el nombre del remoto: al clonar del espejo, **`origin` ES el espejo**, así que un
`git remote add origin …` falla con «remote origin already exists». El repo real va aparte:

```bash
git remote rename origin respaldo
git remote add origin https://github.com/kapiuara/kapiuara.git
git push origin feat/cierre-01-bindfield
git push origin feat/cierre-02-spinner-hooks
git push origin feat/cierre-03-tooltip
git push origin feat/cierre-04-shortcuts-timeline-upload
git push origin feat/cierre-06-viewport
git push origin feat/cierre-libreria-front
```

Los PR se abren en ese mismo orden, cada uno contra el anterior (el detalle, arriba). Cuando la
cadena esté mergeada en `main`: `git tag ui-v0.18.0 && git push origin ui-v0.18.0`. El tag es lo
único que dispara el release; el workflow hace el resto.

La rama `feat/0-19-marca-y-keyfield` es para **después** de la 0.18.0: cambia el color de marca y
mueve 215 baselines, así que no viaja con un release de correcciones.
