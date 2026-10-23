import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraFilterChips } from "./KapiuaraFilterChips";
import type { KapiuaraFilterChipItem } from "./filterChipsLogic";

const ITEMS: KapiuaraFilterChipItem[] = [
  { id: "todos", label: "Todos", count: 92 },
  { id: "activos", label: "Activos", count: 80, tone: "success" },
  { id: "baja", label: "Baja", count: 12, tone: "danger" }
];

const Harness = ({ onChange }: { onChange?: (id: string) => void }) => {
  const [value, setValue] = useState("activos");
  return (
    <KapiuaraFilterChips
      items={ITEMS}
      value={value}
      onChange={(id) => {
        onChange?.(id);
        setValue(id);
      }}
    />
  );
};

const chips = () => screen.getAllByRole("button");

describe("KapiuaraFilterChips (DOM)", () => {
  it("es un grupo nombrado de toggles; sólo el activo está en el orden de tabulación", () => {
    renderKapiuara(<Harness />);
    expect(screen.getByRole("group", { name: "Filtros" })).toBeInTheDocument();
    const [todos, activos, baja] = chips();
    expect(activos).toHaveAttribute("aria-pressed", "true");
    expect(todos).toHaveAttribute("aria-pressed", "false");
    expect(activos).toHaveAttribute("tabindex", "0");
    expect(todos).toHaveAttribute("tabindex", "-1");
    expect(baja).toHaveAttribute("tabindex", "-1");
  });

  it("el contador forma parte del nombre accesible (y la píldora visual se oculta)", () => {
    renderKapiuara(<Harness />);
    const [todos] = chips();
    expect(todos!.getAttribute("aria-label")).toMatch(/Todos/);
    expect(todos!.getAttribute("aria-label")).toMatch(/92/);
    expect(todos!.querySelector(".kapiuara-filterchip__count")).toHaveAttribute("aria-hidden", "true");
  });

  it("Tab entra al chip activo; flechas (con vuelta) y Home/End mueven el foco sin elegir", async () => {
    const onChange = vi.fn();
    const { user } = renderKapiuara(<Harness onChange={onChange} />);
    const [todos, activos, baja] = chips();
    await user.tab();
    expect(activos).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(baja).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(todos).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(baja).toHaveFocus();
    await user.keyboard("{Home}");
    expect(todos).toHaveFocus();
    await user.keyboard("{End}");
    expect(baja).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("Enter/Space o click eligen y mueven el tab stop", async () => {
    const onChange = vi.fn();
    const { user } = renderKapiuara(<Harness onChange={onChange} />);
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith("baja");
    const [todos, , baja] = chips();
    expect(baja).toHaveAttribute("aria-pressed", "true");
    expect(baja).toHaveAttribute("tabindex", "0");
    await user.keyboard("{Home} ");
    expect(onChange).toHaveBeenLastCalledWith("todos");
    await user.click(baja!);
    expect(onChange).toHaveBeenLastCalledWith("baja");
    expect(todos).toHaveAttribute("aria-pressed", "false");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
