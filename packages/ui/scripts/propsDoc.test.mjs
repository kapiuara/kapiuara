import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { createProgramFromSources, extractPropsDoc } from "./propsDoc.mjs";

// In-memory fixtures live next to the real package so `react` types resolve from node_modules.
// (`new URL` is jsdom's here, so build the path with node:path.)
const ROOT = join(import.meta.dirname, "..", "__props_fixture__") + "/";

const docFor = (files) => {
  const sources = Object.fromEntries(Object.entries(files).map(([name, text]) => [ROOT + name, text]));
  const program = createProgramFromSources(sources);
  return extractPropsDoc(program, ROOT + "index.ts", { root: ROOT });
};

const component = (doc, name) => {
  const found = doc.components.find((c) => c.name === name);
  if (!found) throw new Error(`missing ${name}: ${doc.components.map((c) => c.name).join(", ")}`);
  return found;
};

const prop = (comp, name) => comp.props.find((p) => p.name === name);

const BUTTON = `
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type KapiuaraButtonVariant = "default" | "primary";

export type KapiuaraButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Visual style. */
  variant?: KapiuaraButtonVariant;
  /**
   * Control scale.
   * @default "md"
   */
  size?: "sm" | "md" | "lg";
  /** Old flag. @deprecated Use \`variant\` instead. */
  bordered?: boolean;
  /** Required label. */
  label: ReactNode;
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
};

/** Base button. */
export const KapiuaraButton = ({ variant = "default", size, bordered = false, label, type = "button", ...rest }: KapiuaraButtonProps) => {
  void size; void bordered; void label; void type; void variant;
  return <button {...rest} />;
};

export const buttonClasses = (v: string) => v;
`;

describe("extractPropsDoc", () => {
  it("documents own props only and summarizes the native passthrough in one entry", () => {
    const doc = docFor({ "index.ts": `export * from "./Button";`, "Button.tsx": BUTTON });
    const button = component(doc, "KapiuaraButton");

    expect(button.description).toBe("Base button.");
    expect(button.file).toBe("Button.tsx");
    expect(button.props.map((p) => p.name)).toEqual([
      "variant",
      "size",
      "bordered",
      "label",
      "children",
      "ref"
    ]);
    expect(button.native).not.toBeNull();
    expect(button.native.count).toBeGreaterThan(20);
    // The element-specific interface leads the summary.
    expect(button.native.sources[0]).toBe("ButtonHTMLAttributes");
    expect(button.native.sources).toContain("AriaAttributes");
    // A native attribute never appears as its own row.
    expect(prop(button, "onClick")).toBeUndefined();
    expect(prop(button, "type")).toBeUndefined();
  });

  it("reads type text, required flag, JSDoc, @default, destructuring default and @deprecated", () => {
    const doc = docFor({ "index.ts": `export * from "./Button";`, "Button.tsx": BUTTON });
    const button = component(doc, "KapiuaraButton");

    expect(prop(button, "variant")).toEqual({
      name: "variant",
      type: "KapiuaraButtonVariant",
      required: false,
      default: '"default"',
      description: "Visual style.",
      deprecated: null
    });
    expect(prop(button, "size")).toMatchObject({
      type: '"sm" | "md" | "lg"',
      default: '"md"',
      description: "Control scale."
    });
    expect(prop(button, "bordered")).toMatchObject({
      default: "false",
      deprecated: "Use `variant` instead."
    });
    expect(prop(button, "label")).toMatchObject({ required: true, default: null, type: "ReactNode" });
    expect(prop(button, "ref")).toMatchObject({ type: "Ref<HTMLButtonElement>", description: "" });
  });

  it("drops an explicit `| undefined` (exactOptionalPropertyTypes) and its function parentheses", () => {
    const doc = docFor({
      "index.ts": `export * from "./Pick";`,
      "Pick.tsx": `
export type KapiuaraPickProps = {
  /** Picked id. */
  value?: string | undefined;
  /** Called on pick. */
  onPick?: ((id: string) => void) | undefined;
  /** Grouped union. */
  mode?: ("a" | "b") | ("c" | "d");
  /** Grupos con undefined explícito. */
  kind?: ("a" | "b") | ("c" | "d") | undefined;
};
export const KapiuaraPick = ({ value, onPick, mode, kind }: KapiuaraPickProps) => {
  void value; void onPick; void mode; void kind;
  return <span />;
};
`
    });
    const pick = component(doc, "KapiuaraPick");
    expect(prop(pick, "value")).toMatchObject({ type: "string" });
    expect(prop(pick, "onPick")).toMatchObject({ type: "(id: string) => void" });
    expect(prop(pick, "mode")).toMatchObject({ type: '("a" | "b") | ("c" | "d")' });
    // Sin el `| undefined` quedan dos grupos: los paréntesis externos no se quitan (no envuelven todo).
    expect(prop(pick, "kind")).toMatchObject({ type: '("a" | "b") | ("c" | "d")' });
  });

  it("keeps an own prop that shadows a native attribute", () => {
    const doc = docFor({
      "index.ts": `export * from "./Input";`,
      "Input.tsx": `
import type { InputHTMLAttributes } from "react";
export type KapiuaraInputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Adds the required asterisk. */
  required?: boolean;
};
export function KapiuaraInput({ required = false, ...rest }: KapiuaraInputProps) {
  return <input required={required} {...rest} />;
}
`
    });
    const input = component(doc, "KapiuaraInput");
    expect(input.props.map((p) => p.name)).toEqual(["required"]);
    expect(prop(input, "required")).toMatchObject({
      description: "Adds the required asterisk.",
      default: "false"
    });
    expect(input.native.sources[0]).toBe("InputHTMLAttributes");
  });

  it("lists only exported Kapiuara components (no hooks, helpers, objects, contexts or types)", () => {
    const doc = docFor({
      "index.ts": `export * from "./Button"; export * from "./misc";`,
      "Button.tsx": BUTTON,
      "misc.tsx": `
import { createContext } from "react";
export const useKapiuaraThing = () => 1;
export const kapiuaraToast = { info: (m: string) => m };
export const KAPIUARA_LIMIT = 3;
export const KapiuaraConfig = { a: 1 };
export type KapiuaraAlias = { a: string };
export const formatThing = (x: string) => x;
export const KapiuaraThemeContext = createContext<string>("light");
/** No props at all. */
export const KapiuaraEmptyThing = () => <hr />;
`
    });
    expect(doc.components.map((c) => c.name)).toEqual(["KapiuaraButton", "KapiuaraEmptyThing"]);
    expect(component(doc, "KapiuaraEmptyThing")).toMatchObject({ props: [], native: null });
  });

  it("merges union props: a prop is required only when every member requires it", () => {
    const doc = docFor({
      "index.ts": `export * from "./Select";`,
      "Select.tsx": `
type Base = {
  /** Options to show. */
  options: string[];
};
// JSDoc only attaches to members of a multi-line type literal (same as the editor tooltip).
type Single = Base & {
  multiple?: false;
  /** Selected value. */
  value: string | null;
  onChange?: (value: string | null) => void;
};
type Multi = Base & {
  multiple: true;
  /** Selected values. */
  value: string[];
  onChange?: (value: string[]) => void;
};
export type KapiuaraSelectProps = Single | Multi;
export const KapiuaraSelect = (props: KapiuaraSelectProps) => {
  const { multiple = false } = props;
  return <select multiple={multiple} />;
};
`
    });
    const select = component(doc, "KapiuaraSelect");
    expect(select.props.map((p) => p.name)).toEqual(["options", "multiple", "value", "onChange"]);
    // Function types are parenthesized when joined so the union stays readable.
    expect(prop(select, "onChange").type).toBe(
      "((value: string | null) => void) | ((value: string[]) => void)"
    );
    expect(prop(select, "options")).toMatchObject({ required: true, type: "string[]" });
    expect(prop(select, "multiple")).toMatchObject({
      required: false,
      type: "false | true",
      default: "false"
    });
    expect(prop(select, "value")).toMatchObject({
      required: true,
      type: "string | null | string[]",
      description: "Selected value."
    });
    expect(select.native).toBeNull();
  });

  it("merges the props of every call signature of an overloaded component", () => {
    const doc = docFor({
      "index.ts": `export * from "./Field";`,
      "Field.tsx": `
import type { ReactElement } from "react";
type InputProps = {
  /** Single line. */
  multiline?: false;
  size?: number;
};
type AreaProps = { multiline: true; rows?: number };
type KapiuaraFieldComponent = {
  (props: InputProps): ReactElement;
  (props: AreaProps): ReactElement;
};
const Impl = (props: InputProps | AreaProps) => <input data-x={String(props.multiline)} />;
/** Text field. */
export const KapiuaraField = Impl as KapiuaraFieldComponent;
`
    });
    const field = component(doc, "KapiuaraField");
    expect(field.props.map((p) => p.name)).toEqual(["multiline", "size", "rows"]);
    expect(prop(field, "multiline")).toMatchObject({ required: false, description: "Single line." });
    expect(field.description).toBe("Text field.");
  });

  it("sorts components by name", () => {
    const doc = docFor({
      "index.ts": `export * from "./B"; export * from "./A";`,
      "A.tsx": `export const KapiuaraAlpha = (_: { a?: string }) => null;`,
      "B.tsx": `export function KapiuaraBeta(_: { b?: string }) { return null; }`
    });
    expect(doc.components.map((c) => c.name)).toEqual(["KapiuaraAlpha", "KapiuaraBeta"]);
  });
});
