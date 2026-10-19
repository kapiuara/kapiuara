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
