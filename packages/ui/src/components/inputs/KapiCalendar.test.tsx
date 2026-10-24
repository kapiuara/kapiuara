import { screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCalendar } from "./KapiCalendar";

// Sólo se falsea `Date` (no los timers): "hoy" fijo sin tocar a user-event.
const TODAY = new Date(2026, 9, 21); // 21 de octubre de 2026, miércoles

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: TODAY });
});
afterEach(() => {
  vi.useRealTimers();
});

const day = (name: string) => screen.getByRole("gridcell", { name });

describe("KapiCalendar (DOM)", () => {
  it("abre en el mes del valor y marca el día elegido", () => {
    renderKapi(<KapiCalendar defaultValue={new Date(2026, 9, 19)} />);
    expect(screen.getByRole("grid", { name: "octubre 2026" })).toBeInTheDocument();
    expect(day("lunes 19 de octubre de 2026")).toHaveAttribute("aria-selected", "true");
    expect(day("miércoles 21 de octubre de 2026")).toHaveAttribute("aria-current", "date");
  });

  it("sin valor abre en el mes actual", () => {
    renderKapi(<KapiCalendar />);
    expect(screen.getByRole("grid", { name: "octubre 2026" })).toBeInTheDocument();
  });

  it("elegir un día avisa y lo marca (no controlado)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiCalendar defaultMonth={new Date(2026, 9, 1)} onChange={onChange} />);
    await user.click(day("jueves 22 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toBeInstanceOf(Date);
    expect(day("jueves 22 de octubre de 2026")).toHaveAttribute("aria-selected", "true");
  });

  it("las flechas de la cabecera cambian el mes y avisan", async () => {
    const onMonthChange = vi.fn();
    const { user } = renderKapi(
      <KapiCalendar defaultMonth={new Date(2026, 9, 1)} onMonthChange={onMonthChange} />
    );
    await user.click(screen.getByRole("button", { name: "Mes anterior" }));
    expect(screen.getByRole("grid", { name: "septiembre 2026" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mes siguiente" }));
    expect(screen.getByRole("grid", { name: "octubre 2026" })).toBeInTheDocument();
    expect(onMonthChange).toHaveBeenCalledTimes(2);
  });

  it("controlado: no se mueve solo, obedece al padre", async () => {
    const Controlled = () => {
      const [value, setValue] = useState<Date | null>(new Date(2026, 9, 19));
      return (
        <>
          <KapiCalendar value={value} month={new Date(2026, 9, 1)} onChange={() => {}} />
          <button type="button" onClick={() => setValue(new Date(2026, 9, 23))}>
            mover
          </button>
        </>
      );
    };
    const { user } = renderKapi(<Controlled />);
    // Un click en otro día no cambia la selección: la decide el padre.
    await user.click(day("jueves 22 de octubre de 2026"));
    expect(day("lunes 19 de octubre de 2026")).toHaveAttribute("aria-selected", "true");
    expect(day("jueves 22 de octubre de 2026")).toHaveAttribute("aria-selected", "false");
    await user.click(screen.getByRole("button", { name: "mover" }));
    expect(day("viernes 23 de octubre de 2026")).toHaveAttribute("aria-selected", "true");
  });

  it("pasa el className del consumidor y conserva las clases propias", () => {
    const { container } = renderKapi(<KapiCalendar className="mio" />);
    const root = container.querySelector(".kapi-cal");
    expect(root).toHaveClass("mio");
    expect(root).toHaveClass("kapi-dp__cal");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<KapiCalendar defaultValue={new Date(2026, 9, 19)} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
