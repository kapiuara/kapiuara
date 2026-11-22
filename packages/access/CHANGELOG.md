# Changelog — @kapiuara/access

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
