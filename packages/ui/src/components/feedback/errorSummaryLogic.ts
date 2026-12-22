// Error summary: which element takes focus when the user picks an error from the list.

/** Lo mínimo que la resolución mira de un elemento (un `HTMLElement` cumple; los tests usan objetos). */
export type KapiErrorTargetNode = {
  readonly tagName: string;
  getAttribute(name: string): string | null;
};

const GROUP_ROLES = new Set(["group", "radiogroup"]);

/** `true` si el elemento agrupa controles (un `<fieldset>` o `role="group"`/`"radiogroup"`). Pura. */
export const isErrorGroup = (el: KapiErrorTargetNode): boolean =>
  el.tagName.toLowerCase() === "fieldset" || GROUP_ROLES.has(el.getAttribute("role") ?? "");

/**
 * Elemento a enfocar para el id de un error: el propio elemento, o, si es un grupo, su primer control
 * (`firstControl`, que sólo se consulta para grupos). Un grupo sin controles se enfoca a sí mismo.
 * `null` si el id no existe en el documento. Pura.
 */
export const errorFocusTarget = <T extends KapiErrorTargetNode>(
  el: T | null,
  firstControl: () => T | null
): T | null => {
  if (!el) return null;
  return isErrorGroup(el) ? (firstControl() ?? el) : el;
};
