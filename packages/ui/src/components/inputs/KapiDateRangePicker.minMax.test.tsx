import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

// Only `Date` is faked (fixed "today"), timers stay real for user-event.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 9, 21, 10, 0));
});
afterEach(() => vi.useRealTimers());

const MIN = new Date(2026, 9, 10);
const MAX = new Date(2026, 9, 20);
const field = () => screen.getByRole("textbox", { name: "Período" });
const day = (name: string) => screen.getByRole("gridcell", { name });

describe("KapiDateRangePicker min/max", () => {
  it("out-of-range days are disabled and clicking them marks no end", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDateRangePicker aria-label="Período" min={MIN} max={MAX} onChange={onChange} />
    );
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    const out = day("jueves 22 de octubre de 2026");
    expect(out).toHaveAttribute("aria-disabled", "true");
    await user.click(out);
    expect(screen.getByText("Elige la fecha de inicio")).toBeInTheDocument();
    await user.click(day("lunes 12 de octubre de 2026"));
    await user.click(day("viernes 9 de octubre de 2026"));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 9, 12), to: new Date(2026, 9, 15) });
  });

  it("a typed range with an end outside [min, max] is rejected", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDateRangePicker aria-label="Período" min={MIN} max={MAX} onChange={onChange} />
    );
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.type(field(), "1210202625102026");
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveAttribute("aria-invalid", "true");
    await user.clear(field());
    await user.type(field(), "1210202615102026");
    await user.tab();
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 9, 12), to: new Date(2026, 9, 15) });
  });

  it("without min/max every day is enabled", async () => {
    const { user } = renderKapi(<KapiDateRangePicker aria-label="Período" />);
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(document.querySelector('[aria-disabled="true"]')).toBeNull();
  });
});
