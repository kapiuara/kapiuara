export type AvatarGroupSplit<T> = { visible: T[]; overflow: number };

/**
 * Caps a list at `max` visible items; `overflow` is how many were left out.
 * `max` is floored and clamped to >= 0. If exactly one item would overflow it is
 * shown instead, since a "+1" tile is no smaller than the avatar it hides.
 */
export const splitAvatarGroup = <T>(items: readonly T[], max = 4): AvatarGroupSplit<T> => {
  const cap = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : items.length;
  if (items.length <= cap || (items.length === cap + 1 && cap > 0)) {
    return { visible: [...items], overflow: 0 };
  }
  return { visible: items.slice(0, cap), overflow: items.length - cap };
};

/** Label of the trailing tile. Counts above 99 collapse to "99+". */
export const overflowLabel = (n: number): string => (n > 99 ? "99+" : `+${n}`);

/** Negative overlap in px for a given avatar size (about 22%). */
export const avatarOverlapPx = (sizePx: number): number => Math.round(sizePx * 0.22);
