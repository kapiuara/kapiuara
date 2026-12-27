import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { downloadXlsx } from "../../hooks/xlsxLogic";
import { renderKapi } from "../../test/renderKapi";
import { KapiFilterTable } from "./KapiFilterTable";
import { KapiTable } from "./KapiTable";

vi.mock("../../hooks/xlsxLogic", () => ({ downloadXlsx: vi.fn(() => Promise.resolve()) }));

type Row = { id: number; name: string; amount: number; tags: string[] };
const rows: Row[] = [
  { id: 1, name: "Bruno", amount: 20, tags: ["a", "b"] },
  { id: 2, name: "Ana", amount: 10, tags: [] }
];
const day = new Date(2026, 0, 1);
const columns = [
  { key: "name" as const, label: "Nombre", sortable: true },
  { key: "amount" as const, label: "Importe" },
  { key: "tags" as const, label: "Marcas", render: (r: Row) => r.tags.length },
  { key: "day", label: "Fecha", render: () => "hoy", csvValue: () => day }
];
const press = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Exportar Excel" }));
  await vi.waitFor(() => expect(downloadXlsx).toHaveBeenCalledOnce());
};

beforeEach(() => vi.mocked(downloadXlsx).mockClear());

describe("exportXlsx", () => {
  it("saves what the table shows, sorted, with numbers and dates as they are", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} defaultSort={{ key: "name", direction: "asc" }} exportXlsx />
    );
    await press(user);
    expect(downloadXlsx).toHaveBeenCalledWith("tabla", [
      {
        name: "Datos",
        headerRows: 1,
        rows: [
          ["Nombre", "Importe", "Marcas", "Fecha"],
          ["Ana", 10, "", day],
          ["Bruno", 20, "a,b", day]
        ]
      }
    ]);
  });

  it("takes its own rows, file and sheet names", async () => {
    const { user } = renderKapi(
      <KapiTable
        columns={[columns[0]!]}
        rows={rows}
        exportXlsx={{ fileName: "personas", sheetName: "Personas", rows: () => [...rows, ...rows] }}
      />
    );
    await press(user);
    const [file, sheets] = vi.mocked(downloadXlsx).mock.calls[0]!;
    expect([file, sheets[0]!.name, sheets[0]!.rows.length]).toEqual(["personas", "Personas", 5]);
  });

  it("tells the app when the file could not be made", async () => {
    const failure = new Error("offline");
    vi.mocked(downloadXlsx).mockRejectedValueOnce(failure);
    const onError = vi.fn();
    const { user } = renderKapi(<KapiTable columns={[columns[0]!]} rows={rows} exportXlsx={{ onError }} />);
    await press(user);
    await vi.waitFor(() => expect(onError).toHaveBeenCalledExactlyOnceWith(failure));
  });

  it("in KapiFilterTable saves only the rows that match; a filter shows its icon", async () => {
    const { user } = renderKapi(
      <KapiFilterTable
        columns={[columns[0]!]}
        rows={rows}
        filters={[{ id: "name", label: "Persona", icon: <svg data-testid="icon" /> }]}
        defaultQuery={{ search: "ana", filters: {} }}
        exportXlsx
      />
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    await press(user);
    expect(vi.mocked(downloadXlsx).mock.calls[0]![1][0]!.rows).toEqual([["Nombre"], ["Ana"]]);
  });
});
