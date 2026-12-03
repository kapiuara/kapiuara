import type { HTMLAttributes, Ref } from "react";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiTone } from "../tone";
import { axisTicks, rangeSummary, segmentBox, type KapiRangeVariant } from "./rangeBarLogic";
import { RANGEAXIS_SLOTS, RANGEBAR_SLOTS, RANGELEGEND_SLOTS } from "./rangeBarSlots";
import "./KapiRangeBar.css";

export type { KapiRangeVariant } from "./rangeBarLogic";

/** One range on the track. */
export type KapiRangeSegment = {
  /** Stable key of the segment; defaults to its position. */
  id?: string | undefined;
  /** Where it starts, in the units of `min`/`max`. */
  from: number;
  /** Where it ends. Left out, the segment runs to the end of the track (a range with no end yet). */
  to?: number | undefined;
  /**
   * Shape: `soft` (tinted band, the plan), `solid` (full bar on top, what happened) or `open`
   * (striped bar, started and not closed).
   * @default "solid"
   */
  variant?: KapiRangeVariant | undefined;
  /**
   * Colour of the segment.
   * @default "primary"
   */
  tone?: KapiTone | undefined;
  /** What the segment is («Horario», «Fichado»): read in the spoken summary of the bar. */
  label?: string | undefined;
};

/** Parts of `KapiRangeBar` that accept `classNames` (`root`, `segment`). */
export type KapiRangeBarClassNames = KapiClassNames<"rangebar">;

export type KapiRangeBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref to the bar's root `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Start of the track (6 for a day from 6 h). */
  min: number;
  /** End of the track (20 for a day until 20 h). */
  max: number;
  /** The ranges, drawn in order: put the `soft` ones first so the bars sit on top. */
  segments: readonly KapiRangeSegment[];
  /**
   * Formats a value for the spoken summary («8:30»).
   * @default String
   */
  format?: ((value: number) => string) | undefined;
  /** Classes per part: `classNames={{ segment: "my-seg" }}`. Added to the library's own. */
  classNames?: KapiRangeBarClassNames | undefined;
};

/**
 * Ranges laid over one track: a working day with the planned hours and what was clocked, a
 * booking, a shift. It is an image for assistive technology, named by `aria-label` or, without
 * it, by the labelled segments («Horario 8–15; Fichado 8:30–14»).
 */
export function KapiRangeBar({
  ref,
  min,
  max,
  segments,
  format = String,
  className,
  classNames,
  ...rest
}: KapiRangeBarProps) {
  const summary = rangeSummary(segments, format);
  return (
    <div
      ref={ref}
      {...(summary ? { "aria-label": summary } : {})}
      {...rest}
      role="img"
      {...slot(RANGEBAR_SLOTS, "root", classNames, className)}
    >
      {segments.map((segment, index) => {
        const box = segmentBox(segment, min, max);
        if (!box) return null;
        return (
          <span
            key={segment.id ?? index}
            {...slot(RANGEBAR_SLOTS, "segment", classNames)}
            data-variant={segment.variant ?? "solid"}
            data-tone={segment.tone ?? "primary"}
            style={{ insetInlineStart: `${box.start}%`, width: `${box.width}%` }}
          />
        );
      })}
    </div>
  );
}

/** One entry of the legend. */
export type KapiRangeLegendItem = {
  /** What the swatch stands for. */
  label: string;
  /**
   * Shape of the swatch, the same as the segments it explains.
   * @default "solid"
   */
  variant?: KapiRangeVariant | undefined;
  /**
   * Colour of the swatch.
   * @default "primary"
   */
  tone?: KapiTone | undefined;
};

/** Parts of `KapiRangeLegend` that accept `classNames` (`root`, `item`, `swatch`). */
export type KapiRangeLegendClassNames = KapiClassNames<"rangelegend">;

export type KapiRangeLegendProps = Omit<HTMLAttributes<HTMLUListElement>, "children"> & {
  /** Ref to the legend's `<ul>`. */
  ref?: Ref<HTMLUListElement> | undefined;
  /** The entries, one per kind of segment. */
  items: readonly KapiRangeLegendItem[];
  /** Classes per part. Added to the library's own. */
  classNames?: KapiRangeLegendClassNames | undefined;
};

/** Legend of a set of `KapiRangeBar`s: a swatch drawn like each kind of segment, with its name. */
export function KapiRangeLegend({ ref, items, className, classNames, ...rest }: KapiRangeLegendProps) {
  return (
    <ul ref={ref} {...rest} {...slot(RANGELEGEND_SLOTS, "root", classNames, className)}>
      {items.map((item) => (
        <li key={item.label} {...slot(RANGELEGEND_SLOTS, "item", classNames)}>
          <span
            aria-hidden="true"
            {...slot(RANGELEGEND_SLOTS, "swatch", classNames)}
            data-variant={item.variant ?? "solid"}
            data-tone={item.tone ?? "primary"}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Parts of `KapiRangeAxis` that accept `classNames` (`root`, `tick`). */
export type KapiRangeAxisClassNames = KapiClassNames<"rangeaxis">;

export type KapiRangeAxisProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref to the axis' root `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Start of the track, the same as the bars'. */
  min: number;
  /** End of the track, the same as the bars'. */
  max: number;
  /** Values to mark (6, 13, 20); the ones off the track are left out. */
  ticks: readonly number[];
  /**
   * Formats a tick («6 h»).
   * @default String
   */
  format?: ((value: number) => string) | undefined;
  /** Classes per part. Added to the library's own. */
  classNames?: KapiRangeAxisClassNames | undefined;
};

/**
 * Tick labels over the width of a `KapiRangeBar`, for a column header. Hidden from assistive
 * technology: each bar already reads its own values.
 */
export function KapiRangeAxis({
  ref,
  min,
  max,
  ticks,
  format = String,
  className,
  classNames,
  ...rest
}: KapiRangeAxisProps) {
  return (
    <div ref={ref} aria-hidden="true" {...rest} {...slot(RANGEAXIS_SLOTS, "root", classNames, className)}>
      {axisTicks(ticks, min, max).map(({ value, at }) => (
        <span
          key={value}
          {...slot(RANGEAXIS_SLOTS, "tick", classNames)}
          {...(at === 0 ? { "data-edge": "start" } : at === 100 ? { "data-edge": "end" } : {})}
          style={{ insetInlineStart: `${at}%` }}
        >
          {format(value)}
        </span>
      ))}
    </div>
  );
}
