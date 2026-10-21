/**
 * Id activo dentro de una lista de navegación (para su indicador deslizante): el `activeId` del
 * componente si pertenece a esta lista; `null` si es de otra sección o no hay activo.
 */
export const activeIdIn = <Id extends string>(
  items: ReadonlyArray<{ id: Id }>,
  activeId: Id | undefined
): Id | null => (activeId !== undefined && items.some((i) => i.id === activeId) ? activeId : null);
