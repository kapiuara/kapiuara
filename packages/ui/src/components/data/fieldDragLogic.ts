/* Dónde cae un chip soltado entre otros, sin DOM. */

type Box = { left: number; right: number; top: number; bottom: number };

/** El lugar de inserción entre chips que pueden ocupar varios renglones; sin ninguno después, al final. */
export const dropIndex = (chips: readonly Box[], point: { x: number; y: number }, rtl = false): number => {
  const at = chips.findIndex((box) => {
    if (point.y > box.bottom) return false;
    if (point.y < box.top) return true;
    const middle = (box.left + box.right) / 2;
    return rtl ? point.x > middle : point.x < middle;
  });
  return at < 0 ? chips.length : at;
};
