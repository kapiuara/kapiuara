import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useKapiTheme } from "../hooks/useKapiTheme";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { axe } from "./axe";
import { setMediaMatches } from "./matchMedia";
import { renderKapi } from "./renderKapi";

describe("renderKapi (infra de tests DOM)", () => {
  it("monta dentro de una raíz .kapi", () => {
    renderKapi(<button type="button">Hola</button>);
    expect(screen.getByRole("button", { name: "Hola" }).closest(".kapi")).not.toBeNull();
  });

  it("withTheme provee el contexto del tema y data-theme en la raíz", async () => {
    const Probe = () => {
      const { theme, toggle } = useKapiTheme();
      return (
        <button type="button" onClick={toggle}>
          {theme}
        </button>
      );
    };
    const { user } = renderKapi(<Probe />, { withTheme: true });
    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("light");
    await user.click(button);
    expect(button).toHaveTextContent("dark");
    expect(button.closest(".kapi")).toHaveAttribute("data-theme", "dark");
  });
});

describe("axe matcher", () => {
  it("pasa con markup accesible", async () => {
    const { container } = renderKapi(<button type="button">Guardar</button>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("detecta violaciones (botón sin nombre accesible)", async () => {
    const { container } = renderKapi(<button type="button" />);
    const results = await axe(container);
    expect(results.violations.map((v) => v.id)).toContain("button-name");
    expect(() => expect(results).toHaveNoViolations()).toThrow(/button-name/);
  });
});

describe("polyfills de jsdom", () => {
  it("matchMedia controlable avisa cambios a useMediaQuery", () => {
    const Probe = () => <span>{useMediaQuery("(max-width: 768px)") ? "mobile" : "desktop"}</span>;
    renderKapi(<Probe />);
    expect(screen.getByText("desktop")).toBeInTheDocument();
    act(() => setMediaMatches({ "(max-width: 768px)": true }));
    expect(screen.getByText("mobile")).toBeInTheDocument();
  });

  it("dialog.showModal abre y Escape dispara cancel (cerrando si no se previene)", () => {
    const Probe = () => {
      const [log, setLog] = useState<string[]>([]);
      return (
        <>
          <dialog
            data-testid="dlg"
            onCancel={() => setLog((l) => [...l, "cancel"])}
            onClose={() => setLog((l) => [...l, "close"])}
          >
            <button type="button">Dentro</button>
          </dialog>
          <output>{log.join(",")}</output>
        </>
      );
    };
    renderKapi(<Probe />);
    const dialog = screen.getByTestId("dlg") as HTMLDialogElement;
    act(() => dialog.showModal());
    expect(dialog.open).toBe(true);
    expect(screen.getByRole("button", { name: "Dentro" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("button", { name: "Dentro" }), { key: "Escape" });
    expect(dialog.open).toBe(false);
    expect(screen.getByRole("status")).toHaveTextContent("cancel,close");
  });
});
