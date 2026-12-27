import { screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiPopover } from "../overlays/KapiPopover";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

const pickers = [
  ["KapiDatePicker", <KapiDatePicker key="d" aria-label="Campo" />],
  ["KapiDateRangePicker", <KapiDateRangePicker key="r" aria-label="Campo" />]
] as const;

describe.each(pickers)("calendar popup of %s", (_name, picker) => {
  const mount = (onBlur?: () => void) =>
    renderKapi(
      <>
        <div data-testid="clip" style={{ overflow: "hidden" }} onBlur={onBlur}>
          {picker}
        </div>
        <button type="button">Después</button>
      </>
    );
  const toggle = () => screen.getByRole("button", { name: "Abrir selector" });

  it("is drawn outside the box that would clip it, in the themed root", async () => {
    const { user } = mount();
    await user.click(toggle());
    const pop = screen.getByRole("grid").closest(".kapi-dp__pop");
    expect(screen.getByTestId("clip")).not.toContainElement(pop as HTMLElement);
    expect(pop?.closest(".kapi")).not.toBeNull();
  });

  it("Tab goes through the calendar as if it followed the field, then closes it", async () => {
    const { user } = mount();
    await user.click(screen.getByRole("textbox", { name: "Campo" }));
    await user.tab();
    expect(toggle()).toHaveFocus();
    await user.tab();
    const pop = screen.getByRole("grid").closest<HTMLElement>(".kapi-dp__pop")!;
    expect(pop).toContainElement(document.activeElement as HTMLElement);
    await user.tab({ shift: true });
    expect(toggle()).toHaveFocus();
    for (let i = 0; i < 12 && document.activeElement?.textContent !== "Después"; i++) await user.tab();
    expect(screen.getByRole("button", { name: "Después" })).toHaveFocus();
    expect(screen.queryByRole("grid")).toBeNull();
  });
});

it.each(pickers)(
  "Tab leaves the calendar of %s when the field is the last control",
  async (_name, picker) => {
    const { user } = renderKapi(
      <>
        <button type="button">Antes</button>
        {picker}
      </>
    );
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    const pop = screen.getByRole("grid").closest<HTMLElement>(".kapi-dp__pop")!;
    for (let i = 0; i < 6 && pop.isConnected; i++) await user.tab();
    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Campo" })).not.toHaveFocus();
  }
);

it("picking a day inside a popover does not close the popover", async () => {
  const onClose = vi.fn();
  const onChange = vi.fn();
  const Panel = () => {
    const anchor = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button ref={anchor} type="button">
          Filtros
        </button>
        <KapiPopover open anchorRef={anchor} onClose={onClose} aria-label="Filtros">
          <KapiDatePicker aria-label="Campo" onChange={onChange} />
        </KapiPopover>
      </>
    );
  };
  const { user } = renderKapi(<Panel />);
  await user.click(screen.getByRole("button", { name: "Abrir selector" }));
  await user.click(screen.getAllByRole("gridcell", { name: /15/ })[0]!);
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
});

it("moving into the calendar is not leaving the field", async () => {
  const onBlur = vi.fn();
  const { user } = renderKapi(<KapiDatePicker aria-label="Campo" onBlur={onBlur} />);
  await user.click(screen.getByRole("textbox", { name: "Campo" }));
  await user.keyboard("{ArrowDown}");
  expect(screen.getByRole("grid")).toContainElement(document.activeElement as HTMLElement);
  expect(onBlur).not.toHaveBeenCalled();
});
