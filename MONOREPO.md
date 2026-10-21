# capy

Monorepo pnpm con los paquetes compartidos del ecosistema.

> `capy` es un nombre provisorio: no se puede usar como marca definitiva (choca con Capy.ai y el scope `@capy` ya está tomado en npm). Ver CLAUDE.md.

## Paquetes

- `packages/ui` (`@capy/ui`): design system Suave (React 19). Genera un `.js` + `.d.ts` por módulo en `dist/` (entrada `dist/index.js`) y un único `dist/suave.css`.
- `packages/access` (`@capy/access`): motor de permisos headless (core, nav, contexto React y `<Can>`).
- `packages/tokens` (`@capy/tokens`): semilla de design tokens (TS + CSS). Por ahora `@capy/ui` mantiene su propia copia en `suave.css`.

## Comandos (desde `capy/`)

```
pnpm install
pnpm typecheck      # pnpm -r typecheck
pnpm test
pnpm build
pnpm build:demo
pnpm check          # gates completos (ui/access: typecheck + lint + format + test; tokens: sin test)
pnpm --filter @capy/ui dev      # demo de ui
pnpm --filter @capy/access dev  # demo de access
pnpm rename-brand <nuevo> --dry-run  # renombre de la marca (ver CLAUDE.md)
```

## Nota

Las carpetas originales `ds-suave/` y `bunny-access/` son el respaldo previo a la migración;
se pueden borrar una vez verificado que todo está en verde aquí.
