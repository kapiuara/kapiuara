import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

export type RenderKapiResult = RenderResult & { user: ReturnType<typeof userEvent.setup> };

/**
 * Monta dentro de una raíz `.kapi`, que es donde la app pone el recorrido (los controles de
 * `@kapiuara/ui` la buscan para sus portales), y devuelve las utilidades de testing-library + `user`.
 */
export const renderKapi = (
  ui: ReactElement,
  options: Omit<RenderOptions, "container"> = {}
): RenderKapiResult => {
  const user = userEvent.setup();
  const container = document.body.appendChild(document.createElement("div"));
  container.className = "kapi";
  return { ...render(ui, { ...options, container }), user };
};
