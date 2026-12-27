export { useDragScroll } from "./useDragScroll";
export type { UseDragScrollOptions } from "./useDragScroll";
export type { KapiDragScrollTrigger } from "./dragScrollLogic";
export { useGlobalRightClick } from "./useGlobalRightClick";
export type { UseGlobalRightClickOptions } from "./useGlobalRightClick";
export {
  FONTS,
  KapiThemeContext,
  DARK_SCHEME_QUERY,
  resolveTheme,
  themeStorageKeys,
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
export { DEFAULT_STORAGE_NAMESPACE } from "./storageLogic";
export { KAPI_THEME_BOOT_SCRIPT, kapiThemeScript } from "./themeScript";
export type { KapiThemeScriptOptions } from "./themeScript";

export { useFieldErrors } from "./useFieldErrors";
export type { UseFieldErrorsFieldProps, UseFieldErrorsResult } from "./useFieldErrors";
export type { KapiFieldErrors } from "./fieldErrorsLogic";
export { useUnsavedGuard, DEFAULT_UNSAVED_GUARD_LABELS } from "./useUnsavedGuard";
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
export { KAPI_ROOT_SELECTOR, useKapiRoot } from "./kapiRoot";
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
export { placementViewport, VIEWPORT_INSET_BOTTOM_VAR } from "./viewportInsetLogic";
export type { UseRangeSelectResult } from "./useRangeSelect";
export { extendRange, rangeBetween, toggleWithRange } from "./rangeSelectLogic";
export type { KapiRangeExtendInput, KapiRangeToggleInput, KapiRangeToggleResult } from "./rangeSelectLogic";

export { useHotkey } from "./useHotkey";
export type { UseHotkeyOptions } from "./useHotkey";

export { usePersistentState } from "./usePersistentState";
export type { PersistentStateOptions as KapiPersistentStateOptions } from "./usePersistentState";
export type { Stored as KapiStored } from "./persistentStateLogic";
export { useRecent } from "./useRecent";
export type { UseRecentOptions, UseRecentResult } from "./useRecent";
export type { RecentEntry as KapiRecentEntry } from "./recentLogic";

export { useGrowOrigin } from "./useGrowOrigin";
export type { GrowOrigin as KapiGrowOrigin, GrowRect as KapiGrowRect } from "./growOriginLogic";

export { useScrollCollapse } from "./useScrollCollapse";
export type { ScrollCollapseResult as KapiScrollCollapseResult } from "./useScrollCollapse";
export { DEFAULT_ROOT_MARGIN } from "./scrollCollapseLogic";
export type { ScrollCollapseOptions as KapiScrollCollapseOptions } from "./scrollCollapseLogic";

export { useSlidingIndicator } from "./useSlidingIndicator";
export type { UseSlidingIndicatorOptions, UseSlidingIndicatorResult } from "./useSlidingIndicator";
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
export { SERVER_ONLINE_STATUS } from "./onlineStatusLogic";
export type {
  OnlineEventTarget as KapiOnlineEventTarget,
  OnlineStatus as KapiOnlineStatus,
  OnlineStore as KapiOnlineStore,
  OnlineStoreOptions as KapiOnlineStoreOptions
} from "./onlineStatusLogic";

export { useObjectUrl } from "./useObjectUrl";
export { downloadBlob, fileKind, fileNameFromContentDisposition, formatFileSize } from "./downloadLogic";
export type { KapiFileKind } from "./downloadLogic";
export { buildXlsx, downloadXlsx } from "./xlsxLogic";
export type { KapiXlsxCell, KapiXlsxSheet, KapiXlsxStyledCell, KapiXlsxValue } from "./xlsxLogic";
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
export { DEFAULT_PAGE_FRACTION, DEFAULT_SCROLL_EDGE_TOLERANCE, pageSize } from "./scrollEdgesLogic";
export type {
  KapiScrollAxis,
  ScrollEdges as KapiScrollEdges,
  ScrollMetrics as KapiScrollMetrics
} from "./scrollEdgesLogic";

export type { KapiDensity } from "./densityLogic";
export { deriveTheme } from "./themeDeriveLogic";
export type { KapiCustomTheme, KapiThemeColors, KapiThemeRadii } from "./themeDeriveLogic";
export type {
  KapiBrandColors,
  KapiBrandTheme,
  KapiBrandThemeSchemes,
  KapiBrandTokens
} from "./themeColorsLogic";
export { KAPI_ACCENTS, resolveAccent } from "./accentLogic";
export type {
  KapiAccent,
  KapiAccentByScheme,
  KapiAccentName,
  KapiAccentRoles,
  KapiAccentSetting,
  KapiAccentSurfaces
} from "./accentLogic";
export { composeBrandTheme } from "./institutionLogic";
export type { KapiBrandLayers, KapiInstitutionColors, KapiInstitutionPreset } from "./institutionLogic";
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
export { useDiscardGuard, DEFAULT_DISCARD_GUARD_LABELS } from "./useDiscardGuard";
export type {
  KapiDiscardGuardLabels,
  UseDiscardGuardOptions,
  UseDiscardGuardResult
} from "./useDiscardGuard";
export type { PersistentDiscardReason as KapiPersistentDiscardReason } from "./persistentStateLogic";
