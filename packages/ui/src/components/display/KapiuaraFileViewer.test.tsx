import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraLocaleProvider } from "../locale/KapiuaraLocaleProvider";
import { KapiuaraFileViewer } from "./KapiuaraFileViewer";

const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
const revoke = vi.fn();

beforeEach(() => {
  revoke.mockClear();
  URL.createObjectURL = vi.fn(() => "blob:fake/1");
  URL.revokeObjectURL = revoke;
});
afterEach(() => {
  URL.createObjectURL = original.create;
  URL.revokeObjectURL = original.revoke;
});

describe("KapiuaraFileViewer (DOM)", () => {
  it("PDF por URL: <object> con fallback de descarga, barra con descargar y abrir en otra pestaña", async () => {
    const { container } = renderKapiuara(<KapiuaraFileViewer src="/docs/plan%20de%20estudio.pdf" />);
    const obj = container.querySelector("object")!;
    expect(obj).toHaveAttribute("type", "application/pdf");
    expect(obj).toHaveAttribute("data", "/docs/plan%20de%20estudio.pdf");
    expect(obj).toHaveAttribute("aria-label", "plan de estudio.pdf");
    // fallback dentro del <object> (navegadores sin visor de PDF)
    expect(obj).toHaveTextContent("No se puede mostrar este archivo aquí.");
    const downloads = screen.getAllByRole("link", { name: /Descargar/ });
    expect(downloads.length).toBeGreaterThanOrEqual(1);
    for (const a of downloads) expect(a).toHaveAttribute("download", "plan de estudio.pdf");
    const newTab = screen.getByRole("link", { name: "Abrir en otra pestaña" });
    expect(newTab).toHaveAttribute("target", "_blank");
    expect(newTab).toHaveAttribute("rel", "noopener noreferrer");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("Blob: usa la URL temporal, toma el tipo del Blob y no ofrece abrir en otra pestaña", () => {
    const blob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    const { container, unmount } = renderKapiuara(<KapiuaraFileViewer src={blob} fileName="acta.pdf" />);
    expect(container.querySelector("object")).toHaveAttribute("data", "blob:fake/1");
    expect(screen.queryByRole("link", { name: "Abrir en otra pestaña" })).toBeNull();
    expect(screen.getAllByRole("link", { name: /Descargar/ })[0]).toHaveAttribute("href", "blob:fake/1");
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:fake/1");
  });

  it("Blob octet-stream: el tipo sale de la extensión del nombre", () => {
    const blob = new Blob(["x"], { type: "application/octet-stream" });
    const { container } = renderKapiuara(<KapiuaraFileViewer src={blob} fileName="foto.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "blob:fake/1");
  });

  it("toolbar={false} quita la barra con el nombre y las acciones", () => {
    const { container } = renderKapiuara(<KapiuaraFileViewer src="/docs/acta.pdf" toolbar={false} />);
    expect(container.querySelector(".kapiuara-file-viewer__bar")).toBeNull();
    expect(screen.queryByRole("link", { name: "Abrir en otra pestaña" })).toBeNull();
  });

  it("una URL javascript: no llega a ningún href ni src: muestra el aviso sin enlaces", () => {
    const { container } = renderKapiuara(<KapiuaraFileViewer src="javascript:alert(1)//a.pdf" />);
    expect(container.querySelector("object, img, iframe")).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(container).toHaveTextContent("No se puede mostrar este archivo aquí.");
  });

  it("imagen: <img> con alt del title (gana sobre el nombre)", async () => {
    const { container } = renderKapiuara(<KapiuaraFileViewer src="/f/foto.png" title="Foto del DNI" />);
    expect(screen.getByRole("img", { name: "Foto del DNI" })).toHaveAttribute("src", "/f/foto.png");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("texto: <iframe> aislado con título", () => {
    renderKapiuara(<KapiuaraFileViewer src="/f/log" type="text/plain" fileName="servidor.log" />);
    const frame = document.querySelector("iframe")!;
    expect(frame).toHaveAttribute("title", "servidor.log");
    expect(frame).toHaveAttribute("sandbox", "");
    expect(frame).toHaveAttribute("src", "/f/log");
  });

  it("otro tipo: tarjeta con el nombre, aviso y botón de descarga", async () => {
    const blob = new Blob(["a;b"], { type: "text/csv" });
    const { container } = renderKapiuara(<KapiuaraFileViewer src={blob} fileName="notas.csv" />);
    expect(container.querySelector("object, img, iframe")).toBeNull();
    expect(screen.getByText("No se puede mostrar este archivo aquí.")).toBeInTheDocument();
    expect(screen.getAllByText("notas.csv").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Descargar/ })[0]).toHaveAttribute("download", "notas.csv");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("downloadable={false} quita la descarga de la barra y del fallback", () => {
    renderKapiuara(<KapiuaraFileViewer src="/f/x.zip" downloadable={false} />);
    expect(screen.queryByRole("link", { name: /Descargar/ })).toBeNull();
  });

  it("height va a la variable CSS; passthrough de id/className/style/data-*", () => {
    renderKapiuara(
      <KapiuaraFileViewer
        src="/f/a.pdf"
        height="320px"
        id="fv"
        className="extra"
        style={{ marginTop: 3 }}
        data-testid="fv"
      />
    );
    const root = screen.getByTestId("fv");
    expect(root).toHaveAttribute("id", "fv");
    expect(root).toHaveClass("kapiuara-file-viewer", "extra");
    expect(root.style.getPropertyValue("--kapiuara-file-viewer-h")).toBe("320px");
    expect(root).toHaveStyle({ marginTop: "3px" });
  });

  it("textos por labels y por KapiuaraLocaleProvider", () => {
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ fileViewer: { openNewTab: "Open in new tab" } }}>
        <KapiuaraFileViewer src="/f/a.zip" labels={{ download: "Download" }} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getAllByRole("link", { name: /Download/ }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Open in new tab" })).toBeInTheDocument();
  });
});
