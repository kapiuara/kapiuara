import { describe, expect, expectTypeOf, it } from "vitest";
import type { ComponentProps, Dispatch, SetStateAction } from "react";
import { KapiSelect, type KapiSelectEntry, type KapiSelectProps, type KapiSelectPropsOf } from "./KapiSelect";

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

describe("KapiSelect · valores que no son texto", () => {
  const years = [
    { value: 2025, label: "2025" },
    { value: 2026, label: "2026" }
  ];

  it("números: el tipo sale de `value` o de `onChange`, y sin ellos de las opciones", () => {
    const setYear = (_v: number | null) => {};
    const year = 2026 as number | null;
    const els = [
      <KapiSelect key="1" options={years} value={year} onChange={setYear} />,
      <KapiSelect key="2" options={years} onChange={setYear} />,
      <KapiSelect
        key="3"
        options={years}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<number | null>();
        }}
      />,
      <KapiSelect
        key="4"
        multiple
        options={years}
        defaultValue={[2025]}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<number[]>();
        }}
      />
    ];
    expect(els).toHaveLength(4);
  });

  it("los setters de `useState` sirven sin casts, también con arreglos", () => {
    const setYears: Dispatch<SetStateAction<number[]>> = () => {};
    const setYear: Dispatch<SetStateAction<number | null>> = () => {};
    const els = [
      <KapiSelect key="1" multiple options={years} value={[2025] as number[]} onChange={setYears} />,
      <KapiSelect key="2" options={years} value={null} onChange={setYear} />
    ];
    expect(els).toHaveLength(2);
  });

  it("`ComponentProps` sigue siendo el de los valores de texto", () => {
    expectTypeOf<ComponentProps<typeof KapiSelect>["options"]>().toEqualTypeOf<
      readonly KapiSelectEntry[] | undefined
    >();
  });

  it("booleanos sin `value`", () => {
    const el = (
      <KapiSelect
        options={[
          { value: true, label: "Sí" },
          { value: false, label: "No" }
        ]}
        defaultValue={false}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<boolean | null>();
        }}
      />
    );
    expect(el).toBeTruthy();
  });

  it("booleanos y grupos", () => {
    const setActive = (_v: boolean | null) => {};
    const el = (
      <KapiSelect
        options={[
          {
            label: "Estado",
            options: [
              { value: true, label: "Activo" },
              { value: false, label: "Inactivo" }
            ]
          }
        ]}
        value={null as boolean | null}
        onChange={setActive}
      />
    );
    expect(el).toBeTruthy();
  });

  it("no mezcla: opciones de número con un valor de texto", () => {
    const setText = (_v: string | null) => {};
    // @ts-expect-error las opciones son números y el valor es texto
    const el = <KapiSelect options={years} value={"2026" as string} onChange={setText} />;
    expect(el).toBeTruthy();
  });

  it("una unión literal sigue aceptando opciones `string`, y `renderOption` recibe el dato", () => {
    type Estado = "abierto" | "cerrado";
    const setEstado = (_v: Estado | null) => {};
    const el = (
      <KapiSelect
        options={options}
        value={"abierto" as Estado}
        onChange={setEstado}
        renderOption={(o) => o.value.toUpperCase()}
      />
    );
    expect(el).toBeTruthy();
  });

  it("un envoltorio genérico de la app reenvía sus props", () => {
    const Text = <V extends string>(props: KapiSelectProps<unknown, V>) => <KapiSelect {...props} />;
    const Num = (props: KapiSelectPropsOf<number>) => <KapiSelect {...props} />;
    expect([Text, Num]).toHaveLength(2);
  });
});
