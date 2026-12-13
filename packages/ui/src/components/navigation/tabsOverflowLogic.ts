/** What `splitTabsOverflow` needs to decide which tabs stay in the row. */
export type TabsOverflowFit<Id extends string> = {
  /** Every tab, in order, with its measured width. */
  items: readonly { id: Id; width: number }[];
  /** Width the tabs can use (without the strip padding); 0 = not measured yet (all visible). */
  available: number;
  /** Width the «Más» menu button takes. */
  more: number;
  /** Gap between tabs, and between the strip and the menu button. */
  gap: number;
  /** Active tab: it always stays in the row. */
  active?: Id | undefined;
};

/** Visible tabs (in the order they are drawn) and the ones that go to the «Más» menu. */
export type TabsOverflowSplit<Id extends string> = { visible: Id[]; overflow: Id[] };

/** Width of `widths` laid out in a row with `gap` between them. */
const rowWidth = (widths: readonly number[], gap: number): number =>
  widths.length === 0 ? 0 : widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);

/**
 * Splits the tabs between the row and the «Más» menu. All of them stay when they fit; otherwise
 * the first ones that fit next to the menu button, never fewer than one. An active tab that would
 * go to the menu takes the place of the last visible one (displacing as many as it needs), so the
 * selected tab is always in the row; the menu keeps the original order.
 */
export function splitTabsOverflow<Id extends string>(fit: TabsOverflowFit<Id>): TabsOverflowSplit<Id> {
  const ids = fit.items.map((t) => t.id);
  const widths = fit.items.map((t) => t.width);
  if (fit.available <= 0 || rowWidth(widths, fit.gap) <= fit.available) {
    return { visible: ids, overflow: [] };
  }
  const room = fit.available - fit.more - fit.gap;
  let count = 1;
  while (count < ids.length && rowWidth(widths.slice(0, count + 1), fit.gap) <= room) count += 1;

  const activeIndex = fit.active === undefined ? -1 : ids.indexOf(fit.active);
  if (activeIndex < count) {
    return { visible: ids.slice(0, count), overflow: ids.slice(count) };
  }
  // The active tab replaces the last visible ones until it fits.
  let kept = count;
  while (kept > 0 && rowWidth([...widths.slice(0, kept), widths[activeIndex]!], fit.gap) > room) kept -= 1;
  const visible = [...ids.slice(0, kept), ids[activeIndex]!];
  const shown = new Set(visible);
  return { visible, overflow: ids.filter((id) => !shown.has(id)) };
}
