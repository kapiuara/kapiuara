# @capy/ui — colores semánticos + Badge + Avatar + tabla "card"

**Objetivo:** completar el sistema de color semántico (set pragmático), agregar `CapyBadge` y `CapyAvatar`, y una densidad "card" en `CapyTable`, para poder reproducir la lista de Personas del sistema real (avatar + nombre/DNI + badges + estado + "Ver" + paginación).

**Scope:** `capy/packages/ui/`. Sin deps nuevas. Mantener el nivel del resto: lógica pura separada + tests, CSS con tokens, dark mode, `pnpm check` + `build:demo` verdes.

## Tasks

- [x] T1 — Tokens semánticos pragmáticos por rol `{solid, fg, subtle-bg, border}` en claro y oscuro. Evidencia: `--capy-{primary,success,warning,danger,info}-{fg,border}` en `src/styles/suave.css`. La capa "subtle" quedó resuelta con `color-mix` y la ruta `--capy-badge--solid`, sin un token `-subtle` aparte (cumple la intención pragmática).
- [x] T2 — `CapyBadge` (variants semánticas + tono subtle/solid) con `badgeClasses` puro + tests. Evidencia: `badgeClasses()` y `CapyBadgeTone = "subtle" | "solid"` en `src/components/display/CapyBadge.tsx`.
- [x] T3 — `CapyAvatar` (iniciales desde nombre, color determinístico opcional, imagen) con lógica pura de iniciales + tests. Evidencia: `src/components/display/avatarLogic.ts` + `avatarLogic.test.ts`.
- [x] T4 — `CapyTable` densidad "card" (prop visual, sin tocar la lógica). Evidencia: `density?: "default" | "card"` en `src/components/data/CapyTable.tsx` (:310) y prop `card?: boolean` del shell (:296).
- [x] T5 — Demo: vista "Personas (estilo card)" que compone todo + paginación. Evidencia: `demo/views/PersonasCardDemo.tsx`.
- [x] T6 — Verde: `pnpm check` + `pnpm build:demo`. Evidencia: el gate está en verde en `main`.

## Verificación

`pnpm check` (typecheck+lint+format+test) y `pnpm build:demo`.

Verificado completo el 2026-10-23. La nomenclatura original (`V2Badge`, `V2Avatar`, `V2Table`, `.v2-suave`) es anterior al renombre a `Capy`; este documento ya usa los nombres actuales.
