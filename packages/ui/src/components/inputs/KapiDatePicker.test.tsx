import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiSelect } from "./KapiSelect";
import { KapiCalendar } from "./KapiCalendar";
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

  it("abajo con lugar", async () => {
    stubLayout(100);
    const { user, container } = renderKapi(<Owner />);
    await openWithButton(user);
    expect(container.querySelector(".kapi-dp__pop")).toHaveAttribute("data-side", "bottom");
  });

  it("pegado al borde inferior: abre hacia arriba (date y range)", async () => {
    stubLayout(window.innerHeight - 50);
    const { user, container, unmount } = renderKapi(<Owner />);
    await openWithButton(user);
    expect(container.querySelector(".kapi-dp__pop")).toHaveAttribute("data-side", "top");
    unmount();
    const range = renderKapi(<KapiDateRangePicker aria-label="Rango" value={{ from: null, to: null }} />);
    await range.user.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(range.container.querySelector(".kapi-dp__pop")).toHaveAttribute("data-side", "top");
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
    // La semana sale del locale (CLDR): en inglés arranca el domingo.
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
    expect(screen.getByRole("gridcell", { name: "Monday, October 19, 2026" })).toBeInTheDocument();
  });

  it("weekStartsOn (prop) fija el primer día aunque el locale diga otro", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider locale="en">
        <KapiDatePicker value={new Date(2026, 9, 19)} onChange={() => {}} weekStartsOn={1} />
      </KapiLocaleProvider>
    );
    await openWithButton(user);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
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
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
    expect(screen.getByRole("gridcell", { name: "Wednesday, October 21, 2026" })).toHaveFocus();
    expect(screen.getByText("Elige la fecha de inicio")).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------------------------
// S2: los pickers como chip de filtro (`label` / `icon`), para que una fila mixta se alinee sin
// que el consumidor se reimplemente el chip.
// ---------------------------------------------------------------------------------------------

/** Bloque de declaraciones de una regla CSS (sin anidado adentro), normalizado para comparar. */
const cssBlock = (css: string, selector: string): string => {
  const at = css.indexOf(`${selector} {`);
  expect(at, `no está la regla ${selector}`).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", at);
  const close = css.indexOf("}", open);
  return css
    .slice(open + 1, close)
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .join("; ");
};

const readCss = (file: string) => readFileSync(join(import.meta.dirname, "..", file), "utf8");

describe("KapiDatePicker / KapiDateRangePicker: chip de filtro (label + icon)", () => {
  it("con label e icon el campo es el chip de filtro (el de KapiSelect en variante chip)", () => {
    const { container } = renderKapi(
      <KapiDatePicker aria-label="Fecha" chipLabel="Fecha" icon={<span data-testid="ic" />} />
    );
    expect(container.querySelector(".kapi-dp")).toHaveClass("kapi-dp--chip");
    expect(container.querySelector(".kapi-dp__field")).toHaveClass("kapi-filterchip");
    expect(screen.getByText("Fecha:")).toHaveClass("kapi-dp__label");
    expect(screen.getByTestId("ic")).toBeInTheDocument();
  });

  it("el rango acepta las mismas dos props y dibuja el mismo chip", () => {
    const { container } = renderKapi(
      <KapiDateRangePicker aria-label="Período" chipLabel="Período" icon={<span data-testid="ic" />} />
    );
    expect(container.querySelector(".kapi-dp")).toHaveClass("kapi-dp--range", "kapi-dp--chip");
    expect(container.querySelector(".kapi-dp__field")).toHaveClass("kapi-filterchip");
    expect(screen.getByText("Período:")).toHaveClass("kapi-dp__label");
    expect(screen.getByTestId("ic")).toBeInTheDocument();
  });

  it("sólo el icon también arma el chip (su lugar es adentro, como en el chip de KapiSelect)", () => {
    const { container } = renderKapi(<KapiDatePicker aria-label="Fecha" icon={<span data-testid="ic" />} />);
    expect(container.querySelector(".kapi-dp")).toHaveClass("kapi-dp--chip");
    expect(container.querySelector(".kapi-dp__label")).toBeNull();
  });

  it("sin label ni icon el campo queda exactamente como hoy", () => {
    const { container } = renderKapi(<KapiDatePicker aria-label="Fecha" />);
    expect(container.querySelector(".kapi-dp")).not.toHaveClass("kapi-dp--chip");
    expect(container.querySelector(".kapi-filterchip")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Fecha" })).not.toHaveAttribute("size");
  });

  it("el rótulo etiqueta al campo: sin aria-label lo nombra, y hacerle clic lo enfoca", async () => {
    const { user } = renderKapi(<KapiDatePicker chipLabel="Fecha" />);
    const input = screen.getByRole("textbox", { name: "Fecha:" });
    await user.click(screen.getByText("Fecha:"));
    expect(input).toHaveFocus();
  });

  it("el campo del chip pide su ancho en caracteres (el chip se achica al contenido)", () => {
    const { unmount } = renderKapi(<KapiDatePicker aria-label="Fecha" chipLabel="Fecha" />);
    expect(screen.getByRole("textbox", { name: "Fecha" })).toHaveAttribute("size", "10");
    unmount();
    renderKapi(<KapiDateRangePicker aria-label="Período" chipLabel="Período" />);
    expect(screen.getByRole("textbox", { name: "Período" })).toHaveAttribute("size", "23");
  });

  it("una fila mixta comparte la clase del chip y el estilo del rótulo con el chip de KapiSelect", () => {
    const { container } = renderKapi(
      <>
        <KapiSelect
          variant="chip"
          options={[{ value: "t", label: "Todos" }]}
          defaultValue="t"
          chipLabel="Estado"
        />
        <KapiDatePicker aria-label="Fecha" chipLabel="Fecha" />
        <KapiDateRangePicker aria-label="Período" chipLabel="Período" />
      </>
    );
    // Lo que alinea la fila es que el chip sea LA MISMA clase en los tres, no un parecido.
    expect(container.querySelectorAll(".kapi-filterchip")).toHaveLength(3);
    const dp = readCss("inputs/KapiDatePicker.css");
    const select = readCss("inputs/KapiSelect.css");
    expect(cssBlock(dp, ".kapi-dp__label")).toBe(cssBlock(select, ".kapisel__chiplabel"));
  });

  it("no tiene violaciones de axe en modo chip", async () => {
    const { container } = renderKapi(
      <KapiDateRangePicker chipLabel="Período" icon={<span data-testid="ic" />} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("El chip no mueve a KapiCalendar (comparte las clases kapi-dp__*)", () => {
  // Las clases que emiten KapiCalendar y su grilla: son `kapi-dp__*` A PROPÓSITO (es el calendario
  // compartido, lo dice el CLAUDE.md), así que cualquier regla nueva sobre ellas también le cambia
  // el dibujo al calendario suelto, que no tiene campo ni chip.
  const CALENDAR_CLASSES = [
    "kapi-cal",
    "kapi-dp__cal",
    "kapi-dp__head",
    "kapi-dp__title",
    "kapi-dp__nav",
    "kapi-dp__grid",
    "kapi-dp__row",
    "kapi-dp__wd",
    "kapi-dp__day"
  ];

  // Las reglas de KapiDatePicker.css que SÍ le llegan a KapiCalendar, congeladas: todas estaban
  // antes de S2. Una regla nueva sobre una clase del calendario tiene que entrar acá a mano, o
  // scoparse bajo un modificador `.kapi-dp--*` que el calendario suelto nunca lleva. Desde la
  // 0.40.0 la base del calendario compartido vive en esta hoja (antes en styles/kapi.css), así que
  // sus reglas de siempre (cabecera, grilla, días) también están en la lista: no son nuevas.
  const REACHING_CALENDAR = [
    // On a phone: seven days fit in 360px and the weekday letters follow the 12px floor.
    ".kapi .kapi-dp__wd",
    ".kapi.kapi .kapi-dp__day",
    ".kapi-dp__day:focus-visible, .kapi-dp__nav:focus-visible, .kapi-dp__link:focus-visible, .kapi-dp__time-opt:focus-visible",
    ".kapi-dp__cal",
    ".kapi-dp__day",
    ".kapi-dp__day--out",
    ".kapi-dp__day--sel",
    ".kapi-dp__day--sel:hover",
    ".kapi-dp__day--today",
    ".kapi-dp__day:hover",
    '.kapi-dp__day[aria-disabled="true"]',
    '.kapi-dp__day[aria-disabled="true"]:hover',
    ".kapi-dp__grid",
    ".kapi-dp__head",
    ".kapi-dp__nav",
    ".kapi-dp__row",
    ".kapi-dp__title",
    ".kapi-dp__wd"
  ];

  it("ninguna regla nueva de KapiDatePicker.css le llega al calendario suelto", () => {
    const css = readCss("inputs/KapiDatePicker.css");
    // Selectores del archivo: cada línea (o grupo de líneas) que termina en `{`, sin at-rules.
    const selectors = [...css.matchAll(/(^|\n)((?:[^\n{}]+,\s*\n)*[^\n{}]+)\{/g)]
      .map((m) => m[2]!.replace(/\s+/g, " ").trim())
      .filter((s) => !s.startsWith("@") && s !== ".kapi");
    const reaching = selectors.filter(
      (s) => CALENDAR_CLASSES.some((c) => s.includes(c)) && !s.includes(".kapi-dp--")
    );
    expect([...new Set(reaching)].sort()).toEqual([...REACHING_CALENDAR].sort());
  });

  it("KapiCalendar no dibuja nada del chip", () => {
    const { container } = renderKapi(<KapiCalendar value={new Date(2026, 9, 19)} />);
    expect(container.querySelector(".kapi-dp--chip, .kapi-filterchip, .kapi-dp__label")).toBeNull();
    expect(container.querySelector(".kapi-cal")).toHaveClass("kapi-cal", "kapi-dp__cal");
  });
});

describe("KapiDatePicker: formato de texto del locale", () => {
  it("sin provider sigue en dd/mm/aaaa (placeholder y valor)", () => {
    renderKapi(<KapiDatePicker aria-label="Fecha" defaultValue={new Date(2026, 2, 9)} />);
    const input = screen.getByRole("textbox", { name: "Fecha" });
    expect(input).toHaveAttribute("placeholder", "dd/mm/aaaa");
    expect(input).toHaveValue("09/03/2026");
  });

  it("con locale en-US muestra, enmascara y parsea mm/dd/yyyy", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiLocaleProvider locale="en-US">
        <KapiDatePicker aria-label="Date" defaultValue={new Date(2026, 2, 9)} onChange={onChange} />
      </KapiLocaleProvider>
    );
    const input = screen.getByRole("textbox", { name: "Date" });
    expect(input).toHaveAttribute("placeholder", "mm/dd/yyyy");
    expect(input).toHaveValue("03/09/2026");
    await user.clear(input);
    await user.type(input, "12252026");
    expect(input).toHaveValue("12/25/2026");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 11, 25));
  });
});
