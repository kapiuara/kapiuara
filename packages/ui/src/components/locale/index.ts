// Locale · provider de textos y locale para todo el DS.
export {
  KapiLocaleProvider,
  useKapiDir,
  useKapiFormatLocale,
  useKapiLocale,
  useKapiWeekStart,
  useLabels
} from "./KapiLocaleProvider";
export {
  DEFAULT_KAPI_LOCALE,
  DEFAULT_WEEK_START,
  resolveFormatLocale,
  weekStartForLocale
} from "./localeLogic";
export type { KapiWeekday } from "./localeLogic";
export type { KapiLocaleProviderProps } from "./KapiLocaleProvider";
export type { KapiLabelOverrides, KapiLabelRegistry } from "./labelRegistry";
export { DEFAULT_LINK_LABELS } from "./linkLabels";
export type { KapiLinkLabels } from "./linkLabels";
