// Pure layout helpers for the KapiuaraOffcanvas companion panel. No React, no DOM: this is what gets tested.
import { toCssSize } from "./dialogUtils";
import { isHorizontalSide, type OffcanvasSide } from "./offcanvasSide";

export const DEFAULT_COMPANION_WIDTH = "400px";

/** DOM order of the dock: a right drawer is [companion | main], a left drawer is [main | companion]. */
export type CompanionPanelOrder = ["companion", "main"] | ["main", "companion"];

/** Only left/right drawers can dock a companion; top/bottom ignore it. */
export const supportsCompanion = (side: OffcanvasSide): boolean => isHorizontalSide(side);

/** The companion sits on the INNER side: left of a right drawer, right of a left drawer. */
export const resolveCompanionOrder = (side: OffcanvasSide): CompanionPanelOrder =>
  side === "left" ? ["main", "companion"] : ["companion", "main"];

/** Companion width as a CSS length (number → px, numeric string → px, other strings untouched). */
export const resolveCompanionWidth = (width: number | string | undefined): string =>
  toCssSize(width, DEFAULT_COMPANION_WIDTH);

/** True when the companion should actually render for this side/state. */
export const isCompanionActive = (side: OffcanvasSide, companion: { open: boolean } | undefined): boolean =>
  companion?.open === true && supportsCompanion(side);

/** Class list of the dock wrapper (always present so the main panel never changes parent). */
export const companionDockClasses = (active: boolean): string =>
  active ? "kapiuara-offc__dock kapiuara-offc__dock--companion" : "kapiuara-offc__dock";
