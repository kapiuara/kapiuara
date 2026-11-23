// Inputs · botones, campos, selects, fechas, upload, segmentados, checks…
// (`checkControl` es un helper interno y no se exporta.)
export { KapiButton, buttonClasses } from "./KapiButton";
export { KapiCopyButton, DEFAULT_COPY_BUTTON_LABELS, COPY_FEEDBACK_MS } from "./KapiCopyButton";
export type { KapiCopyButtonLabels, KapiCopyButtonProps } from "./KapiCopyButton";
export type {
  KapiButtonAppearance,
  KapiButtonProps,
  KapiButtonSize,
  KapiButtonTone,
  KapiButtonVariant
} from "./KapiButton";
export {
  KapiIconButton,
  /** @deprecated Interno, se quita en 1.0. */
  iconButtonClasses
} from "./KapiIconButton";
export type { KapiIconButtonProps } from "./KapiIconButton";
export {
  KapiInput,
  /** @deprecated Interno; usa `KapiAutocomplete` o `KapiNumberStepper` o `KapiTextarea` en su lugar. Se quita en 1.0. */
  inputClasses,
  DEFAULT_INPUT_LABELS
} from "./KapiInput";
export type { KapiInputLabels, KapiInputProps, KapiInputSize, KapiTextareaProps } from "./KapiInput";
export {
  /** @deprecated Interno; usa `KapiInput` en su lugar. Se quita en 1.0. */
  hasAdornments,
  /** @deprecated Interno; usa `KapiInput` en su lugar. Se quita en 1.0. */
  inputBoxClasses
} from "./inputLogic";
export { KapiInputGroup, useKapiInputGroup } from "./KapiInputGroup";
export type { KapiInputGroupProps, KapiInputGroupAddonProps, KapiInputGroupSize } from "./KapiInputGroup";
export {
  /** @deprecated Interno; usa `KapiInputGroup` en su lugar. Se quita en 1.0. */
  inputGroupClasses,
  /** @deprecated Interno; usa `KapiInputGroup` en su lugar. Se quita en 1.0. */
  inputGroupAddonClasses
} from "./inputGroupLogic";
export {
  KapiField,
  /** @deprecated Interno, se quita en 1.0. */
  fieldClasses,
  /** @deprecated Interno, se quita en 1.0. */
  helpClasses,
  useKapiField
} from "./KapiField";
export type { KapiFieldContextValue, KapiFieldProps, KapiFieldStatus } from "./KapiField";
export { fieldControlProps } from "./fieldLogic";
export { KapiCheckbox } from "./KapiCheckbox";
export type { KapiCheckboxProps } from "./KapiCheckbox";
export { DEFAULT_PIN_INPUT_LABELS, KapiPinInput } from "./KapiPinInput";
export type { KapiPinInputLabels, KapiPinInputProps } from "./KapiPinInput";
export type { KapiPinInputType } from "./pinInputLogic";
export { KapiRadio } from "./KapiRadio";
export type { KapiRadioProps } from "./KapiRadio";
export { KapiSwitch } from "./KapiSwitch";
export type { KapiSwitchProps } from "./KapiSwitch";
export { KapiChecklist, DEFAULT_CHECKLIST_LABELS, CHECKLIST_SEARCH_THRESHOLD } from "./KapiChecklist";
export type { KapiChecklistItem, KapiChecklistLabels, KapiChecklistProps } from "./KapiChecklist";
export {
  /** @deprecated Interno; usa `KapiChecklist` en su lugar. Se quita en 1.0. */
  checklistBulkState,
  /** @deprecated Interno, se quita en 1.0. */
  checklistItemText,
  /** @deprecated Interno; usa `KapiChecklist` en su lugar. Se quita en 1.0. */
  filterChecklistItems,
  /** @deprecated Interno; usa `KapiChecklist` en su lugar. Se quita en 1.0. */
  orderedChecklistValue,
  /** @deprecated Interno; usa `KapiChecklist` en su lugar. Se quita en 1.0. */
  setChecklistItems
} from "./checklistLogic";
export {
  KapiCheckCard,
  /** @deprecated Interno, se quita en 1.0. */
  checkCardClasses
} from "./KapiCheckCard";
export type { KapiCheckCardProps } from "./KapiCheckCard";
export {
  KapiSelect,
  /** @deprecated Interno, se quita en 1.0. */
  selectClasses,
  DEFAULT_SELECT_LABELS
} from "./KapiSelect";
export type { KapiSelectLabels, KapiSelectRenderContext } from "./KapiSelect";
export type {
  KapiSelectClassNames,
  KapiSelectProps,
  KapiSelectBaseProps,
  KapiSelectSingleProps,
  KapiSelectMultiProps,
  KapiSelectSize,
  KapiSelectVariant,
  KapiSelectOption,
  KapiSelectGroup,
  KapiSelectEntry
} from "./KapiSelect";
export { KapiCalendar } from "./KapiCalendar";
export { KapiDatePicker } from "./KapiDatePicker";
export {
  DEFAULT_CALENDAR_LABELS,
  DEFAULT_DATE_PATTERN,
  /** @deprecated Interno; usa `KapiEventCalendar` o `KapiDateRangePicker` en su lugar. Se quita en 1.0. */
  calendarNames,
  /** @deprecated Interno; usa `KapiDatePicker` o `KapiDateRangePicker` en su lugar. Se quita en 1.0. */
  datePatternFor,
  /** @deprecated Interno; usa `KapiCalendar` o `KapiDatePicker` en su lugar. Se quita en 1.0. */
  localizedCalendarLabels,
  /** @deprecated Interno; usa `KapiCalendar` o `KapiEventCalendar` en su lugar. Se quita en 1.0. */
  monthTitle
} from "./datePickerLogic";
export type {
  KapiCalendarLabels,
  KapiCalendarNames,
  KapiDatePart,
  KapiDatePattern,
  KapiDatePickerVariant
} from "./datePickerLogic";
export type { KapiCalendarProps } from "./KapiCalendar";
export type { KapiDatePickerProps, KapiDatePickerMode } from "./KapiDatePicker";
export { KapiDateRangePicker, DEFAULT_DATE_RANGE_LABELS } from "./KapiDateRangePicker";
export type {
  KapiDateRange,
  KapiDateRangePickerProps,
  KapiDateRangePickerLabels
} from "./KapiDateRangePicker";
export { KapiDniInput, KapiCuitInput, KapiCurrencyInput, DEFAULT_CUIT_INPUT_LABELS } from "./KapiMaskedInput";
export type {
  KapiDniInputProps,
  KapiCuitInputLabels,
  KapiCuitInputProps,
  KapiCurrencyInputProps
} from "./KapiMaskedInput";
export {
  cuitCheckDigit,
  formatCuit,
  formatCurrency,
  formatDni,
  isValidCuit,
  parseCurrency
} from "./maskLogic";
export { KapiFileUpload, DEFAULT_FILE_UPLOAD_LABELS } from "./KapiFileUpload";
export type { KapiFileUploadProps, KapiFileUploadLabels } from "./KapiFileUpload";
export { KapiSegmented } from "./KapiSegmented";
export type {
  KapiSegmentedColor,
  KapiSegmentedTone,
  KapiSegmentedItem,
  KapiSegmentedProps,
  KapiSegmentedSize,
  KapiSegmentedVariant
} from "./KapiSegmented";
export {
  KapiTextarea,
  /** @deprecated Interno, se quita en 1.0. */
  textareaClasses
} from "./KapiTextarea";
export type { KapiTextareaFieldProps } from "./KapiTextarea";
export {
  KapiSlider,
  /** @deprecated Interno, se quita en 1.0. */
  sliderClasses
} from "./KapiSlider";
export type { KapiSliderProps, KapiSliderTone } from "./KapiSlider";
export {
  KapiNumberStepper,
  /** @deprecated Interno, se quita en 1.0. */
  stepperClasses,
  DEFAULT_NUMBER_STEPPER_LABELS
} from "./KapiNumberStepper";
export type { KapiNumberStepperProps, KapiNumberStepperLabels } from "./KapiNumberStepper";
export {
  KapiTagInput,
  /** @deprecated Interno, se quita en 1.0. */
  tagInputClasses,
  DEFAULT_TAG_INPUT_LABELS
} from "./KapiTagInput";
export type { KapiTagInputProps, KapiTagInputLabels, KapiTagInputSize } from "./KapiTagInput";
export {
  KapiRating,
  DEFAULT_RATING_LABELS,
  /** @deprecated Interno, se quita en 1.0. */
  ratingClasses
} from "./KapiRating";
export type { KapiRatingLabels, KapiRatingProps, KapiRatingSize } from "./KapiRating";
export { KapiAutocomplete, DEFAULT_AUTOCOMPLETE_LABELS } from "./KapiAutocomplete";
export type {
  KapiAutocompleteLabels,
  KapiAutocompleteProps,
  KapiAutocompleteRenderContext
} from "./KapiAutocomplete";
export { KapiSearchChip, DEFAULT_SEARCH_CHIP_LABELS } from "./KapiSearchChip";
export type { KapiSearchChipLabels, KapiSearchChipProps } from "./KapiSearchChip";
export { KapiFacetedSearch, DEFAULT_FACETED_SEARCH_LABELS } from "./KapiFacetedSearch";
export type { KapiFacetedSearchLabels, KapiFacetedSearchProps } from "./KapiFacetedSearch";
export {
  /** @deprecated Interno; usa `KapiFacetedSearch` en su lugar. Se quita en 1.0. */
  facetKeyAction,
  /** @deprecated Interno; usa `KapiFacetedSearch` en su lugar. Se quita en 1.0. */
  facetMenuItems,
  /** @deprecated Interno; usa `KapiFacetedSearch` en su lugar. Se quita en 1.0. */
  facetOperators,
  parseDateRangeValue,
  /** @deprecated Interno; usa `KapiFacetedSearch` en su lugar. Se quita en 1.0. */
  toDateRangeValue,
  /** @deprecated Interno; usa `KapiFacetedSearch` en su lugar. Se quita en 1.0. */
  toDateValue
} from "./facetedSearchLogic";
export type {
  KapiFacet,
  KapiFacetChip,
  KapiFacetKind,
  KapiFacetOption,
  KapiFacetKeyAction,
  KapiFacetMenuItem,
  KapiFacetOperator
} from "./facetedSearchLogic";
export { KapiPropsForm } from "./KapiPropsForm";
export type {
  KapiPropsFormField,
  KapiPropsFormProps,
  KapiPropsFormValue,
  KapiPropsFormValues
} from "./KapiPropsForm";
export {
  initialPropsFormValues,
  isPropsFormFieldEmpty,
  missingPropsFormFields,
  reconcilePropsFormValues
} from "./propsFormLogic";
export { bindField } from "./formBridgeLogic";
export type {
  KapiCheckedFieldProps,
  KapiEventFieldProps,
  KapiFieldMode,
  KapiFieldSource,
  KapiValueFieldProps
} from "./formBridgeLogic";
