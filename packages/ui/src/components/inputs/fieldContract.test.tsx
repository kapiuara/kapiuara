import { fireEvent, screen } from "@testing-library/react";
import { createRef, useState, type ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCheckbox } from "./KapiCheckbox";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiField } from "./KapiField";
import { KapiFileUpload } from "./KapiFileUpload";
import { KapiRadio } from "./KapiRadio";
import { KapiRating } from "./KapiRating";
import { KapiSelect } from "./KapiSelect";
import { KapiSegmented, type KapiSegmentedItem, type KapiSegmentedProps } from "./KapiSegmented";
import { KapiSlider } from "./KapiSlider";
import { KapiSwitch } from "./KapiSwitch";

// Contrato de campo: todo control acepta `name`, `onBlur`, `ref` al enfocable e `invalid`/`required`
// (prop o `KapiField`). Acá se prueba que lo cumplan los controles fuera de los 6 inputs originales.

/** Valores que vería un submit nativo del primer `<form>` montado. */
const formEntries = (name: string) => new FormData(document.querySelector("form")!).getAll(name);

describe("contrato de campo: KapiCheckbox y KapiSwitch (DOM)", () => {
  const cases = [
    { title: "KapiCheckbox", role: "checkbox" as const, Control: KapiCheckbox },
    { title: "KapiSwitch", role: "switch" as const, Control: KapiSwitch }
  ];

  for (const { title, role, Control } of cases) {
    it(`${title}: el KapiField lo nombra, lo describe y lo marca inválido y obligatorio`, async () => {
      const { container } = renderKapi(
        <form>
          <KapiField label="Acepto los términos" help="Tienes que aceptarlos" invalid required>
            <Control name="terms" />
          </KapiField>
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
      const { user } = renderKapi(
        <form>
          <KapiField label="Avisos">
            <Control name="news" onBlur={onBlur} />
          </KapiField>
          <button type="button">Otro</button>
        </form>
      );
      expect(formEntries("news")).toEqual([]);
      await user.click(screen.getByRole(role, { name: /Avisos/ }));
      expect(formEntries("news")).toEqual(["on"]);
      await user.tab();
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it(`${title}: las props ganan sobre el KapiField`, () => {
      renderKapi(
        <KapiField label="Avisos" invalid required>
          <Control id="propio" invalid={false} required={false} aria-describedby="extra" />
        </KapiField>
      );
      const control = screen.getByRole(role);
      expect(control).toHaveAttribute("id", "propio");
      expect(control).not.toHaveAttribute("aria-invalid");
      expect(control).not.toHaveAttribute("aria-required");
      expect(control).toHaveAttribute("aria-describedby", "extra");
    });

    it(`${title}: invalid sin KapiField marca aria-invalid`, () => {
      renderKapi(<Control aria-label="Suelto" invalid />);
      expect(screen.getByRole(role, { name: "Suelto" })).toHaveAttribute("aria-invalid", "true");
    });
  }
});

describe("contrato de campo: KapiRadio (DOM)", () => {
  it("dentro de un KapiField cada radio toma ayuda, invalid y required sin repetir el id del campo", async () => {
    const { container } = renderKapi(
      <form>
        <KapiField label="Turno" help="Elige un turno" invalid required>
          <KapiRadio name="turno" value="m" label="Mañana" />
          <KapiRadio name="turno" value="t" label="Tarde" />
        </KapiField>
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
    const { user } = renderKapi(
      <form>
        <KapiField label="Turno" invalid>
          <KapiRadio name="turno" value="m" label="Mañana" onBlur={onBlur} invalid={false} />
          <KapiRadio name="turno" value="t" label="Tarde" />
        </KapiField>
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

describe("contrato de campo: KapiSlider (DOM)", () => {
  it("el KapiField lo nombra, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderKapi(
      <KapiField label="Volumen" help="Demasiado alto" invalid required>
        <KapiSlider value={30} onChange={() => {}} />
      </KapiField>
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
    const { user } = renderKapi(
      <form>
        <KapiField label="Volumen" invalid>
          <KapiSlider name="vol" value={30} onChange={() => {}} onBlur={onBlur} invalid={false} />
        </KapiField>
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

const segItems: KapiSegmentedItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const SegOwner = (props: Partial<KapiSegmentedProps>) => {
  const [value, setValue] = useState("activos");
  return <KapiSegmented items={segItems} value={value} onChange={setValue} {...props} />;
};

describe("contrato de campo: KapiSegmented (DOM)", () => {
  it("el KapiField nombra al radiogroup, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderKapi(
      <KapiField label="Estado" help="Elige uno" invalid required>
        <SegOwner />
      </KapiField>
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
    const { user } = renderKapi(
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

describe("contrato de campo: KapiRating (DOM)", () => {
  it("el KapiField lo nombra, lo describe y lo marca inválido y obligatorio", async () => {
    const { container } = renderKapi(
      <KapiField label="Puntaje" help="Califica la atención" invalid required>
        <KapiRating value={0} onChange={() => {}} />
      </KapiField>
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
    const { user, unmount } = renderKapi(
      <form>
        <KapiRating name="score" value={3} onChange={() => {}} onBlur={onBlur} ref={ref} />
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("score")).toEqual(["3"]);
    expect(ref.current).toHaveAttribute("role", "slider");
    await user.tab();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
    unmount();

    renderKapi(
      <form>
        <KapiRating name="score" value={3} onChange={() => {}} disabled />
      </form>
    );
    expect(formEntries("score")).toEqual([]);
  });
});

describe("contrato de campo: KapiFileUpload (DOM)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("el KapiField lo nombra, lo describe y lo marca inválido", async () => {
    const { container } = renderKapi(
      <KapiField label="Adjuntos" help="Falta el certificado" invalid required>
        <KapiFileUpload />
      </KapiField>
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
    const { user, container } = renderKapi(
      <form>
        <KapiFileUpload name="docs" onBlur={onBlur} ref={ref} />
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

describe("contrato de campo: KapiSelect (DOM)", () => {
  it("onBlur no se dispara al elegir en su menú portaleado; sí al salir del control", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiField label="Sede">
          <KapiSelect name="sede" options={sedes} defaultValue="cen" onBlur={onBlur} />
        </KapiField>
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
    renderKapi(
      <form>
        <KapiSelect aria-label="Sedes" name="sedes" options={sedes} multiple defaultValue={["cen", "sur"]} />
        <KapiSelect aria-label="Una" name="una" options={sedes} />
      </form>
    );
    expect(formEntries("sedes")).toEqual(["cen", "sur"]);
    expect(formEntries("una")).toEqual([""]);
  });
});

describe("contrato de campo: KapiDatePicker (DOM)", () => {
  it("name serializa ISO (yyyy-mm-dd, hh:mm, yyyy-mm-ddThh:mm) en un input oculto", () => {
    const d = new Date(2026, 2, 5, 14, 30);
    renderKapi(
      <form>
        <KapiDatePicker aria-label="Fecha" name="fecha" value={d} />
        <KapiDatePicker aria-label="Hora" name="hora" mode="time" value={d} />
        <KapiDatePicker aria-label="Turno" name="turno" mode="datetime" value={d} />
        <KapiDatePicker aria-label="Vacía" name="vacia" />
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
    const { user } = renderKapi(
      <form>
        <KapiField label="Fecha">
          <KapiDatePicker name="fecha" onBlur={onBlur} />
        </KapiField>
        <button type="button">Otro</button>
      </form>
    );
    await user.click(screen.getByRole("textbox", { name: /Fecha/ }));
    await user.tab();
    await user.tab();
    expect(document.activeElement?.closest(".kapi-dp__pop")).not.toBeNull();
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("contrato de campo: KapiDateRangePicker (DOM)", () => {
  it("name serializa las puntas como name.from / name.to (ISO; vacío sin rango)", () => {
    renderKapi(
      <form>
        <KapiDateRangePicker
          aria-label="Periodo"
          name="periodo"
          value={{ from: new Date(2026, 0, 2), to: new Date(2026, 0, 20) }}
        />
        <KapiDateRangePicker aria-label="Otro periodo" name="otro" />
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
    const { user } = renderKapi(
      <form>
        <KapiDateRangePicker aria-label="Periodo" onBlur={onBlur} />
        <button type="button">Otro</button>
      </form>
    );
    await user.click(screen.getByRole("textbox", { name: "Periodo" }));
    await user.tab();
    await user.tab();
    expect(document.activeElement?.closest(".kapi-dp__pop")).not.toBeNull();
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("contrato de campo: revisión (DOM)", () => {
  afterEach(() => vi.unstubAllGlobals());

  const pickers: { title: string; Picker: ComponentType<{ "aria-label": string; onBlur: () => void }> }[] = [
    { title: "KapiDatePicker", Picker: KapiDatePicker },
    { title: "KapiDateRangePicker", Picker: KapiDateRangePicker }
  ];

  for (const { title, Picker } of pickers) {
    it(`${title}: con el calendario cerrado, un pointerdown afuera no toca el foco del campo`, async () => {
      const onBlur = vi.fn();
      const { user } = renderKapi(
        <div>
          <Picker aria-label="Fecha" onBlur={onBlur} />
          <p>Texto suelto</p>
        </div>
      );
      const input = screen.getByRole("textbox", { name: "Fecha" });
      await user.click(input);
      await user.keyboard("{Escape}");
      expect(input).toHaveFocus();
      fireEvent.pointerDown(screen.getByText("Texto suelto"));
      expect(input).toHaveFocus();
      expect(onBlur).not.toHaveBeenCalled();
    });
  }

  it("deshabilitados, los selectores de fecha no envían nada", () => {
    renderKapi(
      <form>
        <KapiDatePicker aria-label="Fecha" name="fecha" value={new Date(2026, 2, 5)} disabled />
        <KapiDateRangePicker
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

  it("KapiSelect: opciones, limpiar y quitar chip previenen el mousedown (no roban el foco)", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Sedes" options={sedes} multiple clearable defaultValue={["cen"]} />
    );
    await user.click(screen.getByRole("combobox", { name: "Sedes" }));
    // `fireEvent` devuelve false cuando el handler llamó a preventDefault.
    expect(fireEvent.mouseDown(screen.getByRole("option", { name: "Norte" }))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Limpiar selección" }))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Quitar Centro" }))).toBe(false);
  });

  it("KapiFileUpload: sin archivos ni en la lista ni en el input, no sincroniza", () => {
    const created = vi.fn();
    vi.stubGlobal(
      "DataTransfer",
      class {
        constructor() {
          created();
        }
      }
    );
    renderKapi(<KapiFileUpload name="docs" />);
    expect(created).not.toHaveBeenCalled();
  });
});

describe("el asterisco de obligatorio es un elemento propio", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /*
   * Salía como nodo de texto suelto dentro del `<label>`, así que no había forma de pintarlo,
   * espaciarlo ni ocultarlo sin tocar la etiqueta entera. Encontrado migrando un front que lo
   * quería rojo: no existía selector que lo alcanzara.
   */
  it("se puede alcanzar por CSS sin tocar el texto de la etiqueta", () => {
    renderKapi(
      <KapiField label="Mail" required>
        <input />
      </KapiField>
    );
    const marca = document.querySelector(".kapi-field__req");
    expect(marca).not.toBeNull();
    expect(marca?.textContent).toContain("*");
  });

  /* Es decoración: quien usa lector de pantalla ya recibe `aria-required` en el control. */
  it("no se lo anuncia dos veces a un lector de pantalla", () => {
    renderKapi(
      <KapiField label="Mail" required>
        <input />
      </KapiField>
    );
    expect(document.querySelector(".kapi-field__req")).toHaveAttribute("aria-hidden", "true");
  });

  it("sin `required` no se dibuja nada", () => {
    renderKapi(
      <KapiField label="Mail">
        <input />
      </KapiField>
    );
    expect(document.querySelector(".kapi-field__req")).toBeNull();
  });
});

describe("la casilla con descripción", () => {
  /*
   * `KapiCheckbox` sólo aceptaba `label`, y es un patrón corriente de formulario de permisos:
   * casilla, etiqueta corta y una línea que explica qué habilita. Sin ranura, ese texto quedaba
   * como nodo suelto dentro del `<label>`, que no reserva alto y se desborda sobre lo que sigue.
   */
  it("dibuja la descripción y la ata al control", () => {
    renderKapi(<KapiCheckbox label="Superadmin" help="Control total del panel." />);
    const ayuda = document.querySelector(".kapi-check__help");
    expect(ayuda?.textContent).toBe("Control total del panel.");
    const caja = screen.getByRole("checkbox");
    expect(caja.getAttribute("aria-describedby")).toBe(ayuda?.id);
  });

  /*
   * El texto vive dentro del `<label>`, así que sin decir nada el nombre accesible sale
   * «Superadmin Control total.» y, como `aria-describedby` apunta a lo mismo, el lector lo lee DOS
   * veces: una como nombre y otra como descripción. El nombre es lo que NOMBRA al control; la
   * ayuda es lo que lo explica.
   */
  it("la ayuda no se mete en el nombre: nombra la etiqueta y describe la ayuda", () => {
    renderKapi(<KapiCheckbox label="Superadmin" help="Control total." />);
    const caja = screen.getByRole("checkbox");
    expect(caja).toHaveAccessibleName("Superadmin");
    expect(caja).toHaveAccessibleDescription("Control total.");
  });

  it("sin descripción, la etiqueta sigue siendo texto directo", () => {
    renderKapi(<KapiCheckbox label="Activo" />);
    expect(document.querySelector(".kapi-check__help")).toBeNull();
    expect(screen.getByLabelText("Activo")).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).not.toHaveAttribute("aria-labelledby");
  });

  it("no tiene hallazgos de accesibilidad", async () => {
    const { container } = renderKapi(<KapiCheckbox label="Superadmin" help="Control total." />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
