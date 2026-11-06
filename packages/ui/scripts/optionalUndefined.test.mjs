import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { createProgramFromConfig, createProgramFromSources, findPublicOptionalMembers } from "./propsDoc.mjs";

// Guards the `exactOptionalPropertyTypes` convention: an optional member of a public type is written
// `name?: T | undefined`. Without the `| undefined`, a consumer that enables the flag cannot write a
// wrapper that destructures the prop and forwards it (TS2375), because the destructured value is
// always `T | undefined`.
//
// "Public" is defined by reachability from the package barrel (`src/index.ts`), see
// `findPublicOptionalMembers` in propsDoc.mjs: every exported type alias / interface, the parameter
// and return types of every exported component, hook and helper (and of the methods of an exported
// object), and transitively every type declared in this package that those reference: item, option,
// column and config types, `Use*Options`, intersections such as `KapiRootProps`, and inline type
// literals inside them. Types from `node_modules` and types used only inside a function body are not
// public. The check asks the type checker, not the text, so an alias that already admits `undefined`
// counts.
// (`new URL` is jsdom's here, so build the paths with node:path.)
const PKG = join(import.meta.dirname, "..");
const SRC = join(PKG, "src") + "/";
const FIXTURE = join(PKG, "__optional_fixture__") + "/";

const membersOf = (files) => {
  const sources = Object.fromEntries(Object.entries(files).map(([name, text]) => [FIXTURE + name, text]));
  const program = createProgramFromSources(sources);
  return findPublicOptionalMembers(program, FIXTURE + "index.ts", { root: FIXTURE });
};

const offending = (members) => members.filter((m) => !m.includesUndefined).map((m) => `${m.owner}.${m.name}`);

describe("findPublicOptionalMembers", () => {
  it("flags an optional member without `undefined` and accepts the ones that admit it", () => {
    const members = membersOf({
      "index.ts": `
        type Maybe = string | undefined;
        export type KapiThingProps = {
          size?: "sm" | "md";
          tone?: "a" | "b" | undefined;
          onPick?: ((id: string) => void) | undefined;
          onDrop?: (id: string) => void | undefined;
          alias?: Maybe;
          loose?: unknown;
          required: string;
        };
      `
    });
    expect(members.map((m) => m.name)).toEqual(["size", "tone", "onPick", "onDrop", "alias", "loose"]);
    // `onDrop`: without parentheses the `undefined` belongs to the return type.
    expect(offending(members)).toEqual(["KapiThingProps.size", "KapiThingProps.onDrop"]);
  });

  it("checks optional mapped types too, and skips the ones that remove the modifier", () => {
    const members = membersOf({
      "index.ts": `
        type Labels = { open: string; close: string };
        export type Loose = { [K in keyof Labels]?: Labels[K] };
        export type Strict = { [K in keyof Labels]?: Labels[K] | undefined };
        export type Full = { [K in keyof Labels]-?: Labels[K] };
      `
    });
    expect(members.map((m) => `${m.owner}.${m.name}`)).toEqual([
      "Loose.[K in keyof Labels]",
      "Strict.[K in keyof Labels]"
    ]);
    expect(offending(members)).toEqual(["Loose.[K in keyof Labels]"]);
  });

  it("follows the types a public type references, including inline literals and extended interfaces", () => {
    const members = membersOf({
      "index.ts": `export { KapiList } from "./List"; export type { KapiListProps } from "./List";`,
      "List.tsx": `
        import type { HTMLAttributes } from "react";
        type Base = { id?: string };
        interface Item extends Base { label?: string; children?: readonly Item[] }
        type Internal = { never?: number };
        export type KapiListProps = HTMLAttributes<HTMLUListElement> & {
          items: readonly Item[];
          config?: { dense?: boolean } | undefined;
        };
        export const KapiList = (props: KapiListProps) => {
          const local: Internal = {};
          void local; void props;
          return null;
        };
      `
    });
    // Native attributes (HTMLAttributes) and the body-only `Internal` are not reported.
    expect(offending(members).sort()).toEqual([
      "Base.id",
      "Item.children",
      "Item.label",
      "KapiListProps.dense"
    ]);
  });

  it("covers the parameters of exported hooks, helpers and the methods of an exported object", () => {
    const members = membersOf({
      "index.ts": `
        type UseThingOptions = { enabled?: boolean };
        type ToastOptions = { duration?: number };
        type Result = { handle?: string };
        export const useThing = (options: UseThingOptions = {}): Result => { void options; return {}; };
        export function helper(input: { strict?: boolean }) { void input; }
        export const kapiToast = { show: (message: string, options?: ToastOptions) => { void message; void options; } };
      `
    });
    expect(offending(members).sort()).toEqual([
      "Result.handle",
      "ToastOptions.duration",
      "UseThingOptions.enabled",
      "helper.strict"
    ]);
  });
});

describe("public optional members", () => {
  it("every optional member of a public type admits `undefined`", { timeout: 60_000 }, () => {
    const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
    const members = findPublicOptionalMembers(program, join(SRC, "index.ts"), { root: SRC });

    // Sanity: the walk reaches props, item types and hook options, not just a handful of types.
    expect(members.length).toBeGreaterThan(1000);
    const missing = members
      .filter((m) => !m.includesUndefined)
      .map((m) => `${m.owner}.${m.name}: ${m.type} (${m.file}:${m.line})`);
    expect(missing).toEqual([]);
  });
});
