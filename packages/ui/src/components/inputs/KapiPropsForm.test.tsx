import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPropsForm } from "./KapiPropsForm";
import type { KapiPropsFormField } from "./propsFormLogic";

const campos: KapiPropsFormField[] = [
  { name: "titulo", label: "Título", kind: "text", required: true },
  { name: "visible", label: "Visible", kind: "boolean", defaultValue: true }
];

describe("KapiPropsForm", () => {
  it("dibuja un control por campo del esquema, con su rótulo", async () => {
    const { container } = renderKapi(<KapiPropsForm fields={campos} />);
    expect(screen.getByLabelText(/Título/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Visible/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("avisa con TODOS los valores, no sólo con el que cambió", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiPropsForm fields={campos} onChange={onChange} />);
    await user.type(screen.getByLabelText(/Título/), "h");
    expect(onChange).toHaveBeenCalledWith({ titulo: "h", visible: true });
  });

  it("al cambiar el esquema descarta los valores que ya no corresponden", () => {
    // Es lo que pasa al elegir otro tipo de bloque: sin esto se mandan campos del anterior.
    const onChange = vi.fn();
    const { rerender } = renderKapi(
      <KapiPropsForm fields={campos} values={{ titulo: "hola", visible: true }} onChange={onChange} />
    );
    const otros: KapiPropsFormField[] = [{ name: "ancho", label: "Ancho", kind: "number" }];
    rerender(<KapiPropsForm fields={otros} values={{ titulo: "hola", visible: true }} onChange={onChange} />);
    expect(screen.queryByLabelText(/Título/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Ancho/)).toBeInTheDocument();
  });

  it("`showErrors` marca los obligatorios vacíos, y no antes", () => {
    const { container, rerender } = renderKapi(<KapiPropsForm fields={campos} />);
    expect(container.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    rerender(<KapiPropsForm fields={campos} showErrors />);
    expect(container.querySelectorAll("[aria-invalid='true']").length).toBeGreaterThan(0);
  });
});
