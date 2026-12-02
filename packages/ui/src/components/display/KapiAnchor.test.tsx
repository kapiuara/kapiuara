import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale";
import { KapiAnchor } from "./KapiAnchor";

describe("KapiAnchor (DOM)", () => {
  it("dibuja un <a> con la primitiva .kapi-link y hereda el tamaño si no se pide uno", () => {
    renderKapi(<KapiAnchor href="/x">Ir</KapiAnchor>);
    const a = screen.getByRole("link", { name: "Ir" });
    expect(a).toHaveAttribute("href", "/x");
    expect(a).toHaveClass("kapi-link", "kapi-anchor");
  });

  it("size, weight y underline cambian las clases", () => {
    renderKapi(
      <KapiAnchor href="/x" size="lg" weight="medium" underline="always">
        Ir
      </KapiAnchor>
    );
    expect(screen.getByRole("link")).toHaveClass(
      "kapi-text--lg",
      "kapi-text--w-medium",
      "kapi-anchor--underline-always"
    );
  });

  it.each(["hover", "always", "never"] as const)(
    "underline=%s escribe su propia clase (también el default), así cada valor tiene su regla",
    (underline) => {
      renderKapi(
        <KapiAnchor href="/x" underline={underline}>
          Ir
        </KapiAnchor>
      );
      expect(screen.getByRole("link")).toHaveClass(`kapi-anchor--underline-${underline}`);
    }
  );

  it("sin underline, el default es hover y lleva la clase de hover", () => {
    renderKapi(<KapiAnchor href="/x">Ir</KapiAnchor>);
    expect(screen.getByRole("link")).toHaveClass("kapi-anchor--underline-hover");
  });

  it("newTab abre en otra pestaña con rel seguro y avisa a lectores de pantalla", () => {
    renderKapi(
      <KapiAnchor href="https://x.test" newTab>
        Afuera
      </KapiAnchor>
    );
    const a = screen.getByRole("link");
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAttribute("rel", "noopener noreferrer");
    expect(a).toHaveAccessibleName("Afuera (se abre en una pestaña nueva)");
  });

  it("el aviso de newTab sale de la clave compartida `link` del locale", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ link: { newTab: "(opens in a new tab)" } }}>
        <KapiAnchor href="https://x.test" newTab>
          Out
        </KapiAnchor>
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("Out (opens in a new tab)");
  });

  it("la prop `labels` pisa al locale", () => {
    renderKapi(
      <KapiAnchor href="https://x.test" newTab labels={{ newTab: "(nueva)" }}>
        Out
      </KapiAnchor>
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("Out (nueva)");
  });

  it("un target=_blank escrito a mano también recibe rel seguro", () => {
    renderKapi(
      <KapiAnchor href="https://x.test" target="_blank">
        Afuera
      </KapiAnchor>
    );
    expect(screen.getByRole("link")).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("render entrega clases y handlers al <Link> del router (el handler distingue el bug)", async () => {
    const delConsumidor = vi.fn();
    const interno = vi.fn();
    const Link = ({ to, ...props }: { to: string } & Record<string, unknown>) => <a href={to} {...props} />;
    const { user } = renderKapi(
      <KapiAnchor size="sm" onClick={interno} render={<Link to="#altas" onClick={delConsumidor} />}>
        Altas
      </KapiAnchor>
    );
    const a = screen.getByRole("link", { name: "Altas" });
    expect(a).toHaveAttribute("href", "#altas");
    expect(a).toHaveClass("kapi-link", "kapi-anchor", "kapi-text--sm");
    await user.click(a);
    expect(delConsumidor).toHaveBeenCalledTimes(1);
    expect(interno).toHaveBeenCalledTimes(1);
  });

  it("render con newTab también lleva el aviso y el target", () => {
    renderKapi(
      <KapiAnchor newTab render={<a href="/x" />}>
        Doc
      </KapiAnchor>
    );
    const a = screen.getByRole("link");
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAccessibleName("Doc (se abre en una pestaña nueva)");
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiAnchor href="https://x.test" newTab>
        Afuera
      </KapiAnchor>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
