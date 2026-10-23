export { useDragScroll } from "./useDragScroll";
export type { UseDragScrollOptions } from "./useDragScroll";
export { useGlobalRightClick } from "./useGlobalRightClick";
export type { UseGlobalRightClickOptions } from "./useGlobalRightClick";
export {
  FONTS,
  KapiuaraThemeContext,
  DARK_SCHEME_QUERY,
  resolveTheme,
  themeStorageKeys,
  themeRootStyle,
  useKapiuaraTheme,
  useKapiuaraThemeState
} from "./useKapiuaraTheme";
export type {
  KapiuaraFontKey,
  KapiuaraMotion,
  KapiuaraTheme,
  KapiuaraThemePreference,
  KapiuaraThemeState,
  KapiuaraThemeStateOptions
} from "./useKapiuaraTheme";
export { DEFAULT_STORAGE_NAMESPACE, storageKey } from "./storageLogic";
export { clampMenuPosition } from "./rightClick";

export { useUnsavedGuard, unsavedGuardHandler, DEFAULT_UNSAVED_GUARD_LABELS } from "./useUnsavedGuard";
export type {
  BeforeUnloadLike,
  UnsavedGuard,
  UnsavedGuardDialogProps,
  UnsavedGuardLabels,
  UnsavedGuardOptions
} from "./useUnsavedGuard";
export { KAPIUARA_ROOT_SELECTOR, resolveKapiuaraRoot, useKapiuaraRoot } from "./kapiuaraRoot";
export { REDUCED_MOTION_QUERY, prefersReducedMotion } from "./reducedMotion";

export { SHELL_MOBILE_QUERY, matchesQuery, useMediaQuery } from "./useMediaQuery";

export { useHotkey } from "./useHotkey";
export type { UseHotkeyOptions } from "./useHotkey";

export { usePersistentState } from "./usePersistentState";
export type { PersistentStateOptions } from "./usePersistentState";
export { serializeStored, parseStored } from "./persistentStateLogic";
export type { Stored } from "./persistentStateLogic";
export { useRecent } from "./useRecent";
export type { UseRecentOptions, UseRecentResult } from "./useRecent";
export { addRecentEntry, removeRecentEntry } from "./recentLogic";
export type { RecentEntry } from "./recentLogic";

export { useGrowOrigin } from "./useGrowOrigin";
export { rectCenter, originWithinCard } from "./growOriginLogic";
export type { GrowOrigin, GrowRect } from "./growOriginLogic";

export { useScrollCollapse } from "./useScrollCollapse";
export type { ScrollCollapseResult } from "./useScrollCollapse";
export { collapsedFromIntersection, normalizeRootMargin, DEFAULT_ROOT_MARGIN } from "./scrollCollapseLogic";
export type { ScrollCollapseOptions } from "./scrollCollapseLogic";

export { useSlidingIndicator } from "./useSlidingIndicator";
export type { UseSlidingIndicatorOptions, UseSlidingIndicatorResult } from "./useSlidingIndicator";
export { slidingIndicatorBox } from "./slidingIndicatorLogic";
export type { SlidingIndicatorBox } from "./slidingIndicatorLogic";

export { rafThrottle, onViewportChange } from "./rafThrottle";
export type { FrameScheduler, RafThrottled, ViewportChangeOptions, ViewportEventTarget } from "./rafThrottle";
export { usePlacement } from "./usePlacement";
export type { UsePlacementOptions, UsePlacementResult } from "./usePlacement";

export { useOnlineStatus } from "./useOnlineStatus";
export { createOnlineStore, readOnline, SERVER_ONLINE_STATUS } from "./onlineStatusLogic";
export type { OnlineEventTarget, OnlineStatus, OnlineStore, OnlineStoreOptions } from "./onlineStatusLogic";

export { useObjectUrl } from "./useObjectUrl";
export {
  downloadBlob,
  fileKind,
  fileNameFromContentDisposition,
  fileNameFromUrl,
  formatFileSize
} from "./downloadLogic";
export type { KapiuaraFileKind } from "./downloadLogic";
export { formatDate, formatRelativeTime, isoDateTime } from "./dateFormat";

export { useScrollEdges } from "./useScrollEdges";
export type { UseScrollEdgesOptions, UseScrollEdgesResult } from "./useScrollEdges";
export {
  DEFAULT_PAGE_FRACTION,
  DEFAULT_SCROLL_EDGE_TOLERANCE,
  maxScroll,
  pageSize,
  pageTarget,
  revealTarget,
  sameScrollEdges,
  scrollEdges
} from "./scrollEdgesLogic";
export type { KapiuaraScrollAxis, ScrollEdges, ScrollMetrics } from "./scrollEdgesLogic";
