/**
 * Altos en px que NO escalan con la densidad, cada uno con el motivo. `controlHeights.test.ts` falla
 * ante un `height`/`min-height` en px (de más de 2.5px) que no esté derivado de `--kapi-ctl-h*` /
 * `--kapi-tap` ni figure acá, y ante una entrada que ya no existe. La clave es `archivo::selector`.
 * Los hairlines de 1/1.5/2px son crudos a propósito (CLAUDE.md) y el gate ni los mira.
 */
export const RAW_HEIGHT_REASONS: Record<string, string> = {
  glyph:
    "Un dibujo, no una caja de control: punto, muestra de leyenda, avatar, ícono de estado, número de paso o spinner. Su tamaño es el del arte, y escalarlo con la densidad deformaría la marca.",
  "form-glyph":
    "El arte de un checkbox, radio, switch o slider (la marca de 9px, la perilla, el riel). Está proporcionado al texto del campo y no a --kapi-ctl-h; la caja que se hace clic es la del campo.",
  "micro-target":
    "Ícono chico DENTRO de otro control o de una fila de alto fijo (cerrar, quitar, acción de fila, expandir). Conserva su tamaño visual a propósito y el objetivo táctil lo da el ::before invisible de touch.css; crecerlo con la densidad desbordaría la fila o el campo que lo aloja.",
  "fixed-geometry":
    "Geometría que no es un control: mínimo de contenido (una celda de calendario, las filas de un textarea), asa de resize, ancho de scrollbar, separador, botón flotante (FAB) o tarjeta de marca del rail. Pertenece al layout, no a la escala de controles.",
  "follow-up":
    "Botón suelto que SÍ debería derivar de --kapi-ctl-h* pero vive en una columna o cabecera de ancho fijo (strip del panel, cabecera del panel, reabrir el drawer), así que derivarlo reacomoda el layout y no es un cambio neutro. Pendiente: ver T7 en odd/tasks/libreria-reemplaza-los-fronts.md.",
  "mantine-compat":
    "Un valor de MANTINE, no de Kapi. La hoja opt-in `mantine-compat.css` existe para que un front " +
    "migrado conserve su aspecto anterior, así que por definición sus medidas NO salen de los tokens " +
    "de este design system ni deben escalar con `density`: tienen que seguir al sistema que se está " +
    "dejando atrás, o la migración cambia el diseño, que es justo lo que la hoja viene a evitar. " +
    "Está acotada a la clase que escribe el codemod, y se borra cuando el proyecto adopta el aspecto " +
    "de Kapi.",
  "wcag-target":
    'El piso de 24px de tamaño de destino de WCAG 2.5.8. NO es un tamaño del design system: es una constante del estándar, y por eso NO debe derivar de --kapi-ctl-h*. Si derivara, `density="compact"` lo bajaría de 24 y rompería el criterio justo donde el espacio ya es escaso, que es donde más importa. Va sobre el elemento CLICKEABLE, no sobre su variante de sólo lectura: un chip que no se puede tocar no es un destino y estirarlo sólo gasta alto.'
};

export const RAW_HEIGHTS: Record<string, string> = {
  "styles/mantine-compat.css::.kapi .kapi-btn.kapi-from-mantine": "mantine-compat",
  "styles/mantine-compat.css::.kapi .kapi-textarea.kapi-from-mantine": "mantine-compat",
  "styles/mantine-compat.css::.kapi .kapi-textarea--sm.kapi-from-mantine": "mantine-compat",
  "styles/mantine-compat.css::.kapi .kapi-inputbox.kapi-from-mantine": "mantine-compat",
  "styles/mantine-compat.css::.kapi .kapi-inputbox--sm.kapi-from-mantine": "mantine-compat",
  'styles/mantine-compat.css::.kapi .kapi-check.kapi-from-mantine input[type="checkbox"]': "mantine-compat",
  "styles/mantine-compat.css::.kapi .kapi-alert.kapi-from-mantine .kapi-alert__ico": "mantine-compat",
  "styles/kapi.css::*::-webkit-scrollbar": "fixed-geometry",
  "components/inputs/KapiFileUpload.css::.kapi-upload__ico": "glyph",
  "components/layout/KapiRail.css::.kapi-rail__brand": "fixed-geometry",
  "components/layout/KapiRail.css::.kapi-rail__avatar": "glyph",
  "components/layout/KapiRail.css::.kapi .kapi-rail__more-icon": "glyph",
  "components/display/KapiTimeline.css::.kapi-tl-dot": "glyph",
  "components/feedback/KapiFab.css::.kapi-fab": "fixed-geometry",
  "styles/kapi.css::.kapi-ctxslot__reopen": "follow-up",
  "components/navigation/ctxList.css::.kapi-ctxrec__av": "fixed-geometry",
  "styles/kapi.css::.kapi-modal__x": "micro-target",
  "components/overlays/KapiConfirm.css::.kapi-confirm__icon": "glyph",
  "styles/kapi.css::textarea.kapi-input": "fixed-geometry",
  'components/inputs/checkControl.css::.kapi-checkcard input[type="checkbox"]': "form-glyph",
  'components/inputs/checkControl.css::.kapi-checkcard input[type="checkbox"]:checked::after': "form-glyph",
  "components/inputs/checkControl.css::.kapi-switch": "form-glyph",
  "components/inputs/checkControl.css::.kapi-switch__track::before": "form-glyph",
  "components/feedback/KapiToastContainer.css::.kapi-toast__icon": "glyph",
  "styles/kapi.css::.kapi-spinner": "glyph",
  "styles/kapi.css::.kapi-spinner--sm": "glyph",
  "styles/kapi.css::.kapi-spinner--xs": "glyph",
  "styles/kapi.css::.kapi-spinner--lg": "glyph",
  "styles/kapi.css::.kapi-spinner--xl": "glyph",
  "components/overlays/KapiShapeSheet.css::.kapi-shape": "glyph",
  "components/overlays/KapiShapeSheet.css::.kapi-shape__close": "micro-target",
  "components/layout/KapiAccountMenu.css::.kapi-acct__av": "glyph",
  "components/data/KapiTable.css::.kapi .kapi-actcol__in button:not(.kapi-btn)": "micro-target",
  "components/display/KapiFlow.css::.kapi .kapi-flow": "fixed-geometry",
  "components/display/KapiFlow.css::.kapi .kapi-flow .react-flow__handle": "glyph",
  "components/display/KapiFlow.css::.kapi .kapi-flow .react-flow__minimap svg": "fixed-geometry",
  "components/navigation/KapiWizard.css::.kapi-step__dot": "glyph",
  "components/navigation/KapiWizard.css::.kapi-wz__num": "glyph",
  "components/feedback/KapiFab.css::.kapi-fab-main": "fixed-geometry",
  "components/feedback/KapiFab.css::.kapi-fab-act__btn": "fixed-geometry",
  "components/inputs/KapiRangeSlider.css::.kapi-slider__range": "form-glyph",
  "components/inputs/KapiRangeSlider.css::.kapi-slider__range::before": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__input": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__mark::before": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__input::-webkit-slider-runnable-track": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__input::-moz-range-track": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__input::-moz-range-progress": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__input::-webkit-slider-thumb": "form-glyph",
  "components/inputs/KapiSlider.css::.kapi-slider__input::-moz-range-thumb": "form-glyph",
  'components/inputs/KapiCheckCard.css::.kapi-checkcard input[type="radio"]': "form-glyph",
  "components/inputs/KapiChecklist.css::.kapi-checklist__box": "form-glyph",
  "components/inputs/KapiSelect.css::.kapisel__chip-x": "micro-target",
  "components/navigation/KapiCollapsiblePanel.css::.kapi-cpanel__stripbtn": "follow-up",
  "components/navigation/KapiCollapsiblePanel.css::.kapi-cpanel__fold": "follow-up",
  "components/navigation/KapiContextPanel.css::.kapi-ctxpanel__resize::after": "fixed-geometry",
  "components/navigation/ctxSlot.css::.kapi-ctxslot__resize::after": "fixed-geometry",
  "components/navigation/MiniNavItem.css::.kapi-ctxitem__initial": "glyph",
  "components/navigation/KapiNavBadge.css::.kapi-badge.kapi-navbadge--corner": "glyph",
  "components/navigation/KapiNavBadge.css::.kapi-badge.kapi-navbadge--dot": "glyph",
  "components/navigation/KapiNavBadge.css::.kapi-badge.kapi-navbadge--corner.kapi-navbadge--dot": "glyph",
  "components/data/KapiLineChart.css::.kapi-linechart__swatch": "glyph",
  "components/data/KapiLineChart.css::.kapi-linechart__dotwrap": "glyph",
  "components/data/KapiTable.css::.kapi-expandcol__btn": "micro-target",
  "components/data/KapiTable.css::.kapi-tablefoot__page": "fixed-geometry",
  "components/data/KapiEventCalendar.css::.kapi-evcal__day": "fixed-geometry",
  "components/data/KapiEventCalendar.css::.kapi-evcal__day.is-today .kapi-evcal__daynum": "glyph",
  "components/data/KapiEventCalendar.css::.kapi-evcal__dot": "glyph",
  "components/data/KapiEventCalendar.css::.kapi-evcal__ev--sigue": "wcag-target",
  "components/data/KapiEventCalendar.css::button.kapi-evcal__ev": "wcag-target",
  "components/data/KapiPivot.css::.kapi-pivot__toggle": "wcag-target",
  "components/data/KapiPivot.css::.kapi-pivot__sort": "wcag-target",
  "components/data/KapiEventCalendar.css::.kapi-evcal__more": "wcag-target",
  "components/data/KapiEventCalendar.css::button.kapi-evcal__daynum": "wcag-target",
  "components/data/KapiEventCalendar.css::button.kapi-evcal__mini-day": "wcag-target",
  "components/data/KapiBarChart.css::.kapi-barchart__swatch": "glyph",
  "components/data/KapiSparkline.css::.kapi-sparkline__last": "glyph",
  // La muestra de color de la leyenda y el punto de la nube: glifos de dato. Crecer con la
  // densidad movería los puntos respecto de sus ejes, que es mentir sobre su valor.
  "components/data/KapiScatterChart.css::.kapi-scatterchart__swatch": "glyph",
  "components/data/KapiScatterChart.css::.kapi-scatterchart__dotwrap": "glyph",
  "components/data/KapiHeatmap.css::.kapi-heatmap__swatch": "glyph",
  "components/chat/chat.css::.kapi-typing__dot": "glyph",
  "components/overlays/KapiOffcanvas.css::.kapi-offc__resize::after": "fixed-geometry",
  "components/feedback/KapiUnsavedBar.css::.kapi .kapi-unsaved-bar__dot": "glyph",
  "components/feedback/KapiAlert.css::.kapi-alert__ico--custom": "glyph",
  "components/feedback/KapiFab.css::.kapi .kapi-fab-panel__close": "follow-up",
  "components/feedback/KapiEmpty.css::.kapi-empty__icon": "glyph",
  // El punto de la línea de tiempo con un ícono adentro: es un glifo decorativo del riel
  // (`aria-hidden`), no un control. Crecer con la densidad le movería la línea al texto.
  "components/display/KapiTimeline.css::.kapi-timeline__rail .kapi-tl-dot:not(:empty)": "glyph",
  "components/display/KapiBadge.css::.kapi-badge__dot": "glyph",
  "components/display/KapiAvatar.css::.kapi-avatar": "glyph",
  "components/display/KapiAvatar.css::.kapi-avatar--sm": "glyph",
  "components/display/KapiAvatar.css::.kapi-avatar--lg": "glyph",
  "components/display/KapiAvatar.css::.kapi-avatar--xs": "glyph",
  "components/display/KapiAvatar.css::.kapi-avatar--xl": "glyph",
  "components/display/KapiTag.css::.kapi-tag__remove": "micro-target",
  "components/display/KapiTag.css::.kapi-tag--sm .kapi-tag__remove": "micro-target",
  "components/display/KapiTag.css::.kapi-tag--xs .kapi-tag__remove": "micro-target",
  "components/layout/KapiRail.css::.kapi-rail__sep": "fixed-geometry",
  "components/layout/KapiAccessCard.css::.kapi-accesscard__icon": "glyph",
  "components/layout/notificationItem.css::.kapi-bell__dot": "glyph"
};
