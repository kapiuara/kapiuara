import { fireEvent, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiFileUpload, type KapiFileUploadItem } from "./KapiFileUpload";

const pngFile = (name: string) => new File(["x"], name, { type: "image/png" });

/** A paste event carrying files: the only door that opens no system dialog. */
const paste = (zone: Element, files: File[]) =>
  fireEvent.paste(zone, { clipboardData: { files, items: [], types: ["Files"] } });

const restored: KapiFileUploadItem[] = [
  { id: "a1", name: "report.pdf", size: 2048, href: "/files/a1", status: "done" },
  { id: "b2", name: "photo.png", size: 4096 }
];

const lastCall = <T,>(fn: { mock: { calls: unknown[][] } }): T => fn.mock.calls.at(-1)?.[0] as T;

describe("KapiFileUpload · controlled list", () => {
  it("shows restored items that carry no File object (name, size, link)", () => {
    const { getByText, getByRole } = renderKapi(<KapiFileUpload files={restored} onFilesChange={() => {}} />);
    expect(getByText("photo.png")).toBeInTheDocument();
    expect(getByText("4 KB")).toBeInTheDocument();
    const link = getByRole("link", { name: /report\.pdf/ });
    expect(link).toHaveAttribute("href", "/files/a1");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("omits the size when a restored item has none", () => {
    const { queryByText } = renderKapi(<KapiFileUpload files={[{ id: "x", name: "bare.txt" }]} />);
    expect(queryByText(/KB/)).toBeNull();
  });

  it("adding a file calls onFilesChange with the new item and leaves the list to the parent", () => {
    const onFilesChange = vi.fn();
    const onChange = vi.fn();
    const { getByRole, queryByText } = renderKapi(
      <KapiFileUpload paste files={restored} onFilesChange={onFilesChange} onChange={onChange} />
    );
    const file = pngFile("new.png");
    paste(getByRole("button", { name: /Arrastra/ }), [file]);

    expect(onFilesChange).toHaveBeenCalledTimes(1);
    const next = lastCall<KapiFileUploadItem[]>(onFilesChange);
    expect(next.slice(0, 2)).toEqual(restored);
    expect(next[2]).toMatchObject({ name: "new.png", size: 1, file });
    expect(next[2]?.id).toEqual(expect.any(String));
    expect(next[2]?.status).toBeUndefined();
    // `onChange` keeps emitting only the real `File`s.
    expect(lastCall<File[]>(onChange)).toEqual([file]);
    // Controlled: nothing is drawn until the parent passes the new list.
    expect(queryByText("new.png")).toBeNull();
  });

  it("gives every added file a distinct id, also for two files with the same name", () => {
    const onFilesChange = vi.fn();
    const { getByRole } = renderKapi(<KapiFileUpload paste files={[]} onFilesChange={onFilesChange} />);
    paste(getByRole("button"), [pngFile("same.png"), pngFile("same.png")]);
    const ids = lastCall<KapiFileUploadItem[]>(onFilesChange).map((item) => item.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("removing an item calls onFilesChange without it and does not drop it by itself", () => {
    const onFilesChange = vi.fn();
    const { getByRole, getByText } = renderKapi(
      <KapiFileUpload files={restored} onFilesChange={onFilesChange} />
    );
    fireEvent.click(getByRole("button", { name: "Quitar report.pdf" }));
    expect(onFilesChange).toHaveBeenCalledWith([restored[1]]);
    expect(getByText("report.pdf")).toBeInTheDocument();
  });

  it("`multiple={false}` replaces the controlled list with the single new item", () => {
    const onFilesChange = vi.fn();
    const { getByRole } = renderKapi(
      <KapiFileUpload paste multiple={false} files={restored} onFilesChange={onFilesChange} />
    );
    paste(getByRole("button", { name: /Arrastra/ }), [pngFile("only.png"), pngFile("extra.png")]);
    expect(lastCall<KapiFileUploadItem[]>(onFilesChange).map((item) => item.name)).toEqual(["only.png"]);
  });
});

describe("KapiFileUpload · per-file status", () => {
  it("`uploading` with progress draws a bar named after the file", () => {
    const { getByRole } = renderKapi(
      <KapiFileUpload files={[{ id: "u", name: "big.zip", status: "uploading", progress: 42 }]} />
    );
    const bar = getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(bar).toHaveAccessibleName("Subiendo big.zip");
  });

  it("`uploading` without progress says so in text instead of a bar", () => {
    const { queryByRole, getByText } = renderKapi(
      <KapiFileUpload files={[{ id: "u", name: "big.zip", status: "uploading" }]} />
    );
    expect(queryByRole("progressbar")).toBeNull();
    expect(getByText("Subiendo…")).toBeInTheDocument();
  });

  it("`done` is marked on the row and announced through a live region that was already there", () => {
    const uploading: KapiFileUploadItem[] = [{ id: "u", name: "big.zip", status: "uploading", progress: 90 }];
    const { getByRole, getByText, rerender, queryByRole } = renderKapi(<KapiFileUpload files={uploading} />);
    const live = getByRole("status");
    expect(live).toBeEmptyDOMElement();

    rerender(<KapiFileUpload files={[{ id: "u", name: "big.zip", status: "done" }]} />);
    // Same node, new text: that is what a screen reader announces.
    expect(getByRole("status")).toBe(live);
    expect(live).toHaveTextContent("Subido: big.zip");
    expect(queryByRole("progressbar")).toBeNull();
    expect(getByText("big.zip").closest(".kapi-upload__file")).toHaveClass("is-done");
  });

  it("`error` is visibly failed: marked row, the message, and it can still be removed", () => {
    const onFilesChange = vi.fn();
    const failed: KapiFileUploadItem[] = [
      { id: "e", name: "broken.pdf", size: 1024, status: "error", error: "El archivo supera los 10 MB" }
    ];
    const { getByText, getByRole, queryByRole } = renderKapi(
      <KapiFileUpload files={failed} onFilesChange={onFilesChange} />
    );
    const row = getByText("broken.pdf").closest(".kapi-upload__file");
    expect(row).toHaveClass("is-error");
    expect(within(row as HTMLElement).getByText("El archivo supera los 10 MB")).toBeVisible();
    expect(getByRole("status")).toHaveTextContent("No se pudo subir broken.pdf: El archivo supera los 10 MB");
    // Without `onRetry` there is no retry button.
    expect(queryByRole("button", { name: /Reintentar/ })).toBeNull();

    fireEvent.click(getByRole("button", { name: "Quitar broken.pdf" }));
    expect(onFilesChange).toHaveBeenCalledWith([]);
  });

  it("`error` without a message still says it failed", () => {
    const { getByText } = renderKapi(
      <KapiFileUpload files={[{ id: "e", name: "broken.pdf", status: "error" }]} />
    );
    expect(getByText("No se pudo subir")).toBeVisible();
  });

  it("`onRetry` adds a retry button on failed items only, described by the error", () => {
    const onRetry = vi.fn();
    const items: KapiFileUploadItem[] = [
      { id: "ok", name: "fine.pdf", status: "done" },
      { id: "e", name: "broken.pdf", status: "error", error: "Sin conexión" }
    ];
    const { getAllByRole, getByRole } = renderKapi(<KapiFileUpload files={items} onRetry={onRetry} />);
    expect(getAllByRole("button", { name: /Reintentar/ })).toHaveLength(1);
    const retry = getByRole("button", { name: "Reintentar broken.pdf" });
    expect(retry).toHaveAccessibleDescription("Sin conexión");
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledWith(items[1], 1);
  });

  it("the legacy `progress` function does not draw a bar on a finished or failed item", () => {
    const file = pngFile("a.png");
    const { queryByRole } = renderKapi(
      <KapiFileUpload files={[{ id: "d", name: "a.png", file, status: "done" }]} progress={() => 50} />
    );
    expect(queryByRole("progressbar")).toBeNull();
  });
});

describe("KapiFileUpload · required", () => {
  it("`required` reaches the focusable zone, as its accessible description", () => {
    const { getByRole } = renderKapi(<KapiFileUpload required />);
    expect(getByRole("button")).toHaveAccessibleDescription("Obligatorio");
  });

  it("does not use aria-required, which is not allowed on role=button", () => {
    const { getByRole } = renderKapi(<KapiFileUpload required />);
    expect(getByRole("button")).not.toHaveAttribute("aria-required");
  });

  it("takes `required` from the wrapping KapiField and keeps the hint in the description", () => {
    const { getByRole } = renderKapi(
      <KapiField label="Adjuntos" required>
        <KapiFileUpload hint="Solo PDF" />
      </KapiField>
    );
    expect(getByRole("button", { name: /Adjuntos/ })).toHaveAccessibleDescription("Obligatorio Solo PDF");
  });

  it("an own `required={false}` wins over the field", () => {
    const { getByRole } = renderKapi(
      <KapiField label="Adjuntos" required>
        <KapiFileUpload required={false} hint="Solo PDF" />
      </KapiField>
    );
    expect(getByRole("button", { name: /Adjuntos/ })).toHaveAccessibleDescription("Solo PDF");
  });

  it("is not described as required when it is not", () => {
    const { getByRole, queryByText } = renderKapi(<KapiFileUpload />);
    expect(getByRole("button")).not.toHaveAttribute("aria-describedby");
    expect(queryByText("Obligatorio")).toBeNull();
  });
});

describe("KapiFileUpload · uncontrolled use is unchanged", () => {
  it("keeps its own list: add emits File[], the row shows, remove emits the rest", () => {
    const onChange = vi.fn();
    const { getByRole, getByText, queryByText } = renderKapi(<KapiFileUpload paste onChange={onChange} />);
    const a = pngFile("a.png");
    const b = pngFile("b.png");
    paste(getByRole("button"), [a, b]);
    expect(onChange).toHaveBeenLastCalledWith([a, b]);
    expect(getByText("a.png")).toBeInTheDocument();
    expect(getByText("b.png").closest(".kapi-upload__file")?.className).toBe("kapi-upload__file");

    fireEvent.click(getByRole("button", { name: "Quitar a.png" }));
    expect(onChange).toHaveBeenLastCalledWith([b]);
    expect(queryByText("a.png")).toBeNull();
  });

  it("`defaultFiles` seeds the internal list, which then changes by itself", () => {
    const onFilesChange = vi.fn();
    const { getByRole, queryByText } = renderKapi(
      <KapiFileUpload defaultFiles={restored} onFilesChange={onFilesChange} />
    );
    fireEvent.click(getByRole("button", { name: "Quitar photo.png" }));
    expect(onFilesChange).toHaveBeenCalledWith([restored[0]]);
    expect(queryByText("photo.png")).toBeNull();
  });
});

describe("KapiFileUpload · accessibility", () => {
  it("has no axe violations with restored, uploading, done and failed items, required", async () => {
    const items: KapiFileUploadItem[] = [
      ...restored,
      { id: "u", name: "big.zip", status: "uploading", progress: 30 },
      { id: "w", name: "waiting.zip", status: "uploading" },
      { id: "e", name: "broken.pdf", status: "error", error: "Sin conexión" }
    ];
    const { container } = renderKapi(
      <KapiField label="Adjuntos" required>
        <KapiFileUpload files={items} onFilesChange={() => {}} onRetry={() => {}} />
      </KapiField>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
