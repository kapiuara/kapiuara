import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiIconButton } from "./KapiIconButton";

describe("KapiIconButton (DOM)", () => {
  it("es un botón con nombre accesible y el glifo por defecto", async () => {
    const { container } = renderKapi(<KapiIconButton aria-label="Acciones" />);
    const b = screen.getByRole("button", { name: "Acciones" });
    expect(b).toHaveClass("kapi-btn", "kapi-btn--icon");
    expect(b).toHaveAttribute("type", "button");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiIconButton: render (composición por slot)", () => {
  it("dibuja el elemento que le pasás, con el aspecto del botón", () => {
    renderKapi(<KapiIconButton render={<a href="/x" />} aria-label="Acciones" />);
    const link = screen.getByRole("link", { name: "Acciones" });
    expect(link).toHaveClass("kapi-btn", "kapi-btn--icon");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("corren los dos handlers, primero el tuyo", async () => {
    const orden: string[] = [];
    const { user } = renderKapi(
      <KapiIconButton
        render={<a href="#x" onClick={() => orden.push("mio")} />}
        onClick={() => orden.push("del boton")}
        aria-label="Acciones"
      />
    );
    await user.click(screen.getByRole("link", { name: "Acciones" }));
    expect(orden).toEqual(["mio", "del boton"]);
  });

  it("apagado va por ARIA y frena el click, porque `disabled` no vale en un `<a>`", async () => {
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiIconButton render={<a href="#x" />} disabled onClick={alClick} aria-label="Acciones" />
    );
    const link = screen.getByRole("link", { name: "Acciones" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("disabled");
    await user.click(link);
    expect(alClick).not.toHaveBeenCalled();
  });

  it("la forma de función tampoco pierde el handler", async () => {
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiIconButton
        render={(props) => <a {...props} href="#x" />}
        onClick={alClick}
        aria-label="Acciones"
      />
    );
    await user.click(screen.getByRole("link", { name: "Acciones" }));
    expect(alClick).toHaveBeenCalledTimes(1);
  });

  it("un `render` que no es un elemento cae al botón, con clases y handler", async () => {
    // Mismo hueco que tuvo KapiButton: mirar sólo la clase no alcanza, porque la clase viaja
    // igual con un spread crudo. El handler es lo que distingue.
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiIconButton render={"no soy un elemento" as never} onClick={alClick} aria-label="Acciones" />
    );
    const b = screen.getByRole("button", { name: "Acciones" });
    expect(b).toHaveClass("kapi-btn", "kapi-btn--icon");
    await user.click(b);
    expect(alClick).toHaveBeenCalledTimes(1);
  });

  it("el fallback apagado no ejecuta el handler del consumidor", async () => {
    // El `onClick` que frena el click viaja en las props FIJAS, que pisan las propias, así que el
    // handler del consumidor se descarta entero. El test de arriba prueba el fallback encendido;
    // apagado es la otra mitad, y es la que importa: si las fijas no pisaran, el click pasaría.
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiIconButton render={"no soy un elemento" as never} disabled onClick={alClick} aria-label="Más" />
    );
    const b = screen.getByRole("button", { name: "Más" });
    expect(b).toHaveAttribute("aria-disabled", "true");
    await user.click(b);
    expect(alClick).not.toHaveBeenCalled();
  });

  it("sin `render` sigue siendo el `<button>` de siempre", () => {
    renderKapi(<KapiIconButton disabled aria-label="Acciones" />);
    const b = screen.getByRole("button", { name: "Acciones" });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute("type", "button");
  });
});

describe("KapiIconButton: variant y tone (como KapiButton iconOnly)", () => {
  it('`variant="ghost"` lo dibuja sin fondo, con las clases de KapiButton iconOnly', () => {
    renderKapi(<KapiIconButton aria-label="Tema" variant="ghost" />);
    const b = screen.getByRole("button", { name: "Tema" });
    expect(b).toHaveClass("kapi-btn", "kapi-btn--ghost", "kapi-btn--iconbtn");
    expect(b).not.toHaveClass("kapi-btn--icon");
  });

  it("`tone` pinta el botón con el color pedido", () => {
    renderKapi(<KapiIconButton aria-label="Borrar" tone="danger" variant="tonal" />);
    expect(screen.getByRole("button", { name: "Borrar" })).toHaveClass(
      "kapi-btn--tonal-danger",
      "kapi-btn--iconbtn"
    );
  });

  it("sin `variant` ni `tone` el aspecto es el de siempre (`.kapi-btn--icon`)", () => {
    renderKapi(<KapiIconButton aria-label="Acciones" className="mia" />);
    const b = screen.getByRole("button", { name: "Acciones" });
    expect(b.className).toBe("kapi-btn kapi-btn--icon mia");
  });

  it("con `variant` y `render` sigue dibujando el elemento del consumidor", () => {
    renderKapi(<KapiIconButton render={<a href="/x" />} aria-label="Ir" variant="ghost" />);
    expect(screen.getByRole("link", { name: "Ir" })).toHaveClass("kapi-btn--ghost", "kapi-btn--iconbtn");
  });
});
