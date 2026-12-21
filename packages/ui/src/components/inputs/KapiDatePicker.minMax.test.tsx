import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker } from "./KapiDatePicker";

// Only `Date` is faked (fixed "today"), timers stay real for user-event.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 9, 21, 10, 0));
});
afterEach(() => vi.useRealTimers());

const MIN = new Date(2026, 9, 10);
const MAX = new Date(2026, 9, 20);
const field = () => screen.getByRole("textbox", { name: "Fecha" });
const day = (name: string) => screen.getByRole("gridcell", { name });
const open = (user: ReturnType<typeof renderKapi>["user"]) =>
  user.click(screen.getByRole("button", { name: "Abrir selector" }));

describe("KapiDatePicker min/max", () => {
  it("the «Hoy» shortcut is disabled when today is outside the range, and works inside it", async () => {
    // Today is 2026-10-21: outside [MIN, MAX].
    const onChange = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiDatePicker aria-label="Fecha" min={MIN} max={MAX} onChange={onChange} />
    );
    await open(user);
    expect(screen.getByRole("button", { name: "Hoy" })).toBeDisabled();
    unmount();
    renderKapi(<KapiDatePicker aria-label="Fecha" min={MIN} onChange={onChange} />);
    await open(user);
    expect(screen.getByRole("button", { name: "Hoy" })).toBeEnabled();
  });

  it("the calendar disables out-of-range days and a click on one does nothing", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDatePicker
        aria-label="Fecha"
        defaultValue={new Date(2026, 9, 15)}
        min={MIN}
        max={MAX}
        onChange={onChange}
      />
    );
    await open(user);
    const out = day("viernes 9 de octubre de 2026");
    expect(out).toHaveAttribute("aria-disabled", "true");
    await user.click(out);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("grid")).toBeInTheDocument();
    await user.click(day("viernes 16 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 16));
  });

  it("the keyboard cannot reach a day outside the range", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDatePicker aria-label="Fecha" defaultValue={new Date(2026, 9, 11)} min={MIN} onChange={onChange} />
    );
    await open(user);
    expect(day("domingo 11 de octubre de 2026")).toHaveFocus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    expect(day("sábado 10 de octubre de 2026")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 10));
  });

  it("a typed date outside the range is rejected like an invalid one", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDatePicker
        aria-label="Fecha"
        defaultValue={new Date(2026, 9, 15)}
        min={MIN}
        max={MAX}
        onChange={onChange}
      />
    );
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.clear(field());
    await user.type(field(), "05102026");
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue("15/10/2026");
    await user.clear(field());
    await user.type(field(), "25102026");
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue("15/10/2026");
    await user.clear(field());
    await user.type(field(), "18102026");
    await user.tab();
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 18));
  });

  it("in datetime mode the range is compared by day, not by time", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDatePicker
        aria-label="Fecha"
        mode="datetime"
        defaultValue={new Date(2026, 9, 15, 9, 0)}
        min={new Date(2026, 9, 10, 12, 0)}
        onChange={onChange}
      />
    );
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.clear(field());
    await user.type(field(), "101020260800");
    await user.tab();
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 10, 8, 0));
  });

  it("without min/max a far typed date is still accepted", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiDatePicker aria-label="Fecha" onChange={onChange} />);
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.type(field(), "01011990");
    await user.tab();
    expect(onChange).toHaveBeenCalledWith(new Date(1990, 0, 1));
  });
});
