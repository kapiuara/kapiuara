# La compuerta del sello del gate de baselines, en un archivo propio PARA PODER PROBARLA.
#
# `visual/run.sh` la carga con `.` y la llama; el test hace lo mismo. O sea que lo que se prueba es
# ESTA lógica, no una copia de ella, y se prueba sin levantar docker, sin borrar nada y sin tocar
# el sello del repo.
#
# Por qué vive acá y no adentro de `run.sh`: la primera versión del test corría `run.sh` entero con
# un `docker` falso, y eso arrastraba su prólogo —que borra `playwright-report/` y `test-results/`—
# a cada `pnpm check`. Un test que vuelve destructivo un comando de rutina es peor que el agujero
# que tapa.

# Copia el sello a destino SOLO si la corrida terminó bien.
#   $1 código de salida de Playwright   $2 sello calculado   $3 destino final
#
# Devuelve el código de Playwright si la corrida falló, y EL DEL `cp` si la corrida pasó. Esa
# segunda mitad importa: la primera versión devolvía siempre `$1`, así que un `cp` que fallara
# —destino de sólo lectura, disco lleno— se perdía y `test:visual` informaba VERDE sin haber
# escrito el sello. Un fallo silencioso adentro del gate que existe para evitar fallos silenciosos.
# Y `set -e` no lo salvaba, porque `run.sh` llama a esto a la izquierda de un `||`.
kapi_sellar_si_paso() {
  if [ "$1" -ne 0 ]; then
    return "$1"
  fi
  # Última orden de la función: su código ES el que se devuelve.
  cp "$2" "$3"
}
