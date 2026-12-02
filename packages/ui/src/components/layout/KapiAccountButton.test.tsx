import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiAccountButton } from "./KapiAccountButton";

const USER = { name: "Ana Pérez", email: "ana@ejemplo.com" };

describe("KapiAccountButton", () => {
  it("dibuja avatar, nombre y chevron, con el nombre accesible de la cuenta", () => {
    renderKapi(<KapiAccountButton user={USER} />);
    const btn = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
    expect(btn).toHaveAttribute("aria-haspopup", "menu");
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(btn.querySelector(".kapi-acctbtn__avatar")).toHaveTextContent("AP");
    expect(btn.querySelector(".kapi-acctbtn__name")).toHaveTextContent("Ana Pérez");
    expect(btn.querySelector(".kapi-acctbtn__chevron")).toHaveAttribute("aria-hidden", "true");
  });

  it("abre el menú de cuenta anclado a sí mismo, fuera del riel, y lo enlaza con aria-controls", async () => {
    const { user } = renderKapi(<KapiAccountButton user={USER} />);
    const btn = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
    await user.click(btn);
    const menu = screen.getByRole("menu", { name: "Menú de cuenta" });
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(btn).toHaveAttribute("aria-controls", menu.id);
    expect(menu).toHaveAttribute("data-placement", "trigger");
    expect(menu).toHaveTextContent("ana@ejemplo.com");
  });

  it("Escape cierra el menú y devuelve el foco al botón", async () => {
    const { user } = renderKapi(<KapiAccountButton user={USER} />);
    const btn = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
    await user.click(btn);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(btn).not.toHaveAttribute("aria-controls");
    expect(btn).toHaveFocus();
  });

  it("pasa las acciones al menú (`menu`) y lo cierra al elegir una", async () => {
    const onLogout = vi.fn();
    const { user } = renderKapi(
      <KapiAccountButton user={USER} menu={{ onLogout, hideBuiltins: ["notifications"] }} />
    );
    await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
    expect(screen.queryByRole("menuitem", { name: /Notificaciones/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }));
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("controlado: open + onOpenChange", async () => {
    const onOpenChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiAccountButton user={USER} open={false} onOpenChange={onOpenChange} />
    );
    await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    rerender(<KapiAccountButton user={USER} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("un onClick del consumidor que frena el evento no abre el menú", async () => {
    const { user } = renderKapi(<KapiAccountButton user={USER} onClick={(e) => e.preventDefault()} />);
    await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("con imagen usa la foto del avatar", () => {
    renderKapi(<KapiAccountButton user={USER} avatarSrc="/ana.png" />);
    const img = screen.getByRole("button").querySelector("img");
    expect(img).toHaveAttribute("src", "/ana.png");
  });

  it("compact: auto por defecto; true y false lo fuerzan", () => {
    const { rerender } = renderKapi(<KapiAccountButton user={USER} />);
    const btn = () => screen.getByRole("button");
    expect(btn()).toHaveAttribute("data-compact", "auto");
    rerender(<KapiAccountButton user={USER} compact />);
    expect(btn()).toHaveAttribute("data-compact", "always");
    // Compacto el nombre accesible no cambia: el nombre sigue en el árbol, sólo deja de verse.
    expect(btn()).toHaveAccessibleName("Cuenta de Ana Pérez");
  });

  it("el nombre accesible sale del contenido, así contiene el texto visible (WCAG 2.5.3)", () => {
    renderKapi(<KapiAccountButton user={USER} />);
    const btn = screen.getByRole("button");
    // Con un aria-label fijo, axe (label-content-name-mismatch) marca el botón: el texto visible
    // no forma parte del nombre. El prefijo va oculto para la vista y el nombre visible queda adentro.
    expect(btn).not.toHaveAttribute("aria-label");
    expect(btn).toHaveAccessibleName("Cuenta de Ana Pérez");
  });

  it("un aria-label del consumidor sigue ganando", () => {
    renderKapi(<KapiAccountButton user={USER} aria-label="Perfil" />);
    expect(screen.getByRole("button", { name: "Perfil" })).toBeInTheDocument();
  });

  it("textos por locale y por prop", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider labels={{ accountButton: { trigger: "Account of {name}" } }}>
        <KapiAccountButton user={USER} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Account of Ana Pérez" })).toBeInTheDocument();
    rerender(<KapiAccountButton user={USER} labels={{ trigger: "Mi cuenta ({name})" }} />);
    expect(screen.getByRole("button", { name: "Mi cuenta (Ana Pérez)" })).toBeInTheDocument();
  });

  it("passthrough: className, id, aria-label propio y ref al botón", () => {
    const ref = createRef<HTMLButtonElement>();
    renderKapi(
      <KapiAccountButton
        ref={ref}
        user={USER}
        id="cuenta"
        className="mia"
        aria-label="Perfil"
        classNames={{ name: "nombre-mio" }}
      />
    );
    const btn = screen.getByRole("button", { name: "Perfil" });
    expect(ref.current).toBe(btn);
    expect(btn).toHaveAttribute("id", "cuenta");
    expect(btn).toHaveClass("kapi-acctbtn", "mia");
    expect(btn.querySelector(".kapi-acctbtn__name")).toHaveClass("nombre-mio");
  });

  it("sin violaciones de axe, cerrado y abierto", async () => {
    const { user, container } = renderKapi(<KapiAccountButton user={USER} />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button"));
    expect(await axe(container)).toHaveNoViolations();
  });
});
