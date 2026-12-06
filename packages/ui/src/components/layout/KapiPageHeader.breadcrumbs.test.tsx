import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader } from "./KapiPageHeader";

describe("KapiPageHeader breadcrumbs (DOM)", () => {
  it("dibuja las migas con KapiBreadcrumb arriba del título", async () => {
    const onHome = vi.fn();
    const { container, user } = renderKapi(
      <KapiPageHeader
        title="Licencias médicas"
        breadcrumbs={[{ label: "Inicio", onClick: onHome }, { label: "Licencias" }]}
      />
    );
    const header = screen.getByRole("banner");
    const nav = within(header).getByRole("navigation", { name: "Ubicación" });
    expect(nav).toHaveClass("kapi-breadcrumb", "kapi-pageheader__breadcrumb");
    const title = within(header).getByRole("heading", { level: 1, name: "Licencias médicas" });
    // Las migas van antes del título en el orden del documento.
    expect(nav.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(nav).getByText("Licencias")).toHaveAttribute("aria-current", "page");
    await user.click(within(nav).getByRole("button", { name: "Inicio" }));
    expect(onHome).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin breadcrumbs (o con una lista vacía) no dibuja ningún nav: igual que antes", () => {
    const { rerender } = renderKapi(<KapiPageHeader title="Licencias" subtitle="Segundo semestre" />);
    const header = screen.getByRole("banner");
    expect(within(header).queryByRole("navigation")).toBeNull();
    expect(header.querySelector(".kapi-pageheader__main")?.firstElementChild).toHaveClass(
      "kapi-pageheader__titlerow"
    );
    rerender(<KapiPageHeader title="Licencias" breadcrumbs={[]} />);
    expect(within(screen.getByRole("banner")).queryByRole("navigation")).toBeNull();
  });

  it("mutedBreadcrumbs dibuja las migas en su forma de contexto; por defecto no", () => {
    const items = [{ label: "Inicio", href: "/" }, { label: "Guía" }];
    const { rerender } = renderKapi(<KapiPageHeader title="Guía" breadcrumbs={items} />);
    expect(screen.getByRole("navigation")).not.toHaveClass("kapi-breadcrumb--muted");
    rerender(<KapiPageHeader title="Guía" breadcrumbs={items} mutedBreadcrumbs />);
    expect(screen.getByRole("navigation")).toHaveClass("kapi-breadcrumb--muted");
  });
});
