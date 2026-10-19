// Setup de vitest para los tests DOM (*.test.tsx). Los polyfills van primero: deben
// existir antes de que se cargue react-dom (vía testing-library).
import "./src/test/polyfills";
import "./src/test/axe";
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { resetMatchMedia } from "./src/test/matchMedia";

/* Sin `globals: true` testing-library no limpia solo: desmontar entre tests. */
afterEach(() => {
  cleanup();
  resetMatchMedia();
});
