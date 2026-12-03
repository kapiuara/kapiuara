import type { KapiInstitutionPreset } from "@kapiuara/ui";

/*
 * The institution of the demo is made up on purpose. The library ships no institution (it belongs to
 * none): each one writes its preset in its own app, like this, and passes it to every root of its
 * systems. The fonts are the library's own Roboto, so the demo loads nothing else.
 */
const SANS = '"Roboto Variable", "Roboto", system-ui, sans-serif';

export const INSTITUCION_DEMO: KapiInstitutionPreset = {
  label: "Universidad de Ejemplo",
  accent: "#123a63",
  brand: {
    light: { bg: "#f6f4ef", card: "#ffffff", line: "#e5e8ed", ink: "#101c2e", font: SANS, fontHeading: SANS },
    dark: { bg: "#0c1727", card: "#14233b", line: "#233550", ink: "#e8edf5", font: SANS, fontHeading: SANS },
    radii: { control: "10px", box: "8px", surface: "18px" }
  }
};
