import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiSelect } from "./KapiSelect";

// Test de tipos: lo verifica `tsc --noEmit` (pnpm typecheck). Los `@ts-expect-error` fallan
// la compilación si el error que esperan deja de existir. Los elementos no se montan.

const options = [
  { value: "a", label: "Alfa" },
  { value: "b", label: "Beta" }
];

describe("KapiSelect onChange tipado por `multiple`", () => {
  it("simple: onChange recibe string | null", () => {
    const el = (
      <KapiSelect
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
      <KapiSelect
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
      <KapiSelect key="1" options={options} value="a" onChange={setOne} />,
      <KapiSelect key="2" multiple options={options} value={["a"]} onChange={setMany} />
    ];
    expect(els).toHaveLength(2);
  });

  it("rechaza mezclar el modo con el tipo de valor", () => {
    const els = [
      // @ts-expect-error simple no admite un arreglo como valor.
      <KapiSelect key="1" options={options} value={["a"]} />,
      // @ts-expect-error múltiple no admite un string suelto como valor.
      <KapiSelect key="2" multiple options={options} value="a" />,
      // @ts-expect-error un handler de arreglo no sirve para el modo simple.
      <KapiSelect key="3" options={options} onChange={(_v: string[]) => {}} />
    ];
    expect(els).toHaveLength(3);
  });

  it("estrecha el valor a una unión literal con el genérico V", () => {
    type Letter = "a" | "b";
    const current = "a" as Letter;
    const el = (
      <KapiSelect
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

describe("KapiSelect async / creatable tipado por T", () => {
  type City = { zip: string };

  it("loadOptions y onCreate usan el mismo T que option.data; options es opcional", () => {
    const el = (
      <KapiSelect<City>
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
      <KapiSelect key="1" options={options} onCreate={() => {}} />,
      <KapiSelect
        key="2"
        multiple
        options={options}
        onCreate={async (text) => ({ value: text, label: text })}
      />,
      // @ts-expect-error onCreate debe devolver una opción (o nada), no un string.
      <KapiSelect key="3" options={options} onCreate={(text: string) => text} />,
      <KapiSelect<City>
        key="4"
        // @ts-expect-error la data de la opción cargada debe coincidir con T.
        loadOptions={async () => [{ value: "a", label: "A", data: { zip: 1 } }]}
      />
    ];
    expect(els).toHaveLength(4);
  });

  it("allOption solo en el modo simple", () => {
    const els = [
      <KapiSelect
        key="1"
        options={options}
        allOption
        onChange={(v) => expectTypeOf(v).toEqualTypeOf<string | null>()}
      />,
      <KapiSelect key="2" options={options} allOption="Todos" />,
      // @ts-expect-error con `multiple` la selección vacía ya es "todas".
      <KapiSelect key="3" multiple options={options} allOption />
    ];
    expect(els).toHaveLength(3);
  });
});
