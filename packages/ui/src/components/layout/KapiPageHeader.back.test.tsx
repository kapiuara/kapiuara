import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiPageHeader } from "./KapiPageHeader";

describe("KapiPageHeader · back y leading", () => {
  it("sin back ni leading la cabecera queda como antes", () => {
    const { container } = renderKapi(
      <KapiPageHeader title="Personas" actions={<button type="button">Nueva</button>} />
    );
    const header = screen.getByRole("banner");
    expect([...header.children].map((c) => c.getAttribute("data-slot"))).toEqual([
      "pageheader-main",
      "pageheader-actions"
    ]);
    expect(container.querySelector('[data-slot="pageheader-back"]')).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Personas" })).toBeTruthy();
  });

  it("back con onClick dibuja un botón «Volver» al inicio, antes del título", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<KapiPageHeader title="Ficha" back={{ onClick }} />);
    const header = screen.getByRole("banner");
    const button = screen.getByRole("button", { name: "Volver" });
    expect(header.firstElementChild?.getAttribute("data-slot")).toBe("pageheader-back");
    expect(header.firstElementChild?.contains(button)).toBe(true);
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("back con href es un enlace; label pisa el nombre por defecto", () => {
    renderKapi(<KapiPageHeader title="Acta" back={{ href: "/actas", label: "Volver a actas" }} />);
    const link = screen.getByRole("link", { name: "Volver a actas" });
    expect(link.getAttribute("href")).toBe("/actas");
  });

  it("back con render usa el elemento del router", () => {
    renderKapi(<KapiPageHeader title="Acta" back={{ render: <a href="/r" data-router="" /> }} />);
    expect(screen.getByRole("link", { name: "Volver" }).hasAttribute("data-router")).toBe(true);
  });

  it("el nombre sale del locale (labels.pageHeader.back) y la prop labels gana", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider labels={{ pageHeader: { back: "Atrás" } }}>
        <KapiPageHeader title="Ficha" back={{ onClick: () => {} }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Atrás" })).toBeTruthy();
    rerender(
      <KapiLocaleProvider labels={{ pageHeader: { back: "Atrás" } }}>
        <KapiPageHeader title="Ficha" back={{ onClick: () => {} }} labels={{ back: "Regresar" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Regresar" })).toBeTruthy();
  });

  it("leading va entre back y el título", () => {
    renderKapi(
      <KapiPageHeader
        title="Pérez, Ana"
        back={{ onClick: () => {} }}
        leading={<span data-testid="avatar">AP</span>}
        actions={<button type="button">Editar</button>}
      />
    );
    const header = screen.getByRole("banner");
    expect([...header.children].map((c) => c.getAttribute("data-slot"))).toEqual([
      "pageheader-back",
      "pageheader-leading",
      "pageheader-main",
      "pageheader-actions"
    ]);
    expect(header.children[1]?.contains(screen.getByTestId("avatar"))).toBe(true);
  });

  it("classNames llega a back y leading", () => {
    renderKapi(
      <KapiPageHeader
        title="Ficha"
        back={{ onClick: () => {} }}
        leading="A"
        classNames={{ back: "mi-back", leading: "mi-leading" }}
      />
    );
    const header = screen.getByRole("banner");
    expect(header.children[0]?.classList.contains("mi-back")).toBe(true);
    expect(header.children[1]?.classList.contains("mi-leading")).toBe(true);
  });

  it("sin violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiPageHeader title="Ficha" back={{ onClick: () => {} }} leading={<span>AP</span>} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
