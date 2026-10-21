import { describe, expect, expectTypeOf, it } from "vitest";
import { CapySelect } from "./CapySelect";

// Test de tipos: lo verifica `tsc --noEmit` (pnpm typecheck). Los `@ts-expect-error` fallan
// la compilación si el error que esperan deja de existir. Los elementos no se montan.

const options = [
  { value: "a", label: "Alfa" },
  { value: "b", label: "Beta" }
];

describe("CapySelect onChange tipado por `multiple`", () => {
  it("simple: onChange recibe string | null", () => {
    const el = (
      <CapySelect
        options={options}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<string | null>();
        }}
      />
    );
    expect(el).toBeTruthy();
  });

  it("múltiple: onChange recibe string[]", () => {
    const el = (
      <CapySelect
        multiple
        options={options}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<string[]>();
        }}
      />
    );
    expect(el).toBeTruthy();
  });

  it("acepta setters de estado sin casts", () => {
    const setOne = (_v: string | null) => {};
    const setMany = (_v: string[]) => {};
    const els = [
      <CapySelect key="1" options={options} value="a" onChange={setOne} />,
      <CapySelect key="2" multiple options={options} value={["a"]} onChange={setMany} />
    ];
    expect(els).toHaveLength(2);
  });

  it("rechaza mezclar el modo con el tipo de valor", () => {
    const els = [
      // @ts-expect-error simple no admite un arreglo como valor.
      <CapySelect key="1" options={options} value={["a"]} />,
      // @ts-expect-error múltiple no admite un string suelto como valor.
      <CapySelect key="2" multiple options={options} value="a" />,
      // @ts-expect-error un handler de arreglo no sirve para el modo simple.
      <CapySelect key="3" options={options} onChange={(_v: string[]) => {}} />
    ];
    expect(els).toHaveLength(3);
  });

  it("estrecha el valor a una unión literal con el genérico V", () => {
    type Letter = "a" | "b";
    const current = "a" as Letter;
    const el = (
      <CapySelect
        options={options}
        value={current}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<Letter | null>();
        }}
      />
    );
    expect(el).toBeTruthy();
  });
});

describe("CapySelect async / creatable tipado por T", () => {
  type City = { zip: string };

  it("loadOptions y onCreate usan el mismo T que option.data; options es opcional", () => {
    const el = (
      <CapySelect<City>
        loadOptions={async (query, { signal }) => {
          expectTypeOf(query).toEqualTypeOf<string>();
          expectTypeOf(signal).toEqualTypeOf<AbortSignal>();
          return [{ value: query, label: query, data: { zip: "50000" } }];
        }}
        onCreate={(text) => ({ value: text, label: text, data: { zip: "0" } })}
        renderOption={(o) => o.data?.zip}
      />
    );
    expect(el).toBeTruthy();
  });

  it("onCreate puede no devolver nada o devolver una promesa", () => {
    const els = [
      <CapySelect key="1" options={options} onCreate={() => {}} />,
      <CapySelect
        key="2"
        multiple
        options={options}
        onCreate={async (text) => ({ value: text, label: text })}
      />,
      // @ts-expect-error onCreate debe devolver una opción (o nada), no un string.
      <CapySelect key="3" options={options} onCreate={(text: string) => text} />,
      // @ts-expect-error la data de la opción cargada debe coincidir con T.
      <CapySelect<City> key="4" loadOptions={async () => [{ value: "a", label: "A", data: { zip: 1 } }]} />
    ];
    expect(els).toHaveLength(4);
  });
});
