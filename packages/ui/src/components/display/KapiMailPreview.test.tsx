import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiMailPreview } from "./KapiMailPreview";

const HTML = '<p>Tu pedido está listo</p><img src="https://a.example/logo.png">';
const frame = () => document.querySelector("iframe");
const choose = (name: string) => screen.getByRole("radio", { name });

describe("KapiMailPreview · isolation", () => {
  it("draws the mail in an iframe with an empty sandbox and its own policy", () => {
    renderKapi(<KapiMailPreview html={HTML} subject="Pedido listo" />);
    expect(frame()).toHaveAttribute("sandbox", "");
    expect(frame()).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(frame()).not.toHaveAttribute("src");
    expect(frame()!.getAttribute("srcdoc")).toContain("Content-Security-Policy");
    expect(frame()).toHaveAttribute("title", "Contenido del correo: Pedido listo");
    expect(document.querySelector(".kapi p, .kapi img")).toBeNull();
  });

  it("changes the content with a new iframe, so the browser history does not grow", () => {
    const { rerender } = renderKapi(<KapiMailPreview html="<p>a</p>" />);
    const first = frame();
    rerender(<KapiMailPreview html="<p>b</p>" />);
    expect(frame()).not.toBe(first);
    expect(frame()!.getAttribute("srcdoc")).toContain("<p>b</p>");
  });

  it("keeps the focus that was inside the mail when the content changes", () => {
    const { rerender } = renderKapi(<KapiMailPreview html="<p>a</p>" />);
    frame()!.focus();
    expect(frame()).toHaveFocus();
    rerender(<KapiMailPreview html="<p>b</p>" />);
    expect(frame()).toHaveFocus();
  });
});

describe("KapiMailPreview · header and views", () => {
  it("shows subject and sender, and says when there is no subject", () => {
    const { rerender } = renderKapi(
      <KapiMailPreview html={HTML} subject="Pedido listo" sender="Tienda <avisos@tienda.example>" />
    );
    expect(screen.getByText("Pedido listo")).toBeInTheDocument();
    expect(screen.getByText("Tienda <avisos@tienda.example>")).toBeInTheDocument();
    rerender(<KapiMailPreview html={HTML} subject="" />);
    expect(screen.getByText("(Sin asunto)")).toBeInTheDocument();
  });

  it("changes the width between desktop and phone", async () => {
    const onDeviceChange = vi.fn();
    const { user } = renderKapi(<KapiMailPreview html={HTML} onDeviceChange={onDeviceChange} />);
    expect(choose("Escritorio")).toBeChecked();
    expect(frame()).toHaveClass("kapi-mailpreview__frame--desktop");
    await user.click(choose("Celular"));
    expect(frame()).toHaveClass("kapi-mailpreview__frame--phone");
    expect(onDeviceChange).toHaveBeenCalledExactlyOnceWith("phone");
  });

  it("dark mode is simulated, says so, and is not simulated for a mail with its own", async () => {
    const { user, rerender } = renderKapi(<KapiMailPreview html={HTML} />);
    await user.click(choose("Oscuro"));
    expect(frame()).toHaveClass("kapi-mailpreview__frame--inverted");
    expect(screen.getByText(/^Modo oscuro simulado/)).toBeInTheDocument();
    rerender(
      <KapiMailPreview html="<style>@media (prefers-color-scheme: dark){p{color:red}}</style><p>x</p>" />
    );
    expect(frame()).not.toHaveClass("kapi-mailpreview__frame--inverted");
    expect(screen.getByText(/^Modo oscuro del propio correo/)).toBeInTheDocument();
  });

  it("obeys the app when controlled", async () => {
    const onSchemeChange = vi.fn();
    const { user } = renderKapi(
      <KapiMailPreview html={HTML} device="phone" scheme="light" onSchemeChange={onSchemeChange} />
    );
    expect(choose("Celular")).toBeChecked();
    await user.click(choose("Oscuro"));
    expect(onSchemeChange).toHaveBeenCalledWith("dark");
    expect(choose("Claro")).toBeChecked();
  });

  it("offers the plain text only when there is one, as text", async () => {
    const { user, rerender } = renderKapi(<KapiMailPreview html={HTML} />);
    expect(screen.queryByRole("radio", { name: "Texto" })).toBeNull();
    rerender(<KapiMailPreview html={HTML} text={"Hola\n<b>listo</b>"} />);
    await user.click(choose("Texto"));
    expect(frame()).toBeNull();
    expect(document.querySelector("[data-slot='mailPreview-text']")!.textContent).toBe("Hola\n<b>listo</b>");
    expect(choose("Celular")).toBeDisabled();
    rerender(<KapiMailPreview text="Sólo texto" />);
    expect(screen.getByText("Sólo texto")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("KapiMailPreview · remote images", () => {
  it("are not loaded until asked for, and the switch stays where it was", async () => {
    const onRemoteImagesChange = vi.fn();
    const { user } = renderKapi(<KapiMailPreview html={HTML} onRemoteImagesChange={onRemoteImagesChange} />);
    expect(frame()!.getAttribute("srcdoc")).toContain("img-src data:;");
    const images = screen.getByRole("switch", { name: "Cargar imágenes remotas" });
    expect(images).toHaveAccessibleDescription(/^Al cargarlas/);
    await user.click(images);
    expect(frame()!.getAttribute("srcdoc")).toContain("img-src data: https: http:;");
    expect(onRemoteImagesChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(images).toBeChecked();
    expect(images).toHaveFocus();
  });

  it("the switch keeps the real value when the app rejects the change", async () => {
    const { user } = renderKapi(<KapiMailPreview html={HTML} remoteImages={false} />);
    await user.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(frame()!.getAttribute("srcdoc")).toContain("img-src data:;");
  });

  it("is not offered to a mail without them, and its focus goes to the preview when it leaves", async () => {
    const { user, rerender } = renderKapi(<KapiMailPreview html={HTML} data-testid="preview" />);
    await user.click(screen.getByRole("switch"));
    rerender(<KapiMailPreview html="<p>x</p>" data-testid="preview" />);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByTestId("preview")).toHaveFocus();
  });
});

describe("KapiMailPreview · states", () => {
  it("loading keeps the header and the controls, without the mail", () => {
    renderKapi(<KapiMailPreview html={HTML} subject="Pedido listo" loading />);
    expect(frame()).toBeNull();
    expect(screen.getByText("Cargando el correo…")).toBeInTheDocument();
    expect(screen.getByText("Pedido listo")).toBeInTheDocument();
    expect(choose("Escritorio")).toBeInTheDocument();
  });

  it("empty: without content or with only spaces", () => {
    const { rerender } = renderKapi(<KapiMailPreview />);
    expect(screen.getByText("El correo no tiene contenido")).toBeInTheDocument();
    rerender(<KapiMailPreview html="  " text="" emptyMessage="Elige una plantilla" />);
    expect(screen.getByText("Elige una plantilla")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("takes its texts from the provider and from `labels`, and has no axe violations", async () => {
    renderKapi(
      <KapiLocaleProvider labels={{ mailPreview: { desktop: "Desktop", phone: "Phone" } }}>
        <KapiMailPreview html={HTML} subject="A" sender="B" text="C" labels={{ phone: "Mobile" }} />
      </KapiLocaleProvider>
    );
    expect(choose("Desktop")).toBeInTheDocument();
    expect(choose("Mobile")).toBeInTheDocument();
    await waitFor(() => expect(frame()).not.toBeNull());
    expect(await axe(document.body, { iframes: false })).toHaveNoViolations();
  });
});
