import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { axe } from "../../test/axe";
import { KapiField } from "./KapiField";
import { KapiSelect } from "./KapiSelect";

const options = [
  { value: "a", label: "Alfa" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" }
];

describe("KapiSelect mouse (DOM)", () => {
  it("click en una opción del menú portaleado la elige (el mousedown no cierra el menú antes)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect aria-label="Letra" searchable={false} options={options} onChange={onChange} />
    );
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    await user.click(screen.getByRole("option", { name: "Beta" }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("con búsqueda, click en una opción también la elige", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiSelect aria-label="Letra" options={options} onChange={onChange} />);
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    await user.click(screen.getByRole("option", { name: "Gamma" }));
    expect(onChange).toHaveBeenCalledWith("c");
  });
});

describe("KapiSelect teclado y ARIA (DOM)", () => {
  const setup = (onChange = vi.fn()) => {
    const utils = renderKapi(
      <KapiSelect aria-label="Letra" searchable={false} options={options} onChange={onChange} />
    );
    return { ...utils, onChange, combo: screen.getByRole("combobox", { name: "Letra" }) };
  };

  it("cerrado: aria-expanded=false y sin activedescendant", () => {
    const { combo } = setup();
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).not.toHaveAttribute("aria-activedescendant");
    expect(combo).toHaveAttribute("aria-haspopup", "listbox");
  });

  it("ArrowDown abre, las flechas mueven la opción activa y Enter elige", async () => {
    const { user, combo, onChange } = setup();
    await user.tab();
    expect(combo).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(combo).toHaveAttribute("aria-controls", listbox.id);
    const first = screen.getByRole("option", { name: "Alfa" });
    expect(combo).toHaveAttribute("aria-activedescendant", first.id);

    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Beta" }).id);
    await user.keyboard("{End}");
    expect(combo).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Gamma" }).id);

    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith("c");
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).toHaveFocus();
  });

  it("Escape cierra sin elegir y el foco queda en el combobox", async () => {
    const { user, combo, onChange } = setup();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("la opción elegida queda aria-selected al reabrir", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Letra" searchable={false} options={options} defaultValue="b" />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Alfa" })).toHaveAttribute("aria-selected", "false");
  });

  it("dentro de un KapiField el label nombra al combobox (con y sin búsqueda)", () => {
    renderKapi(
      <>
        <KapiField label="Carrera">
          <KapiSelect searchable={false} options={options} />
        </KapiField>
        <KapiField label="Sede">
          <KapiSelect options={options} />
        </KapiField>
      </>
    );
    expect(screen.getByRole("combobox", { name: "Carrera" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Sede" })).toBeInTheDocument();
  });

  it("cerrado y abierto no tiene violaciones de axe", async () => {
    const { user, container } = setup();
    expect(await axe(container)).toHaveNoViolations();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiSelect: props renombradas (efecto observable)", () => {
  it("multiple: chips, aria-multiselectable y onChange con array (también [] al limpiar, nunca null)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Letras"
        multiple
        clearable
        searchable={false}
        options={options}
        value={["a", "b"]}
        onChange={onChange}
      />
    );
    expect(screen.getByRole("button", { name: "Quitar Alfa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Beta" })).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Letras" }));
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    await user.click(screen.getByRole("option", { name: "Gamma" }));
    expect(onChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
    await user.click(screen.getByRole("button", { name: "Quitar Alfa" }));
    expect(onChange).toHaveBeenLastCalledWith(["b"]);
    await user.click(screen.getByRole("button", { name: "Limpiar selección" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(onChange.mock.calls.every(([v]) => Array.isArray(v))).toBe(true);
  });

  it("multiple: Shift + click marca el tramo desde la última alternada y con otro Shift + click lo desmarca", async () => {
    const onChange = vi.fn();
    const four = [...options, { value: "d", label: "Delta" }];
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Letras"
        multiple
        searchable={false}
        options={four}
        defaultValue={["d"]}
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Letras" }));
    await user.click(screen.getByRole("option", { name: "Alfa" }));
    expect(onChange).toHaveBeenLastCalledWith(["d", "a"]);
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("option", { name: "Gamma" }));
    expect(onChange).toHaveBeenLastCalledWith(["d", "a", "b", "c"]);
    await user.click(screen.getByRole("option", { name: "Beta" }));
    await user.keyboard("{/Shift}");
    expect(onChange).toHaveBeenLastCalledWith(["d", "c"]);
  });

  it("clearable: muestra el botón de limpiar sólo con valor; sin clearable no hay", async () => {
    const onChange = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiSelect aria-label="Letra" clearable options={options} value="a" onChange={onChange} />
    );
    await user.click(screen.getByRole("button", { name: "Limpiar selección" }));
    expect(onChange).toHaveBeenCalledWith(null);
    unmount();
    renderKapi(<KapiSelect aria-label="Letra" options={options} value="a" onChange={() => {}} />);
    expect(screen.queryByRole("button", { name: "Limpiar selección" })).not.toBeInTheDocument();
  });

  it("clearable: Backspace con el combobox enfocado limpia (el botón no está en el orden de tabulación)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Letra"
        clearable
        searchable={false}
        options={options}
        value="a"
        onChange={onChange}
      />
    );
    screen.getByRole("combobox", { name: "Letra" }).focus();
    await user.keyboard("{Backspace}");
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("allowDeselect: volver a elegir la opción elegida la deselecciona (onChange(null)); sin la prop, no", async () => {
    const onChange = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiSelect
        aria-label="Letra"
        allowDeselect
        searchable={false}
        options={options}
        value="a"
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    await user.click(screen.getByRole("option", { name: "Alfa" }));
    expect(onChange).toHaveBeenCalledWith(null);
    unmount();

    const quieto = vi.fn();
    const second = renderKapi(
      <KapiSelect aria-label="Letra" searchable={false} options={options} value="a" onChange={quieto} />
    );
    await second.user.click(screen.getByRole("combobox", { name: "Letra" }));
    await second.user.click(screen.getByRole("option", { name: "Alfa" }));
    expect(quieto).not.toHaveBeenCalled();
  });

  it("allowDeselect sin controlar: Enter sobre la elegida la quita y el control queda vacío", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiSelect
        aria-label="Letra"
        allowDeselect
        searchable={false}
        placeholder="Elige"
        options={options}
        defaultValue="b"
        onChange={onChange}
      />
    );
    const combo = screen.getByRole("combobox", { name: "Letra" });
    combo.focus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(combo).toHaveTextContent("Elige");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("disabled: aria-disabled y el menú no abre", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Letra" disabled searchable={false} options={options} onChange={() => {}} />
    );
    const combo = screen.getByRole("combobox", { name: "Letra" });
    expect(combo).toHaveAttribute("aria-disabled", "true");
    await user.click(combo);
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("loading: aria-busy y el mensaje de carga en lugar de las opciones", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Letra" loading searchable={false} options={options} onChange={() => {}} />
    );
    const combo = screen.getByRole("combobox", { name: "Letra" });
    expect(combo).toHaveAttribute("aria-busy", "true");
    await user.click(combo);
    expect(screen.getByText("Cargando…")).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
