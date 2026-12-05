# Changelog — @kapiuara/access

## 1.0.2 — 2026-12-05

Igual que la `1.0.1` más los arreglos del script de release y sus tests. La `1.0.0` y la `1.0.1` se
taggearon y **ninguna llegó a publicarse**: el gate corre `pnpm check` sobre los tres paquetes a la
vez, y cada arreglo movía `HEAD` e invalidaba el tag ya creado. Mover un tag no se hace, así que las
dos quedan superadas y el número que sale al registro es este.

La causa de fondo era de orden, y quedó arreglada en el script: taggear antes de saber si el gate
pasa quema un número por iteración. Ahora `--dry-run` corre el gate completo sin exigir el tag, así
que el orden sano es dry-run hasta verde, taggear, publicar.

## 1.0.1 — 2026-12-05

Igual que la `1.0.0` más el arreglo de lint de `KapiTable`. La `1.0.0` se taggeó y **no llegó a
publicarse**: el gate del release corre `pnpm check` sobre los tres paquetes a la vez —comparten
tokens y lockfile— y estaba en rojo desde el 2026-11-28 por un warning en `@kapiuara/ui`. Mover un
tag no se hace, así que la `1.0.0` queda superada y el número que sale al registro es este.

## 1.0.0 — 2026-12-05

**Primera versión mayor.** No cambia la API: cambia el contrato de versionado. Desde acá, un cambio
que rompe exige subir el major.

Dicho con todas las letras, porque el número puede prometer de más: el motor es headless, sin
dependencias de runtime, y **no rompió nunca** en sus versiones publicadas. Pero también es el
paquete con menos uso real del repo, así que la 1.0 acompaña al resto del ecosistema más de lo que
certifica kilómetros. Lo que sí garantiza es lo de siempre: un cambio que rompe se va a ver en el
número.

## 0.1.1

### Arreglado

- **La licencia publicada decía lo contrario de lo que el proyecto quiere.** `0.1.0` salió al
  registro con `"license": "UNLICENSED"` y un LICENSE de «todos los derechos reservados», mientras
  el resto del monorepo ya era MIT. Quien haya instalado esa versión se llevó esos términos. Acá el
  paquete pasa a **MIT**, con el LICENSE que corresponde.

El código fuente no cambió entre `0.1.0` y `0.1.1`: la diferencia es la licencia y nada más.

## 0.1.0

Primera publicación. `PermissionProvider`, `useAccess`, `useCan`, `<Can>` y `RequirePermission`,
sobre los helpers puros `makeChecks`, `fromResolvedMap` y `filterNav`. Las entradas `./core` y
`./nav` los dan sin React en el medio.
