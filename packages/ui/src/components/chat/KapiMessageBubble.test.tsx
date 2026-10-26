import { screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import type { KapiChatGrouping, KapiChatStatus } from "./chatLogic";
import { DEFAULT_MESSAGE_BUBBLE_LABELS, KapiMessageBubble } from "./KapiMessageBubble";

const bubble = () => screen.getByTestId("b");

describe("KapiMessageBubble (DOM)", () => {
  it("entrante por defecto: sin estado, con autor y hora", () => {
    renderKapi(
      <KapiMessageBubble data-testid="b" author="Ana" time="10:42" status="read">
        Hola
      </KapiMessageBubble>
    );
    expect(bubble()).toHaveClass("kapi-bubble");
    expect(bubble()).toHaveAttribute("data-direction", "in");
    expect(bubble()).toHaveAttribute("data-grouping", "single");
    expect(screen.getByText("Ana")).toHaveClass("kapi-bubble__author");
    expect(screen.getByText("10:42")).toHaveClass("kapi-bubble__time");
    expect(screen.getByText("Hola")).toHaveClass("kapi-bubble__text");
    expect(bubble().querySelector(".kapi-bubble__status")).toBeNull();
    expect(screen.queryByText(DEFAULT_MESSAGE_BUBBLE_LABELS.read)).toBeNull();
  });

  it("saliente: sin autor y con el estado", () => {
    renderKapi(
      <KapiMessageBubble data-testid="b" outgoing author="Yo" status="sent">
        Listo
      </KapiMessageBubble>
    );
    expect(bubble()).toHaveAttribute("data-direction", "out");
    expect(screen.queryByText("Yo")).toBeNull();
    expect(screen.getByText("Enviado")).toHaveClass("kapi-sr-only");
  });

  it.each<KapiChatGrouping>(["single", "first", "middle", "last"])("grouping %s", (grouping) => {
    renderKapi(
      <KapiMessageBubble data-testid="b" grouping={grouping}>
        x
      </KapiMessageBubble>
    );
    expect(bubble()).toHaveAttribute("data-grouping", grouping);
  });

  it.each<[KapiChatStatus, string]>([
    ["sending", "Enviando"],
    ["sent", "Enviado"],
    ["delivered", "Entregado"],
    ["read", "Leído"],
    ["failed", "No se pudo enviar"]
  ])("el estado %s expone su texto accesible y oculta el ícono", (status, text) => {
    renderKapi(
      <KapiMessageBubble data-testid="b" outgoing status={status}>
        x
      </KapiMessageBubble>
    );
    const el = bubble().querySelector(".kapi-bubble__status")!;
    expect(el).toHaveAttribute("data-status", status);
    expect(within(el as HTMLElement).getByText(text)).toBeInTheDocument();
    expect(el.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("labels por prop y por provider", () => {
    renderKapi(
      <KapiLocaleProvider locale="en" labels={{ messageBubble: { read: "Seen" } }}>
        <KapiMessageBubble outgoing status="read" labels={{ sent: "Sent" }}>
          x
        </KapiMessageBubble>
        <KapiMessageBubble outgoing status="sent" labels={{ sent: "Sent" }}>
          y
        </KapiMessageBubble>
      </KapiLocaleProvider>
    );
    expect(screen.getByText("Seen")).toBeInTheDocument();
    expect(screen.getByText("Sent")).toBeInTheDocument();
  });

  it("reply arriba del texto y media debajo", () => {
    renderKapi(
      <KapiMessageBubble data-testid="b" reply={<span>Cita</span>} media={<span>Adjunto</span>}>
        Texto
      </KapiMessageBubble>
    );
    expect(screen.getByText("Cita").closest(".kapi-bubble__reply")).not.toBeNull();
    expect(screen.getByText("Adjunto").closest(".kapi-bubble__media")).not.toBeNull();
    const kids = Array.from(bubble().children).map((c) => c.className);
    expect(kids.indexOf("kapi-bubble__reply")).toBeLessThan(kids.indexOf("kapi-bubble__text"));
    expect(kids.indexOf("kapi-bubble__text")).toBeLessThan(kids.indexOf("kapi-bubble__media"));
  });

  it("passthrough: className, style, ref y atributos antes de las propias", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiMessageBubble
        ref={ref}
        data-testid="b"
        className="extra"
        id="m1"
        style={{ marginTop: 3 }}
        data-grouping="middle"
      >
        x
      </KapiMessageBubble>
    );
    expect(ref.current).toBe(bubble());
    expect(bubble()).toHaveClass("kapi-bubble", "extra");
    expect(bubble()).toHaveAttribute("id", "m1");
    expect(bubble()).toHaveStyle({ marginTop: "3px" });
    expect(bubble()).toHaveAttribute("data-grouping", "single");
  });

  it("axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiMessageBubble author="Ana" time="10:42" reply="Cita" media="Adjunto" grouping="first">
          Hola
        </KapiMessageBubble>
        <KapiMessageBubble outgoing status="failed" time="10:43" grouping="last">
          Chau
        </KapiMessageBubble>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
