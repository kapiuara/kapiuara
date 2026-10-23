import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraSegmented, type KapiuaraSegmentedItem } from "./KapiuaraSegmented";

const items: KapiuaraSegmentedItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const Owner = ({ variant }: { variant?: "text" | "icon" }) => {
  const [value, setValue] = useState("todos");
  return (
    <KapiuaraSegmented
      items={items.map((i) => ({ ...i, icon: <span>·</span> }))}
      value={value}
      onChange={setValue}
      variant={variant}
      aria-label="Estado"
    />
  );
};

describe("KapiuaraSegmented (DOM)", () => {
  it("es un radiogroup nombrado con el valor actual marcado", () => {
    renderKapiuara(<Owner />);
    expect(screen.getByRole("radiogroup", { name: "Estado" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("aria-checked", "false");
  });

  it("roving tabindex: sólo el marcado entra al orden de tabulación", async () => {
    const { user } = renderKapiuara(<Owner />);
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveFocus();
  });

  it("flechas (con vuelta), Home y End mueven selección y foco", async () => {
    const { user } = renderKapiuara(<Owner />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{End}");
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveAttribute("aria-checked", "true");
  });

  it("click selecciona", async () => {
    const { user } = renderKapiuara(<Owner />);
    await user.click(screen.getByRole("radio", { name: "Bajas" }));
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveAttribute("aria-checked", "true");
  });

  it("variante icon: los radios se nombran por su label y navegan igual", async () => {
    const { user, container } = renderKapiuara(<Owner variant="icon" />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Owner />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
