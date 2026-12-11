import { useEffect, useRef, useState } from "react";

/** Wait before showing a busy indicator, so a fast answer never flashes it (ms). */
export const BUSY_SHOW_DELAY = 150;
/** Once shown, keep the indicator at least this long, so it does not blink (ms). */
export const BUSY_MIN_VISIBLE = 300;

/**
 * Debounced busy flag. `active` must stay on for `delay` ms before this turns on, and once it is on
 * it stays on for at least `minVisible` ms. A work that ends before `delay` never shows anything.
 */
export function useDelayedBusy(
  active: boolean,
  delay: number = BUSY_SHOW_DELAY,
  minVisible: number = BUSY_MIN_VISIBLE
): boolean {
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (active && !shown) {
      const id = setTimeout(() => {
        shownAt.current = Date.now();
        setShown(true);
      }, delay);
      return () => clearTimeout(id);
    }
    if (!active && shown) {
      const left = Math.max(0, minVisible - (Date.now() - shownAt.current));
      const id = setTimeout(() => setShown(false), left);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [active, shown, delay, minVisible]);

  return shown;
}
