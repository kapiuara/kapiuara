# @capy/ui — colores semánticos + Badge + Avatar + tabla "card"

**Objetivo:** completar el sistema de color semántico (set pragmático), agregar `V2Badge` y `V2Avatar`, y una densidad "card" en `V2Table`, para poder reproducir la lista de Personas del sistema real (avatar + nombre/DNI + badges + estado + "Ver" + paginación).

**Scope:** `capy/packages/ui/`. Sin deps nuevas. Mantener el nivel del resto: lógica pura separada + tests, CSS con tokens, dark mode, `pnpm check` + `build:demo` verdes.

## Tasks

- [ ] T1 — Tokens semánticos pragmáticos: por rol `{solid, fg, subtle-bg, border}` en claro Y oscuro. Reutilizar lo existente, no romper.
- [ ] T2 — `V2Badge` (variants semánticas + tono subtle/solid) con `badgeClasses` puro + tests.
- [ ] T3 — `V2Avatar` (iniciales desde nombre, color determinístico opcional, imagen) con lógica pura de iniciales + tests.
- [ ] T4 — `V2Table` densidad "card" (prop visual, sin tocar la lógica).
- [ ] T5 — Demo: vista "Personas (estilo card)" que compone todo + paginación.
- [ ] T6 — Verde: `pnpm check` + `pnpm build:demo`.

## Verificación

`pnpm check` (typecheck+lint+format+test) y `pnpm build:demo`.
