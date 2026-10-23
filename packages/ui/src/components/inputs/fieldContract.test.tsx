import { fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraCheckbox } from "./KapiuaraCheckbox";
import { KapiuaraDatePicker } from "./KapiuaraDatePicker";
import { KapiuaraDateRangePicker } from "./KapiuaraDateRangePicker";
import { KapiuaraField } from "./KapiuaraField";
import { KapiuaraFileUpload } from "./KapiuaraFileUpload";
import { KapiuaraRadio } from "./KapiuaraRadio";
import { KapiuaraRating } from "./KapiuaraRating";
import { KapiuaraSelect } from "./KapiuaraSelect";
import {
  KapiuaraSegmented,
  type KapiuaraSegmentedItem,
  type KapiuaraSegmentedProps
} from "./KapiuaraSegmented";
import { KapiuaraSlider } from "./KapiuaraSlider";
import { KapiuaraSwitch } from "./KapiuaraSwitch";

// Contrato de campo: todo control acepta `name`, `onBlur`, `ref` al enfocable e `invalid`/`required`
// (prop o `KapiuaraField`). Acá se prueba que lo cumplan los controles fuera de los 6 inputs originales.

/** Valores que vería un submit nativo del primer `<form>` montado. */
const formEntries = (name: string) => new FormData(document.querySelector("form")!).getAll(name);

describe("contrato de campo: KapiuaraCheckbox y KapiuaraSwitch (DOM)", () => {
  const cases = [
    { title: "KapiuaraCheckbox", role: "checkbox" as const, Control: KapiuaraCheckbox },
    { title: "KapiuaraSwitch", role: "switch" as const, Control: KapiuaraSwitch }
  ];

  for (const { title, role, Control } of cases) {
    it(`${title}: el KapiuaraField lo nombra, lo describe y lo marca inválido y obligatorio`, async () => {
      const { container } = renderKapiuara(
        <form>
          <KapiuaraField label="Acepto los términos" help="Tienes que aceptarlos" status="err" required>
            <Control name="terms" />
          </KapiuaraField>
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
      const { user } = renderKapiuara(
        <form>
          <KapiuaraField label="Avisos">
            <Control name="news" onBlur={onBlur} />
          </KapiuaraField>
          <button type="button">Otro</button>
        </form>
      );
      expect(formEntries("news")).toEqual([]);
      await user.click(screen.getByRole(role, { name: /Avisos/ }));
      expect(formEntries("news")).toEqual(["on"]);
      await user.tab();
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it(`${title}: las props ganan sobre el KapiuaraField`, () => {
      renderKapiuara(
        <KapiuaraField label="Avisos" status="err" required>
          <Control id="propio" invalid={false} required={false} aria-describedby="extra" />
        </KapiuaraField>
      );
      const control = screen.getByRole(role);
      expect(control).toHaveAttribute("id", "propio");
      expect(control).not.toHaveAttribute("aria-invalid");
      expect(control).not.toHaveAttribute("aria-required");
      expect(control).toHaveAttribute("aria-describedby", "extra");
    });

    it(`${title}: invalid sin KapiuaraField marca aria-invalid`, () => {
      renderKapiuara(<Control aria-label="Suelto" invalid />);
      expect(screen.getByRole(role, { name: "Suelto" })).toHaveAttribute("aria-invalid", "true");
    });
  }
});

describe("contrato de campo: KapiuaraRadio (DOM)", () => {
  it("dentro de un KapiuaraField cada radio toma ayuda, invalid y required sin repetir el id del campo", async () => {
    const { container } = renderKapiuara(
      <form>
        <KapiuaraField label="Turno" help="Elige un turno" status="err" required>
          <KapiuaraRadio name="turno" value="m" label="Mañana" />
          <KapiuaraRadio name="turno" value="t" label="Tarde" />
        </KapiuaraField>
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
    const { user } = renderKapiuara(
      <form>
        <KapiuaraField label="Turno" status="err">
          <KapiuaraRadio name="turno" value="m" label="Mañana" onBlur={onBlur} invalid={false} />
          <KapiuaraRadio name="turno" value="t" label="Tarde" />
        </KapiuaraField>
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

describe("contrato de campo: KapiuaraSlider (DOM)", () => {
  it("el KapiuaraField lo nombra, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderKapiuara(
      <KapiuaraField label="Volumen" help="Demasiado alto" status="err" required>
        <KapiuaraSlider value={30} onChange={() => {}} />
      </KapiuaraField>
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
    const { user } = renderKapiuara(
      <form>
        <KapiuaraField label="Volumen" status="err">
          <KapiuaraSlider name="vol" value={30} onChange={() => {}} onBlur={onBlur} invalid={false} />
        </KapiuaraField>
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

const segItems: KapiuaraSegmentedItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const SegOwner = (props: Partial<KapiuaraSegmentedProps>) => {
  const [value, setValue] = useState("activos");
  return <KapiuaraSegmented items={segItems} value={value} onChange={setValue} {...props} />;
};

describe("contrato de campo: KapiuaraSegmented (DOM)", () => {
  it("el KapiuaraField nombra al radiogroup, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderKapiuara(
      <KapiuaraField label="Estado" help="Elige uno" status="err" required>
        <SegOwner />
      </KapiuaraField>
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
    const { user } = renderKapiuara(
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

describe("contrato de campo: KapiuaraRating (DOM)", () => {
  it("el KapiuaraField lo nombra, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderKapiuara(
      <KapiuaraField label="Puntaje" help="Califica la atención" status="err" required>
        <KapiuaraRating value={0} onChange={() => {}} />
      </KapiuaraField>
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
    const { user, unmount } = renderKapiuara(
      <form>
        <KapiuaraRating name="score" value={3} onChange={() => {}} onBlur={onBlur} ref={ref} />
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("score")).toEqual(["3"]);
    expect(ref.current).toHaveAttribute("role", "slider");
    await user.tab();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
    unmount();

    renderKapiuara(
      <form>
        <KapiuaraRating name="score" value={3} onChange={() => {}} disabled />
      </form>
    );
    expect(formEntries("score")).toEqual([]);
  });
});

describe("contrato de campo: KapiuaraFileUpload (DOM)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("el KapiuaraField lo nombra, lo describe y lo marca inválido", async () => {
    const { container } = renderKapiuara(
      <KapiuaraField label="Adjuntos" help="Falta el certificado" status="err" required>
        <KapiuaraFileUpload />
      </KapiuaraField>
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
    const { user, container } = renderKapiuara(
      <form>
        <KapiuaraFileUpload name="docs" onBlur={onBlur} ref={ref} />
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

const sedes = [
  { value: "cen", label: "Centro" },
  { value: "nor", label: "Norte" },
  { value: "sur", label: "Sur" }
];

describe("contrato de campo: KapiuaraSelect (DOM)", () => {
  it("onBlur no se dispara al elegir en su menú portaleado; sí al salir del control", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapiuara(
      <form>
        <KapiuaraField label="Sede">
          <KapiuaraSelect name="sede" options={sedes} defaultValue="cen" onBlur={onBlur} />
        </KapiuaraField>
        <button type="button">Otro</button>
      </form>
    );
    const combo = screen.getByRole("combobox", { name: /Sede/ });
    await user.click(combo);
    await user.click(screen.getByRole("option", { name: "Norte" }));
    expect(onBlur).not.toHaveBeenCalled();
    expect(formEntries("sede")).toEqual(["nor"]);
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("name: múltiple como inputs repetidos; sin valor, vacío", () => {
    renderKapiuara(
      <form>
        <KapiuaraSelect
          aria-label="Sedes"
          name="sedes"
          options={sedes}
          multiple
          defaultValue={["cen", "sur"]}
        />
        <KapiuaraSelect aria-label="Una" name="una" options={sedes} />
      </form>
    );
    expect(formEntries("sedes")).toEqual(["cen", "sur"]);
    expect(formEntries("una")).toEqual([""]);
  });
});

describe("contrato de campo: KapiuaraDatePicker (DOM)", () => {
  it("name serializa ISO (yyyy-mm-dd, hh:mm, yyyy-mm-ddThh:mm) en un input oculto", () => {
    const d = new Date(2026, 2, 5, 14, 30);
    renderKapiuara(
      <form>
        <KapiuaraDatePicker aria-label="Fecha" name="fecha" value={d} />
        <KapiuaraDatePicker aria-label="Hora" name="hora" mode="time" value={d} />
        <KapiuaraDatePicker aria-label="Turno" name="turno" mode="datetime" value={d} />
        <KapiuaraDatePicker aria-label="Vacía" name="vacia" />
      </form>
    );
    expect(formEntries("fecha")).toEqual(["2026-03-05"]);
    expect(formEntries("hora")).toEqual(["14:30"]);
    expect(formEntries("turno")).toEqual(["2026-03-05T14:30"]);
    expect(formEntries("vacia")).toEqual([""]);
    expect(screen.getByRole("textbox", { name: "Fecha" })).not.toHaveAttribute("name");
  });

  it("onBlur no se dispara al pasar el foco a su calendario; sí al salir del control", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapiuara(
      <form>
        <KapiuaraField label="Fecha">
          <KapiuaraDatePicker name="fecha" onBlur={onBlur} />
        </KapiuaraField>
        <button type="button">Otro</button>
      </form>
    );
    await user.click(screen.getByRole("textbox", { name: /Fecha/ }));
    await user.tab();
    await user.tab();
    expect(document.activeElement?.closest(".kapiuara-dp")).not.toBeNull();
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("contrato de campo: KapiuaraDateRangePicker (DOM)", () => {
  it("name serializa las puntas como name.from / name.to (ISO; vacío sin rango)", () => {
    renderKapiuara(
      <form>
        <KapiuaraDateRangePicker
          aria-label="Periodo"
          name="periodo"
          value={{ from: new Date(2026, 0, 2), to: new Date(2026, 0, 20) }}
        />
        <KapiuaraDateRangePicker aria-label="Otro periodo" name="otro" />
      </form>
    );
    expect(formEntries("periodo.from")).toEqual(["2026-01-02"]);
    expect(formEntries("periodo.to")).toEqual(["2026-01-20"]);
    expect(formEntries("otro.from")).toEqual([""]);
    expect(formEntries("otro.to")).toEqual([""]);
    expect(formEntries("periodo")).toEqual([]);
  });

  it("onBlur no se dispara al pasar el foco a su calendario; sí al salir del control", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapiuara(
      <form>
        <KapiuaraDateRangePicker aria-label="Periodo" onBlur={onBlur} />
        <button type="button">Otro</button>
      </form>
    );
    await user.click(screen.getByRole("textbox", { name: "Periodo" }));
    await user.tab();
    await user.tab();
    expect(document.activeElement?.closest(".kapiuara-dp")).not.toBeNull();
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("contrato de campo: revisión (DOM)", () => {
  afterEach(() => vi.unstubAllGlobals());

  const pickers = [
    { title: "KapiuaraDatePicker", Picker: KapiuaraDatePicker },
    { title: "KapiuaraDateRangePicker", Picker: KapiuaraDateRangePicker }
  ];

  for (const { title, Picker } of pickers) {
    it(`${title}: con el calendario cerrado, un mousedown afuera no toca el foco del campo`, async () => {
      const onBlur = vi.fn();
      const { user } = renderKapiuara(
        <div>
          <Picker aria-label="Fecha" onBlur={onBlur} />
          <p>Texto suelto</p>
        </div>
      );
      const input = screen.getByRole("textbox", { name: "Fecha" });
      await user.click(input);
      await user.keyboard("{Escape}");
      expect(input).toHaveFocus();
      fireEvent.mouseDown(screen.getByText("Texto suelto"));
      expect(input).toHaveFocus();
      expect(onBlur).not.toHaveBeenCalled();
    });
  }

  it("deshabilitados, los selectores de fecha no envían nada", () => {
    renderKapiuara(
      <form>
        <KapiuaraDatePicker aria-label="Fecha" name="fecha" value={new Date(2026, 2, 5)} disabled />
        <KapiuaraDateRangePicker
          aria-label="Periodo"
          name="periodo"
          value={{ from: new Date(2026, 0, 2), to: new Date(2026, 0, 20) }}
          disabled
        />
      </form>
    );
    expect(formEntries("fecha")).toEqual([]);
    expect(formEntries("periodo.from")).toEqual([]);
    expect(formEntries("periodo.to")).toEqual([]);
  });

  it("KapiuaraSelect: opciones, limpiar y quitar chip previenen el mousedown (no roban el foco)", async () => {
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Sedes" options={sedes} multiple clearable defaultValue={["cen"]} />
    );
    await user.click(screen.getByRole("combobox", { name: "Sedes" }));
    // `fireEvent` devuelve false cuando el handler llamó a preventDefault.
    expect(fireEvent.mouseDown(screen.getByRole("option", { name: "Norte" }))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Limpiar selección" }))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Quitar Centro" }))).toBe(false);
  });

  it("KapiuaraFileUpload: sin archivos ni en la lista ni en el input, no sincroniza", () => {
    const created = vi.fn();
    vi.stubGlobal(
      "DataTransfer",
      class {
        constructor() {
          created();
        }
      }
    );
    renderKapiuara(<KapiuaraFileUpload name="docs" />);
    expect(created).not.toHaveBeenCalled();
  });
});
