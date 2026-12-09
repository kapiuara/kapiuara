import type { KapiInstitutionPreset } from "../hooks/institutionLogic";

/*
 * Two made-up institutions for tests and examples. The library ships none of its own (it belongs to
 * no institution), so every test that needs the institution layer brings one of these.
 */

const SANS = '"Inter Variable", "Inter", system-ui, sans-serif';
const HEADING = '"Fraunces Variable", "Fraunces", Georgia, serif';

/** Warm page, navy ink, a serif for headings and rounded controls. */
export const EXAMPLE_UNIVERSITY = {
  label: "Universidad de Ejemplo",
  accent: "#123a63",
  brand: {
    light: {
      bg: "#f6f4ef",
      card: "#ffffff",
      line: "#e5e8ed",
      ink: "#101c2e",
      font: SANS,
      fontHeading: HEADING
    },
    dark: {
      bg: "#0c1727",
      card: "#14233b",
      line: "#233550",
      ink: "#e8edf5",
      font: SANS,
      fontHeading: HEADING
    },
    radii: { control: "10px", box: "8px", surface: "18px" }
  }
} satisfies KapiInstitutionPreset;

/** Cool page, green ink, one sans for everything and tighter radii. */
export const EXAMPLE_INSTITUTE = {
  label: "Instituto de Ejemplo",
  accent: "teal",
  brand: {
    light: { bg: "#f2f6f5", card: "#ffffff", line: "#dde7e4", ink: "#10231f", font: SANS, fontHeading: SANS },
    dark: { bg: "#0a1917", card: "#112624", line: "#1f3a36", ink: "#e7f1ef", font: SANS, fontHeading: SANS },
    radii: { control: "6px", box: "4px", surface: "12px" }
  }
} satisfies KapiInstitutionPreset;

export const EXAMPLE_INSTITUTIONS = { university: EXAMPLE_UNIVERSITY, institute: EXAMPLE_INSTITUTE };
