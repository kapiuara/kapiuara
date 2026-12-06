/**
 * Initial shown when a product has neither logo nor icon: its first character, upper-cased. Goes by
 * code point (`Array.from`), so an emoji or an astral character is not split in half.
 */
export const productInitial = (name: string): string => {
  const first = Array.from(name.trim())[0];
  return first ? first.toLocaleUpperCase() : "";
};

/** Classes of a product card's root (added to the `KapiCard` ones). */
export const productCardClasses = ({
  unavailable = false,
  logoOnly = false,
  className
}: {
  unavailable?: boolean | undefined;
  logoOnly?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-productcard",
    unavailable && "kapi-productcard--unavailable",
    logoOnly && "kapi-productcard--logo-only",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** `aria-describedby` of the primary action: the ids present, in order; none gives `undefined`. */
export const productCardDescribedBy = (ids: ReadonlyArray<string | undefined>): string | undefined => {
  const present = ids.filter((id): id is string => Boolean(id));
  return present.length > 0 ? present.join(" ") : undefined;
};
