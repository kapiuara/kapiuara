// El envío que falla con un texto propio.

const NAME = "KapiQuestionnaireSubmitError";

/**
 * El error con el que `onSubmit` rechaza cuando quiere decirle algo propio a la persona: su
 * `message` reemplaza el texto del aviso de «no se pudo enviar». Cualquier otro rechazo deja el
 * texto de siempre, para que un mensaje técnico (`Failed to fetch`) no llegue a la pantalla.
 */
export class KapiQuestionnaireSubmitError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = NAME;
  }
}

/**
 * El texto propio de un rechazo, o `undefined` si no trae. Mira el nombre y no la clase: con dos
 * copias del paquete en el árbol, `instanceof` daría falso.
 */
export const submitErrorMessage = (reason: unknown): string | undefined =>
  reason instanceof Error && reason.name === NAME && reason.message !== "" ? reason.message : undefined;
