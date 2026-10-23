import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker, type KapiDateRange } from "./KapiDateRangePicker";

// Sólo se falsea `Date` (no los timers): "hoy" fijo sin tocar a user-event.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 9, 21, 10, 0));
});
afterEach(() => vi.useRealTimers());

const Owner = ({
  initial = new Date(2026, 9, 19),
  onChange
}: {
  initial?: Date | null;
  onChange?: (d: Date | null) => void;
}) => {
  const [value, setValue] = useState<Date | null>(initial);
  return (
    <KapiDatePicker
      aria-label="Fecha"
      value={value}
      onChange={(d) => {
        setValue(d);
        onChange?.(d);
      }}
    />
  );
};

const openWithButton = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Abrir selector" }));
};

describe("KapiDatePicker (DOM)", () => {
  it("grilla con semántica de grid, días con fecha completa, selección y hoy", async () => {
    const { user } = renderKapi(<Owner />);
    await openWithButton(user);
    const grid = screen.getByRole("grid", { name: "octubre 2026" });
    expect(within(grid).getAllByRole("row")).toHaveLength(7);
    expect(within(grid).getAllByRole("columnheader")[0]).toHaveAccessibleName("lunes");
    const sel = screen.getByRole("gridcell", { name: "lunes 19 de octubre de 2026" });
    expect(sel).toHaveAttribute("aria-selected", "true");
    const today = screen.getByRole("gridcell", { name: "miércoles 21 de octubre de 2026" });
    expect(today).toHaveAttribute("aria-current", "date");
    expect(today).toHaveAttribute("aria-selected", "false");
  });

  it("al abrir con el botón enfoca el día elegido (roving tabindex)", async () => {
    const { user } = renderKapi(<Owner />);
    await openWithButton(user);
    const sel = screen.getByRole("gridcell", { name: "lunes 19 de octubre de 2026" });
    expect(sel).toHaveFocus();
    expect(sel).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("gridcell", { name: "martes 20 de octubre de 2026" })).toHaveAttribute(
      "tabindex",
      "-1"
    );
  });

  it("sin valor, al abrir enfoca hoy", async () => {
    const { user } = renderKapi(<Owner initial={null} />);
    await openWithButton(user);
    expect(screen.getByRole("gridcell", { name: "miércoles 21 de octubre de 2026" })).toHaveFocus();
  });

  it("flechas, Home/End y PageUp/PageDown mueven el foco y cambian de mes en los bordes", async () => {
    const { user } = renderKapi(<Owner />);
    await openWithButton(user);
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("gridcell", { name: "martes 20 de octubre de 2026" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("gridcell", { name: "martes 27 de octubre de 2026" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("gridcell", { name: "domingo 1 de noviembre de 2026" })).toHaveFocus();
    expect(screen.getByRole("grid", { name: "noviembre 2026" })).toBeInTheDocument();
    await user.keyboard("{Home}");
    expect(screen.getByRole("gridcell", { name: "lunes 26 de octubre de 2026" })).toHaveFocus();
    expect(screen.getByRole("grid", { name: "octubre 2026" })).toBeInTheDocument();
    await user.keyboard("{PageDown}");
    expect(screen.getByRole("gridcell", { name: "jueves 26 de noviembre de 2026" })).toHaveFocus();
    await user.keyboard("{Shift>}{PageUp}{/Shift}");
    expect(screen.getByRole("grid", { name: "noviembre 2025" })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "miércoles 26 de noviembre de 2025" })).toHaveFocus();
    await user.keyboard("{PageUp}");
    expect(screen.getByRole("gridcell", { name: "domingo 26 de octubre de 2025" })).toHaveFocus();
  });

  it("Enter elige el día, cierra y devuelve el foco al campo sin reabrir", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await openWithButton(user);
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 20));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveValue("20/10/2026");
  });

  it("Espacio también elige", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await openWithButton(user);
    await user.keyboard("{ArrowLeft}[Space]");
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 18));
  });

  it("Escape cierra sin cambiar el valor y devuelve el foco al campo", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await openWithButton(user);
    await user.keyboard("{ArrowRight}{Escape}");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveFocus();
  });

  it("desde el campo, Flecha abajo abre y entra a la grilla", async () => {
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("textbox", { name: "Fecha" }));
    // Abrir por foco/click deja el foco en el campo para poder tipear.
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("gridcell", { name: "lunes 19 de octubre de 2026" })).toHaveFocus();
  });

  it("minuteStep reduce la columna de minutos y elegir uno arma la hora", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiDatePicker aria-label="Hora" mode="time" minuteStep={15} onChange={onChange} />
    );
    await openWithButton(user);
    const minutes = container.querySelectorAll(".kapi-dp__time-col:last-child .kapi-dp__time-opt");
    expect([...minutes].map((m) => m.textContent)).toEqual(["00", "15", "30", "45"]);
    await user.click(minutes[2]!);
    expect((onChange.mock.lastCall?.[0] as Date).getMinutes()).toBe(30);
  });

  it("no tiene violaciones de axe con el calendario abierto", async () => {
    const { user, container } = renderKapi(<Owner />);
    await openWithButton(user);
    expect(await axe(container)).toHaveNoViolations();
  });
});

const RangeOwner = ({ onChange }: { onChange?: (r: KapiDateRange) => void }) => {
  const [value, setValue] = useState<KapiDateRange>({ from: null, to: null });
  return (
    <KapiDateRangePicker
      aria-label="Período"
      value={value}
      onChange={(r) => {
        setValue(r);
        onChange?.(r);
      }}
    />
  );
};

describe("KapiDateRangePicker (DOM)", () => {
  it("comparte la grilla accesible: teclado para elegir inicio y fin", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<RangeOwner onChange={onChange} />);
    await openWithButton(user);
    const today = screen.getByRole("gridcell", { name: "miércoles 21 de octubre de 2026" });
    expect(today).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(today).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 21), to: new Date(2026, 9, 28) });
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Período" })).toHaveFocus();
  });

  it("Escape cierra y devuelve el foco al campo", async () => {
    const { user } = renderKapi(<RangeOwner />);
    await openWithButton(user);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Período" })).toHaveFocus();
  });

  it("no tiene violaciones de axe con el calendario abierto", async () => {
    const { user, container } = renderKapi(<RangeOwner />);
    await openWithButton(user);
    await user.keyboard("{Enter}{ArrowRight}");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Popover del date picker: da vuelta sin lugar abajo", () => {
  // Los spies son del prototipo: se restauran aunque falle una aserción.
  afterEach(() => vi.restoreAllMocks());

  const stubLayout = (fieldTop: number) => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const top = this.classList.contains("kapi-dp__field") ? fieldTop : 0;
      return {
        top,
        bottom: top + 36,
        left: 20,
        right: 300,
        width: 280,
        height: 36,
        x: 20,
        y: top
      } as DOMRect;
    });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("kapi-dp__pop") ? 320 : 0;
    });
  };

  it("abajo con lugar: sin modificador", async () => {
    stubLayout(100);
    const { user, container } = renderKapi(<Owner />);
    await openWithButton(user);
    expect(container.querySelector(".kapi-dp__pop")).not.toHaveClass("kapi-dp__pop--up");
  });

  it("pegado al borde inferior: abre hacia arriba (date y range)", async () => {
    stubLayout(window.innerHeight - 50);
    const { user, container, unmount } = renderKapi(<Owner />);
    await openWithButton(user);
    expect(container.querySelector(".kapi-dp__pop")).toHaveClass("kapi-dp__pop--up");
    unmount();
    const range = renderKapi(<KapiDateRangePicker aria-label="Rango" value={{ from: null, to: null }} />);
    await range.user.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(range.container.querySelector(".kapi-dp__pop")).toHaveClass("kapi-dp__pop--up");
  });
});

describe("KapiDatePicker (DOM): placeholder por defecto", () => {
  it.each([
    ["date", "dd/mm/aaaa"],
    ["time", "hh:mm"],
    ["datetime", "dd/mm/aaaa hh:mm"]
  ] as const)("modo %s muestra %s", (mode, expected) => {
    renderKapi(<KapiDatePicker mode={mode} aria-label="Fecha" />);
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveAttribute("placeholder", expected);
  });

  it("sin modo usa el de fecha; el placeholder propio gana", () => {
    const { unmount } = renderKapi(<KapiDatePicker aria-label="Fecha" />);
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveAttribute("placeholder", "dd/mm/aaaa");
    unmount();
    renderKapi(<KapiDatePicker aria-label="Fecha" placeholder="Elegí un día" />);
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveAttribute("placeholder", "Elegí un día");
  });
});

describe("KapiDatePicker: locale del provider", () => {
  it("toma meses y días de Intl con el locale activo", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider locale="en">
        <KapiDatePicker value={new Date(2026, 9, 19)} onChange={() => {}} />
      </KapiLocaleProvider>
    );
    await openWithButton(user);
    expect(screen.getByRole("grid", { name: "October 2026" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
    expect(screen.getByRole("gridcell", { name: "Monday, October 19, 2026" })).toBeInTheDocument();
  });
});

describe("KapiDateRangePicker: locale del provider", () => {
  it("toma meses, días y nombres de día de Intl con el locale activo", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider locale="en">
        <RangeOwner />
      </KapiLocaleProvider>
    );
    await openWithButton(user);
    expect(screen.getByRole("grid", { name: "October 2026" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
    expect(screen.getByRole("gridcell", { name: "Wednesday, October 21, 2026" })).toHaveFocus();
    expect(screen.getByText("Elige la fecha de inicio")).toBeInTheDocument();
  });
});
