# kapiuara

Monorepo pnpm con los paquetes compartidos del ecosistema.

> La marca es `kapiuara`. Su significado, las fuentes y la evidencia de disponibilidad están en `BRANDING.md`. Los paquetes están publicados en npm, públicos; la última versión de cada uno la dice el registro.

## Documentación

El índice de toda la documentación —guías, lo que viene y lo hecho (un documento por feature en
`odd/tasks/`)— está en [`docs/README.md`](./docs/README.md).

## Paquetes

- `packages/ui` (`@kapiuara/ui`): design system (React 19). Genera un `.js` + `.d.ts` por módulo en `dist/` (entrada `dist/index.js`) y un único `dist/kapi.css`.
- `packages/access` (`@kapiuara/access`): motor de permisos headless (core, nav, contexto React y `<Can>`).
- `packages/forms` (`@kapiuara/forms`): motor de cuestionarios (modelo serializable, evaluador puro en `./logic`, casos de contrato) y su recorrido en React sobre `@kapiuara/ui`.
- `packages/tokens` (`@kapiuara/tokens`): fuente única de verdad de los design tokens. `tokens.css` se escribe a mano (tokens `--kapi-*` + overrides oscuros, scopeados a `.kapi`) y `src/tokens.ts` se genera desde él. `@kapiuara/ui` lo importa; el build lo inlinea en `dist/kapi.css`.

## Comandos (desde la raíz del repo)

```
pnpm install
pnpm typecheck      # pnpm -r typecheck
pnpm test
pnpm build
pnpm build:demo
pnpm check          # gates completos: typecheck + lint + format + test en todos los paquetes
pnpm --filter @kapiuara/ui dev      # demo de ui
pnpm --filter @kapiuara/access dev  # demo de access
pnpm rename-brand <nuevo> --dry-run  # renombre de la marca `kapiuara` (ver CLAUDE.md)
pnpm rename-prefix <nuevo> --dry-run # renombre del prefijo de código `kapi` (ver CLAUDE.md)
pnpm --filter @kapiuara/tokens gen   # regenera src/tokens.ts desde tokens.css
```

## Nota

Las carpetas originales `ds-suave/` y `bunny-access/` son el respaldo previo a la migración;
se pueden borrar una vez verificado que todo está en verde aquí.
