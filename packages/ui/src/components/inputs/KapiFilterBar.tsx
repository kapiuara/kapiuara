import { useId, useState } from "react";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import "./KapiFilterBar.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { FILTER_BAR_SLOTS } from "./filterBarSlots";

export type KapiFilterBarLabels = {
  /** Accessible name of the group. */
  region: string;
  /** Toggle text when there are filters behind it. */
  more: string;
  /** Toggle text on a phone, where it opens every filter. */
  filters: string;
  clear: string;
};

export const DEFAULT_FILTER_BAR_LABELS: KapiFilterBarLabels = {
  region: "Filtros",
  more: "Más filtros",
  filters: "Filtros",
  clear: "Limpiar filtros"
};

export type KapiFilterBarClassNames = KapiClassNames<"filterBar">;

export type KapiFilterBarProps = Omit<HTMLAttributes<HTMLDivElement>, "role"> & {
  /** The filters that stay in view (on a phone they go behind the toggle too). */
  children?: ReactNode;
  /** The search field: it leads the bar and stays in view at every width. */
  search?: ReactNode;
  /**
   * Required context filters (e.g. the career and the plan a listing needs before it can show
   * anything): they follow the search and stay in view at every width. On a phone they stay outside
   * the toggle, where `children` go, so the screen never asks for a choice whose control is hidden.
   */
  pinned?: ReactNode;
  /** Secondary filters: hidden until the toggle opens them, inside the same bar. */
  more?: ReactNode;
  /** Actions of the screen (add, export…), at the end of the bar. */
  actions?: ReactNode;
  /** How many filters are set: shown on the toggle, and shows the clear button when above zero. */
  activeCount?: number | undefined;
  /** Clears every filter. Without it there is no clear button. */
  onClear?: (() => void) | undefined;
  /** Start with the secondary filters open. @default false */
  defaultExpanded?: boolean | undefined;
  /** Texts (key `filterBar`). */
  labels?: KapiLabelsOverride<KapiFilterBarLabels> | undefined;
  /** Class per part. They add to the own ones. */
  classNames?: KapiFilterBarClassNames | undefined;
  /** Ref to the root `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * The filters of a listing, in one surface: search first, the main filters in view, the rest behind
 * "Más filtros", then clear and the screen's actions. A loose row of fifteen chips reads as noise;
 * here the bar is a real container and the listing below starts at a fixed place.
 *
 * On a phone only the search, the `pinned` filters and the toggle stay in view: every other filter
 * opens below, in the bar.
 */
export function KapiFilterBar({
  children,
  search,
  pinned,
  more,
  actions,
  activeCount = 0,
  onClear,
  defaultExpanded = false,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiFilterBarProps) {
  const tx = useLabels("filterBar", DEFAULT_FILTER_BAR_LABELS, labels);
  const [open, setOpen] = useState(defaultExpanded);
  const moreId = useId();
  const hasMore = more != null && more !== false;
  const hasPrimary = children != null && children !== false;

  return (
    <div
      ref={ref}
      role="group"
      aria-label={tx.region}
      {...rest}
      {...slot(
        FILTER_BAR_SLOTS,
        "root",
        classNames,
        [className, open && "is-open", !hasMore && "kapi-filterbar--no-more"].filter(Boolean).join(" ")
      )}
    >
      <div {...slot(FILTER_BAR_SLOTS, "main", classNames)}>
        {search != null && <div {...slot(FILTER_BAR_SLOTS, "search", classNames)}>{search}</div>}
        {pinned != null && pinned !== false && (
          <div {...slot(FILTER_BAR_SLOTS, "pinned", classNames, "kapi-filters")}>{pinned}</div>
        )}
        {hasPrimary && (
          <div {...slot(FILTER_BAR_SLOTS, "primary", classNames, "kapi-filters")}>{children}</div>
        )}
        {(hasMore || hasPrimary) && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={hasMore ? moreId : undefined}
            onClick={() => setOpen((v) => !v)}
            {...slot(FILTER_BAR_SLOTS, "toggle", classNames, "kapi-btn kapi-btn--outline kapi-btn--sm")}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span {...slot(FILTER_BAR_SLOTS, "label", classNames)}>{tx.more}</span>
            <span {...slot(FILTER_BAR_SLOTS, "labelShort", classNames)}>{tx.filters}</span>
            {activeCount > 0 && <span {...slot(FILTER_BAR_SLOTS, "count", classNames)}>{activeCount}</span>}
          </button>
        )}
        {onClear !== undefined && activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            {...slot(FILTER_BAR_SLOTS, "clear", classNames, "kapi-btn kapi-btn--ghost kapi-btn--sm")}
          >
            <X size={15} aria-hidden="true" />
            {tx.clear}
          </button>
        )}
        {actions != null && <div {...slot(FILTER_BAR_SLOTS, "actions", classNames)}>{actions}</div>}
      </div>
      {hasMore && open && (
        <div id={moreId} {...slot(FILTER_BAR_SLOTS, "more", classNames, "kapi-filters")}>
          {more}
        </div>
      )}
    </div>
  );
}
