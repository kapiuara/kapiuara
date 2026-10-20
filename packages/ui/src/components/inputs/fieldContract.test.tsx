import { fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyCheckbox } from "./CapyCheckbox";
import { CapyField } from "./CapyField";
import { CapyFileUpload } from "./CapyFileUpload";
import { CapyRadio } from "./CapyRadio";
import { CapyRating } from "./CapyRating";
import { CapySegmented, type CapySegmentedItem, type CapySegmentedProps } from "./CapySegmented";
import { CapySlider } from "./CapySlider";
import { CapySwitch } from "./CapySwitch";

// Contrato de campo: todo control acepta `name`, `onBlur`, `ref` al enfocable e `invalid`/`required`
// (prop o `CapyField`). Acá se prueba que lo cumplan los controles fuera de los 6 inputs originales.

/** Valores que vería un submit nativo del primer `<form>` montado. */
const formEntries = (name: string) => new FormData(document.querySelector("form")!).getAll(name);

describe("contrato de campo: CapyCheckbox y CapySwitch (DOM)", () => {
  const cases = [
    { title: "CapyCheckbox", role: "checkbox" as const, Control: CapyCheckbox },
    { title: "CapySwitch", role: "switch" as const, Control: CapySwitch }
  ];

  for (const { title, role, Control } of cases) {
    it(`${title}: el CapyField lo nombra, lo describe y lo marca inválido y obligatorio`, async () => {
      const { container } = renderSuave(
        <form>
          <CapyField label="Acepto los términos" help="Tienes que aceptarlos" status="err" required>
            <Control name="terms" />
          </CapyField>
        </form>
      );
      const control = screen.getByRole(role, { name: /Acepto los términos/ });
      const help = screen.getByText("Tienes que aceptarlos");
      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(control).toHaveAttribute("aria-required", "true");
      expect(control).toHaveAttribute("aria-describedby", expect.stringContaining(help.id));
      expect(await axe(container)).toHaveNoViolations();
    });

    it(`${title}: name entra al FormData sólo marcado; onBlur llega`, async () => {
      const onBlur = vi.fn();
      const { user } = renderSuave(
        <form>
          <CapyField label="Avisos">
            <Control name="news" onBlur={onBlur} />
          </CapyField>
          <button type="button">Otro</button>
        </form>
      );
      expect(formEntries("news")).toEqual([]);
      await user.click(screen.getByRole(role, { name: /Avisos/ }));
      expect(formEntries("news")).toEqual(["on"]);
      await user.tab();
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it(`${title}: las props ganan sobre el CapyField`, () => {
      renderSuave(
        <CapyField label="Avisos" status="err" required>
          <Control id="propio" invalid={false} required={false} aria-describedby="extra" />
        </CapyField>
      );
      const control = screen.getByRole(role);
      expect(control).toHaveAttribute("id", "propio");
      expect(control).not.toHaveAttribute("aria-invalid");
      expect(control).not.toHaveAttribute("aria-required");
      expect(control).toHaveAttribute("aria-describedby", "extra");
    });

    it(`${title}: invalid sin CapyField marca aria-invalid`, () => {
      renderSuave(<Control aria-label="Suelto" invalid />);
      expect(screen.getByRole(role, { name: "Suelto" })).toHaveAttribute("aria-invalid", "true");
    });
  }
});

describe("contrato de campo: CapyRadio (DOM)", () => {
  it("dentro de un CapyField cada radio toma ayuda, invalid y required sin repetir el id del campo", async () => {
    const { container } = renderSuave(
      <form>
        <CapyField label="Turno" help="Elige un turno" status="err" required>
          <CapyRadio name="turno" value="m" label="Mañana" />
          <CapyRadio name="turno" value="t" label="Tarde" />
        </CapyField>
      </form>
    );
    const help = screen.getByText("Elige un turno");
    const radios = screen.getAllByRole("radio");
    for (const radio of radios) {
      expect(radio).toHaveAttribute("aria-invalid", "true");
      expect(radio).toHaveAttribute("aria-required", "true");
      expect(radio).toHaveAttribute("aria-describedby", expect.stringContaining(help.id));
      expect(radio).not.toHaveAttribute("id");
    }
    expect(screen.getByRole("radio", { name: "Mañana" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("name lleva el valor marcado al FormData; onBlur llega; invalid={false} gana", async () => {
    const onBlur = vi.fn();
    const { user } = renderSuave(
      <form>
        <CapyField label="Turno" status="err">
          <CapyRadio name="turno" value="m" label="Mañana" onBlur={onBlur} invalid={false} />
          <CapyRadio name="turno" value="t" label="Tarde" />
        </CapyField>
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("turno")).toEqual([]);
    const morning = screen.getByRole("radio", { name: "Mañana" });
    expect(morning).not.toHaveAttribute("aria-invalid");
    await user.click(morning);
    expect(formEntries("turno")).toEqual(["m"]);
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("contrato de campo: CapySlider (DOM)", () => {
  it("el CapyField lo nombra, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderSuave(
      <CapyField label="Volumen" help="Demasiado alto" status="err" required>
        <CapySlider value={30} onChange={() => {}} />
      </CapyField>
    );
    const slider = screen.getByRole("slider", { name: /Volumen/ });
    expect(slider).toHaveAttribute("aria-invalid", "true");
    expect(slider).toHaveAttribute("aria-required", "true");
    expect(slider).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(screen.getByText("Demasiado alto").id)
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("name lleva el número al FormData; onBlur llega; invalid={false} gana", async () => {
    const onBlur = vi.fn();
    const { user } = renderSuave(
      <form>
        <CapyField label="Volumen" status="err">
          <CapySlider name="vol" value={30} onChange={() => {}} onBlur={onBlur} invalid={false} />
        </CapyField>
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("vol")).toEqual(["30"]);
    expect(screen.getByRole("slider")).not.toHaveAttribute("aria-invalid");
    await user.tab();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

const segItems: CapySegmentedItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const SegOwner = (props: Partial<CapySegmentedProps>) => {
  const [value, setValue] = useState("activos");
  return <CapySegmented items={segItems} value={value} onChange={setValue} {...props} />;
};

describe("contrato de campo: CapySegmented (DOM)", () => {
  it("el CapyField nombra al radiogroup, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderSuave(
      <CapyField label="Estado" help="Elige uno" status="err" required>
        <SegOwner />
      </CapyField>
    );
    const group = screen.getByRole("radiogroup", { name: /Estado/ });
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAttribute("aria-required", "true");
    expect(group).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(screen.getByText("Elige uno").id)
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("name lleva el valor al FormData; onBlur sólo al salir del grupo; ref al radiogroup", async () => {
    const onBlur = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { user } = renderSuave(
      <form>
        <SegOwner aria-label="Estado" name="estado" onBlur={onBlur} ref={ref} invalid />
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("estado")).toEqual(["activos"]);
    expect(ref.current).toHaveAttribute("role", "radiogroup");
    expect(ref.current).toHaveAttribute("aria-invalid", "true");
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(formEntries("estado")).toEqual(["bajas"]);
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("contrato de campo: CapyRating (DOM)", () => {
  it("el CapyField lo nombra, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderSuave(
      <CapyField label="Puntaje" help="Califica la atención" status="err" required>
        <CapyRating value={0} onChange={() => {}} />
      </CapyField>
    );
    const slider = screen.getByRole("slider", { name: /Puntaje/ });
    expect(slider).toHaveAttribute("aria-invalid", "true");
    expect(slider).toHaveAttribute("aria-required", "true");
    expect(slider).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(screen.getByText("Califica la atención").id)
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("name lleva el número al FormData (no si está deshabilitado); onBlur y ref llegan", async () => {
    const onBlur = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { user, unmount } = renderSuave(
      <form>
        <CapyRating name="score" value={3} onChange={() => {}} onBlur={onBlur} ref={ref} />
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("score")).toEqual(["3"]);
    expect(ref.current).toHaveAttribute("role", "slider");
    await user.tab();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
    unmount();

    renderSuave(
      <form>
        <CapyRating name="score" value={3} onChange={() => {}} disabled />
      </form>
    );
    expect(formEntries("score")).toEqual([]);
  });
});

describe("contrato de campo: CapyFileUpload (DOM)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("el CapyField lo nombra, lo describe y lo marca inválido", async () => {
    const { container } = renderSuave(
      <CapyField label="Adjuntos" help="Falta el certificado" status="err" required>
        <CapyFileUpload />
      </CapyField>
    );
    const zone = screen.getByRole("button", { name: /Adjuntos/ });
    expect(zone).toHaveAttribute("aria-invalid", "true");
    expect(zone).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(screen.getByText("Falta el certificado").id)
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("name va al <input type=file>, que se sincroniza con la lista; onBlur y ref llegan", async () => {
    // jsdom no trae DataTransfer ni deja asignar `files`: se espía la asignación.
    class FakeDataTransfer {
      list: File[] = [];
      items = { add: (f: File) => void this.list.push(f) };
      get files() {
        return this.list;
      }
    }
    vi.stubGlobal("DataTransfer", FakeDataTransfer);
    const onBlur = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { user, container } = renderSuave(
      <form>
        <CapyFileUpload name="docs" onBlur={onBlur} ref={ref} />
        <button type="button">Otro</button>
      </form>
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input).toHaveAttribute("name", "docs");
    const assigned: unknown[] = [];
    Object.defineProperty(input, "files", { configurable: true, set: (v) => void assigned.push(v) });

    const file = new File(["x"], "dni.pdf", { type: "application/pdf" });
    fireEvent.drop(ref.current!, { dataTransfer: { files: [file] } });
    expect(assigned.at(-1)).toEqual([file]);

    await user.tab();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
