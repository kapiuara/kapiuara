# Pendientes — kapiuara y Portal UCU (corte 2026-12-02)

Handoff para quien siga. El plan completo, con specs y bitácora, está en
`odd/tasks/chrome-familia.md` (S1–S21, L1–L18). Las reglas del repo están en `CLAUDE.md`.

## Estado al corte

- **Publicado en npm:** `@kapiuara/ui` 0.37.0 → 0.43.0 (la 0.41–0.43 salieron la noche del 2026-12-02:
  marco institucional, escala de tamaños xs–xl, `institution` con preset propio y fuentes servidas por la
  librería). Todas por el workflow de release desde un tag.
- **Portal nativo** (UCU GitLab, rama `feature/20957-kapiuara-nativo`, worktree `ucu/portal-nativo`) está en
  `@kapiuara/ui` 0.40.0, subido (`0838e2b`). `frontend/src/theme/ucu.css`: 1345 → 542 líneas. Pasan 415 tests,
  eslint y build. El build de producción está verificado.
- **Rama abierta en kapiuara:** `fix/lista-inline` (este archivo va en ella).

## 1. Terminar la 0.43.1: `KapiDescriptionList inline` (rama `fix/lista-inline`, rebasada sobre la 0.43 el 2026-12-03)

El código está commiteado (`296a9a3`) y pasan sus tests. El cambio responde a un pedido del dueño: «el inline
no ocupa todo el espacio, queda con espacio a la derecha en blanco» y «que sea lógico y estándar».

- **Qué hace ahora:** la lista lee el ancho de su contenedor (container query).
  - Angosta (un panel): etiqueta al inicio y valor al final.
  - Desde 32rem: una columna de etiquetas (`--kapi-dl-label-w`, default `minmax(8rem, 30%)`) y el valor al lado.
  - Reemplaza el tope de 32rem de la 0.40.0, que sigue en la 0.43.0.
- **Falta:**
  1. `cd packages/ui && sh visual/run.sh --update` **con la máquina descargada**. Dos corridas fallaron por
     timeout en rutas sin relación con el cambio (carga 21, por un `jest` ajeno). La regla es una corrida a la
     vez, ver Gotchas en `CLAUDE.md`. Van a moverse `light-display-descripcion-tag*.png` y quizá
     `pantallas/politica` (usa `inline`). Mirá las capturas antes de aceptarlas.
  2. Commitear las baselines y `visual/.fingerprint`, y correr `pnpm check` (el sello lo exige).
  3. Agregar `## 0.43.1` al CHANGELOG (Corregido: lo de arriba; Quitado: `--kapi-dl-inline-max`), subir
     `packages/ui/package.json` a 0.43.1 en su propio commit, y después PR → CI verde → merge →
     `git tag ui-v0.43.1 <commit del bump> && git push origin ui-v0.43.1`.
  4. Verificar en `https://registry.npmjs.org/@kapiuara/ui/0.43.1`. Un 404 es propagación: esperar, nunca
     republicar.

## 2. Próxima tanda: lo que el Portal todavía escribe a mano

Sale de la adopción de la 0.40 (L17). Antes de arrancar, revisar qué cubrieron ya la 0.41–0.43 (el marco
institucional agregó «columna con nombre y barra inferior», que puede cerrar el ítem de `KapiAppFrame`). La regla S15 dice que, si una app tiene que pisar `.kapi .kapi-x`, es
un hueco de la librería.

**Variables u opciones que faltan:**

- **`KapiAppFrame`:** que el contenido sea una columna flex con el pie abajo, más `scrollbar-gutter`, con
  `--kapi-frame-content-*` o una opción. Hoy el Portal toca `.kapi-frame__content`.
- **`KapiCard`:** `tone` o borde del tono, y `--kapi-card-padding` / `--kapi-card-border`.
- **`KapiPinInput`:** `align="center"` o `--kapi-pin-justify`.
- **Piso táctil en celular angosto:** hoy `touch.css` solo mira `pointer: coarse`. Lo necesitan
  `--kapi-ctl-h-sm` y el botón de revelar contraseña (área táctil invisible).
- **Título de `KapiCard` / `KapiAlert`:** nivel de encabezado. **`KapiAuthLayout`:** título y subtítulo de su
  tarjeta.

**Componentes que el Portal se armó solo:**

- fila de lista;
- tabla apilada «fila como tarjeta» en el celular;
- tarjeta de opción seleccionable (selector de cuenta);
- `KapiStat` como link;
- celda de persona (avatar + nombre + mail);
- checklist de requisitos de contraseña;
- variante pill de `KapiNav`.

Para cada pieza: tests con RED primero, JSDoc por prop, la línea en `publicApi.test.ts`, inventario del
README, CHANGELOG y variables `--kapi-<comp>-*` con default en token.

**Gate de orden:** `src/styles/cssOrder.test.ts` no compara dos modificadores del mismo bloque, y así queda
afuera `KapiModal --grow` contra `--origin` de la base (animation), que pueden ir juntos.

## 3. Portal UCU: decisiones del dueño que siguen abiertas

- **Navegación:** unir Inicio y Aplicaciones y llevar Perfil al menú del avatar, en vez de un riel para tres
  cosas.
- **Lanzador:** ahora muestra nombre + ícono. La especificación #19928 pedía solo íconos. Si se acepta, hay que
  actualizar `docs/selector-de-aplicaciones.md` del Portal.
- **Axe:** quedan `link-in-text-block` en `/perfil` (link de Gravatar) y `empty-table-header` en
  `/admin/aplicaciones`. Son previos a este trabajo.
- **Ramas:** `feature/20957-portal-go`, con el Draft MR !86, tiene su propio `docs/pendientes-portal-go.md`. La
  variante nativa y la de rediseño son ramas aparte. Mergear cualquiera requiere autorización explícita.

## 4. Pendientes que dejó la tanda de la 0.41–0.43 (revisado el 2026-12-03)

- **`DEMO-portal` (T4 de `odd/tasks/institucion-abierta.md`):** quedó «hecha, bloqueada para instalar»
  porque declara `^0.43.0` y la 0.43 no estaba publicada. **Ya lo está**: falta un `pnpm install` limpio
  (sin el enlace `file:`) y verificar typecheck y build. No es un repo git y no está en esta máquina.
- **Portal con Mantine** (`odd/tasks/migracion-portal-mantine.md`): `portal-go` y `portal-rediseno`
  siguen en `^0.31.0`. Subirlos a la última mueve píxeles, así que es una tarea propia con la línea
  base resellada, y después queda bajar las 87 reglas que pisan la librería y las 75 de `.ucu-mantine`.
- **Portal nativo:** la tanda de anoche lo llevó a `^0.41.0` (4 commits `ref #20957`, subidos). Le
  faltan la 0.42 y la 0.43.

## Cómo seguir

- **Commits de kapiuara:** Conventional Commits en español, sin Co-Authored-By. Release: bump en su propio commit,
  merge y después el tag.
- **Commits del Portal:** el mensaje es exactamente `ref #20957`, con
  `git -c user.email=narquiel@ucu.edu.ar -c core.hooksPath=.husky`, `git add` explícito y sin push a ramas
  ajenas.
- **Recursos:** una sola corrida pesada a la vez (`pnpm check` o visual). La máquina es compartida y ya hubo
  falsos rojos por carga.
