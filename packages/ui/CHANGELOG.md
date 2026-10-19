# Changelog — @capy/ui

## Unreleased — Breaking (pre-1.0)

Normalización de la API pública antes del primer consumidor. Se renombra directamente, sin alias
deprecados: TypeScript marca cada uso a migrar.

### Exports

- Se eliminan todos los `export default` (componentes y hooks). Importar siempre por nombre:
  `import CapyButton from …` → `import { CapyButton } from "@capy/ui"`. Lo impone ESLint
  (`no-restricted-syntax`).

### Booleanos con estilo nativo

- `CapySelect`: `isMulti` → `multiple`, `isSearchable` → `searchable`, `isClearable` → `clearable`,
  `isDisabled` → `disabled`, `isLoading` → `loading`.
- `CapyTable`: `isLoading` → `loading`.

### Identificadores en inglés

- `CapyDatePicker`: `tipo` → `mode`, con valores `"fecha"` → `"date"`, `"hora"` → `"time"` y
  `"datetime"` igual. El tipo `CapyDatePickerTipo` pasa a `CapyDatePickerMode`.
- `CapyConfirm`: `variante` → `variant`. También `UnsavedGuardDialogProps.variante` → `variant`
  (las props que `useUnsavedGuard` le pasa a `CapyConfirm`).
- `CapyLoading`: `mensaje` → `message`.

### `CapySelect` tipado por modo

- `CapySelectProps` es ahora una unión según `multiple`: en modo simple `value`/`defaultValue` son
  `string | null` y `onChange(value: string | null)`; con `multiple` son `string[]` y
  `onChange(value: string[])`. Un `onChange` que esperaba `string | string[] | null` debe tiparse
  según el modo (y ya no hacen falta casts). Genérico opcional `V extends string` para estrechar el
  valor a una unión literal: `CapySelectProps<T, V>`. Nuevos tipos `CapySelectSingleProps`,
  `CapySelectMultiProps` y `CapySelectBaseProps`.

### `ref` como prop (React 19)

- `CapyButton`, `CapyIconButton`, `CapyInput`, `CapyTextarea`, `CapySwitch`, `CapySlider`,
  `CapyCheckCard`, `CapyCheckbox` y `CapyRadio` dejan `forwardRef`: `ref` es una prop más, declarada
  en cada `XxxProps`. El uso en JSX no cambia; sí el tipo del componente (ya no es un
  `ForwardRefExoticComponent`).
