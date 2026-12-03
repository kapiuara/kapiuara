# Pendientes — kapiuara (corte 2026-12-03)

Handoff para quien siga. Las reglas del repo están en `CLAUDE.md`; cada feature tiene su plan en
`odd/tasks/`. Este archivo dice qué falta, no repite lo hecho.

## Estado

- **Publicado en npm:** `@kapiuara/ui` hasta la **0.43.0**, `@kapiuara/tokens` hasta la 0.7.0. Todo por
  el workflow de release desde un tag.
- **En curso:** la **0.44.0**, rama `refactor/libreria-sin-ucu` (encima de `fix/lista-inline`, PR #208
  en borrador). Trae dos cosas:
  1. **La librería no trae instituciones** (`odd/tasks/libreria-sin-institucion.md`). Es una regla fija
     del dueño, escrita en `CLAUDE.md` y sostenida por `scripts/noInstitution.test.mjs`. Se borraron
     `KAPI_INSTITUTIONS`, `KapiInstitution`, `fonts-ucu.css` y dos peers. Rompe.
  2. **`KapiDescriptionList inline` sin hueco a la derecha** (container query; `--kapi-dl-label-w`).

## 1. Cerrar la 0.44.0

1. Regresión visual con `--update` (una sola corrida, con la máquina descargada) y **mirar** las
   capturas que se muevan antes de aceptarlas. Se esperan la lista inline (`display/descripcion-tag`,
   quizá `pantallas/politica`) y el marco institucional, que ahora usa una universidad inventada con
   Roboto.
2. Commitear baselines y `visual/.fingerprint`, y `pnpm check` en verde. El único warning de lint
   (`KapiTable.tsx:539`, `exhaustive-deps`) ya estaba en `main`.
3. Bump de `packages/ui/package.json` a 0.44.0 en su propio commit, push, PR #208 fuera de borrador con
   el título de la 0.44, CI verde, merge y `git tag ui-v0.44.0 <commit del bump>`.
4. Verificar en `https://registry.npmjs.org/@kapiuara/ui/0.44.0`. Un 404 es propagación: esperar, nunca
   republicar.

## 2. Consumidores que rompen con la 0.44

Cada uno pasa a escribir su preset en su propio código (lo que daba `KAPI_INSTITUTIONS.ucu` está en el
CHANGELOG de la 0.43 y en git) y a instalar sus fuentes:

- **Portal nativo** (`ucu/portal-nativo`, `frontend/src/theme/marco.js`: `INSTITUCION = "ucu"`). Hoy en
  `^0.41.0`; al subirlo a la 0.44, `INSTITUCION` pasa a ser el objeto preset y la app instala
  `@fontsource-variable/public-sans` y `@fontsource-variable/bricolage-grotesque`.
- **`DEMO-portal`** (T4 de `odd/tasks/institucion-abierta.md`): mismo cambio. No es un repo git ni está
  en esta máquina.
- **Un preset compartido**: si varios sistemas de la misma institución lo usan, va en un paquete de esa
  institución, fuera de este repo (`CLAUDE.md`, «Decisiones»).

## 3. Próxima tanda de la librería

Lo que un portal real todavía escribe a mano. Antes de arrancar, revisar qué cubrieron ya la 0.41–0.43:
el marco institucional agregó «columna con nombre y barra inferior», que puede cerrar el primer ítem.

**Variables u opciones que faltan:**

- `KapiAppFrame`: contenido como columna flex con el pie abajo, más `scrollbar-gutter`.
- `KapiCard`: `tone` o borde del tono, y `--kapi-card-padding` / `--kapi-card-border`.
- `KapiPinInput`: `align="center"` o `--kapi-pin-justify`.
- Piso táctil en celular angosto: `touch.css` sólo mira `pointer: coarse`; lo necesitan
  `--kapi-ctl-h-sm` y el botón de revelar contraseña.
- Nivel de encabezado en el título de `KapiCard` / `KapiAlert`; título y subtítulo en la tarjeta de
  `KapiAuthLayout`.

**Componentes:** fila de lista, tabla apilada «fila como tarjeta» en el celular, tarjeta de opción
seleccionable, `KapiStat` como link, celda de persona, checklist de requisitos de contraseña y variante
pill de `KapiNav`.

**Gate de orden:** `cssOrder.test.ts` no compara dos modificadores del mismo bloque, y así queda afuera
`KapiModal --grow` contra `--origin` de la base.

## 4. Portal con Mantine

`portal-go` y `portal-rediseno` siguen en `^0.31.0` (`odd/tasks/migracion-portal-mantine.md`). Subirlos
mueve píxeles, así que es una tarea propia con la línea base resellada; después quedan las 87 reglas que
pisan la librería y las 75 de la capa de compatibilidad.

## 5. Decisiones abiertas del dueño sobre el Portal

- Unir Inicio y Aplicaciones y llevar Perfil al menú del avatar.
- El lanzador muestra nombre + ícono; la especificación #19928 pedía sólo íconos.

## Cómo seguir

- **Commits de kapiuara:** Conventional Commits en español, sin Co-Authored-By. Release: bump en su
  propio commit, merge y después el tag.
- **Commits del Portal:** el mensaje es exactamente `ref #20957`, con
  `git -c user.email=narquiel@ucu.edu.ar -c core.hooksPath=.husky` y `git add` explícito.
- **Recursos:** una sola corrida pesada a la vez (`pnpm check` o visual). La máquina es compartida y ya
  hubo falsos rojos por carga.
