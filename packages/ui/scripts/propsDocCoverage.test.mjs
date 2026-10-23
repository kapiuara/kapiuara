import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { createProgramFromConfig, extractPropsDoc } from "./propsDoc.mjs";

// Guards the JSDoc convention: every own prop of every exported `Kapiuara*` component carries a
// description, so the demo's props reference never shows "Sin descripción (falta JSDoc)".
// The native-attributes passthrough is a summary line, not a prop, so it is not checked here.
// (`new URL` is jsdom's here, so build the paths with node:path.)
const PKG = join(import.meta.dirname, "..");
const SRC = join(PKG, "src") + "/";

describe("props reference coverage", () => {
  it("documents every own prop of every exported Kapiuara component", { timeout: 60_000 }, () => {
    const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
    const { components } = extractPropsDoc(program, join(SRC, "index.ts"), { root: SRC });

    expect(components.length).toBeGreaterThan(0);
    const missing = components.flatMap((c) =>
      c.props.filter((p) => !p.description).map((p) => `${c.name}.${p.name} (${c.file})`)
    );
    expect(missing).toEqual([]);
  });
});
