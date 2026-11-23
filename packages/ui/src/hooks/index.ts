export { useDragScroll } from "./useDragScroll";
export type { UseDragScrollOptions } from "./useDragScroll";
export { useGlobalRightClick } from "./useGlobalRightClick";
export type { UseGlobalRightClickOptions } from "./useGlobalRightClick";
export {
  FONTS,
  KapiThemeContext,
  DARK_SCHEME_QUERY,
  resolveTheme,
  themeStorageKeys,
  /** @deprecated Interno; usa `KapiShell` en su lugar. Se quita en 1.0. */
  themeRootStyle,
  useKapiTheme,
  useKapiThemeState
} from "./useKapiTheme";
export type {
  KapiFontKey,
  KapiMotion,
  KapiTheme,
  KapiThemePreference,
  KapiThemeState,
  KapiThemeStateOptions
} from "./useKapiTheme";
export {
  DEFAULT_STORAGE_NAMESPACE,
  /** @deprecated Interno; usa `useKapiTheme` o `usePersistentState` en su lugar. Se quita en 1.0. */
  storageKey
} from "./storageLogic";
export { kapiThemeScript } from "./themeScript";
export type { KapiThemeScriptOptions } from "./themeScript";
export { clampMenuPosition } from "./rightClick";

export { useFieldErrors } from "./useFieldErrors";
export type { UseFieldErrorsFieldProps, UseFieldErrorsResult } from "./useFieldErrors";
export type { KapiFieldErrors } from "./fieldErrorsLogic";
export {
  useUnsavedGuard,
  /** @deprecated Interno, se quita en 1.0. */
  unsavedGuardHandler,
  DEFAULT_UNSAVED_GUARD_LABELS
} from "./useUnsavedGuard";
// Prefijo `Kapi` en la salida, como pide la convención: estos tipos viajan en la API pública y sin
// prefijo son nombres demasiado generales para el espacio de nombres de un consumidor (`Stored`,
// `ScrollEdges`, `GrowRect`). Adentro de `hooks/` se siguen llamando corto, que ahí se lee bien.
export type {
  BeforeUnloadLike as KapiBeforeUnloadLike,
  UnsavedGuard as KapiUnsavedGuard,
  UnsavedGuardDialogProps as KapiUnsavedGuardDialogProps,
  UnsavedGuardLabels as KapiUnsavedGuardLabels,
  UnsavedGuardOptions as KapiUnsavedGuardOptions
} from "./useUnsavedGuard";
export {
  KAPI_ROOT_SELECTOR,
  /** @deprecated Interno; usa `KapiAnnotation` o `KapiAutocomplete` o `KapiSelect` en su lugar. Se quita en 1.0. */
  resolveKapiRoot,
  useKapiRoot
} from "./kapiRoot";
export { KapiPortalRootProvider } from "./portalRoot";
export type { KapiPortalRootProviderProps } from "./portalRoot";
export { REDUCED_MOTION_QUERY, prefersReducedMotion } from "./reducedMotion";

export { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY, matchesQuery, useMediaQuery } from "./useMediaQuery";

export { useWheelZoom } from "./useWheelZoom";
export type { UseWheelZoomOptions } from "./useWheelZoom";

export { useAsyncTasks } from "./useAsyncTasks";
export type { KapiAsyncTask, UseAsyncTasksResult } from "./useAsyncTasks";
export { useAsyncResource } from "./useAsyncResource";
export type {
  KapiAsyncResourceContext,
  UseAsyncResourceOptions,
  UseAsyncResourceResult
} from "./useAsyncResource";
export { depsChanged } from "./asyncResourceLogic";
export { useRangeSelect } from "./useRangeSelect";
export { useBottomBarInset } from "./useBottomBarInset";
export {
  /** @deprecated Interno; usa `useBottomBarInset` en su lugar. Se quita en 1.0. */
  bottomBarInset,
  placementViewport,
  VIEWPORT_INSET_BOTTOM_VAR,
  /** @deprecated Interno, se quita en 1.0. */
  viewportInsetBottom
} from "./viewportInsetLogic";
export type { UseRangeSelectResult } from "./useRangeSelect";
export {
  /** @deprecated Interno, se quita en 1.0. */
  applyRangeSelection,
  extendRange,
  rangeBetween,
  toggleWithRange
} from "./rangeSelectLogic";
export type { KapiRangeExtendInput, KapiRangeToggleInput, KapiRangeToggleResult } from "./rangeSelectLogic";

export { useHotkey } from "./useHotkey";
export type { UseHotkeyOptions } from "./useHotkey";

export { usePersistentState } from "./usePersistentState";
export type { PersistentStateOptions as KapiPersistentStateOptions } from "./usePersistentState";
export {
  /** @deprecated Interno; usa `usePersistentState` en su lugar. Se quita en 1.0. */
  serializeStored,
  /** @deprecated Interno; usa `usePersistentState` en su lugar. Se quita en 1.0. */
  parseStored
} from "./persistentStateLogic";
export type { Stored as KapiStored } from "./persistentStateLogic";
export { useRecent } from "./useRecent";
export type { UseRecentOptions, UseRecentResult } from "./useRecent";
export {
  /** @deprecated Interno; usa `useRecent` en su lugar. Se quita en 1.0. */
  addRecentEntry,
  /** @deprecated Interno; usa `useRecent` en su lugar. Se quita en 1.0. */
  removeRecentEntry
} from "./recentLogic";
export type { RecentEntry as KapiRecentEntry } from "./recentLogic";

export { useGrowOrigin } from "./useGrowOrigin";
export {
  /** @deprecated Interno; usa `useGrowOrigin` en su lugar. Se quita en 1.0. */
  rectCenter,
  /** @deprecated Interno; usa `KapiModal` en su lugar. Se quita en 1.0. */
  originWithinCard
} from "./growOriginLogic";
export type { GrowOrigin as KapiGrowOrigin, GrowRect as KapiGrowRect } from "./growOriginLogic";

export { useScrollCollapse } from "./useScrollCollapse";
export type { ScrollCollapseResult as KapiScrollCollapseResult } from "./useScrollCollapse";
export {
  /** @deprecated Interno; usa `useScrollCollapse` en su lugar. Se quita en 1.0. */
  collapsedFromIntersection,
  /** @deprecated Interno; usa `useScrollCollapse` en su lugar. Se quita en 1.0. */
  normalizeRootMargin,
  DEFAULT_ROOT_MARGIN
} from "./scrollCollapseLogic";
export type { ScrollCollapseOptions as KapiScrollCollapseOptions } from "./scrollCollapseLogic";

export { useSlidingIndicator } from "./useSlidingIndicator";
export type { UseSlidingIndicatorOptions, UseSlidingIndicatorResult } from "./useSlidingIndicator";
export {
  /** @deprecated Interno; usa `useSlidingIndicator` en su lugar. Se quita en 1.0. */
  slidingIndicatorBox
} from "./slidingIndicatorLogic";
export type { SlidingIndicatorBox as KapiSlidingIndicatorBox } from "./slidingIndicatorLogic";

export { rafThrottle, onViewportChange } from "./rafThrottle";
export type {
  FrameScheduler as KapiFrameScheduler,
  RafThrottled as KapiRafThrottled,
  ViewportChangeOptions as KapiViewportChangeOptions,
  ViewportEventTarget as KapiViewportEventTarget
} from "./rafThrottle";
export { usePlacement } from "./usePlacement";
export type { UsePlacementOptions, UsePlacementResult } from "./usePlacement";

export { useOnlineStatus } from "./useOnlineStatus";
export {
  /** @deprecated Interno; usa `useOnlineStatus` en su lugar. Se quita en 1.0. */
  createOnlineStore,
  /** @deprecated Interno, se quita en 1.0. */
  readOnline,
  SERVER_ONLINE_STATUS
} from "./onlineStatusLogic";
export type {
  OnlineEventTarget as KapiOnlineEventTarget,
  OnlineStatus as KapiOnlineStatus,
  OnlineStore as KapiOnlineStore,
  OnlineStoreOptions as KapiOnlineStoreOptions
} from "./onlineStatusLogic";

export { useObjectUrl } from "./useObjectUrl";
export {
  downloadBlob,
  fileKind,
  fileNameFromContentDisposition,
  /** @deprecated Interno; usa `KapiFileViewer` en su lugar. Se quita en 1.0. */
  fileNameFromUrl,
  formatFileSize
} from "./downloadLogic";
export type { KapiFileKind } from "./downloadLogic";
export { formatDate, formatDayLabel, formatRelativeTime, isoDateTime } from "./dateFormat";

export {
  contrastRatio,
  formatHex,
  mixColors,
  parseColor,
  readableForeground,
  relativeLuminance
} from "./colorLogic";
export type { KapiRgbColor } from "./colorLogic";

export { useScrollEdges } from "./useScrollEdges";
export type { UseScrollEdgesOptions, UseScrollEdgesResult } from "./useScrollEdges";
export {
  DEFAULT_PAGE_FRACTION,
  DEFAULT_SCROLL_EDGE_TOLERANCE,
  /** @deprecated Interno, se quita en 1.0. */
  maxScroll,
  pageSize,
  /** @deprecated Interno; usa `useScrollEdges` en su lugar. Se quita en 1.0. */
  pageTarget,
  /** @deprecated Interno; usa `useScrollEdges` en su lugar. Se quita en 1.0. */
  revealTarget,
  /** @deprecated Interno; usa `useScrollEdges` en su lugar. Se quita en 1.0. */
  sameScrollEdges,
  /** @deprecated Interno; usa `useScrollEdges` en su lugar. Se quita en 1.0. */
  scrollEdges
} from "./scrollEdgesLogic";
export type {
  KapiScrollAxis,
  ScrollEdges as KapiScrollEdges,
  ScrollMetrics as KapiScrollMetrics
} from "./scrollEdgesLogic";

export type { KapiDensity } from "./densityLogic";
export { deriveTheme } from "./themeDeriveLogic";
export type { KapiCustomTheme, KapiThemeColors, KapiThemeRadii } from "./themeDeriveLogic";
export type { KapiBrandTheme, KapiBrandThemeSchemes } from "./themeColorsLogic";
export { checkToneFamilyContrast, defineToneFamilies } from "./toneFamilyLogic";
export type {
  KapiToneColors,
  KapiToneFamilies,
  KapiToneFamily,
  KapiToneFamilyContrastFailure,
  KapiToneFamilyContrastOptions,
  KapiToneFamilyProblem,
  KapiToneFamilyProblemReason,
  KapiToneSchemes
} from "./toneFamilyLogic";
export { checkThemeContrast } from "./themeContrastLogic";
export type { KapiThemeContrastFailure, KapiThemeContrastOptions } from "./themeContrastLogic";

export { directionOf, logicalArrowKey } from "./directionLogic";
export type { KapiDir } from "./directionLogic";

export { useDisclosure } from "./useDisclosure";
export type { UseDisclosureHandlers, UseDisclosureOptions, UseDisclosureResult } from "./useDisclosure";
export { useDebouncedValue } from "./useDebouncedValue";
export type { UseDebouncedValueOptions, UseDebouncedValueResult } from "./useDebouncedValue";
export { useElementSize } from "./useElementSize";
export type { UseElementSizeResult } from "./useElementSize";
export { EMPTY_ELEMENT_SIZE, sameSize } from "./elementSizeLogic";
export type { KapiElementSize } from "./elementSizeLogic";
export { hotkeyRegistry, groupHotkeys, hotkeyKeys } from "./hotkeyRegistry";
export type { KapiHotkeyInfo } from "./hotkeyRegistry";
