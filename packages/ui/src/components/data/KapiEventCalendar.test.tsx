import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiEventCalendar, type KapiCalendarEvent } from "./KapiEventCalendar";

/* Mes fijo (noviembre de 2026): nada depende de la fecha de hoy. */
const MONTH = new Date(2026, 10, 1);
const EVENTS: KapiCalendarEvent[] = [
  { id: "a", title: "Mesa de examen", start: new Date(2026, 10, 10), slot: 2, detail: "Aula 3" },
  { id: "b", title: "Inscripción", start: new Date(2026, 10, 10), end: new Date(2026, 10, 12), slot: 3 },
  { id: "c", title: "Consejo", start: new Date(2026, 10, 10) },
  { id: "d", title: "Feriado", start: new Date(2026, 10, 23) }
];

describe("KapiEventCalendar (DOM): vista de mes", () => {
  it("dibuja la tabla del mes con encabezados, el título y sin violaciones de axe", async () => {
    const { container } = renderKapi(<KapiEventCalendar events={EVENTS} month={MONTH} />);
    const table = screen.getByRole("table", { name: "noviembre 2026" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(7);
    expect(screen.getByRole("heading", { name: "noviembre 2026" })).toHaveAttribute("aria-live", "polite");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin `onEventClick` los eventos no son botones", () => {
    renderKapi(<KapiEventCalendar events={EVENTS} month={MONTH} maxPerDay={3} />);
    expect(screen.getAllByText("Mesa de examen").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Mesa de examen/ })).toBeNull();
  });

  it("con `onEventClick` el evento es un botón que se activa con Enter", async () => {
    const onEventClick = vi.fn();
    const { user, container } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} maxPerDay={3} onEventClick={onEventClick} />
    );
    const feriado = screen.getByRole("button", { name: "Feriado" });
    feriado.focus();
    await user.keyboard("{Enter}");
    expect(onEventClick).toHaveBeenCalledWith(EVENTS[3]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("los botones de mes se recorren con Tab y Enter pide el mes siguiente", async () => {
    const onMonthChange = vi.fn();
    const { user } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} onMonthChange={onMonthChange} />
    );
    await user.tab();
    expect(screen.getByRole("button", { name: "Mes anterior" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Mes siguiente" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onMonthChange).toHaveBeenCalledWith(new Date(2026, 11, 1));
  });

  it("sin `month` navega solo y el título anuncia el mes nuevo", async () => {
    // Solo se falsea `Date` (no los timers): el mes inicial sale de «hoy».
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 5));
    try {
      const { user } = renderKapi(<KapiEventCalendar events={EVENTS} />);
      expect(screen.getByRole("heading")).toHaveTextContent("noviembre 2026");
      screen.getByRole("button", { name: "Mes anterior" }).focus();
      await user.keyboard("{Enter}");
      expect(screen.getByRole("heading")).toHaveTextContent("octubre 2026");
    } finally {
      vi.useRealTimers();
    }
  });

  it("«+N» abre un popover nombrado con los eventos del día, y Escape lo cierra", async () => {
    const { user, container } = renderKapi(<KapiEventCalendar events={EVENTS} month={MONTH} maxPerDay={2} />);
    const more = screen.getByRole("button", { name: "+2 más" });
    await user.click(more);
    const dialog = screen.getByRole("dialog", { name: "Eventos del 10/11" });
    expect(within(dialog).getByText("Mesa de examen")).toBeInTheDocument();
    expect(within(dialog).getByText("Consejo")).toBeInTheDocument();
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("KapiEventCalendar (DOM): cambio de vista", () => {
  it("las vistas son un radiogroup que se recorre con flechas", async () => {
    const onViewChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} onViewChange={onViewChange} />
    );
    const group = screen.getByRole("radiogroup", { name: "Vista del calendario" });
    within(group).getByRole("radio", { name: "Mes" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onViewChange).toHaveBeenLastCalledWith("list");
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la lista muestra el rango y el detalle, y vacía avisa que no hay nada", async () => {
    const { container, rerender } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} defaultView="list" />
    );
    expect(screen.getByText("del 10/11 al 12/11")).toBeInTheDocument();
    expect(screen.getByText("Aula 3")).toBeInTheDocument();
    rerender(<KapiEventCalendar events={EVENTS} month={new Date(2026, 0, 1)} defaultView="list" />);
    expect(screen.getByText("No hay nada agendado este mes")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("en la vista de año el título de un mes entra a ese mes", async () => {
    const onMonthChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} defaultView="year" onMonthChange={onMonthChange} />
    );
    expect(screen.getByRole("heading", { name: "2026" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "marzo" }));
    expect(onMonthChange).toHaveBeenCalledWith(new Date(2026, 2, 1));
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});

describe("KapiEventCalendar (DOM): onDateClick", () => {
  const DIA_10 = "Elegir el " + "martes, 10 de noviembre de 2026";

  it("clic en el número del día dispara onDateClick con la fecha y la vista de mes", async () => {
    const onDateClick = vi.fn();
    const { user } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} onDateClick={onDateClick} />
    );
    await user.click(screen.getByRole("button", { name: DIA_10 }));
    expect(onDateClick).toHaveBeenCalledTimes(1);
    expect(onDateClick).toHaveBeenCalledWith(new Date(2026, 10, 10), { view: "month" });
  });

  it.each(["{Enter}", " "])("el número del día se activa con el teclado (%j)", async (tecla) => {
    const onDateClick = vi.fn();
    const { user } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} onDateClick={onDateClick} />
    );
    screen.getByRole("button", { name: DIA_10 }).focus();
    await user.keyboard(tecla);
    expect(onDateClick).toHaveBeenCalledTimes(1);
    expect(onDateClick).toHaveBeenCalledWith(new Date(2026, 10, 10), { view: "month" });
  });

  it("clic en un evento dispara onEventClick y NO onDateClick", async () => {
    const onDateClick = vi.fn();
    const onEventClick = vi.fn();
    const { user } = renderKapi(
      <KapiEventCalendar
        events={EVENTS}
        month={MONTH}
        maxPerDay={3}
        onEventClick={onEventClick}
        onDateClick={onDateClick}
      />
    );
    await user.click(screen.getByRole("button", { name: "Feriado" }));
    expect(onEventClick).toHaveBeenCalledWith(EVENTS[3]);
    expect(onDateClick).not.toHaveBeenCalled();
    // También el texto interno del botón (el clic llega al `<span>` hijo).
    await user.click(screen.getByText("Feriado"));
    expect(onEventClick).toHaveBeenCalledTimes(2);
    expect(onDateClick).not.toHaveBeenCalled();
  });

  it("clic en «+N más» abre el popover y NO dispara onDateClick", async () => {
    const onDateClick = vi.fn();
    const { user } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} maxPerDay={2} onDateClick={onDateClick} />
    );
    await user.click(screen.getByRole("button", { name: "+2 más" }));
    expect(screen.getByRole("dialog", { name: "Eventos del 10/11" })).toBeInTheDocument();
    expect(onDateClick).not.toHaveBeenCalled();
  });

  it("clic en el espacio vacío de la celda dispara onDateClick", async () => {
    const onDateClick = vi.fn();
    const { user } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} onDateClick={onDateClick} />
    );
    const celda = screen.getByRole("button", { name: DIA_10 }).closest("[role='cell']")!;
    await user.click(celda);
    expect(onDateClick).toHaveBeenCalledTimes(1);
    expect(onDateClick).toHaveBeenCalledWith(new Date(2026, 10, 10), { view: "month" });
  });

  it("sin onDateClick el número del día es un span y no suma controles al tab order", () => {
    const { container, rerender } = renderKapi(<KapiEventCalendar events={EVENTS} month={MONTH} />);
    expect(screen.queryByRole("button", { name: /^Elegir el/ })).toBeNull();
    expect(container.querySelector(".kapi-evcal__daynum")?.tagName).toBe("SPAN");
    const sin = container.querySelectorAll("button").length;
    rerender(<KapiEventCalendar events={EVENTS} month={MONTH} onDateClick={vi.fn()} />);
    // 30 días de noviembre + los de relleno que dibuja la grilla.
    const dias = container.querySelectorAll("button.kapi-evcal__daynum");
    expect(dias.length).toBeGreaterThanOrEqual(30);
    expect(container.querySelectorAll("button").length).toBe(sin + dias.length);
  });

  it("en la vista de año el mini-día dispara onDateClick con la vista de año y el relleno no es botón", async () => {
    const onDateClick = vi.fn();
    const { user, container } = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} defaultView="year" onDateClick={onDateClick} />
    );
    const botones = container.querySelectorAll("button.kapi-evcal__mini-day");
    // 365 días de 2026, ni uno más: el relleno de cada mini-mes no es botón.
    expect(botones).toHaveLength(365);
    expect(container.querySelectorAll("span.kapi-evcal__mini-day.is-out").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: DIA_10 }));
    expect(onDateClick).toHaveBeenCalledTimes(1);
    expect(onDateClick).toHaveBeenCalledWith(new Date(2026, 10, 10), { view: "year" });
  });

  it("sin violaciones de axe con el handler, en mes y en año", async () => {
    const mes = renderKapi(
      <KapiEventCalendar
        events={EVENTS}
        month={MONTH}
        maxPerDay={3}
        onEventClick={vi.fn()}
        onDateClick={vi.fn()}
      />
    );
    expect(await axe(mes.container)).toHaveNoViolations();
    mes.unmount();
    const anio = renderKapi(
      <KapiEventCalendar events={EVENTS} month={MONTH} defaultView="year" onDateClick={vi.fn()} />
    );
    expect(await axe(anio.container)).toHaveNoViolations();
  });
});
