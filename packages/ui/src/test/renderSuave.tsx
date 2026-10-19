import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import userEvent, { type Options as UserEventOptions } from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { CapyThemeContext, themeRootStyle, useCapyThemeState } from "../hooks/useCapyTheme";

export type RenderSuaveOptions = Omit<RenderOptions, "container" | "wrapper"> & {
  /**
   * Monta con estado de tema real (`useCapyThemeState` + `CapyThemeContext`), como
   * hace `CapyShell`. Sin esto, el contenedor es un `.capy-suave` pelado.
   */
  withTheme?: boolean;
  /** Opciones de `userEvent.setup()` (p. ej. `advanceTimers` con fake timers). */
  user?: UserEventOptions;
};

export type RenderSuaveResult = RenderResult & { user: ReturnType<typeof userEvent.setup> };

const ThemedRoot = ({ children }: { children: ReactNode }) => {
  const state = useCapyThemeState();
  return (
    <CapyThemeContext.Provider value={state}>
      <div
        className="capy-suave"
        data-theme={state.theme}
        data-motion={state.motion === "reduced" ? "reduced" : undefined}
        style={themeRootStyle(state)}
      >
        {children}
      </div>
    </CapyThemeContext.Provider>
  );
};

/**
 * Renderiza dentro de una raíz `.capy-suave` (los portales de overlays la resuelven
 * con `resolveSuaveRoot`) y devuelve las utilidades de testing-library + `user`.
 */
export const renderSuave = (ui: ReactElement, options: RenderSuaveOptions = {}): RenderSuaveResult => {
  const { withTheme = false, user: userOptions, ...rest } = options;
  const user = userEvent.setup(userOptions);
  if (withTheme) return { ...render(ui, { ...rest, wrapper: ThemedRoot }), user };
  const container = document.body.appendChild(document.createElement("div"));
  container.className = "capy-suave";
  return { ...render(ui, { ...rest, container }), user };
};
