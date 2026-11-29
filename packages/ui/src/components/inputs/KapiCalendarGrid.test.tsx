import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCalendarGrid } from "./KapiCalendarGrid";
import { DEFAULT_CALENDAR_LABELS, sameDay } from "./datePickerLogic";
import { CALENDAR_SLOTS } from "./calendarSlots";
import { slot } from "../slotsLogic";

/* La grilla es interna y recibe sus partes ya resueltas del dueño público (prop obligatoria sin
   default): acá hace de dueño `KapiCalendar`, que es el más chico de los tres. */
/* Mes y día elegido fijos (noviembre de 2026): nada depende de la fecha de hoy. */
const NOV = new Date(2026, 10, 1);
const PICKED = new Date(2026, 10, 10);

const Grid = ({
  initial = NOV,
  onPick = () => {},
  onViewChange
}: {
  initial?: Date;
  onPick?: (d: Date) => void;
  onViewChange?: (d: Date) => void;
}) => {
  const [view, setView] = useState(initial);
  return (
    <KapiCalendarGrid
      slots={{
        grid: slot(CALENDAR_SLOTS, "grid"),
        weekday: slot(CALENDAR_SLOTS, "weekday"),
        day: slot(CALENDAR_SLOTS, "day")
      }}
      view={view}
      onViewChange={(d) => {
        setView(d);
        onViewChange?.(d);
      }}
      labels={DEFAULT_CALENDAR_LABELS}
      focusTarget={PICKED}
      isSelected={(d) => sameDay(d, PICKED)}
      onPick={onPick}
      weekStartsOn={1}
    />
  );
};

const tabbableDay = () =>
  screen.getAllByRole("gridcell").find((c) => c.getAttribute("tabindex") === "0") as HTMLElement;

describe("KapiCalendarGrid (DOM): estructura", () => {
  it("es una grilla nombrada por el mes, con 7 encabezados y el elegido marcado", async () => {
    const { container } = renderKapi(<Grid />);
    const grid = screen.getByRole("grid", { name: "noviembre 2026" });
    expect(within(grid).getAllByRole("columnheader")).toHaveLength(7);
    const selected = within(grid)
      .getAllByRole("gridcell")
      .filter((c) => c.getAttribute("aria-selected") === "true");
    expect(selected).toHaveLength(1);
    expect(selected[0]).toHaveTextContent("10");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("un solo día es tabulable (roving tabindex): el elegido", () => {
    renderKapi(<Grid />);
    const zeros = screen.getAllByRole("gridcell").filter((c) => c.getAttribute("tabindex") === "0");
    expect(zeros).toHaveLength(1);
    expect(zeros[0]).toHaveTextContent("10");
  });
});

describe("KapiCalendarGrid (DOM): teclado", () => {
  it("las flechas mueven el foco un día o una semana", async () => {
    const { user } = renderKapi(<Grid />);
    tabbableDay().focus();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toHaveTextContent("11");
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toHaveTextContent("18");
    await user.keyboard("{ArrowLeft}{ArrowUp}");
    expect(document.activeElement).toHaveTextContent("10");
    expect(tabbableDay()).toHaveFocus();
  });

  it("Home y End van al principio y al final de la semana (arranca el lunes)", async () => {
    const { user } = renderKapi(<Grid />);
    tabbableDay().focus();
    // 10/11/2026 es martes: la semana va del lunes 9 al domingo 15.
    await user.keyboard("{Home}");
    expect(document.activeElement).toHaveTextContent("9");
    await user.keyboard("{End}");
    expect(document.activeElement).toHaveTextContent("15");
  });

  it("PageDown pasa al mes siguiente y pide el cambio de vista", async () => {
    const onViewChange = vi.fn();
    const { user } = renderKapi(<Grid onViewChange={onViewChange} />);
    tabbableDay().focus();
    await user.keyboard("{PageDown}");
    expect(onViewChange).toHaveBeenCalledWith(new Date(2026, 11, 1));
    expect(screen.getByRole("grid", { name: "diciembre 2026" })).toBeInTheDocument();
    expect(document.activeElement).toHaveTextContent("10");
  });

  it("Enter elige el día con el foco", async () => {
    const onPick = vi.fn();
    const { user } = renderKapi(<Grid onPick={onPick} />);
    tabbableDay().focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onPick).toHaveBeenCalledWith(new Date(2026, 10, 11));
  });
});
