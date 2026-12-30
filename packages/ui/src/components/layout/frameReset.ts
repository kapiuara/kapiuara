/*
 * `KapiAppFrame scrollKey` lleva la pantalla arriba al navegar, y con una ruta que carga aparte la
 * pantalla anterior todavía está montada: lo que recuerda posiciones (`useKeptPosition`) no puede tomar
 * esa subida como un movimiento de la persona. Interno.
 */
const taken = new WeakSet<object>();

/** El marco acaba de llevar arriba este contenedor (o la ventana). */
export const noteFrameReset = (scroller: object | null | undefined): void => {
  if (scroller) taken.add(scroller);
};

/** `true` mientras el contenedor siga donde lo dejó el marco; al moverse otra vez, deja de valer. */
export const atFrameReset = (scroller: object | null | undefined, scrollTop: number): boolean => {
  if (!scroller || !taken.has(scroller)) return false;
  if (scrollTop <= 0) return true;
  taken.delete(scroller);
  return false;
};
