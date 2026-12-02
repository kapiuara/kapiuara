/** From which width up the bottom bar hides: `sm` (481px), `md` (769px), `lg` (1025px), or never. */
export type KapiBottomNavHideFrom = "sm" | "md" | "lg" | false;

/** `fixed` to the viewport bottom, or `sticky` to the bottom of its own scroll container. */
export type KapiBottomNavPosition = "fixed" | "sticky";

/**
 * First width (px) at which each `hideFrom` hides the bar. Same cuts as the shell (480 / 768 / 1024,
 * `max-width` inclusive there), so the bar disappears exactly where the shell stops being a phone.
 * `KapiBottomNav.css` writes them literally (a media query cannot read a variable); its test pins both.
 */
export const BOTTOM_NAV_HIDE_FROM_PX = { sm: 481, md: 769, lg: 1025 } as const;

/** Classes of the bottom bar's `<nav>`. Pure. */
export const bottomNavClasses = ({
  hideFrom = "md",
  position = "fixed",
  className
}: {
  hideFrom?: KapiBottomNavHideFrom | undefined;
  position?: KapiBottomNavPosition | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-bottomnav",
    `kapi-bottomnav--${position}`,
    hideFrom !== false && `kapi-bottomnav--hide-${hideFrom}`,
    className
  ]
    .filter(Boolean)
    .join(" ");
