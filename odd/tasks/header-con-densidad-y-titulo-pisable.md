# El header respeta la densidad y su título se puede pisar

## Objetivo

Dos piezas que un consumidor real pidió con captura, y que hoy resuelve con un
override en su propio CSS:

1. El relleno vertical del `KapiPageHeader` **se mueve con la densidad de la raíz**,
   como ya pasa con los altos de control y la sangría de fila de tabla.
2. El tamaño del título sale de un token **fijo** que la densidad NO mueve y que el
   consumidor puede pisar.

## El porqué de que una se mueva y la otra no

El relleno es espacio: es exactamente lo que `density` existe para graduar, y hoy
el header es el único bloque grande de la pantalla que se queda igual mientras
todo lo demás se comprime. Queda desparejo y obliga al override.

El tamaño del título **no** es espacio, es jerarquía tipográfica. Si la densidad lo
mueve, `compact` empieza a cambiar la escala de lectura de la página, que es otra
decisión y no la que pidió nadie. Por eso el token existe (para que se pueda pisar
sin tocar el selector del componente) pero queda **fuera** de los bloques de densidad.

## Autorizado

- `packages/tokens/tokens.css`, su gate de densidad y el espejo generado.
- `packages/ui/src/components/layout/KapiPageHeader.css`.
- CHANGELOG, README y demo donde corresponda.

## Tareas

- [x] T1 — `--kapi-pageheader-pad-y` en el base y en los dos bloques de densidad,
      con su línea en la lista fija del gate.
- [x] T2 — `--kapi-pageheader-title-fs`, fijo, fuera de los bloques de densidad.
- [x] T3 — el componente consume los dos tokens.
- [x] T4 — demo, README y CHANGELOG.
- [ ] T5 — verificación en Chromium de los tres niveles de densidad.

## Criterios

- `pnpm check` verde, con el gate de densidad incluido.
- El invariante del colapso (`height + reserve === expanded`) sigue valiendo en las
  tres densidades: el alto se MIDE, así que un relleno distinto tiene que seguir
  cerrando, y hay que probarlo, no suponerlo.
- Las capturas que se muevan, medidas y explicadas.

## Decisiones y evidencia

- **Ruta:** directa inline (tres archivos de CSS/tokens, ya entendidos). TDD: sin modo explícito; el gate `densityScale.test.mjs` hizo de prueba (runner: vitest).
- **T1 · valores.** Base 20px (`--kapi-space-10` = 20px, verificado en `tokens.css:173`). `compact` 16px y `comfortable` 24px. Por qué: es relleno de arriba y de abajo, así que ±4px por lado son ±8px de banda, lo mismo que baja un control `md` en `compact` (40 a 32); simétrico como `--kapi-row-y` (10/13/16); y 16px es `--kapi-space-8`, el aire que ya separa título y acciones dentro del header (menos que eso la banda queda más apretada que lo que lleva).
- **T1 · gate.** Se sumó `PAGEHEADER_PAD_Y` a `movidos` en `densityScale.test.mjs`. Valores en px literal, no `var()`.
- **T2.** `--kapi-pageheader-title-fs: var(--kapi-fs-4xl)`, sólo en el base. El gate pasó sin tocar nada para él (verificado corriéndolo).
- **T3.** `KapiPageHeader.css`: `padding` y `font-size` del título leen los tokens; `--kapi-pageheader-back-title` también (si no, la flecha se desalinea al pisar el título). El colapso no se tocó: el alto sigue midiéndose.
- **Hallazgos.** Colapsado, bajo 560px, `hero` y `plain` traen su propio relleno/tamaño y no leen los tokens. El README de tokens decía "los cinco" y no mencionaba `--kapi-row-y`; se corrigió y el conteo pasó de 210 a 212 (lo exige `tokensSync.test.mjs`).
- **T4.** CHANGELOG 2.40.0, versión del `package.json` de ui, README de ui (sección Densidad) y de tokens, `KapiPageHeader` en cada columna de `DensityDemo`.
- T5 (Chromium, tres densidades): del dueño.
