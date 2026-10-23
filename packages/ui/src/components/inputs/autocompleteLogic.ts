/** Pure logic for KapiuaraAutocomplete: filtering, keyboard navigation, open rules, highlight, stale guard. */
import { placePopover } from "../overlays/popoverLogic";

/** Lowercase + strip diacritics so "ingenieria" matches "Ingeniería". */
export const normalizeText = (text: string): string =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Sync filter: options whose label contains the query (case/diacritic-insensitive).
 * Prefix matches rank before inner matches; ties keep the original order. `limit <= 0` or
 * `Infinity` means no cap.
 */
export const filterOptions = <T>(
  options: readonly T[],
  query: string,
  getLabel: (option: T) => string,
  limit = Infinity
): T[] => {
  const q = normalizeText(query.trim());
  const cap = limit > 0 ? limit : Infinity;
  if (!q) return options.slice(0, cap);
  const prefix: T[] = [];
  const inner: T[] = [];
  for (const option of options) {
    const index = normalizeText(getLabel(option)).indexOf(q);
    if (index === 0) prefix.push(option);
    else if (index > 0) inner.push(option);
  }
  return [...prefix, ...inner].slice(0, cap);
};

/** Next/previous active index with wrap. From "none" (-1): down -> first, up -> last. */
export const moveActiveIndex = (current: number, count: number, direction: 1 | -1): number => {
  if (count <= 0) return -1;
  if (current < 0 || current >= count) return direction === 1 ? 0 : count - 1;
  return (current + direction + count) % count;
};

/** Keep the active index valid when the list changes: -1 when empty, otherwise clamped into range. */
export const clampActiveIndex = (index: number, count: number): number => {
  if (count <= 0) return -1;
  if (index < 0) return -1;
  return Math.min(index, count - 1);
};

/** The dropdown opens only while the input is focused, not dismissed, and the query is long enough. */
export const shouldOpen = ({
  focused,
  dismissed,
  query,
  minChars = 0
}: {
  focused: boolean;
  dismissed: boolean;
  query: string;
  minChars?: number;
}): boolean => focused && !dismissed && query.trim().length >= minChars;

export type HighlightPart = { text: string; match: boolean };

/** Split a label around the first occurrence of the query (diacritic-insensitive), keeping original text. */
export const highlightParts = (label: string, query: string): HighlightPart[] => {
  const q = normalizeText(query.trim());
  if (!q || !label) return [{ text: label, match: false }];
  // NFD can change lengths; map normalized offsets back through per-char normalization.
  let normalized = "";
  const origin: number[] = [];
  for (let i = 0; i < label.length; i++) {
    const chunk = normalizeText(label.charAt(i));
    for (let k = 0; k < chunk.length; k++) origin.push(i);
    normalized += chunk;
  }
  const at = normalized.indexOf(q);
  if (at < 0) return [{ text: label, match: false }];
  const start = origin[at] ?? 0;
  const end = (origin[at + q.length - 1] ?? label.length - 1) + 1;
  return [
    { text: label.slice(0, start), match: false },
    { text: label.slice(start, end), match: true },
    { text: label.slice(end), match: false }
  ].filter((part) => part.text !== "");
};

/** True when a response belongs to the most recent request (older ones must be dropped). */
export const isLatestRequest = (requestId: number, latestId: number): boolean => requestId === latestId;

export type RequestTracker = {
  /** Start a new request; every earlier id becomes stale. */
  next: () => number;
  /** Invalidate all in-flight requests without starting one (unmount, query cleared). */
  cancel: () => void;
  /** Whether `id` is still the latest request. */
  isCurrent: (id: number) => boolean;
};

/** Monotonic request-id tracker: guards against out-of-order async responses. */
export const createRequestTracker = (): RequestTracker => {
  let latest = 0;
  return {
    next: () => ++latest,
    cancel: () => {
      latest++;
    },
    isCurrent: (id) => isLatestRequest(id, latest)
  };
};

export type MenuPosition = { top: number; left: number; width: number };

/**
 * Viewport-space (`position: fixed`) box for a portaled menu anchored under an input.
 * `gap` is the vertical space between the input's bottom edge and the menu. Width never goes negative.
 */
export const menuPositionFrom = (
  rect: { left: number; bottom: number; width: number },
  gap = 0
): MenuPosition => {
  // Always below: no flip, no clamping. Thin wrapper over `placePopover`.
  const anchor = { ...rect, top: rect.bottom, right: rect.left + rect.width, height: 0 };
  const p = placePopover(
    anchor,
    { width: 0, height: 0 },
    { width: Number.POSITIVE_INFINITY, height: Number.POSITIVE_INFINITY },
    { offset: gap, flip: false, shift: false, width: "anchor" }
  );
  return { top: p.top, left: p.left, width: p.width ?? 0 };
};

/** Engine options for the autocomplete menu: below the input, input width, flips up, no clamping. */
export const AUTOCOMPLETE_MENU_PLACEMENT = {
  side: "bottom",
  align: "start",
  flip: "auto",
  shift: false,
  width: "anchor"
} as const;

/**
 * Menu box under the input that flips above when it does not fit below and there is more room above
 * (unmeasured height 0 never flips). Same engine options the component uses through `usePlacement`.
 */
export const placeAutocompleteMenu = (
  rect: { top: number; bottom: number; left: number; width: number },
  menuHeight: number,
  viewportHeight: number,
  gap = 0
): MenuPosition & { side: "top" | "bottom" } => {
  const anchor = { ...rect, right: rect.left + rect.width, height: rect.bottom - rect.top };
  const p = placePopover(
    anchor,
    { width: 0, height: menuHeight },
    { width: Number.POSITIVE_INFINITY, height: viewportHeight },
    { ...AUTOCOMPLETE_MENU_PLACEMENT, offset: gap }
  );
  return { top: p.top, left: p.left, width: p.width ?? 0, side: p.side === "top" ? "top" : "bottom" };
};

/** Text shown as the default label for string-ish options. */
export const defaultGetLabel = (option: unknown): string => {
  if (typeof option === "string") return option;
  if (option && typeof option === "object" && "label" in option) {
    const label = (option as { label: unknown }).label;
    if (typeof label === "string") return label;
  }
  return String(option);
};
