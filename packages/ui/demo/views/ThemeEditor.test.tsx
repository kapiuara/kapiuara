import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { ConfigDemo } from "./ConfigDemo";
import { ThemeEditor } from "./ThemeEditor";
import type { ResolveTokenColors } from "./resolveTokenColors";

/* jsdom computes no real colors and loads no tokens.css, so the real resolver finds nothing. This
   fake reads the plain values `themeRootStyle` wrote on the root, which is what a browser would
   hand back for them. */
const fromRootStyle: ResolveTokenColors = (host, names) => {
  const root = host.closest<HTMLElement>(".kapi")!;
  const out: Record<string, string> = {};
  for (const name of names) {
    const value = root.style.getPropertyValue(name).trim();
    if (value) out[name] = value;
  }
  return out;
};

const root = (container: HTMLElement) => container.querySelector(".kapi") as HTMLElement;
const pickColor = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("ThemeEditor", () => {
  it("arranca sin tema propio y sin nada guardado", () => {
    const { container } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, { withTheme: true });
    expect(root(container).style.getPropertyValue("--kapi-primary")).toBe("");
    expect(screen.getByLabelText("Color de marca")).toHaveValue("#6c4fdf");
    expect(screen.getAllByText("por defecto")).toHaveLength(9);
  });

  it("un color cambia el tema, la vista previa y el informe; se exporta, se resetea y se importa", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    const shell = root(container);

    // A yellow brand on a white card cannot be read.
    pickColor("Tarjetas y paneles", "#fafafa");
    pickColor("Color de marca", "#ffff00");
    expect(shell.style.getPropertyValue("--kapi-primary")).toBe("#ffff00");
    expect(screen.getByLabelText("Color de marca")).toHaveValue("#ffff00");
    expect(await screen.findByText(/no llega a 4,5:1/)).toBeInTheDocument();
    const failures = screen.getByRole("list", { name: "Pares que no cumplen el contraste" });
    expect(within(failures).getByText(/color de marca sobre tarjetas/)).toBeInTheDocument();

    // A readable brand clears the report.
    pickColor("Color de marca", "#0b3d91");
    expect(await screen.findByText("Sin fallos de contraste")).toBeInTheDocument();

    // Export.
    await user.click(screen.getByRole("button", { name: "Exportar" }));
    const box = screen.getByRole("textbox", { name: "Tema en JSON" }) as HTMLTextAreaElement;
    expect(JSON.parse(box.value)).toEqual({ card: "#fafafa", primary: "#0b3d91" });

    // Reset.
    await user.click(screen.getByRole("button", { name: "Restablecer colores" }));
    expect(shell.style.getPropertyValue("--kapi-primary")).toBe("");
    expect(screen.getByLabelText("Color de marca")).toHaveValue("#6c4fdf");

    // Import what was exported.
    await user.click(screen.getByRole("button", { name: "Importar" }));
    expect(shell.style.getPropertyValue("--kapi-primary")).toBe("#0b3d91");
    expect(screen.getByText("Tema importado.")).toBeInTheDocument();
  });

  it("el control de marca limpia el acento guardado: un solo almacén para el color", async () => {
    localStorage.setItem("kapi:accent", "#00aa00");
    const { container } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, { withTheme: true });
    expect(screen.getByLabelText("Color de marca")).toHaveValue("#00aa00");

    pickColor("Color de marca", "#aa0000");
    await waitFor(() => expect(localStorage.getItem("kapi:accent")).toBe(""));
    expect(root(container).style.getPropertyValue("--kapi-primary")).toBe("#aa0000");

    // Reset must not bring the old accent back.
    fireEvent.click(screen.getByRole("button", { name: "Restablecer colores" }));
    expect(root(container).style.getPropertyValue("--kapi-primary")).toBe("");
  });

  it("la tipografía va por setFont y nunca queda en el tema propio", async () => {
    localStorage.setItem("kapi:customTheme", JSON.stringify({ primary: "#aa0000", font: "system" }));
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    await user.click(screen.getByRole("button", { name: "Roboto" }));
    expect(screen.getByRole("button", { name: "Roboto" })).toHaveAttribute("aria-pressed", "true");

    // Editing a color drops the stale `font` of the stored theme, so it cannot contradict the picker.
    pickColor("Fondo de la página", "#222222");
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("kapi:customTheme")!)).not.toHaveProperty("font")
    );
    expect(localStorage.getItem("kapi:font")).toBe("roboto");
    expect(root(container).style.getPropertyValue("--kapi-font")).toContain("Roboto");
  });

  it("importar una fuente la aplica con setFont y no la guarda en el tema", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    const box = screen.getByRole("textbox", { name: "Tema en JSON" });
    fireEvent.change(box, { target: { value: '{"primary":"#aa0000","font":"roboto","raro":1}' } });
    await user.click(screen.getByRole("button", { name: "Importar" }));
    expect(root(container).style.getPropertyValue("--kapi-font")).toContain("Roboto");
    expect(screen.getByText("Tema importado. Se ignoraron: raro.")).toBeInTheDocument();
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("kapi:customTheme")!)).toEqual({ primary: "#aa0000" })
    );
  });

  it("un JSON inválido no toca el tema y explica el error", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Tema en JSON" }), { target: { value: "{no" } });
    await user.click(screen.getByRole("button", { name: "Importar" }));
    expect(await screen.findByText("El texto no es un JSON válido.")).toBeInTheDocument();
    expect(root(container).style.getPropertyValue("--kapi-primary")).toBe("");
  });

  it("sin colores computables dice que no pudo medir, no que está todo bien", async () => {
    // The default resolver, as jsdom runs it: tokens.css is not loaded, so nothing resolves.
    const { container } = renderKapi(<ConfigDemo />, { withTheme: true });
    expect(await screen.findByText("No se pudo medir el contraste")).toBeInTheDocument();
    expect(screen.queryByText("Sin fallos de contraste")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("los radios se eligen con presets: el control y la superficie escalan aparte, y se persisten", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    const shell = root(container);
    expect(shell.style.getPropertyValue("--kapi-radius-md")).toBe("");
    const controls = screen.getByRole("radiogroup", { name: "Radio de controles" });
    expect(within(controls).getByRole("radio", { name: "Normal" })).toHaveAttribute("aria-checked", "true");

    await user.click(within(controls).getByRole("radio", { name: "Pastilla" }));
    expect(shell.style.getPropertyValue("--kapi-radius-md")).toBe("999px");
    expect(shell.style.getPropertyValue("--kapi-radius-xl")).toBe("");
    // The pill control tier leaves the box tier (checkbox, textarea) alone.
    expect(shell.style.getPropertyValue("--kapi-radius-check")).toBe("");
    expect(shell.style.getPropertyValue("--kapi-radius-box")).toBe("");
    expect(within(controls).getByRole("radio", { name: "Pastilla" })).toHaveAttribute("aria-checked", "true");

    const boxes = screen.getByRole("radiogroup", { name: "Radio de cajas" });
    expect(within(boxes).getByRole("radio", { name: "Normal" })).toHaveAttribute("aria-checked", "true");
    await user.click(within(boxes).getByRole("radio", { name: "Suave" }));
    expect(shell.style.getPropertyValue("--kapi-radius-box")).toBe("6px");
    expect(shell.style.getPropertyValue("--kapi-radius-check")).toBe("3.6px");

    const squircle = screen.getByRole("radiogroup", { name: "Radio de cuadrados" });
    await user.click(within(squircle).getByRole("radio", { name: "Círculo" }));
    expect(shell.style.getPropertyValue("--kapi-radius-squircle")).toBe("50%");

    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("kapi:radii")!)).toEqual({
        control: "999px",
        box: "6px",
        squircle: "50%"
      })
    );
    expect(localStorage.getItem("kapi:customTheme")).toBe("");

    await user.click(screen.getByRole("button", { name: "Restablecer radios" }));
    expect(shell.style.getPropertyValue("--kapi-radius-md")).toBe("");
    expect(localStorage.getItem("kapi:radii")).toBe("");
  });

  it("los radios van en el JSON exportado y se reaplican al importarlo", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Radio de superficies" })).getByRole("radio", {
        name: "Recto"
      })
    );
    await user.click(screen.getByRole("button", { name: "Exportar" }));
    const box = screen.getByRole("textbox", { name: "Tema en JSON" }) as HTMLTextAreaElement;
    expect(JSON.parse(box.value)).toEqual({ radii: { surface: "0px" } });

    await user.click(screen.getByRole("button", { name: "Restablecer radios" }));
    expect(root(container).style.getPropertyValue("--kapi-radius-surface")).toBe("");
    await user.click(screen.getByRole("button", { name: "Importar" }));
    expect(root(container).style.getPropertyValue("--kapi-radius-surface")).toBe("0px");
  });

  it("un valor importado que no es un preset se muestra y no se pisa", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Tema en JSON" }), {
      target: { value: '{"radii":{"control":"7px"}}' }
    });
    await user.click(screen.getByRole("button", { name: "Importar" }));
    expect(root(container).style.getPropertyValue("--kapi-radius-md")).toBe("7px");
    const controls = screen.getByRole("radiogroup", { name: "Radio de controles" });
    for (const radio of within(controls).getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-checked", "false");
    }
    expect(screen.getByText(/7px: no coincide con ningún preset/)).toBeInTheDocument();
  });

  it("un JSON con un radio inválido se rechaza entero y no toca los radios", async () => {
    const { container, user } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, {
      withTheme: true
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Tema en JSON" }), {
      target: { value: '{"primary":"#aa0000","radii":{"control":"10"}}' }
    });
    await user.click(screen.getByRole("button", { name: "Importar" }));
    expect(await screen.findByText(/radii\.control/)).toBeInTheDocument();
    expect(root(container).style.getPropertyValue("--kapi-primary")).toBe("");
    expect(root(container).style.getPropertyValue("--kapi-radius-md")).toBe("");
  });

  it("pasa axe con el informe en cada estado", async () => {
    const { container } = renderKapi(<ThemeEditor resolveColors={fromRootStyle} />, { withTheme: true });
    pickColor("Tarjetas y paneles", "#fafafa");
    pickColor("Color de marca", "#ffff00");
    await screen.findByText(/no llega a 4,5:1/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
