# Sin compatibilidad entre versiones: borrar los deprecados

## Objetivo

Sacar de `@kapiuara/ui` todo lo marcado `@deprecated`, y reescribir la cláusula de `CLAUDE.md` que
manda conservar alias hasta 1.0.

## Por qué

Regla del dueño, repetida hoy: **hay una sola versión viva, la última**. La librería es para su uso;
si la usa otro, no condiciona nada. No hay backport, no hay matriz de soporte, no hay versiones
paralelas. Entonces un alias «por las dudas» no protege a nadie y sí obliga a mantener dos nombres
para lo mismo.

Esto NO revierte la convención del repo: **adelanta su propio final declarado**. Cada marca ya dice
«se quita en 1.0»; ahora se quita ya.

## Medición (sobre 0.25.1, no sobre la del 19/11)

- **215 marcas `@deprecated`** en **41 archivos** de `packages/ui/src`.
- **161 dicen «Interno»**: helpers que se filtraron al barril y nunca fueron API a propósito
  (`barScale`, `linePath`, `themeRootStyle`, `storageKey`…). Borrarlos **encoge** la superficie
  pública: es ganancia neta, no una pérdida.
- **54 son alias de renombre de verdad**: `status="err"` → `invalid`, tono `error` → `danger`,
  `clampMenuPosition`, y los de KapiDropdown (6), KapiTree (6), dialogStore (5), KapiAutocomplete
  (3), toastStore (3).

Concentración: `data/index.ts` 38, `inputs/index.ts` 29, `hooks/index.ts` 24, `display/index.ts` 21,
`navigation/index.ts` 18, `feedback/index.ts` 16, `layout/index.ts` 7.

## Alcance autorizado

`packages/ui/src`, `packages/ui/CHANGELOG.md`, `packages/ui/README.md`, `CLAUDE.md` del repo.
Versión **0.26.0** (breaking en minor es legal en `0.x`, y el caret sobre `0.x` sólo admite parches,
así que no le llega a nadie que escriba `^0.25.0`).

## Tareas

- [x] T1 — Borrar los 161 exports «Interno» de los barriles, con su línea de `src/publicApi.test.ts`
      en el mismo cambio.
- [x] T2 — Borrar los 54 alias de renombre (props, valores y helpers), dejando sólo la forma
      canónica. Incluye limpiar los `eslint-disable` de `no-deprecated` que existían para ellos.
- [x] T3 — Actualizar los conteos por grupo de `publicApi.test.ts` y, si cambia, el inventario del
      README y la tabla de `refInventory.test.tsx`.
- [x] T4 — Reescribir la cláusula «Política de deprecación» de `CLAUDE.md`.
- [x] T5 — CHANGELOG 0.26.0 con sección «Quitado (rompe)» y la guía de migración nombre por nombre.
- [x] T6 — Gate verde, build, `check:package`, suite visual si se movió CSS, y publicar.
- [x] T7 — Subir la wiki a 0.26.0 y verificar que sigue compilando y andando.

## Criterios de aceptación

- `rg '@deprecated' packages/ui/src` devuelve **cero**.
- `CI=true pnpm check` verde desde la raíz.
- `pnpm build` + `check:package` verdes, cero sourcemaps.
- La wiki compila contra 0.26.0 y la pantalla se ve igual.

## Verificación

TDD: no (el repo no lo tiene configurado). Checks funcionales: `pnpm check`, `pnpm build`,
`pnpm --filter @kapiuara/ui check:package`, y la suite visual si cambia CSS.

## Progreso

**Cerrada.** Publicada como `@kapiuara/ui@0.26.0`.

### Evidencia

- `rg '@deprecated' packages/ui/src` → **cero**.
- Superficie pública: **172 nombres menos** en `src/publicApi.test.ts`; el build pasó de **547 a
  383 exports** en runtime (la diferencia son tipos, que no existen al ejecutar).
- `CI=true pnpm check` desde la raíz: **5286 + 50 + 31, EXIT=0**.
- `pnpm build` y `check:package` verdes sobre el tarball, **0 sourcemaps**.
- Suite visual: **454 verdes**. Se movieron 5 baselines y se miraron: `fundamentos/props` y
  `fundamentos/playground` porque leen la doc de props generada y desaparecieron nombres, y
  `overlays/popovers` porque ahí vivía `KapiDropdown`. Se abrió la captura nueva de popovers para
  confirmar que no quedó un hueco: la tarjeta es «Select en modo chip» con sus tres chips.
- La wiki (`wiki-ucu/demo-kapiuara`) no usaba ninguno de los alias borrados: se verificó antes de
  empezar y se confirmó con su typecheck contra la 0.26.0.

### Dos cosas que aparecieron en el camino y se arreglaron

1. **`KapiSelect.label` / pickers:** no tenía marca `@deprecated`, pero era un alias igual (en modo
   chip, un `label` sin `chipLabel` era el rótulo, y en los pickers además DECIDÍA que fueran chip).
   Se fue con el resto. El gate lo cazó: romperlo a medias dejó 6 tests en rojo y ahí se vio que
   `pickerIsChip` era parte de la misma regla vieja.
2. **El generador de `src/logic.ts` no formateaba su salida**, así que cada regeneración dejaba el
   `format:check` en rojo por una razón que no tenía que ver con el contenido. Ahora formatea él.
   Verificado rompiendo el archivo a propósito y regenerando.

### Lo que NO se tocó, y por qué

`RESERVED_TONE_NAMES` (en `hooks/toneFamilyLogic`) sigue reservando `error`, `solid` y `subtle`. No
son alias: son nombres que una familia de tonos propia no puede usar, y reservarlos sigue siendo
correcto aunque los valores ya no existan como alias.
