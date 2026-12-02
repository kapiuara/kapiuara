import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFilterChips } from "./KapiFilterChips";
import { KapiTabs, type KapiTabItem } from "./KapiTabs";
import { activeChipIndex, nextChipIndex, type KapiFilterChipItem } from "./filterChipsLogic";
import { nextTabId } from "./tabsLogic";

// S11 (api-estable-2): `disabled` entero y por ítem en KapiTabs y KapiFilterChips, `size` en KapiTabs.
// El teclado saltea los deshabilitados con el motor de los menús (`nextEnabledIndex`).

const TABS: KapiTabItem[] = [
  { id: "datos", label: "Datos" },
  { id: "notas", label: "Notas", disabled: true },
  { id: "docs", label: "Documentos" }
];

const CHIPS: KapiFilterChipItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos", disabled: true },
  { id: "baja", label: "Baja" }
];

describe("S11 · lógica: saltear deshabilitados", () => {
  const off = (id: string) => id === "b";
  it("nextTabId saltea el deshabilitado y conserva la vuelta", () => {
    expect(nextTabId(["a", "b", "c"], "a", "ArrowRight", off)).toBe("c");
    expect(nextTabId(["a", "b", "c"], "c", "ArrowLeft", off)).toBe("a");
    expect(nextTabId(["a", "b", "c"], "c", "ArrowRight", off)).toBe("a");
    expect(nextTabId(["b", "a"], "a", "Home", off)).toBe("a");
    expect(nextTabId(["a", "b"], "a", "ArrowRight", () => true)).toBeUndefined();
  });

  it("nextTabId sin predicado se comporta como antes", () => {
    expect(nextTabId(["a", "b", "c"], "a", "ArrowRight")).toBe("b");
    expect(nextTabId(["a", "b", "c"], "zzz", "ArrowLeft")).toBe("c");
  });

  it("nextChipIndex y activeChipIndex saltean el deshabilitado", () => {
    const offIdx = (i: number) => i === 1;
    expect(nextChipIndex(0, 3, "ArrowRight", offIdx)).toBe(2);
    expect(nextChipIndex(2, 3, "ArrowLeft", offIdx)).toBe(0);
    expect(nextChipIndex(0, 3, "x", offIdx)).toBeNull();
    expect(nextChipIndex(0, 2, "ArrowRight", () => true)).toBeNull();
    expect(activeChipIndex([{ id: "a" }, { id: "b" }], "b", offIdx)).toBe(0);
    expect(activeChipIndex([{ id: "a" }, { id: "b" }], "zzz", (i) => i === 0)).toBe(1);
  });

  it("nextChipIndex y activeChipIndex sin predicado se comportan como antes", () => {
    expect(nextChipIndex(2, 3, "ArrowRight")).toBe(0);
    expect(activeChipIndex([{ id: "a" }, { id: "b" }], "zzz")).toBe(0);
  });
});

describe("S11 · KapiTabs disabled y size", () => {
  const Owner = ({ onChange }: { onChange: (id: string) => void }) => {
    const [value, setValue] = useState("datos");
    return (
      <KapiTabs
        aria-label="Secciones"
        items={TABS}
        value={value}
        onChange={(id) => {
          onChange(id);
          setValue(id);
        }}
      />
    );
  };

  it("la pestaña deshabilitada no se elige y las flechas la saltean", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<Owner onChange={onChange} />);
    const notas = screen.getByRole("tab", { name: "Notas" });
    expect(notas).toBeDisabled();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("docs");
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith("datos");
    expect(onChange).not.toHaveBeenCalledWith("notas");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("si la activa está deshabilitada, el tab stop pasa a la primera elegible", () => {
    renderKapi(<KapiTabs aria-label="S" items={TABS} value="notas" onChange={() => {}} />);
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Notas" })).toHaveAttribute("tabindex", "-1");
  });

  it("disabled entero apaga todas las pestañas y el teclado; size sm agrega la clase", async () => {
    const onChange = vi.fn();
    renderKapi(<KapiTabs aria-label="S" disabled size="sm" items={TABS} onChange={onChange} />);
    const list = screen.getByRole("tablist");
    expect(list).toHaveAttribute("aria-disabled", "true");
    expect(list).toHaveClass("kapi-tabs--sm");
    for (const tab of within(list).getAllByRole("tab")) expect(tab).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("sin disabled ni size el marcado no cambia (salvo el tamaño por defecto, que se lee en la clase)", () => {
    renderKapi(<KapiTabs aria-label="S" items={[{ id: "a", label: "A" }]} />);
    const list = screen.getByRole("tablist");
    expect(list).not.toHaveAttribute("aria-disabled");
    expect(list.className).toBe("kapi-tabs kapi-fade-x kapi-tabs--md");
    expect(screen.getByRole("tab")).not.toBeDisabled();
  });
});

describe("S11 · KapiFilterChips disabled", () => {
  it("el chip deshabilitado no se elige y las flechas lo saltean", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<KapiFilterChips items={CHIPS} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Activos" })).toBeDisabled();
    await user.tab();
    expect(screen.getByRole("button", { name: "Todos" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "Baja" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "Todos" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("si el activo está deshabilitado, el tab stop pasa al primero elegible", () => {
    renderKapi(<KapiFilterChips items={CHIPS} value="activos" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("tabindex", "0");
  });

  it("disabled entero apaga todos los chips", () => {
    renderKapi(<KapiFilterChips items={CHIPS} disabled />);
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("aria-disabled", "true");
    for (const chip of within(group).getAllByRole("button")) expect(chip).toBeDisabled();
  });

  it("sin disabled el grupo no se marca", () => {
    renderKapi(<KapiFilterChips items={[{ id: "a", label: "A" }]} />);
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button")).not.toBeDisabled();
  });
});
