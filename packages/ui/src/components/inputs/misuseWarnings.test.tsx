import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiTabs } from "../navigation/KapiTabs";
import { firstDuplicate, isMuted } from "./misuseWarnings";

describe("firstDuplicate", () => {
  it("encuentra el primer repetido, y distingue mayúsculas", () => {
    expect(firstDuplicate(["a", "b", "a"])).toEqual({ value: "a" });
    expect(firstDuplicate(["a", "A"])).toBeNull();
    expect(firstDuplicate([])).toBeNull();
  });

  it("envuelve el valor, así un `undefined` repetido no se confunde con «no hay»", () => {
    expect(firstDuplicate([undefined, undefined])).toEqual({ value: undefined });
    expect(firstDuplicate([undefined])).toBeNull();
  });
});

describe("isMuted", () => {
  const base = { controlled: true, hasOnChange: false };
  it("mudo sólo si está controlado y sin `onChange`", () => {
    expect(isMuted(base)).toBe(true);
    expect(isMuted({ ...base, hasOnChange: true })).toBe(false);
    expect(isMuted({ ...base, controlled: false })).toBe(false);
  });

  it("pedir sólo lectura o deshabilitado es explícito: ahí no avisa", () => {
    expect(isMuted({ ...base, readOnly: true })).toBe(false);
    expect(isMuted({ ...base, disabled: true })).toBe(false);
  });
});

describe("avisos de mal uso (a través de los componentes)", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  const dicho = () => warn.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");

  it("KapiSelect avisa de dos opciones con el mismo valor", () => {
    renderKapi(
      <KapiSelect
        label="Sede"
        defaultValue="x"
        options={[
          { value: "x", label: "Uno" },
          { value: "x", label: "Dos" }
        ]}
      />
    );
    expect(dicho()).toMatch(/KapiSelect: hay dos opciones con el mismo valor \("x"\)/);
  });

  it("KapiSelect avisa de `value` sin `onChange`", () => {
    renderKapi(<KapiSelect label="Sede" value="x" options={[{ value: "x", label: "Uno" }]} />);
    expect(dicho()).toMatch(/KapiSelect: tiene `value` pero no `onChange`/);
  });

  it("no avisa cuando está bien usado", () => {
    renderKapi(
      <KapiSelect
        label="Sede"
        value="x"
        onChange={() => {}}
        options={[
          { value: "x", label: "Uno" },
          { value: "y", label: "Dos" }
        ]}
      />
    );
    expect(dicho()).toBe("");
  });

  it("no avisa si se pidió sólo lectura: eso es explícito", () => {
    renderKapi(<KapiSelect label="Sede" value="x" readOnly options={[{ value: "x", label: "Uno" }]} />);
    expect(dicho()).toBe("");
  });

  it("KapiTabs y KapiSegmented avisan de ids repetidos", () => {
    renderKapi(
      <KapiTabs
        items={[
          { id: "a", label: "A" },
          { id: "a", label: "Otra A" }
        ]}
      />
    );
    expect(dicho()).toMatch(/KapiTabs: hay dos opciones con el mismo valor \("a"\)/);
    warn.mockClear();

    renderKapi(
      <KapiSegmented
        items={[
          { id: "b", label: "B" },
          { id: "b", label: "Otra B" }
        ]}
      />
    );
    expect(dicho()).toMatch(/KapiSegmented: hay dos opciones con el mismo valor \("b"\)/);
  });

  it("avisa una sola vez por instancia, aunque vuelva a dibujarse", () => {
    const { rerender } = renderKapi(
      <KapiSelect label="Sede" value="x" options={[{ value: "x", label: "Uno" }]} />
    );
    rerender(<KapiSelect label="Sede" value="x" options={[{ value: "x", label: "Uno" }]} />);
    rerender(<KapiSelect label="Sede" value="y" options={[{ value: "y", label: "Dos" }]} />);
    expect(warn.mock.calls).toHaveLength(1);
  });
});
