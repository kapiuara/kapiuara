// Barrel de la librería. Importá también los estilos: `import "<pkg>/styles.css"`.
import "./styles/index.css";

export * from "./components/inputs";
export * from "./components/overlays";
export * from "./components/data";
export * from "./components/display";
export * from "./components/chat";
export * from "./components/feedback";
export * from "./components/navigation";
export * from "./components/layout";
export * from "./components/locale";
export * from "./hooks";
export { withLabels } from "./components/labelsLogic";
export type { KapiLabelsOverride } from "./components/labelsLogic";
export type { KapiCustomTones, KapiFamilyTone, KapiTone, KapiToneName } from "./components/tone";
export type { KapiRender } from "./components/renderSlot";
// La escala de tamaños compartida: `size`, `gap`/`pad` y `width` de todos los componentes.
export type {
  KapiControlSize,
  KapiHeight,
  KapiHeightName,
  KapiSize,
  KapiSpace,
  KapiSpaceName,
  KapiWidth
} from "./components/scaleLogic";
// Override por partes: el catálogo de partes (contrato, ver `slotCatalog.ts`) y sus tipos.
export { KAPI_SLOTS } from "./components/slotCatalog";
export type { KapiClassNames, KapiSlotComponent, KapiSlotName } from "./components/slotCatalog";
export type { KapiCloseReason } from "./components/closeReason";
