import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiButton } from "./KapiButton";

describe("KapiButton (DOM)", () => {
  it("es type=button por defecto (no envía formularios sin querer)", () => {
    renderKapi(<KapiButton>Guardar</KapiButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "button");
  });

  it("deshabilitado no dispara onClick ni recibe foco por teclado", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton disabled onClick={onClick}>
        Guardar
      </KapiButton>
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toBeDisabled();
    await user.click(button);
    await user.tab();
    expect(onClick).not.toHaveBeenCalled();
    expect(button).not.toHaveFocus();
  });

  it("Enter y Espacio lo activan", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<KapiButton onClick={onClick}>Guardar</KapiButton>);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("loading marca aria-busy, conserva su nombre accesible y pasa axe", async () => {
    const { container } = renderKapi(<KapiButton loading>Guardando…</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardando…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveClass("is-loading");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("loading no dispara onClick", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton loading onClick={onClick}>
        Guardar
      </KapiButton>
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("loading conserva el foco: el botón que se tocó sigue enfocado mientras carga", async () => {
    const { user, rerender } = renderKapi(<KapiButton>Guardar</KapiButton>);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    rerender(<KapiButton loading>Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).not.toBeDisabled();
    expect(button).toHaveFocus();
  });

  it("loading no dispara onClick con Enter ni con Espacio", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton loading onClick={onClick}>
        Guardar
      </KapiButton>
    );
    screen.getByRole("button", { name: "Guardar" }).focus();
    await user.keyboard("{Enter} ");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("un type=submit con loading no envía el formulario al hacer click", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onSubmit}>
        <KapiButton type="submit" loading>
          Enviar
        </KapiButton>
      </form>
    );
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("el spinner es aria-hidden y sigue siendo .kapi-spinner (gate de movimiento)", () => {
    renderKapi(<KapiButton loading>Guardar</KapiButton>);
    const spinner = screen.getByRole("button", { name: "Guardar" }).querySelector(".kapi-spinner");
    expect(spinner).toHaveAttribute("aria-hidden", "true");
  });

  it("sin loading no hay spinner ni aria-busy, y un aria-busy del consumidor se respeta", () => {
    renderKapi(<KapiButton aria-busy="true">Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button.querySelector(".kapi-spinner")).toBeNull();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("loading y disabled juntos: queda deshabilitado, y sacar loading respeta disabled", () => {
    const { rerender } = renderKapi(
      <KapiButton loading disabled>
        Guardar
      </KapiButton>
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toBeDisabled();
    rerender(<KapiButton disabled>Guardar</KapiButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("un type=submit con loading no envía el formulario con Enter", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onSubmit}>
        <input aria-label="Nombre" />
        <KapiButton type="submit" loading>
          Enviar
        </KapiButton>
      </form>
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("el mismo formulario sin loading sí envía con Enter (control del test anterior)", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onSubmit}>
        <input aria-label="Nombre" />
        <KapiButton type="submit">Enviar</KapiButton>
      </form>
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("sólo ícono con aria-label no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiButton variant="primary">Guardar</KapiButton>
        <KapiButton iconOnly aria-label="Cerrar" icon={<svg aria-hidden="true" />} />
      </>
    );
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiButton: render (composición por slot)", () => {
  it("dibuja el elemento que le pasás, con el aspecto del botón", () => {
    renderKapi(
      <KapiButton render={<a href="/altas" />} tone="primary">
        Nueva persona
      </KapiButton>
    );
    const link = screen.getByRole("link", { name: "Nueva persona" });
    expect(link).toHaveAttribute("href", "/altas");
    expect(link).toHaveClass("kapi-btn kapi-btn--md");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("une las clases y funde los estilos, sin perder las propias", () => {
    renderKapi(
      <KapiButton render={<a href="/x" className="mia" style={{ color: "rgb(0, 0, 255)" }} />}>Ir</KapiButton>
    );
    const link = screen.getByRole("link", { name: "Ir" });
    expect(link).toHaveClass("kapi-btn kapi-btn--md", "mia");
    expect(link).toHaveStyle({ color: "rgb(0, 0, 255)" });
  });

  it("corren los dos handlers, primero el tuyo", async () => {
    const orden: string[] = [];
    const { user } = renderKapi(
      <KapiButton
        render={<a href="#x" onClick={() => orden.push("mio")} />}
        onClick={() => orden.push("del boton")}
      >
        Ir
      </KapiButton>
    );
    await user.click(screen.getByRole("link", { name: "Ir" }));
    expect(orden).toEqual(["mio", "del boton"]);
  });

  it("apagado viaja por ARIA, no por `disabled`, y frena el click", async () => {
    // `disabled` no es válido en un `<a>`: ponerlo ahí no haría nada y el link seguiría navegando.
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton render={<a href="#x" />} disabled onClick={alClick}>
        Ir
      </KapiButton>
    );
    const link = screen.getByRole("link", { name: "Ir" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("disabled");
    await user.click(link);
    expect(alClick).not.toHaveBeenCalled();
  });

  it("`type` no viaja: sólo tiene sentido en un `<button>` de verdad", () => {
    renderKapi(
      <KapiButton render={<a href="#x" />} type="submit">
        Ir
      </KapiButton>
    );
    expect(screen.getByRole("link", { name: "Ir" })).not.toHaveAttribute("type");
  });

  it("acepta una función que recibe las props calculadas", () => {
    renderKapi(<KapiButton render={(props) => <a {...props} href="/f" data-propio="si" />}>Ir</KapiButton>);
    const link = screen.getByRole("link", { name: "Ir" });
    expect(link).toHaveClass("kapi-btn kapi-btn--md");
    expect(link).toHaveAttribute("data-propio", "si");
  });

  it("la forma de función tampoco pierde el handler", async () => {
    // El bug del `undefined` se había arreglado SÓLO en `mergeSlotProps`; la rama de función
    // seguía armando las props con un spread crudo, así que `onClick: undefined` (botón no
    // apagado) borraba el handler y el click no llegaba a ningún lado. El test de arriba no lo
    // cazaba porque no pasaba ninguno.
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton render={(props) => <a {...props} href="#x" />} onClick={alClick}>
        Ir
      </KapiButton>
    );
    await user.click(screen.getByRole("link", { name: "Ir" }));
    expect(alClick).toHaveBeenCalledTimes(1);
  });

  it("la forma de función respeta el estado apagado", async () => {
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton render={(props) => <a {...props} href="#x" />} disabled onClick={alClick}>
        Ir
      </KapiButton>
    );
    const link = screen.getByRole("link", { name: "Ir" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    await user.click(link);
    expect(alClick).not.toHaveBeenCalled();
  });

  it("un `render` que no es un elemento cae al botón, con clases y handler", async () => {
    // Antes el fallback descartaba las props y salía un `<button>` pelado. Y mirar sólo la clase
    // no alcanza: la clase viaja igual con un spread crudo. El handler es lo que distingue, porque
    // es lo que un `onClick: undefined` en las fijas borraría.
    const alClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton render={"no soy un elemento" as never} tone="primary" onClick={alClick}>
        Guardar
      </KapiButton>
    );
    const b = screen.getByRole("button", { name: "Guardar" });
    expect(b).toHaveClass("kapi-btn kapi-btn--md");
    await user.click(b);
    expect(alClick).toHaveBeenCalledTimes(1);
  });

  it("sin `render` sigue siendo el `<button>` de siempre", () => {
    renderKapi(<KapiButton disabled>Guardar</KapiButton>);
    const b = screen.getByRole("button", { name: "Guardar" });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute("type", "button");
  });
});

describe("KapiButton: endIcon (ícono a la derecha)", () => {
  it("dibuja el ícono DESPUÉS del contenido, e `icon` antes", () => {
    renderKapi(
      <KapiButton icon={<span data-testid="antes" />} endIcon={<span data-testid="despues" />}>
        Ingresar
      </KapiButton>
    );
    const boton = screen.getByRole("button", { name: "Ingresar" });
    const marcas = [...boton.querySelectorAll("[data-testid]")].map((n) => n.getAttribute("data-testid"));
    expect(marcas).toEqual(["antes", "despues"]);
  });

  it("cargando conserva los dos íconos dentro del contenido que guarda el ancho", () => {
    renderKapi(
      <KapiButton loading icon={<span data-testid="antes" />} endIcon={<span data-testid="despues" />}>
        Ingresar
      </KapiButton>
    );
    const contenido = screen.getByRole("button").querySelector(".kapi-btn__content");
    expect(contenido?.querySelector('[data-testid="antes"]')).toBeTruthy();
    expect(contenido?.querySelector('[data-testid="despues"]')).toBeTruthy();
  });
});

describe("KapiButton justify", () => {
  it("center por defecto no suma clase; start y between suman su modificador", () => {
    const { rerender } = renderKapi(<KapiButton fullWidth>Altas</KapiButton>);
    const boton = () => screen.getByRole("button", { name: "Altas" });
    expect(boton().className).not.toMatch(/kapi-btn--justify/);
    rerender(
      <KapiButton fullWidth justify="start">
        Altas
      </KapiButton>
    );
    expect(boton()).toHaveClass("kapi-btn--full", "kapi-btn--justify-start");
    rerender(
      <KapiButton fullWidth justify="between">
        Altas
      </KapiButton>
    );
    expect(boton()).toHaveClass("kapi-btn--justify-between");
    expect(boton()).not.toHaveClass("kapi-btn--justify-start");
  });

  it("el CSS alinea con la especificidad de fullWidth (sin depender del orden de las hojas)", async () => {
    const { readFileSync } = await import("node:fs");
    const { dirname, join } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiButton.css"), "utf8");
    expect(css).toMatch(/\.kapi \.kapi-btn\.kapi-btn--justify-start\s*\{[^}]*justify-content:\s*flex-start/);
    expect(css).toMatch(
      /\.kapi \.kapi-btn\.kapi-btn--justify-between\s*\{[^}]*justify-content:\s*space-between/
    );
  });
});
