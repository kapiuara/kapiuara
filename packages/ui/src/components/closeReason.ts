/**
 * Qué cerró un overlay.
 *
 * Por qué existe. Todo overlay descartable de la librería es CONTROLADO (`open` + `onClose`), así
 * que la app ya podía vetar un cierre: le alcanza con no bajar `open`. Lo que no podía era saber
 * POR QUÉ se cerró, y sin eso no se puede distinguir "el usuario apretó Cancelar" de "se le fue el
 * dedo al fondo". El caso que lo motiva es el formulario sucio: preguntar "¿descartás los cambios?"
 * sólo tiene sentido ante un descarte deliberado, no ante un Escape accidental.
 *
 * Es el mismo problema que el campo ya resolvió: MUI pasa `onClose(event, reason)`, Fluent lo tipa
 * como unión discriminada y Base UI lo generaliza en `eventDetails.reason`. Acá alcanza con la
 * razón, porque el veto ya lo da el modo controlado.
 *
 * `onClose` sigue pudiendo declararse sin parámetros: un `() => void` es asignable a
 * `(reason: KapiCloseReason) => void`, así que nada de lo que ya estaba escrito cambia.
 */
export type KapiCloseReason =
  /** Escape. */
  | "escape"
  /** Clic en el fondo oscurecido. */
  | "backdrop"
  /** La X del encabezado. */
  | "close-button"
  /** Un botón explícito de cancelar o descartar. */
  | "cancel";
