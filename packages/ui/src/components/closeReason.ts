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
  /** Clic afuera de un overlay sin fondo propio (popover, menú). */
  | "outside"
  /** Clic en el fondo oscurecido de un diálogo. */
  | "backdrop"
  /** La X del encabezado. */
  | "close-button"
  /** Un botón explícito de cancelar o descartar. */
  | "cancel"
  /** Se eligió un ítem y el overlay se cierra como consecuencia (menú, paleta). */
  | "item-selected"
  /**
   * El overlay se cerró solo porque no tenía nada que mostrar; no hubo acción del usuario (p. ej.
   * un `KapiTour` cuyos pasos apuntan a elementos que no existen en la página).
   */
  | "unavailable";

/*
 * `escape` y `outside` son los dos de `KapiDismissReason` (`hooks/useDismiss.ts`), que ya los
 * distinguía puertas adentro: el motor de descarte sabía POR QUÉ cerraba y la razón se perdía en
 * el camino a `onClose`. El vocabulario se alinea con él en vez de inventar otro.
 *
 * `outside` y `backdrop` no son lo mismo y conviene no unirlos: el fondo es la cortina de un
 * diálogo —algo que existe para ser clickeado— y `outside` es cualquier lugar fuera de un popover
 * o un menú, que suele ser un clic dirigido a otra cosa.
 *
 * Para decidir, lo útil suele ser agrupar: `close-button` y `cancel` son deliberados; `escape`,
 * `outside` y `backdrop` pueden ser accidentales; `item-selected` no es un descarte, es el final
 * normal del flujo; `unavailable` no es del usuario, es el overlay avisando que no corría.
 *
 * `unavailable` existe porque la alternativa era peor. Un overlay que se cierra solo igual tiene que
 * avisar —si no, el padre lo deja `open` para siempre con nada dibujado— y reportarlo como `escape`
 * le miente al consumidor: diría que el usuario apretó una tecla que nadie apretó, justo en la
 * agrupación donde eso decide si se pregunta algo.
 */
