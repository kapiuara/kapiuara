import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useKapiuaraTheme } from "../hooks/useKapiuaraTheme";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { axe } from "./axe";
import { setMediaMatches } from "./matchMedia";
import { renderKapiuara } from "./renderKapiuara";

describe("renderKapiuara (infra de tests DOM)", () => {
  it("monta dentro de una raíz .kapiuara", () => {
    renderKapiuara(<button type="button">Hola</button>);
    expect(screen.getByRole("button", { name: "Hola" }).closest(".kapiuara")).not.toBeNull();
  });

  it("withTheme provee el contexto del tema y data-theme en la raíz", async () => {
    const Probe = () => {
      const { theme, toggle } = useKapiuaraTheme();
      return (
        <button type="button" onClick={toggle}>
          {theme}
        </button>
      );
    };
    const { user } = renderKapiuara(<Probe />, { withTheme: true });
    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("light");
    await user.click(button);
    expect(button).toHaveTextContent("dark");
    expect(button.closest(".kapiuara")).toHaveAttribute("data-theme", "dark");
  });
});

describe("axe matcher", () => {
  it("pasa con markup accesible", async () => {
    const { container } = renderKapiuara(<button type="button">Guardar</button>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("detecta violaciones (botón sin nombre accesible)", async () => {
    const { container } = renderKapiuara(<button type="button" />);
    const results = await axe(container);
    expect(results.violations.map((v) => v.id)).toContain("button-name");
    expect(() => expect(results).toHaveNoViolations()).toThrow(/button-name/);
  });
});

describe("polyfills de jsdom", () => {
  it("matchMedia controlable avisa cambios a useMediaQuery", () => {
    const Probe = () => <span>{useMediaQuery("(max-width: 768px)") ? "mobile" : "desktop"}</span>;
    renderKapiuara(<Probe />);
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
    renderKapiuara(<Probe />);
    const dialog = screen.getByTestId("dlg") as HTMLDialogElement;
    act(() => dialog.showModal());
    expect(dialog.open).toBe(true);
    expect(screen.getByRole("button", { name: "Dentro" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("button", { name: "Dentro" }), { key: "Escape" });
    expect(dialog.open).toBe(false);
    expect(screen.getByRole("status")).toHaveTextContent("cancel,close");
  });
});
