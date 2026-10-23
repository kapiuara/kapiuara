import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import userEvent, { type Options as UserEventOptions } from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { KapiuaraThemeContext, themeRootStyle, useKapiuaraThemeState } from "../hooks/useKapiuaraTheme";

export type RenderKapiuaraOptions = Omit<RenderOptions, "container" | "wrapper"> & {
  /**
   * Monta con estado de tema real (`useKapiuaraThemeState` + `KapiuaraThemeContext`), como
   * hace `KapiuaraShell`. Sin esto, el contenedor es un `.kapiuara` pelado.
   */
  withTheme?: boolean;
  /** Opciones de `userEvent.setup()` (p. ej. `advanceTimers` con fake timers). */
  user?: UserEventOptions;
};

export type RenderKapiuaraResult = RenderResult & { user: ReturnType<typeof userEvent.setup> };

const ThemedRoot = ({ children }: { children: ReactNode }) => {
  const state = useKapiuaraThemeState();
  return (
    <KapiuaraThemeContext.Provider value={state}>
      <div
        className="kapiuara"
        data-theme={state.theme}
        data-motion={state.motion === "reduced" ? "reduced" : undefined}
        style={themeRootStyle(state)}
      >
        {children}
      </div>
    </KapiuaraThemeContext.Provider>
  );
};

/**
 * Renderiza dentro de una raíz `.kapiuara` (los portales de overlays la resuelven
 * con `resolveKapiuaraRoot`) y devuelve las utilidades de testing-library + `user`.
 */
export const renderKapiuara = (
  ui: ReactElement,
  options: RenderKapiuaraOptions = {}
): RenderKapiuaraResult => {
  const { withTheme = false, user: userOptions, ...rest } = options;
  const user = userEvent.setup(userOptions);
  if (withTheme) return { ...render(ui, { ...rest, wrapper: ThemedRoot }), user };
  const container = document.body.appendChild(document.createElement("div"));
  container.className = "kapiuara";
  return { ...render(ui, { ...rest, container }), user };
};
