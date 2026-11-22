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
# Devuelve el mismo código que recibió, para que el llamador lo propague.
kapi_sellar_si_paso() {
  if [ "$1" -eq 0 ]; then
    cp "$2" "$3"
  fi
  return "$1"
}
