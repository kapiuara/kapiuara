import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { KapiAutocomplete } from "./inputs/KapiAutocomplete";
import { KapiDatePicker } from "./inputs/KapiDatePicker";
import { KapiDateRangePicker } from "./inputs/KapiDateRangePicker";
import { KapiNumberStepper } from "./inputs/KapiNumberStepper";
import { KapiRating } from "./inputs/KapiRating";
import { KapiSearchChip } from "./inputs/KapiSearchChip";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiSlider } from "./inputs/KapiSlider";
import { KapiFilterChips } from "./navigation/KapiFilterChips";
import { KapiTabs } from "./navigation/KapiTabs";
import { KapiDropdown } from "./overlays/KapiDropdown";

// T7 (S7): los controles de valor aceptan los dos modos. Con `value` manda el padre (cambiar sólo
// avisa); sin `value`, `defaultValue` es el valor inicial y el control guarda los cambios.

/** Valores que vería un submit nativo del primer `<form>` montado. */
const formEntries = (name: string) => new FormData(document.querySelector("form")!).getAll(name);

const items = [
  { id: "a", label: "Uno" },
  { id: "b", label: "Dos" },
  { id: "c", label: "Tres" }
];

describe("KapiRating: controlado y sin controlar", () => {
  it("sin controlar: defaultValue arranca, la flecha cambia, avisa y el form envía el valor", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiRating defaultValue={2} onChange={onChange} name="nota" />
      </form>
    );
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuenow", "2");
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith(3);
    expect(slider).toHaveAttribute("aria-valuenow", "3");
    expect(formEntries("nota")).toEqual(["3"]);
  });

  it("sin controlar y sin onChange: con defaultValue sigue siendo interactivo (para un form nativo)", async () => {
    const { user } = renderKapi(
      <form>
        <KapiRating defaultValue={1} name="nota" />
      </form>
    );
    const slider = screen.getByRole("slider");
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(formEntries("nota")).toEqual(["2"]);
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiRating value={2} onChange={onChange} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith(3);
    expect(slider).toHaveAttribute("aria-valuenow", "2");
  });

  it("sin onChange ni defaultValue sigue siendo de sólo lectura (comportamiento previo)", () => {
    renderKapi(<KapiRating value={3} />);
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

describe("KapiSlider: controlado y sin controlar", () => {
  it("sin controlar: defaultValue arranca, mover cambia, avisa y el form envía el número", () => {
    const onChange = vi.fn();
    renderKapi(
      <form>
        <KapiSlider aria-label="Volumen" defaultValue={20} onChange={onChange} name="vol" />
      </form>
    );
    const range = screen.getByRole("slider");
    expect(range).toHaveValue("20");
    fireEvent.change(range, { target: { value: "45" } });
    expect(onChange).toHaveBeenCalledWith(45);
    expect(range).toHaveValue("45");
    expect(formEntries("vol")).toEqual(["45"]);
  });

  it("controlado sin actualizar value: queda quieto y avisa", () => {
    const onChange = vi.fn();
    renderKapi(<KapiSlider aria-label="Volumen" value={20} onChange={onChange} />);
    const range = screen.getByRole("slider");
    fireEvent.change(range, { target: { value: "45" } });
    expect(onChange).toHaveBeenCalledWith(45);
    expect(range).toHaveValue("20");
  });
});

describe("KapiNumberStepper: controlado y sin controlar", () => {
  it("sin controlar: defaultValue arranca, + suma, avisa y el form envía el número", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiNumberStepper aria-label="Cantidad" defaultValue={3} onChange={onChange} name="cant" />
      </form>
    );
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    expect(onChange).toHaveBeenCalledWith(4);
    expect(screen.getByRole("spinbutton")).toHaveValue("4");
    expect(formEntries("cant")).toEqual(["4"]);
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberStepper aria-label="Cantidad" value={3} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    expect(onChange).toHaveBeenCalledWith(4);
    expect(screen.getByRole("spinbutton")).toHaveValue("3");
  });
});

describe("KapiSegmented: controlado y sin controlar", () => {
  it("sin controlar: defaultValue marca, el clic cambia, avisa y el form envía el id", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiSegmented aria-label="Estado" items={items} defaultValue="b" onChange={onChange} name="estado" />
      </form>
    );
    expect(screen.getByRole("radio", { name: "Dos" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("radio", { name: "Tres" }));
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.getByRole("radio", { name: "Tres" })).toHaveAttribute("aria-checked", "true");
    expect(formEntries("estado")).toEqual(["c"]);
  });

  it("sin controlar y sin defaultValue: arranca en la primera opción", () => {
    renderKapi(<KapiSegmented aria-label="Estado" items={items} />);
    expect(screen.getByRole("radio", { name: "Uno" })).toHaveAttribute("aria-checked", "true");
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSegmented aria-label="Estado" items={items} value="b" onChange={onChange} />
    );
    await user.click(screen.getByRole("radio", { name: "Tres" }));
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.getByRole("radio", { name: "Dos" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("KapiTabs: controlado y sin controlar", () => {
  it("sin controlar: defaultValue activa, el clic cambia y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiTabs items={items} defaultValue="b" onChange={onChange} />);
    expect(screen.getByRole("tab", { name: "Dos" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "Tres" }));
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.getByRole("tab", { name: "Tres" })).toHaveAttribute("aria-selected", "true");
  });

  it("sin controlar y sin defaultValue: arranca en la primera pestaña", () => {
    renderKapi(<KapiTabs items={items} />);
    expect(screen.getByRole("tab", { name: "Uno" })).toHaveAttribute("aria-selected", "true");
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiTabs items={items} value="b" onChange={onChange} />);
    await user.click(screen.getByRole("tab", { name: "Tres" }));
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.getByRole("tab", { name: "Dos" })).toHaveAttribute("aria-selected", "true");
  });
});

describe("KapiFilterChips: controlado y sin controlar", () => {
  it("sin controlar: defaultValue activa, el clic cambia y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiFilterChips items={items} defaultValue="b" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Dos" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Tres" }));
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.getByRole("button", { name: "Tres" })).toHaveAttribute("aria-pressed", "true");
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiFilterChips items={items} value="b" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Tres" }));
    expect(onChange).toHaveBeenCalledWith("c");
    expect(screen.getByRole("button", { name: "Dos" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("KapiDropdown: controlado y sin controlar", () => {
  it("sin controlar: defaultValue se muestra, elegir cambia y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDropdown options={["Activo", "Baja"]} defaultValue="Activo" onChange={onChange} />
    );
    await user.click(screen.getByRole("button", { name: /Activo/ }));
    await user.click(screen.getByRole("option", { name: "Baja" }));
    expect(onChange).toHaveBeenCalledWith("Baja");
    expect(screen.getByRole("button", { name: /Baja/ })).toBeInTheDocument();
  });

  it("sin controlar y sin defaultValue: arranca en la primera opción", () => {
    renderKapi(<KapiDropdown options={["Activo", "Baja"]} />);
    expect(screen.getByRole("button", { name: /Activo/ })).toBeInTheDocument();
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDropdown options={["Activo", "Baja"]} value="Activo" onChange={onChange} />
    );
    await user.click(screen.getByRole("button", { name: /Activo/ }));
    await user.click(screen.getByRole("option", { name: "Baja" }));
    expect(onChange).toHaveBeenCalledWith("Baja");
    expect(screen.getByRole("button", { name: /Activo/ })).toBeInTheDocument();
  });
});

describe("KapiAutocomplete: controlado y sin controlar", () => {
  it("sin controlar: defaultValue arranca, tipear cambia, avisa y el form envía el texto", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiAutocomplete
          aria-label="Ciudad"
          options={["Paraná"]}
          defaultValue="Pa"
          onChange={onChange}
          name="ciudad"
        />
      </form>
    );
    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("Pa");
    await user.type(input, "r");
    expect(onChange).toHaveBeenLastCalledWith("Par");
    expect(input).toHaveValue("Par");
    expect(formEntries("ciudad")).toEqual(["Par"]);
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiAutocomplete aria-label="Ciudad" options={["Paraná"]} value="Pa" onChange={onChange} />
    );
    const input = screen.getByRole("combobox");
    await user.type(input, "r");
    expect(onChange).toHaveBeenLastCalledWith("Par");
    expect(input).toHaveValue("Pa");
  });
});

describe("KapiSearchChip: controlado y sin controlar", () => {
  it("sin controlar: defaultValue arranca, tipear y limpiar cambian, avisa con el evento y el form envía", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiSearchChip aria-label="Buscar" defaultValue="ab" onChange={onChange} name="q" />
      </form>
    );
    const input = screen.getByRole("searchbox");
    expect(input).toHaveValue("ab");
    await user.type(input, "c");
    expect(onChange.mock.lastCall?.[0].target.value).toBe("abc");
    expect(input).toHaveValue("abc");
    expect(formEntries("q")).toEqual(["abc"]);
    await user.click(screen.getByRole("button", { name: "Limpiar la búsqueda" }));
    expect(input).toHaveValue("");
  });

  it("controlado sin actualizar value: queda quieto y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiSearchChip aria-label="Buscar" value="ab" onChange={onChange} />);
    const input = screen.getByRole("searchbox");
    await user.type(input, "c");
    expect(onChange).toHaveBeenCalled();
    expect(input).toHaveValue("ab");
  });
});

describe("KapiDatePicker: controlado y sin controlar", () => {
  const typeDate = async (user: ReturnType<typeof renderKapi>["user"], text: string) => {
    const input = screen.getByRole("textbox", { name: "Fecha" });
    await user.clear(input);
    await user.type(input, text);
    await user.tab();
    await user.tab();
    return input;
  };

  it("sin controlar: defaultValue arranca, tipear cambia, avisa y el form envía la fecha", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiDatePicker
          aria-label="Fecha"
          name="fecha"
          defaultValue={new Date(2026, 2, 5)}
          onChange={onChange}
        />
      </form>
    );
    expect(formEntries("fecha")).toEqual(["2026-03-05"]);
    const input = await typeDate(user, "10/04/2026");
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 3, 10));
    expect(input).toHaveValue("10/04/2026");
    expect(formEntries("fecha")).toEqual(["2026-04-10"]);
  });

  it("controlado sin actualizar value: vuelve al valor del padre y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiDatePicker aria-label="Fecha" name="fecha" value={new Date(2026, 2, 5)} onChange={onChange} />
      </form>
    );
    const input = await typeDate(user, "10/04/2026");
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 3, 10));
    expect(input).toHaveValue("05/03/2026");
    expect(formEntries("fecha")).toEqual(["2026-03-05"]);
  });

  it("value={null} sigue controlado (vacío): elegir avisa pero no se queda con la fecha", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiDatePicker aria-label="Fecha" name="fecha" value={null} onChange={onChange} />
      </form>
    );
    const input = await typeDate(user, "10/04/2026");
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 3, 10));
    expect(input).toHaveValue("");
    expect(formEntries("fecha")).toEqual([""]);
  });

  it("controlado con un padre que actualiza: sigue igual que antes", async () => {
    const Owner = () => {
      const [d, setD] = useState<Date | null>(new Date(2026, 2, 5));
      return (
        <form>
          <KapiDatePicker aria-label="Fecha" name="fecha" value={d} onChange={setD} />
        </form>
      );
    };
    const { user } = renderKapi(<Owner />);
    const input = await typeDate(user, "10/04/2026");
    expect(input).toHaveValue("10/04/2026");
    expect(formEntries("fecha")).toEqual(["2026-04-10"]);
  });
});

describe("KapiDateRangePicker: controlado y sin controlar", () => {
  const typeRange = async (user: ReturnType<typeof renderKapi>["user"], text: string) => {
    const input = screen.getByRole("textbox", { name: "Rango" });
    await user.click(input);
    fireEvent.change(input, { target: { value: text } });
    await user.tab();
    await user.tab();
    return input;
  };
  const marzo = { from: new Date(2026, 2, 1), to: new Date(2026, 2, 10) };
  const abril = { from: new Date(2026, 3, 1), to: new Date(2026, 3, 10) };

  it("sin controlar: defaultValue arranca, tipear cambia, avisa y el form envía las puntas", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiDateRangePicker aria-label="Rango" name="r" defaultValue={marzo} onChange={onChange} />
      </form>
    );
    expect(formEntries("r.from")).toEqual(["2026-03-01"]);
    await typeRange(user, "01/04/2026 – 10/04/2026");
    expect(onChange).toHaveBeenCalledWith(abril);
    expect(formEntries("r.from")).toEqual(["2026-04-01"]);
    expect(formEntries("r.to")).toEqual(["2026-04-10"]);
  });

  it("controlado sin actualizar value: vuelve al valor del padre y avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <form>
        <KapiDateRangePicker aria-label="Rango" name="r" value={marzo} onChange={onChange} />
      </form>
    );
    const input = await typeRange(user, "01/04/2026 – 10/04/2026");
    expect(onChange).toHaveBeenCalledWith(abril);
    expect(input).toHaveValue("01/03/2026 – 10/03/2026");
    expect(formEntries("r.from")).toEqual(["2026-03-01"]);
  });

  it("controlado con un padre que actualiza: sigue igual que antes", async () => {
    const Owner = () => {
      const [r, setR] = useState(marzo);
      return (
        <form>
          <KapiDateRangePicker
            aria-label="Rango"
            name="r"
            value={r}
            onChange={(next) => setR({ from: next.from ?? marzo.from, to: next.to ?? marzo.to })}
          />
        </form>
      );
    };
    const { user } = renderKapi(<Owner />);
    await typeRange(user, "01/04/2026 – 10/04/2026");
    expect(formEntries("r.from")).toEqual(["2026-04-01"]);
    expect(formEntries("r.to")).toEqual(["2026-04-10"]);
  });
});
