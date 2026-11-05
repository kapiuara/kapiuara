import { screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "../inputs/KapiField";
import { KapiDropdown } from "./KapiDropdown";

// KapiDropdown quedó como envoltorio `@deprecated` de `<KapiSelect variant="chip">` (S10): estos
// tests fijan que los usos viejos siguen andando (opciones primitivas, value/onChange tipados,
// teclado) y que ahora tiene el contrato de campo.

const OPTIONS = ["Activo", "Inactivo", "Baja"];

const Harness = ({ onChange, disabled = false }: { onChange?: (v: string) => void; disabled?: boolean }) => {
  const [value, setValue] = useState("Inactivo");
  return (
    <KapiDropdown
      label="Estado"
      value={value}
      options={OPTIONS}
      disabled={disabled}
      onChange={(v) => {
        onChange?.(v);
        setValue(v);
      }}
    />
  );
};

const trigger = () => screen.getByRole("combobox", { name: "Estado" });

describe("KapiDropdown (envoltorio de KapiSelect)", () => {
  it("click abre el listbox con la opción elegida activa", async () => {
    const { user } = renderKapi(<Harness />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger()).toHaveTextContent("Inactivo");
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(trigger()).toHaveAttribute("aria-controls", listbox.id);
    const selected = screen.getByRole("option", { name: "Inactivo" });
    expect(selected).toHaveAttribute("aria-selected", "true");
    expect(trigger()).toHaveAttribute("aria-activedescendant", selected.id);
  });

  it("teclado: flecha abre, flechas mueven, Enter elige, cierra y deja el foco en el chip", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("Baja");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveTextContent("Baja");
  });

  it("Escape cierra sin cambiar", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("click afuera cierra sin elegir", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <>
        <button type="button">Afuera</button>
        <Harness onChange={onChange} />
      </>
    );
    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("opciones numéricas: onChange recibe el número, no el texto", async () => {
    const onChange = vi.fn<(v: number) => void>();
    const { user } = renderKapi(
      <KapiDropdown aria-label="Filas" options={[10, 25, 50]} value={25} onChange={onChange} />
    );
    await user.click(screen.getByRole("combobox", { name: "Filas" }));
    await user.click(screen.getByRole("option", { name: "50" }));
    expect(onChange).toHaveBeenCalledWith(50);
  });

  it("sigue siendo el chip de filtro del sistema dentro de `.kapi-dropdown`", () => {
    const { container } = renderKapi(<Harness />);
    const root = container.querySelector(".kapi-dropdown")!;
    expect(root.querySelector(".kapisel--chip")).toHaveClass("kapi-filterchip");
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderKapi(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(trigger());
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiDropdown: contrato de campo", () => {
  it("name envía el valor en un input oculto", () => {
    const { container } = renderKapi(
      <KapiDropdown name="estado" options={OPTIONS} defaultValue="Baja" label="Estado" />
    );
    expect(container.querySelector('input[type=hidden][name="estado"]')).toHaveValue("Baja");
  });

  it("invalid y required llegan al combobox; también desde KapiField", () => {
    const { unmount } = renderKapi(<KapiDropdown label="Estado" options={OPTIONS} invalid required />);
    expect(trigger()).toHaveAttribute("aria-invalid", "true");
    expect(trigger()).toHaveAttribute("aria-required", "true");
    unmount();
    renderKapi(
      <KapiField label="Situación" required invalid help="Elige una">
        <KapiDropdown options={OPTIONS} />
      </KapiField>
    );
    const combo = screen.getByRole("combobox", { name: /Situación/ });
    expect(combo).toHaveAttribute("aria-invalid", "true");
    expect(combo).toHaveAttribute("aria-required", "true");
  });

  it("ref e id van al combobox enfocable; onBlur avisa al salir", async () => {
    const ref = createRef<HTMLDivElement>();
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiDropdown ref={ref} id="dd" label="Estado" options={OPTIONS} onBlur={onBlur} />
        <button type="button">Después</button>
      </>
    );
    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveAttribute("id", "dd");
    trigger().focus();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe("KapiDropdown deshabilitado", () => {
  it("no abre por click ni teclado y sale del orden de tabulación", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness disabled onChange={onChange} />);
    expect(trigger()).toHaveAttribute("aria-disabled", "true");
    await user.tab();
    expect(trigger()).not.toHaveFocus();
    await user.click(trigger());
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("si se deshabilita con el menú abierto, lo cierra", async () => {
    const Switcher = () => {
      const [off, setOff] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOff(true)}>
            Apagar
          </button>
          <Harness disabled={off} />
        </>
      );
    };
    const { user } = renderKapi(<Switcher />);
    await user.click(trigger());
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apagar" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Harness disabled />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
