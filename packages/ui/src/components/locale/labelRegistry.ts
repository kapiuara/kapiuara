// Registro de textos del DS: una clave por componente (o familia) con copy propio.
import type { CapyTableLabels } from "../data/CapyTable";
import type { CapyTableFilterLabels } from "../data/CapyTableFilter";
import type { CapyPaginationLabels } from "../data/CapyPagination";
import type { CapyBulkBarLabels } from "../feedback/CapyBulkBar";
import type { CapyUnsavedBarLabels } from "../feedback/CapyUnsavedBar";
import type { CapyOfflineBannerLabels } from "../feedback/CapyOfflineBanner";
import type { CapyTourLabels } from "../feedback/CapyTour";
import type { CountdownLabels } from "../feedback/countdownLogic";
import type { CapyDateRangePickerLabels } from "../inputs/CapyDateRangePicker";
import type { CapyFacetedSearchLabels } from "../inputs/CapyFacetedSearch";
import type { CapySelectLabels } from "../inputs/CapySelect";
import type { CapyNumberStepperLabels } from "../inputs/CapyNumberStepper";
import type { CapyFileUploadLabels } from "../inputs/CapyFileUpload";
import type { CapyInputLabels } from "../inputs/CapyInput";
import type { CapyContextSlotLabels } from "../layout/CapyContextSlot";
import type { CapyAccountMenuLabels } from "../layout/CapyAccountMenu";
import type { CapyOffcanvasLabels } from "../overlays/CapyOffcanvas";
import type { CapyPhotoViewLabels } from "../overlays/CapyPhotoView";
import type { CapyShapeSheetLabels } from "../overlays/CapyShapeSheet";
import type { CapySplitModalLabels } from "../overlays/CapySplitModal";
import type { CapyContextPanelLabels } from "../navigation/CapyContextPanel";

/**
 * Clave → tipo de los textos de cada componente. Es una `interface` a propósito: una app puede
 * sumar sus propias claves por module augmentation (`declare module "@capy/ui" { interface
 * CapyLabelRegistry { … } }`) y usar `useLabels` en sus componentes.
 * `calendar` lo comparten `CapyDatePicker` y `CapyDateRangePicker` (este suma `pickStart`/`pickEnd`).
 */
export interface CapyLabelRegistry {
  accountMenu: CapyAccountMenuLabels;
  bulkBar: CapyBulkBarLabels;
  calendar: CapyDateRangePickerLabels;
  contextPanel: CapyContextPanelLabels;
  contextSlot: CapyContextSlotLabels;
  countdown: CountdownLabels;
  facetedSearch: CapyFacetedSearchLabels;
  fileUpload: CapyFileUploadLabels;
  input: CapyInputLabels;
  numberStepper: CapyNumberStepperLabels;
  offcanvas: CapyOffcanvasLabels;
  offlineBanner: CapyOfflineBannerLabels;
  pagination: CapyPaginationLabels;
  photoView: CapyPhotoViewLabels;
  select: CapySelectLabels;
  shapeSheet: CapyShapeSheetLabels;
  splitModal: CapySplitModalLabels;
  table: CapyTableLabels;
  tableFilter: CapyTableFilterLabels;
  tour: CapyTourLabels;
  unsavedBar: CapyUnsavedBarLabels;
}

/** Overrides por clave que recibe el provider: cada uno parcial. */
export type CapyLabelOverrides = { [K in keyof CapyLabelRegistry]?: Partial<CapyLabelRegistry[K]> };
