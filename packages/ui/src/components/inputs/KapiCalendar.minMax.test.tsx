import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCalendar } from "./KapiCalendar";

// Only `Date` is faked (fixed "today"), timers stay real for user-event.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 21) });
});
afterEach(() => vi.useRealTimers());

const MIN = new Date(2026, 9, 10);
const MAX = new Date(2026, 9, 20);
const day = (name: string) => screen.getByRole("gridcell", { name });

describe("KapiCalendar min/max", () => {
  it("marks the days outside [min, max] with aria-disabled and leaves the rest enabled", async () => {
    const { container } = renderKapi(
      <KapiCalendar defaultMonth={new Date(2026, 9, 1)} min={MIN} max={MAX} />
    );
    expect(day("viernes 9 de octubre de 2026")).toHaveAttribute("aria-disabled", "true");
    expect(day("miércoles 21 de octubre de 2026")).toHaveAttribute("aria-disabled", "true");
    expect(day("sábado 10 de octubre de 2026")).not.toHaveAttribute("aria-disabled");
    expect(day("martes 20 de octubre de 2026")).not.toHaveAttribute("aria-disabled");
    // Month navigation stays enabled.
    expect(screen.getByRole("button", { name: "Mes anterior" })).toBeEnabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("clicking a disabled day does not pick it", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiCalendar defaultMonth={new Date(2026, 9, 1)} min={MIN} max={MAX} onChange={onChange} />
    );
    await user.click(day("viernes 9 de octubre de 2026"));
    await user.click(day("jueves 22 de octubre de 2026"));
    expect(onChange).not.toHaveBeenCalled();
    expect(day("viernes 9 de octubre de 2026")).toHaveAttribute("aria-selected", "false");
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 15));
  });

  it("keyboard moves are clamped to the range and Enter on a disabled day does nothing", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiCalendar defaultValue={new Date(2026, 9, 12)} min={MIN} max={MAX} onChange={onChange} />
    );
    act(() => day("lunes 12 de octubre de 2026").focus());
    await user.keyboard("{ArrowUp}");
    expect(day("sábado 10 de octubre de 2026")).toHaveFocus();
    await user.keyboard("{PageDown}");
    expect(day("martes 20 de octubre de 2026")).toHaveFocus();
    expect(screen.getByRole("grid", { name: "octubre 2026" })).toBeInTheDocument();
    await user.keyboard("{End}");
    expect(day("martes 20 de octubre de 2026")).toHaveFocus();
    // A disabled day can still get focus with the mouse: Enter and Space are ignored there.
    act(() => day("jueves 22 de octubre de 2026").focus());
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("without min/max no day is disabled and keyboard moves are unchanged", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiCalendar defaultValue={new Date(2026, 9, 12)} onChange={onChange} />);
    expect(document.querySelector('[aria-disabled="true"]')).toBeNull();
    act(() => day("lunes 12 de octubre de 2026").focus());
    await user.keyboard("{ArrowUp}");
    expect(day("lunes 5 de octubre de 2026")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 5));
  });
});
