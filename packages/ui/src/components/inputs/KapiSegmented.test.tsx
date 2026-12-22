import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSegmented, type KapiSegmentedItem } from "./KapiSegmented";

const items: KapiSegmentedItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const Owner = ({ variant }: { variant?: "text" | "icon" }) => {
  const [value, setValue] = useState("todos");
  return (
    <KapiSegmented
      items={items.map((i) => ({ ...i, icon: <span>·</span> }))}
      value={value}
      onChange={setValue}
      variant={variant}
      aria-label="Estado"
    />
  );
};

describe("KapiSegmented (DOM)", () => {
  it("es un radiogroup nombrado con el valor actual marcado", () => {
    renderKapi(<Owner />);
    expect(screen.getByRole("radiogroup", { name: "Estado" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("aria-checked", "false");
  });

  // Sin el espacio entre label y número, el nombre accesible sale pegado («Alumnos4760») y un lector
  // de pantalla lo lee como una sola palabra. KapiTabs ya lo resuelve igual.
  it("el contador queda separado del label en el nombre accesible", () => {
    renderKapi(
      <KapiSegmented
        aria-label="Conjunto"
        value="alumnos"
        onChange={() => {}}
        items={[
          { id: "alumnos", label: "Alumnos", count: 4760 },
          { id: "docentes", label: "Docentes", count: 14760 }
        ]}
      />
    );
    expect(screen.getByRole("radio", { name: "Alumnos 4760" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Docentes 14.760" })).toBeInTheDocument();
  });

  // `tone` existe porque `color` sólo se ve cuando la opción está activa: una opción que necesita
  // atención tiene que verse sin tener que elegirla.
  it("tone tiñe la opción esté activa o no, y activeTone sigue necesitando que lo esté", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSegmented
        aria-label="Conjunto"
        value="todas"
        onChange={onChange}
        items={[
          { id: "todas", label: "Todas", activeTone: "info" },
          { id: "demoradas", label: "Demoradas", count: 41, tone: "danger" }
        ]}
      />
    );
    const demoradas = screen.getByRole("radio", { name: "Demoradas 41" });
    const todas = screen.getByRole("radio", { name: "Todas" });
    // El tono está sin estar elegida; es el punto de la prop.
    expect(demoradas).toHaveAttribute("data-tone", "danger");
    expect(demoradas).toHaveAttribute("aria-checked", "false");
    expect(demoradas).not.toHaveAttribute("data-color");
    // `activeTone` sí depende de estar activa: la activa lo emite y la otra no.
    expect(todas).toHaveAttribute("data-color", "info");
    expect(todas).not.toHaveAttribute("data-tone");

    await user.click(demoradas);
    expect(onChange).toHaveBeenCalledWith("demoradas");
  });

  it("sin tone no emite el atributo", () => {
    renderKapi(
      <KapiSegmented aria-label="Conjunto" value="a" onChange={() => {}} items={[{ id: "a", label: "A" }]} />
    );
    expect(screen.getByRole("radio", { name: "A" })).not.toHaveAttribute("data-tone");
  });

  it("roving tabindex: sólo el marcado entra al orden de tabulación", async () => {
    const { user } = renderKapi(<Owner />);
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveFocus();
  });

  it("flechas (con vuelta), Home y End mueven selección y foco", async () => {
    const { user } = renderKapi(<Owner />);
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
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("radio", { name: "Bajas" }));
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveAttribute("aria-checked", "true");
  });

  it("variante icon: los radios se nombran por su label y navegan igual", async () => {
    const { user, container } = renderKapi(<Owner variant="icon" />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Owner />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `disabled` el input oculto no se envía en el formulario (como un campo nativo)", () => {
    const { container } = renderKapi(
      <form>
        <KapiSegmented name="estado" items={items} defaultValue="activos" disabled aria-label="Estado" />
      </form>
    );
    const form = container.querySelector("form")!;
    expect(new FormData(form).has("estado")).toBe(false);
  });

  it("habilitado, el input oculto envía el `id` elegido (comportamiento previo)", () => {
    const { container } = renderKapi(
      <form>
        <KapiSegmented name="estado" items={items} defaultValue="activos" aria-label="Estado" />
      </form>
    );
    expect(new FormData(container.querySelector("form")!).get("estado")).toBe("activos");
  });

  // S5: a question that has not been answered yet. `null` is "nothing selected", not "the first one".
  describe("with no option selected (value null)", () => {
    const indicator = (container: HTMLElement) => container.querySelector(".kapi-seg__indicator");
    const tabbable = () => screen.getAllByRole("radio").filter((r) => r.getAttribute("tabindex") === "0");

    it("value={null}: no radio is checked, the indicator is hidden and only the first enabled one is tabbable", async () => {
      const onChange = vi.fn();
      const { container, user } = renderKapi(
        <form>
          <KapiSegmented
            name="estado"
            aria-label="Estado"
            value={null}
            onChange={onChange}
            items={[{ id: "todos", label: "Todos", disabled: true }, ...items.slice(1)]}
          />
        </form>
      );
      for (const radio of screen.getAllByRole("radio"))
        expect(radio).toHaveAttribute("aria-checked", "false");
      expect(container.querySelector(".is-on")).toBeNull();
      expect(indicator(container)).not.toHaveClass("is-visible");
      expect(tabbable()).toEqual([screen.getByRole("radio", { name: "Activos" })]);
      expect(new FormData(container.querySelector("form")!).get("estado")).toBe("");
      expect(onChange).not.toHaveBeenCalled();
      await user.tab();
      expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("from nothing selected, the arrows and the click emit a real id, never null", async () => {
      const onChange = vi.fn();
      const Unanswered = () => {
        const [value, setValue] = useState<string | null>(null);
        return (
          <KapiSegmented
            aria-label="Estado"
            items={items}
            value={value}
            onChange={(id) => {
              onChange(id);
              setValue(id);
            }}
          />
        );
      };
      const { container, user } = renderKapi(<Unanswered />);
      await user.tab();
      expect(screen.getByRole("radio", { name: "Todos" })).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(onChange).toHaveBeenLastCalledWith("todos");
      expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
      expect(indicator(container)).toHaveClass("is-visible");
      expect(tabbable()).toEqual([screen.getByRole("radio", { name: "Todos" })]);
      await user.click(screen.getByRole("radio", { name: "Bajas" }));
      expect(onChange).toHaveBeenLastCalledWith("bajas");
      // Clicking the selected option again does not unselect it.
      await user.click(screen.getByRole("radio", { name: "Bajas" }));
      expect(screen.getByRole("radio", { name: "Bajas" })).toHaveAttribute("aria-checked", "true");
      expect(onChange.mock.calls.flat()).not.toContain(null);
    });

    it("defaultValue={null} starts with nothing selected and keeps the choice afterwards", async () => {
      const onChange = vi.fn();
      const { container, user } = renderKapi(
        <KapiSegmented aria-label="Estado" items={items} defaultValue={null} onChange={onChange} />
      );
      expect(screen.queryByRole("radio", { checked: true })).toBeNull();
      expect(indicator(container)).not.toHaveClass("is-visible");
      expect(tabbable()).toEqual([screen.getByRole("radio", { name: "Todos" })]);
      await user.click(screen.getByRole("radio", { name: "Activos" }));
      expect(onChange).toHaveBeenCalledWith("activos");
      expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("aria-checked", "true");
      expect(indicator(container)).toHaveClass("is-visible");
    });

    it("previous behavior: with a value, and with neither prop, one option is checked, shown and tabbable", () => {
      const { container, unmount } = renderKapi(
        <KapiSegmented aria-label="Estado" items={items} value="activos" onChange={() => {}} />
      );
      expect(screen.getAllByRole("radio", { checked: true })).toEqual([
        screen.getByRole("radio", { name: "Activos" })
      ]);
      expect(screen.getByRole("radio", { name: "Activos" })).toHaveClass("is-on");
      expect(indicator(container)).toHaveClass("is-visible");
      expect(tabbable()).toEqual([screen.getByRole("radio", { name: "Activos" })]);
      unmount();
      // Neither `value` nor `defaultValue`: it still starts on the first option.
      renderKapi(<KapiSegmented aria-label="Estado" items={items} />);
      expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    });
  });
});
