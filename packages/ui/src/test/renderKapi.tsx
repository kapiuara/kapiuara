import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import userEvent, { type Options as UserEventOptions } from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { KapiThemeContext, themeRootStyle, useKapiThemeState } from "../hooks/useKapiTheme";

export type RenderKapiOptions = Omit<RenderOptions, "container" | "wrapper"> & {
  /**
   * Monta con estado de tema real (`useKapiThemeState` + `KapiThemeContext`), como
   * hace `KapiShell`. Sin esto, el contenedor es un `.kapi` pelado.
   */
  withTheme?: boolean;
  /** Opciones de `userEvent.setup()` (p. ej. `advanceTimers` con fake timers). */
  user?: UserEventOptions;
};

export type RenderKapiResult = RenderResult & { user: ReturnType<typeof userEvent.setup> };

const ThemedRoot = ({ children }: { children: ReactNode }) => {
  const state = useKapiThemeState();
  return (
    <KapiThemeContext.Provider value={state}>
      <div
        className="kapi"
        data-theme={state.theme}
        data-motion={state.motion === "reduced" ? "reduced" : undefined}
        style={themeRootStyle(state)}
      >
        {children}
      </div>
    </KapiThemeContext.Provider>
  );
};

/**
 * Renderiza dentro de una raíz `.kapi` (los portales de overlays la resuelven
 * con `resolveKapiRoot`) y devuelve las utilidades de testing-library + `user`.
 */
export const renderKapi = (ui: ReactElement, options: RenderKapiOptions = {}): RenderKapiResult => {
  const { withTheme = false, user: userOptions, ...rest } = options;
  const user = userEvent.setup(userOptions);
  if (withTheme) return { ...render(ui, { ...rest, wrapper: ThemedRoot }), user };
  const container = document.body.appendChild(document.createElement("div"));
  container.className = "kapi";
  return { ...render(ui, { ...rest, container }), user };
};
