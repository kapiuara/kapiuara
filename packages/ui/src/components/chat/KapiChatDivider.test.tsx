import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiChatDivider, type KapiChatDividerTone } from "./KapiChatDivider";

const divider = () => screen.getByTestId("d");

describe("KapiChatDivider (DOM)", () => {
  it("por defecto es de día y dibuja el texto en su cápsula", () => {
    renderKapi(<KapiChatDivider data-testid="d">Hoy</KapiChatDivider>);
    expect(divider()).toHaveClass("kapi-chatdiv");
    expect(divider()).toHaveAttribute("data-tone", "day");
    expect(screen.getByText("Hoy")).toHaveClass("kapi-chatdiv__label");
  });

  it.each<KapiChatDividerTone>(["day", "unread"])("tone %s", (tone) => {
    renderKapi(
      <KapiChatDivider data-testid="d" tone={tone}>
        x
      </KapiChatDivider>
    );
    expect(divider()).toHaveAttribute("data-tone", tone);
  });

  it("passthrough: className, style, ref y atributos; el tone propio no se pisa", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiChatDivider
        ref={ref}
        data-testid="d"
        className="extra"
        id="d1"
        style={{ marginTop: 3 }}
        data-tone="unread"
      >
        x
      </KapiChatDivider>
    );
    expect(ref.current).toBe(divider());
    expect(divider()).toHaveClass("kapi-chatdiv", "extra");
    expect(divider()).toHaveAttribute("id", "d1");
    expect(divider()).toHaveStyle({ marginTop: "3px" });
    expect(divider()).toHaveAttribute("data-tone", "day");
  });

  it("axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiChatDivider>Ayer</KapiChatDivider>
        <KapiChatDivider tone="unread">3 mensajes sin leer</KapiChatDivider>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
