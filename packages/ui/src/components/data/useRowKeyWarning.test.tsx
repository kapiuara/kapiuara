import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";
import { rowKeyProblem } from "./useRowKeyWarning";

type Person = { dni: string; name: string };
const people: Person[] = [
  { dni: "1", name: "Ana" },
  { dni: "2", name: "Luis" }
];
const columns = [{ key: "name" as const, label: "Nombre" }];

describe("rowKeyProblem", () => {
  it("detecta filas sin clave y claves repetidas; con claves propias no hay problema", () => {
    expect(rowKeyProblem(people, (r) => r.dni)).toBeNull();
    expect(rowKeyProblem(people as unknown as { id?: string }[], (r) => r.id)).toBe("missing");
    expect(rowKeyProblem([...people, { dni: "1", name: "Otra" }], (r) => r.dni)).toBe("duplicate");
    expect(rowKeyProblem([], (r: Person) => r.dni)).toBeNull();
  });

  it("mide la clave que la tabla USA, así que un `getRowKey` repetido también se caza", () => {
    // La salida de escape es de tipos, no de seguridad: calcular la clave no exime de que sea única.
    expect(rowKeyProblem(people, () => "misma")).toBe("duplicate");
    expect(rowKeyProblem(people, (r) => `persona:${r.dni}`)).toBeNull();
  });
});

describe("Aviso de desarrollo por claves de fila (DOM)", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    warn.mockClear();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => vi.restoreAllMocks());

  const keyWarnings = () => warn.mock.calls.filter(([message]) => message.includes("keyField"));

  it("KapiTable sin `keyField` y filas sin `id`: avisa una sola vez aunque se vuelva a dibujar", () => {
    const rows = people as unknown as { id: string; name: string }[];
    const { rerender } = renderKapi(<KapiTable columns={columns} rows={rows} selectable />);
    rerender(<KapiTable columns={columns} rows={[...rows]} selectable />);
    expect(keyWarnings()).toHaveLength(1);
    expect(keyWarnings()[0]![0]).toContain('KapiTable: hay filas sin valor en keyField ("id")');
  });

  it("claves repetidas también avisan, en KapiDataTable", () => {
    renderKapi(
      <KapiDataTable columns={columns} rows={[...people, { dni: "1", name: "Otra" }]} keyField="dni" />
    );
    expect(keyWarnings()[0]![0]).toContain("KapiDataTable: hay filas con el mismo valor en keyField");
  });

  it("con una clave propia por fila no avisa", () => {
    renderKapi(<KapiTable columns={columns} rows={people} keyField="dni" selectable />);
    renderKapi(<KapiDataTable columns={columns} rows={people} keyField="dni" />);
    expect(keyWarnings()).toHaveLength(0);
  });
});
