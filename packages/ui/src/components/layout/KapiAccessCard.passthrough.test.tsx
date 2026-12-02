import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAccessCard } from "./KapiAccessCard";

describe("KapiAccessCard: passthrough nativo", () => {
  it("con `href`: `aria-label`, `data-*` y handlers llegan al enlace", async () => {
    const enter = vi.fn();
    const { container, user } = renderKapi(
      <KapiAccessCard
        icon={null}
        title="Biblioteca"
        description="Préstamos y reservas"
        href="/biblioteca"
        aria-label="Biblioteca"
        data-testid="acceso"
        onMouseEnter={enter}
      />
    );
    const link = screen.getByRole("link", { name: "Biblioteca" });
    expect(link).toHaveAttribute("data-testid", "acceso");
    await user.hover(link);
    expect(enter).toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `onClick`: el rol y el teclado propios no se pisan con `{...rest}`", () => {
    const open = vi.fn();
    renderKapi(
      <KapiAccessCard
        icon={null}
        title="Inscripciones"
        onClick={open}
        aria-label="Inscripciones"
        aria-describedby="ayuda"
        data-testid="acceso"
      />
    );
    const button = screen.getByRole("button", { name: "Inscripciones" });
    expect(button).toHaveAttribute("aria-describedby", "ayuda");
    expect(button).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(button, { key: "Enter" });
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("el `onKeyDown` del consumidor corre primero; si hace `preventDefault`, la card no se activa", () => {
    const open = vi.fn();
    const mine = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    renderKapi(<KapiAccessCard icon={null} title="Inscripciones" onClick={open} onKeyDown={mine} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Inscripciones" }), { key: "Enter" });
    expect(mine).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });
});
