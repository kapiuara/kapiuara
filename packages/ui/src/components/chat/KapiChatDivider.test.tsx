import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiChatDivider, type KapiChatDividerVariant } from "./KapiChatDivider";

const divider = () => screen.getByTestId("d");

describe("KapiChatDivider (DOM)", () => {
  it("por defecto es de día y dibuja el texto en su cápsula", () => {
    renderKapi(<KapiChatDivider data-testid="d">Hoy</KapiChatDivider>);
    expect(divider()).toHaveClass("kapi-chatdiv");
    expect(divider()).toHaveAttribute("data-variant", "day");
    expect(screen.getByText("Hoy")).toHaveClass("kapi-chatdiv__label");
  });

  it.each<KapiChatDividerVariant>(["day", "unread"])("variant %s", (variant) => {
    renderKapi(
      <KapiChatDivider data-testid="d" variant={variant}>
        x
      </KapiChatDivider>
    );
    expect(divider()).toHaveAttribute("data-variant", variant);
  });

  // `tone` se renombró a `variant` porque lo que separa no es un color. El alias sigue andando
  // hasta 1.0 (la política: un renombre nunca rompe), y la canónica gana si vienen las dos.
  it("el alias deprecado `tone` sigue funcionando, y `variant` le gana", () => {
    renderKapi(
      <>
        <KapiChatDivider data-testid="d" tone="unread">
          x
        </KapiChatDivider>
      </>
    );
    expect(divider()).toHaveAttribute("data-variant", "unread");

    renderKapi(
      <KapiChatDivider data-testid="e" variant="day" tone="unread">
        x
      </KapiChatDivider>
    );
    expect(screen.getByTestId("e")).toHaveAttribute("data-variant", "day");
  });

  it("passthrough: className, style, ref y atributos; el variant propio no se pisa", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiChatDivider
        ref={ref}
        data-testid="d"
        className="extra"
        id="d1"
        style={{ marginTop: 3 }}
        data-variant="unread"
      >
        x
      </KapiChatDivider>
    );
    expect(ref.current).toBe(divider());
    expect(divider()).toHaveClass("kapi-chatdiv", "extra");
    expect(divider()).toHaveAttribute("id", "d1");
    expect(divider()).toHaveStyle({ marginTop: "3px" });
    expect(divider()).toHaveAttribute("data-variant", "day");
  });

  it("axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiChatDivider>Ayer</KapiChatDivider>
        <KapiChatDivider variant="unread">3 mensajes sin leer</KapiChatDivider>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
