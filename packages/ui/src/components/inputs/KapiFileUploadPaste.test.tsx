import { fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFileUpload } from "./KapiFileUpload";

const archivo = (name: string, type = "image/png") => new File(["x"], name, { type });

/** Un evento de pegado con archivos, como el que da pegar una captura de pantalla. */
const pegar = (zona: Element, files: File[]) =>
  fireEvent.paste(zona, { clipboardData: { files, items: [], types: ["Files"] } });

describe("KapiFileUpload · pegar del portapapeles", () => {
  it("sin `paste` NO toma lo pegado (lo de siempre no cambia)", () => {
    const onChange = vi.fn();
    const { getByRole } = renderKapi(<KapiFileUpload onChange={onChange} />);
    pegar(getByRole("button"), [archivo("captura.png")]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("con `paste` suma los archivos pegados", () => {
    const onChange = vi.fn();
    const { getByRole, getByText } = renderKapi(<KapiFileUpload paste onChange={onChange} />);
    pegar(getByRole("button"), [archivo("captura.png")]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toHaveLength(1);
    expect(getByText("captura.png")).toBeInTheDocument();
  });

  it("respeta `accept`, igual que arrastrar", () => {
    const onChange = vi.fn();
    const { getByRole } = renderKapi(<KapiFileUpload paste accept="application/pdf" onChange={onChange} />);
    pegar(getByRole("button"), [archivo("captura.png", "image/png")]);
    // Las tres puertas (elegir, arrastrar, pegar) comparten el filtro: no pueden divergir.
    expect(onChange).not.toHaveBeenCalled();

    pegar(getByRole("button"), [archivo("acta.pdf", "application/pdf")]);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("respeta `multiple={false}`: se queda con uno solo", () => {
    const onChange = vi.fn();
    const { getByRole } = renderKapi(<KapiFileUpload paste multiple={false} onChange={onChange} />);
    pegar(getByRole("button"), [archivo("a.png"), archivo("b.png")]);
    expect(onChange.mock.calls[0]?.[0]).toHaveLength(1);
  });

  it("`disabled` no toma nada pegado", () => {
    const onChange = vi.fn();
    const { getByRole } = renderKapi(<KapiFileUpload paste disabled onChange={onChange} />);
    pegar(getByRole("button"), [archivo("a.png")]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("pegar texto no agrega un archivo vacío", () => {
    const onChange = vi.fn();
    const { getByRole } = renderKapi(<KapiFileUpload paste onChange={onChange} />);
    pegar(getByRole("button"), []);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("KapiFileUpload · progreso por archivo", () => {
  it("sin `progress` no dibuja ninguna barra", () => {
    const { getByRole, queryByRole } = renderKapi(<KapiFileUpload paste />);
    pegar(getByRole("button"), [archivo("a.png")]);
    expect(queryByRole("progressbar")).toBeNull();
  });

  it("dibuja la barra sólo de los archivos que devuelven un número", () => {
    const { getByRole, getAllByRole } = renderKapi(
      <KapiFileUpload paste progress={(_f, i) => (i === 0 ? 42 : undefined)} />
    );
    pegar(getByRole("button"), [archivo("a.png"), archivo("b.png")]);

    const barras = getAllByRole("progressbar");
    expect(barras).toHaveLength(1);
    expect(barras[0]).toHaveAttribute("aria-valuenow", "42");
  });

  it("la barra se nombra con el archivo, no sólo «Subiendo»", () => {
    const { getByRole } = renderKapi(<KapiFileUpload paste progress={() => 10} />);
    pegar(getByRole("button"), [archivo("informe.png")]);
    // Con varios archivos subiendo a la vez, tres barras llamadas igual no dicen cuál es cuál.
    expect(getByRole("progressbar")).toHaveAccessibleName("Subiendo informe.png");
  });

  it("`progress` recibe el archivo y su posición", () => {
    const progress = vi.fn(() => 50);
    const { getByRole } = renderKapi(<KapiFileUpload paste progress={progress} />);
    pegar(getByRole("button"), [archivo("a.png"), archivo("b.png")]);

    const llamadas = progress.mock.calls as unknown as [File, number][];
    expect(llamadas.some(([f, i]) => f.name === "a.png" && i === 0)).toBe(true);
    expect(llamadas.some(([f, i]) => f.name === "b.png" && i === 1)).toBe(true);
  });

  it("`progress` que devuelve 0 dibuja la barra (0 no es «sin progreso»)", () => {
    const { getByRole } = renderKapi(<KapiFileUpload paste progress={() => 0} />);
    pegar(getByRole("button"), [archivo("a.png")]);
    expect(getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });

  it("sin violaciones de accesibilidad con barras", async () => {
    const { getByRole, container } = renderKapi(<KapiFileUpload paste progress={() => 30} />);
    pegar(getByRole("button"), [archivo("a.png")]);
    expect(await axe(container)).toHaveNoViolations();
  });
});
