import { screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyLocaleProvider } from "../locale/CapyLocaleProvider";
import { CapyComment } from "./CapyComment";

const NOW = new Date("2026-10-21T12:00:00Z");

describe("CapyComment (DOM)", () => {
  it("autor, avatar, fecha relativa con <time dateTime>, cuerpo, meta y acciones", async () => {
    const { container } = renderSuave(
      <CapyComment
        author="Ana Pérez"
        date="2026-10-21T11:55:00Z"
        now={NOW}
        body="Falta la firma del director."
        meta="editado"
        actions={<button type="button">Responder</button>}
      />
    );
    const article = screen.getByRole("article");
    expect(article).toHaveClass("capy-comment");
    expect(within(article).getByRole("img", { name: "Ana Pérez" })).toHaveClass("capy-avatar");
    expect(within(article).getByText("Ana Pérez", { selector: ".capy-comment__author" })).toBeInTheDocument();
    const time = article.querySelector("time")!;
    expect(time).toHaveTextContent("hace 5 minutos");
    expect(time).toHaveAttribute("datetime", "2026-10-21T11:55:00Z");
    expect(time).toHaveAttribute("title");
    expect(screen.getByText("Falta la firma del director.")).toHaveClass("capy-comment__body");
    expect(screen.getByText("editado")).toHaveClass("capy-comment__meta");
    expect(
      screen.getByRole("button", { name: "Responder" }).closest(".capy-comment__actions")
    ).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("respuestas anidadas en `children`, dentro de su contenedor", () => {
    renderSuave(
      <CapyComment author="Ana" body="Pregunta" now={NOW}>
        <CapyComment author="Bruno" body="Respuesta" now={NOW} />
      </CapyComment>
    );
    const [parent, reply] = screen.getAllByRole("article");
    const replies = parent!.querySelector(".capy-comment__replies")!;
    expect(replies).toContainElement(reply!);
    expect(reply!.querySelector(".capy-comment__replies")).toBeNull();
  });

  it("fecha inválida o sin fecha: no hay <time>; `avatar` pisa al CapyAvatar; respeta el locale", () => {
    const { rerender } = renderSuave(<CapyComment author="Sistema" body="x" date="no es fecha" />);
    expect(document.querySelector("time")).toBeNull();
    rerender(<CapyComment author="Sistema" body="x" avatar={<span data-testid="own" />} />);
    expect(screen.getByTestId("own").closest(".capy-comment__avatar")).not.toBeNull();
    expect(document.querySelector(".capy-avatar")).toBeNull();
    rerender(
      <CapyLocaleProvider locale="en">
        <CapyComment author="Ana" body="x" date="2026-10-21T11:55:00Z" now={NOW} />
      </CapyLocaleProvider>
    );
    expect(document.querySelector("time")).toHaveTextContent("5 minutes ago");
  });

  it("passthrough nativo y ref al <article>", () => {
    const ref = createRef<HTMLElement>();
    renderSuave(
      <CapyComment
        ref={ref}
        author="Ana"
        body="x"
        className="extra"
        id="c1"
        data-testid="c"
        style={{ marginTop: 3 }}
      />
    );
    const el = screen.getByTestId("c");
    expect(ref.current).toBe(el);
    expect(el).toHaveClass("capy-comment", "extra");
    expect(el).toHaveAttribute("id", "c1");
    expect(el).toHaveStyle({ marginTop: "3px" });
  });
});
