// Setup de vitest para los tests DOM (*.test.tsx). Los polyfills van primero: deben
// existir antes de que se cargue react-dom (vía testing-library).
import "./src/test/polyfills";
import "./src/test/axe";
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { resetMatchMedia } from "./src/test/matchMedia";

/*
 * testing-library detecta fake timers sólo si existe un global `jest`: sin esto, con
 * `vi.useFakeTimers()` su asyncWrapper espera un setTimeout(0) falso y `user.*` se cuelga.
 * Con el shim avanza el reloj falso por su cuenta.
 */
(globalThis as { jest?: unknown }).jest = {
  advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms)
};

/* Sin `globals: true` testing-library no limpia solo: desmontar entre tests. */
afterEach(() => {
  cleanup();
  resetMatchMedia();
});
