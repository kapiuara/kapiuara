import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect } from "../inputs/KapiSelect";
import { KapiSwitch } from "../inputs/KapiSwitch";
import { KapiButton } from "../inputs/KapiButton";
import { OverflowActions } from "./OverflowActions";

const SLOTS = { button: { className: "" }, menu: { className: "" } };
const OPTIONS = [
  { value: "1", label: "Aula 1" },
  { value: "2", label: "Aula 2" }
];

const open = async (items: ReactNode[]) => {
  const { user } = renderKapi(<OverflowActions items={items} label="Más acciones" slots={SLOTS as never} />);
  await user.click(screen.getByRole("button", { name: "Más acciones" }));
  return user;
};
const menu = () => screen.queryByRole("dialog", { name: "Más acciones" });

describe("OverflowActions", () => {
  it("closes when one of its actions is used", async () => {
    const onClick = vi.fn();
    const user = await open([
      <KapiButton key="a" onClick={onClick}>
        Clonar
      </KapiButton>
    ]);
    await user.click(screen.getByRole("button", { name: "Clonar" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(menu()).not.toBeInTheDocument();
  });

  it("stays open while a searchable select inside it is opened, typed in and picked from", async () => {
    const onChange = vi.fn();
    const loadOptions = vi.fn(() => Promise.resolve(OPTIONS));
    const user = await open([
      <KapiSelect
        key="s"
        aria-label="Cambiar de aula"
        value={null}
        options={OPTIONS}
        loadOptions={loadOptions}
        onChange={onChange}
      />
    ]);
    const field = screen.getByRole("combobox", { name: "Cambiar de aula" });
    await user.click(field);
    expect(menu()).toBeInTheDocument();
    await user.type(screen.getByRole("combobox", { name: "Cambiar de aula" }), "Aula");
    await user.click(await screen.findByRole("option", { name: "Aula 2" }));
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0]![0]).toBe("2");
    expect(menu()).toBeInTheDocument();
  });

  it("stays open when a switch inside it changes, and when its padding is pressed", async () => {
    const onChange = vi.fn();
    const user = await open([<KapiSwitch key="w" label="Ver bajas" checked={false} onChange={onChange} />]);
    await user.click(screen.getByRole("switch", { name: "Ver bajas" }));
    expect(onChange).toHaveBeenCalledOnce();
    await user.click(menu()!.querySelector(".kapi-overflow-menu")!);
    expect(menu()).toBeInTheDocument();
  });
});
