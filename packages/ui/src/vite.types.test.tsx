import type { Plugin, PluginOption, UserConfig } from "vite";
import { describe, expectTypeOf, it } from "vitest";
import { kapiThemeBoot } from "./vite";

// El plugin se tipa estructuralmente (la librería no importa `vite`): esto fija que igual encaja
// donde Vite lo espera, en `plugins` de un `vite.config.ts`.
describe("kapiThemeBoot · tipos", () => {
  it("es un Plugin de Vite y entra en `plugins`", () => {
    expectTypeOf(kapiThemeBoot()).toExtend<Plugin>();
    expectTypeOf(kapiThemeBoot({ namespace: "miapp" })).toExtend<PluginOption>();
    const config: UserConfig = { plugins: [kapiThemeBoot()] };
    expectTypeOf(config).toExtend<UserConfig>();
  });
});
