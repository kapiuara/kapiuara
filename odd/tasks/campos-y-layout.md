# campos-y-layout

Objective: close the group-field and layout gaps that the consumer sessions reported, as @kapiuara/ui 2.51.0.
Branch `feat/campos-y-layout`, delivery `single-pr`, runner `pnpm exec vitest run <files>` from `packages/ui` (never the full suite).

## Specs

- S1 `KapiField` / `KapiFieldset`: help position (below, the default, or above the control: «`help` no puede ir entre el título y las opciones»); `KapiFieldset` accepts `required`, `help` and `error` like `KapiField`; the required asterisk uses the danger color; the error can stop being an alert («el error siempre lleva role="alert", sin forma de apagarlo; con resumen y 3 errores hay 4 alertas»).
- S2 `KapiChoiceList`: «el campo «Otro» no admite etiqueta visible ni maxLength; `max` siempre agrega «Elige hasta N» y bloquea, sin poder dejar la validación a la app»; help between the title and the options (through S1).
- S3 `KapiScale`: «sin etiqueta en los puntos no pasa a lista»: an option to stack the points as a list in narrow width also without per-point labels.
- S4 `KapiNumberInput` (new): a number typed freely. «coma o punto decimal, miles al salir, sin flechas ni rueda»; on focus the text is selected in a layout effect, because «al entrar con Tab el texto cambia de formato, se pierde la selección y lo tipeado se AGREGA (1000 → 10001234,56)». Prefix/suffix for a currency or a unit; `decimals`; value `number | null`.
- S5 `KapiSegmented` with no option selected (value `null`).
- S6 `KapiEmpty`: `titleAs` and a primary action.
- S7 `KapiTable`: caption or `aria-label` on the `<table>`; `minHeight` / `minRows` for a table with `fill` («la tabla con `fill` queda aplastada en celular… falta un alto mínimo»).
- S8 `fill` chain: «la cadena `fill` se corta dentro de KapiCard y KapiTabPanel».
- S9 Cards in one row: «KapiGrid `columns` + KapiCol: la columna se estira, pero la KapiCard o KapiStat de adentro no la llena»; «KapiCard: la cabecera con `actions` queda más alta que la que no tiene… unos 6 px».
- S10 `KapiAppBar` at 400 px: «que la zona de búsqueda no baje del ancho de su botón».
- S11 `KapiGrid min`: «Convendría un tamaño menor con nombre» (five figures in a 960 px row; `sm` is 220).
- S12 `KapiFilterBar layout="row"`: «`row` desalinea etiquetas, parte el rango de fechas y esconde 1 solo filtro en «Más filtros»»; rule from the user: «nunca esconder 1 o 2 cosas».
- S13 `KapiPageHeader`: «el `variant` por defecto deja un relleno de banda que en un marco inset parece un hueco».

## Tasks

- [x] G1 S1–S3 field group pieces — delegated (parallel)
- [x] G2 S4 KapiNumberInput — delegated (parallel)
- [x] G3 S5–S6 segmented and empty — delegated (parallel)
- [x] G4 S7–S11, S13 layout — delegated (parallel)
- [x] G5 S12 filter bar — delegated (parallel)
- [x] G6 integration, demo, baselines, release 2.51.0 — inline

## Log

- L1 (2026-12-22, user): «hace todo vos dale con todo», after the list: group fields and forms, layout batch, `@kapiuara/forms` 0.1. Specs quote the reports of session ucu-9f (encuesta-controles.md L5, L6, L10; encuesta-controles-2.md L3; its message of 2026-12-22 on card heights).
- L2: route: five parallel writers with disjoint edit surfaces (Writer trigger a). Left for the next batch: unsaved-changes guard on modal close, repeatable rows with totals, remote select with a saved value, `usePersistentState` expiry, `KapiWizard`, horizontal bar chart labels, heatmap labels, then `@kapiuara/forms` 0.1.
- L3 (2026-12-22, closure): G1–G5 by five parallel writers, G6 inline. Reviewed every moved baseline (58): asterisk color, card header floor, filter bar. Two adjustments after looking: the card header floor applies only from 769 px (on a phone cards stack and the touch target added 24 px to each card without actions); the filter bar tries the tight row (search at 8rem) before wrapping, because with docked tools the actions fell to a second line. Decisions by the writers: `KapiTable minHeight` instead of `minRows`; `KapiCol` stretches its only child only when it is a card or a stat; `KapiEmpty` got `titleAs` and no new action prop (`action` already takes a button). Not done: `errorAnnounce` does not reach controls that wrap themselves through `ownField.tsx` (KapiInput `error=`); `captionVisible`; `KapiCard fill` directly under `kapi-frame__content`. Checks: focused vitest 2635 passed, tsc clean, eslint/prettier clean, visual 542 passed, check:package green on 2.51.0.
