import { KAPI_ACCENTS, type KapiAccentName } from "../../hooks/accentLogic";
import { formatHex, parseColor } from "../../hooks/colorLogic";

/** The presets `KapiAccentPicker` offers, in the library's order. */
export const ACCENT_PICKER_PRESETS = Object.keys(KAPI_ACCENTS) as readonly KapiAccentName[];

/** What the person's stored accent (`useKapiTheme().accent`) selects in the picker. */
export type KapiAccentPickerSelection =
  { kind: "default" } | { kind: "preset"; name: KapiAccentName } | { kind: "custom"; hex: string };

const isPreset = (value: string): value is KapiAccentName => Object.hasOwn(KAPI_ACCENTS, value);

/**
 * The option a stored accent selects. A value kapiuara cannot read is not applied by the root, so
 * the page shows the system's colour and the picker says so.
 */
export const accentPickerSelection = (accent: string): KapiAccentPickerSelection => {
  if (!accent) return { kind: "default" };
  if (isPreset(accent)) return { kind: "preset", name: accent };
  const rgb = parseColor(accent);
  return rgb ? { kind: "custom", hex: formatHex(rgb) } : { kind: "default" };
};

/**
 * Value for the native colour input, which always needs a `#rrggbb`: the person's own colour, or
 * the chosen preset (so the input opens on the colour that shows), or the first preset.
 */
export const customColorValue = (accent: string): string => {
  const selection = accentPickerSelection(accent);
  if (selection.kind === "custom") return selection.hex;
  return KAPI_ACCENTS[selection.kind === "preset" ? selection.name : ACCENT_PICKER_PRESETS[0]!];
};
