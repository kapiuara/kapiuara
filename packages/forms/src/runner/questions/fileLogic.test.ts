import { describe, expect, it } from "vitest";
import {
  diffFileRows,
  doneRow,
  failedRow,
  fileControlLabels,
  restoredRow,
  syncFileRows,
  uploadingRow,
  withFile,
  withoutFiles,
  withRow,
  type FileRow
} from "./fileLogic";

const dataA = { id: "1", name: "a.pdf", size: 2048 };
const dataB = { id: "2", name: "b.pdf" };
const picked = { name: "c" };

describe("withFile / withoutFiles", () => {
  it("agrega, y con un solo lugar reemplaza", () => {
    expect(withFile([dataA], dataB, 3)).toEqual([dataA, dataB]);
    expect(withFile([dataA], dataB, 1)).toEqual([dataB]);
    expect(withFile([dataA], { ...dataA, name: "otro.pdf" }, 3)).toEqual([
      { id: "1", name: "otro.pdf", size: 2048 }
    ]);
  });

  it("quita por id", () => {
    expect(withoutFiles([dataA, dataB], ["1"])).toEqual([dataB]);
  });
});

describe("restoredRow", () => {
  it("lleva el nombre, el tamaño sólo si se conoce, y ningún estado", () => {
    expect(restoredRow(dataA)).toEqual({ item: { id: "1", name: "a.pdf", size: 2048 }, data: dataA });
    expect(restoredRow(dataB)).toEqual({ item: { id: "2", name: "b.pdf" }, data: dataB });
  });
});

describe("syncFileRows", () => {
  it("agrega al final los archivos de la respuesta que no tienen fila", () => {
    expect(syncFileRows([], [dataA, dataB])).toEqual([restoredRow(dataA), restoredRow(dataB)]);
    expect(syncFileRows([restoredRow(dataA)], [dataA, dataB])).toEqual([
      restoredRow(dataA),
      restoredRow(dataB)
    ]);
  });

  it("saca la fila de un archivo que ya no está en la respuesta", () => {
    expect(syncFileRows([restoredRow(dataA), restoredRow(dataB)], [dataB])).toEqual([restoredRow(dataB)]);
  });

  it("deja las filas que suben o fallaron, que no están en la respuesta", () => {
    const uploading: FileRow = { item: { id: "x", name: "c.pdf", file: picked, status: "uploading" } };
    const failed: FileRow = { item: { id: "y", name: "d.pdf", file: picked, status: "error", error: "No" } };
    expect(syncFileRows([uploading, failed], [])).toEqual([uploading, failed]);
  });

  it("reconoce por sus datos la fila subida en esta visita, aunque su id sea otro", () => {
    const done: FileRow = { item: { id: "local-0", name: "a.pdf", status: "done" }, data: dataA };
    expect(syncFileRows([done], [dataA])).toEqual([done]);
  });

  it("sin cambios devuelve la misma lista", () => {
    const rows = [restoredRow(dataA)];
    expect(syncFileRows(rows, [dataA])).toBe(rows);
  });
});

describe("diffFileRows", () => {
  it("separa lo nuevo, que queda subiendo, de lo que se quitó", () => {
    const rows = [restoredRow<typeof picked>(dataA), restoredRow<typeof picked>(dataB)];
    const change = diffFileRows(rows, [rows[1]!.item, { id: "n", name: "c.pdf", size: 1, file: picked }]);
    const added = { item: { id: "n", name: "c.pdf", size: 1, file: picked, status: "uploading" } };
    expect(change).toEqual({ rows: [rows[1], added], added: [added], removed: [rows[0]] });
  });

  it("con un solo lugar, el nuevo saca al anterior", () => {
    const rows = [restoredRow<typeof picked>(dataA)];
    const change = diffFileRows(rows, [{ id: "n", name: "c.pdf", file: picked }]);
    expect(change.removed).toEqual(rows);
    expect(change.rows).toHaveLength(1);
  });

  it("un ítem desconocido sin archivo no se sube", () => {
    expect(diffFileRows([], [{ id: "n", name: "c.pdf" }])).toEqual({ rows: [], added: [], removed: [] });
  });
});

describe("withRow y los estados de una fila", () => {
  const row: FileRow = { item: { id: "x", name: "c.pdf", file: picked, status: "uploading" } };

  it("terminada lleva los datos; fallida, el mensaje; al reintentar lo pierde", () => {
    expect(doneRow(row, dataA)).toEqual({ item: { ...row.item, status: "done" }, data: dataA });
    const failed = failedRow(row, "No se pudo");
    expect(failed).toEqual({ item: { ...row.item, status: "error", error: "No se pudo" } });
    expect(uploadingRow(failed)).toEqual(row);
  });

  it("cambia sólo la fila de ese id, y si ya no está no cambia nada", () => {
    const other = restoredRow(dataB);
    expect(withRow([row, other], "x", (found) => doneRow(found, dataA))).toEqual([
      doneRow(row, dataA),
      other
    ]);
    expect(withRow([other], "x", (found) => doneRow(found, dataA))).toEqual([other]);
  });
});

describe("fileControlLabels", () => {
  it("da el prefijo que el control completa", () => {
    expect(fileControlLabels({ fileRemove: (name) => `Quitar ${name}`, fileUploading: "Subiendo…" })).toEqual(
      {
        remove: "Quitar",
        uploading: "Subiendo"
      }
    );
    expect(
      fileControlLabels({ fileRemove: (name) => `Remove ${name}`, fileUploading: "Uploading..." })
    ).toEqual({
      remove: "Remove",
      uploading: "Uploading"
    });
  });

  it("un texto vacío no se pasa", () => {
    expect(fileControlLabels({ fileRemove: (name) => name, fileUploading: "…" })).toEqual({});
  });
});
