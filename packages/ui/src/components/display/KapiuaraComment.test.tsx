import { screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraLocaleProvider } from "../locale/KapiuaraLocaleProvider";
import { KapiuaraComment } from "./KapiuaraComment";

const NOW = new Date("2026-10-21T12:00:00Z");

describe("KapiuaraComment (DOM)", () => {
  it("autor, avatar, fecha relativa con <time dateTime>, cuerpo, meta y acciones", async () => {
    const { container } = renderKapiuara(
      <KapiuaraComment
        author="Ana Pérez"
        date="2026-10-21T11:55:00Z"
        now={NOW}
        body="Falta la firma del director."
        meta="editado"
        actions={<button type="button">Responder</button>}
      />
    );
    const article = screen.getByRole("article");
    expect(article).toHaveClass("kapiuara-comment");
    expect(within(article).getByRole("img", { name: "Ana Pérez" })).toHaveClass("kapiuara-avatar");
    expect(
      within(article).getByText("Ana Pérez", { selector: ".kapiuara-comment__author" })
    ).toBeInTheDocument();
    const time = article.querySelector("time")!;
    expect(time).toHaveTextContent("hace 5 minutos");
    expect(time).toHaveAttribute("datetime", "2026-10-21T11:55:00Z");
    expect(time).toHaveAttribute("title");
    expect(screen.getByText("Falta la firma del director.")).toHaveClass("kapiuara-comment__body");
    expect(screen.getByText("editado")).toHaveClass("kapiuara-comment__meta");
    expect(
      screen.getByRole("button", { name: "Responder" }).closest(".kapiuara-comment__actions")
    ).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("respuestas anidadas en `children`, dentro de su contenedor", () => {
    renderKapiuara(
      <KapiuaraComment author="Ana" body="Pregunta" now={NOW}>
        <KapiuaraComment author="Bruno" body="Respuesta" now={NOW} />
      </KapiuaraComment>
    );
    const [parent, reply] = screen.getAllByRole("article");
    const replies = parent!.querySelector(".kapiuara-comment__replies")!;
    expect(replies).toContainElement(reply!);
    expect(reply!.querySelector(".kapiuara-comment__replies")).toBeNull();
  });

  it("fecha inválida o sin fecha: no hay <time>; `avatar` pisa al KapiuaraAvatar; respeta el locale", () => {
    const { rerender } = renderKapiuara(<KapiuaraComment author="Sistema" body="x" date="no es fecha" />);
    expect(document.querySelector("time")).toBeNull();
    rerender(<KapiuaraComment author="Sistema" body="x" avatar={<span data-testid="own" />} />);
    expect(screen.getByTestId("own").closest(".kapiuara-comment__avatar")).not.toBeNull();
    expect(document.querySelector(".kapiuara-avatar")).toBeNull();
    rerender(
      <KapiuaraLocaleProvider locale="en">
        <KapiuaraComment author="Ana" body="x" date="2026-10-21T11:55:00Z" now={NOW} />
      </KapiuaraLocaleProvider>
    );
    expect(document.querySelector("time")).toHaveTextContent("5 minutes ago");
  });

  it("passthrough nativo y ref al <article>", () => {
    const ref = createRef<HTMLElement>();
    renderKapiuara(
      <KapiuaraComment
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
    expect(el).toHaveClass("kapiuara-comment", "extra");
    expect(el).toHaveAttribute("id", "c1");
    expect(el).toHaveStyle({ marginTop: "3px" });
  });
});
