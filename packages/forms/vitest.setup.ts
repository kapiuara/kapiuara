// Setup de los tests de componentes (`*.test.tsx`). Los polyfills van primero: tienen que existir
// antes de que cargue react-dom (vía testing-library).
import "./src/test/polyfills";
import "./src/test/axe";
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/* Sin `globals: true` testing-library no limpia solo: desmontar entre tests. */
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
