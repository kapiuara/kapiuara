import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiChatList } from "../chat/KapiChatList";
import { KapiCommandPalette } from "../overlays/KapiCommandPalette";
import { pickerIsChip } from "./datePickerLogic";
import { fieldContextValue, resolveReadOnly } from "./fieldLogic";
import { KapiAutocomplete } from "./KapiAutocomplete";
import { KapiChecklist } from "./KapiChecklist";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiField } from "./KapiField";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiRating } from "./KapiRating";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiSlider } from "./KapiSlider";
import { KapiSwitch } from "./KapiSwitch";
import { KapiTagInput } from "./KapiTagInput";
import { nextRadioIndex } from "./segmentedLogic";
import { resolveChipLabel } from "./selectLogic";

const options = [
  { value: "activo", label: "Activo" },
  { value: "baja", label: "Baja" }
];
const segItems = [
  { id: "a", label: "Uno" },
  { id: "b", label: "Dos", disabled: true },
  { id: "c", label: "Tres" }
];

/** El control quedó dentro de un `KapiField` propio con la clase pedida, nombrado y descrito. */
const expectOwnField = (container: HTMLElement, control: HTMLElement) => {
  const field = container.querySelector(".kapi-field.mi-campo");
  expect(field).not.toBeNull();
  expect(field).toContainElement(control);
  expect(field?.querySelector(":scope > label")).toHaveTextContent("Etiqueta");
  expect(control).toHaveAccessibleName("Etiqueta");
  expect(control).toHaveAccessibleDescription(expect.stringContaining("Ayuda"));
};

describe("S1 · label/help/fieldClassName en todo control de valor", () => {
  it("KapiSelect se envuelve solo en un KapiField", () => {
    const { container } = renderKapi(
      <KapiSelect label="Etiqueta" help="Ayuda" fieldClassName="mi-campo" options={options} />
    );
    expectOwnField(container, screen.getByRole("combobox"));
  });

  it("KapiSelect no buscable (combobox div) toma el nombre por aria-labelledby", () => {
    const { container } = renderKapi(
      <KapiSelect
        label="Etiqueta"
        help="Ayuda"
        fieldClassName="mi-campo"
        searchable={false}
        options={options}
      />
    );
    expectOwnField(container, screen.getByRole("combobox"));
  });

  it("KapiDatePicker y KapiDateRangePicker con variant=field", () => {
    const one = renderKapi(
      <KapiDatePicker variant="field" label="Etiqueta" help="Ayuda" fieldClassName="mi-campo" />
    );
    expectOwnField(one.container, screen.getByRole("textbox"));
    expect(one.container.querySelector(".kapi-filterchip")).toBeNull();
    one.unmount();
    const range = renderKapi(
      <KapiDateRangePicker variant="field" label="Etiqueta" help="Ayuda" fieldClassName="mi-campo" />
    );
    expectOwnField(range.container, screen.getByRole("textbox"));
  });

  it("KapiTagInput, KapiRating y KapiSegmented", () => {
    const tags = renderKapi(<KapiTagInput label="Etiqueta" help="Ayuda" fieldClassName="mi-campo" />);
    expectOwnField(tags.container, screen.getByRole("textbox"));
    tags.unmount();
    const rating = renderKapi(
      <KapiRating label="Etiqueta" help="Ayuda" fieldClassName="mi-campo" defaultValue={2} />
    );
    expectOwnField(rating.container, screen.getByRole("slider"));
    rating.unmount();
    const seg = renderKapi(
      <KapiSegmented label="Etiqueta" help="Ayuda" fieldClassName="mi-campo" items={segItems} />
    );
    expectOwnField(seg.container, screen.getByRole("radiogroup"));
  });

  it("KapiSlider y KapiChecklist conservan su título propio y suman `help`", () => {
    const slider = renderKapi(<KapiSlider label="Volumen" help="Ayuda" />);
    const range = screen.getByRole("slider");
    expect(range).toHaveAccessibleName("Volumen");
    expect(range).toHaveAccessibleDescription("Ayuda");
    expect(slider.container.querySelector(".kapi-slider__head > label")).toHaveTextContent("Volumen");
    slider.unmount();
    const list = renderKapi(
      <KapiChecklist label="Áreas" help="Ayuda" fieldClassName="mi-campo" items={[{ id: "x", label: "X" }]} />
    );
    const box = screen.getByRole("listbox");
    expect(box).toHaveAccessibleName("Áreas");
    expect(box).toHaveAccessibleDescription("Ayuda");
    expect(list.container.querySelector(".kapi-field.mi-campo")).toContainElement(box);
  });

  it("un formulario con label en cada control no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <form>
        <KapiSelect label="Estado" options={options} />
        <KapiDatePicker variant="field" label="Desde" />
        <KapiTagInput label="Correos" />
        <KapiRating label="Puntaje" defaultValue={3} />
        <KapiSegmented label="Vista" items={segItems} />
        <KapiSwitch label="Avisos" />
      </form>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("S1 · chipLabel y el alias `label` en el chip", () => {
  it("resolveChipLabel: chipLabel canónico, label en el chip como alias, label fuera del chip es del campo", () => {
    expect(resolveChipLabel({ chip: true, chipLabel: "Estado", label: "Campo" })).toEqual({
      chipLabel: "Estado",
      fieldLabel: "Campo"
    });
    expect(resolveChipLabel({ chip: true, label: "Estado" })).toEqual({
      chipLabel: "Estado",
      fieldLabel: undefined
    });
    expect(resolveChipLabel({ chip: false, chipLabel: "x", label: "Campo" })).toEqual({
      chipLabel: undefined,
      fieldLabel: "Campo"
    });
  });

  it("pickerIsChip: variant decide; sin ella rige la regla vieja", () => {
    expect(pickerIsChip({ label: "Fecha" })).toBe(true);
    expect(pickerIsChip({ icon: "i" })).toBe(true);
    expect(pickerIsChip({ chipLabel: "Fecha" })).toBe(true);
    expect(pickerIsChip({})).toBe(false);
    expect(pickerIsChip({ variant: "field", label: "Fecha", icon: "i" })).toBe(false);
    expect(pickerIsChip({ variant: "chip" })).toBe(true);
  });

  it("KapiSelect chip con chipLabel dibuja el rótulo y no se envuelve", () => {
    const { container } = renderKapi(<KapiSelect variant="chip" chipLabel="Estado" options={options} />);
    expect(container.querySelector(".kapisel__chiplabel")).toHaveTextContent("Estado:");
    expect(screen.getByRole("combobox")).toHaveAccessibleName("Estado");
    expect(container.querySelector(".kapi-field")).toBeNull();
  });

  it("KapiSelect chip con label (alias deprecado) se ve igual que antes", () => {
    const { container } = renderKapi(<KapiSelect variant="chip" label="Estado" options={options} />);
    expect(container.querySelector(".kapisel__chiplabel")).toHaveTextContent("Estado:");
    expect(container.querySelector(".kapi-field")).toBeNull();
  });

  it("KapiDatePicker: label suelto sigue armando el chip; chipLabel también", () => {
    const old = renderKapi(<KapiDatePicker label="Fecha" />);
    expect(old.container.querySelector(".kapi-filterchip .kapi-dp__label")).toHaveTextContent("Fecha:");
    expect(old.container.querySelector(".kapi-field")).toBeNull();
    old.unmount();
    const neu = renderKapi(<KapiDateRangePicker chipLabel="Período" />);
    expect(neu.container.querySelector(".kapi-filterchip .kapi-dp__label")).toHaveTextContent("Período:");
  });
});

describe("S4 · emptyMessage / loadingMessage / loadDelay", () => {
  it("KapiSelect: emptyMessage (ReactNode) gana sobre noOptionsMessage", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="S" options={[]} emptyMessage={<b>Vacío</b>} noOptionsMessage="Viejo" />
    );
    await user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Vacío").tagName).toBe("B");
    expect(screen.queryByText("Viejo")).toBeNull();
  });

  it("KapiAutocomplete: emptyMessage y loadingMessage ganan sobre los alias; loadDelay sobre debounceMs", async () => {
    const empty = renderKapi(
      <KapiAutocomplete aria-label="A" value="" options={[]} emptyMessage="Vacío" noResultsText="Viejo" />
    );
    await empty.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Vacío")).toBeInTheDocument();
    expect(screen.queryByText("Viejo")).toBeNull();
    empty.unmount();
    const load = vi.fn(() => new Promise<string[]>(() => {}));
    const busy = renderKapi(
      <KapiAutocomplete
        aria-label="A"
        value="a"
        loadOptions={load}
        loadDelay={0}
        debounceMs={60_000}
        loadingMessage="Esperando"
        loadingText="Viejo"
      />
    );
    await busy.user.click(screen.getByRole("combobox"));
    expect(await screen.findByText("Esperando")).toBeInTheDocument();
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
  });

  it("KapiCommandPalette: emptyMessage gana sobre emptyLabel", () => {
    renderKapi(
      <KapiCommandPalette open onClose={() => {}} groups={[]} emptyMessage="Nada" emptyLabel="Viejo" />
    );
    expect(screen.getByText("Nada")).toBeInTheDocument();
    expect(screen.queryByText("Viejo")).toBeNull();
  });

  it("KapiChatList: emptyMessage gana sobre empty, que sigue andando solo", () => {
    const both = renderKapi(<KapiChatList items={[]} emptyMessage="Nueva" empty="Vieja" />);
    expect(screen.getByText("Nueva")).toBeInTheDocument();
    expect(screen.queryByText("Vieja")).toBeNull();
    both.unmount();
    renderKapi(<KapiChatList items={[]} empty="Vieja" />);
    expect(screen.getByText("Vieja")).toBeInTheDocument();
  });
});

describe("S10 · KapiSwitch label", () => {
  it("el texto va dentro de la etiqueta del interruptor: lo nombra y lo alterna", async () => {
    const { user, container } = renderKapi(<KapiSwitch label="Avisos" className="extra" />);
    const sw = screen.getByRole("switch", { name: "Avisos" });
    await user.click(screen.getByText("Avisos"));
    expect(sw).toBeChecked();
    expect(container.querySelectorAll("label")).toHaveLength(1);
    expect(container.querySelector("label")).toHaveClass("kapi-switchfield", "extra");
    expect(container.querySelector(".kapi-switch .kapi-switch__track")).not.toBeNull();
  });

  it("sin label el marcado es el de siempre", () => {
    const { container } = renderKapi(<KapiSwitch aria-label="Avisos" className="extra" />);
    const root = container.firstElementChild;
    expect(root?.tagName).toBe("LABEL");
    expect(root).toHaveClass("kapi-switch", "extra");
    expect(root?.querySelector(":scope > input[role='switch']")).not.toBeNull();
  });
});

describe("S11 · readOnly", () => {
  it("resolveReadOnly: la prop gana (también false); sin ella, el campo", () => {
    const ctx = fieldContextValue({ controlId: "x", readOnly: true });
    expect(resolveReadOnly(undefined, ctx)).toBe(true);
    expect(resolveReadOnly(false, ctx)).toBe(false);
    expect(resolveReadOnly(undefined, null)).toBe(false);
    expect(fieldContextValue({ controlId: "x" })).not.toHaveProperty("readOnly");
  });

  it("KapiSelect readOnly: enfocable, aria-readonly, no abre ni limpia", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiSelect
        aria-label="S"
        readOnly
        clearable
        defaultValue="activo"
        options={options}
        onChange={onChange}
      />
    );
    const combo = screen.getByRole("combobox");
    expect(combo).toHaveAttribute("aria-readonly", "true");
    await user.click(combo);
    expect(combo).toHaveFocus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Limpiar selección" })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector(".kapisel--readonly")).not.toBeNull();
  });

  it("KapiField readOnly llega al control por contexto", () => {
    renderKapi(
      <KapiField label="Estado" readOnly>
        <KapiSelect options={options} />
      </KapiField>
    );
    expect(screen.getByRole("combobox", { name: "Estado" })).toHaveAttribute("aria-readonly", "true");
  });

  it("KapiDatePicker/KapiDateRangePicker readOnly: el foco no abre el calendario", async () => {
    const { user } = renderKapi(
      <>
        <KapiDatePicker aria-label="Fecha" readOnly defaultValue={new Date(2026, 2, 9)} />
        <KapiDateRangePicker aria-label="Rango" readOnly />
      </>
    );
    for (const name of ["Fecha", "Rango"]) {
      const input = screen.getByRole("textbox", { name });
      await user.click(input);
      expect(input).toHaveAttribute("readonly");
      await user.keyboard("{ArrowDown}");
      expect(screen.queryByRole("grid")).toBeNull();
    }
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveValue("09/03/2026");
  });

  it("KapiAutocomplete readOnly no sugiere", async () => {
    const { user } = renderKapi(<KapiAutocomplete aria-label="A" value="" readOnly options={["Ana"]} />);
    await user.click(screen.getByRole("combobox"));
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("KapiNumberStepper readOnly: ni flechas ni botones cambian el valor", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiNumberStepper aria-label="N" readOnly defaultValue={2} onChange={onChange} />
    );
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: "Aumentar" })).toBeDisabled();
    expect(input).toHaveValue("2");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("KapiRating, KapiSlider y KapiSegmented readOnly anuncian aria-readonly y no cambian", async () => {
    const onRate = vi.fn();
    const onSeg = vi.fn();
    const onSlide = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiRating aria-label="R" readOnly defaultValue={2} onChange={onRate} />
        <KapiSlider aria-label="V" readOnly defaultValue={10} onChange={onSlide} />
        <KapiSegmented aria-label="G" readOnly items={segItems} defaultValue="a" onChange={onSeg} />
      </>
    );
    const rating = screen.getByRole("slider", { name: "R" });
    expect(rating).toHaveAttribute("aria-readonly", "true");
    rating.focus();
    await user.keyboard("{ArrowRight}");
    expect(onRate).not.toHaveBeenCalled();
    const slider = screen.getByRole("slider", { name: "V" });
    expect(slider).toHaveAttribute("aria-readonly", "true");
    fireEvent.change(slider, { target: { value: "50" } });
    expect(onSlide).not.toHaveBeenCalled();
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-readonly", "true");
    await user.click(screen.getByRole("radio", { name: "Tres" }));
    expect(onSeg).not.toHaveBeenCalled();
  });

  it("KapiTagInput readOnly: no agrega ni quita etiquetas", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiTagInput aria-label="T" readOnly defaultValue={["ana"]} onChange={onChange} />
    );
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("readonly");
    await user.click(input);
    await user.keyboard("{Backspace}");
    expect(screen.queryByRole("button", { name: /Quitar/ })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("KapiChecklist readOnly: se recorre pero no se marca", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiChecklist aria-label="L" readOnly items={[{ id: "x", label: "X" }]} onChange={onChange} />
    );
    const box = screen.getByRole("listbox");
    expect(box).toHaveAttribute("aria-readonly", "true");
    await user.click(within(box).getByRole("option"));
    box.focus();
    await user.keyboard(" ");
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("S11 · disabled y size en KapiSegmented", () => {
  it("nextRadioIndex saltea los deshabilitados y conserva la vuelta", () => {
    const off = (i: number) => i === 1;
    expect(nextRadioIndex(3, 0, "ArrowRight", off)).toBe(2);
    expect(nextRadioIndex(3, 2, "ArrowLeft", off)).toBe(0);
    expect(nextRadioIndex(3, 2, "ArrowRight", off)).toBe(0);
    expect(nextRadioIndex(3, -1, "End")).toBe(2);
    expect(nextRadioIndex(3, 0, "x")).toBeUndefined();
    expect(nextRadioIndex(2, 0, "ArrowRight", () => true)).toBeUndefined();
  });

  it("las flechas saltean el ítem deshabilitado; disabled entero apaga todo", async () => {
    const onChange = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiSegmented aria-label="G" items={segItems} defaultValue="a" onChange={onChange} />
    );
    expect(screen.getByRole("radio", { name: "Dos" })).toBeDisabled();
    screen.getByRole("radio", { name: "Uno" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("c");
    expect(screen.getByRole("radio", { name: "Tres" })).toHaveFocus();
    unmount();
    renderKapi(<KapiSegmented aria-label="G" disabled size="sm" items={segItems} />);
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveClass("kapi-seg--sm");
    for (const radio of within(group).getAllByRole("radio")) expect(radio).toBeDisabled();
  });
});
