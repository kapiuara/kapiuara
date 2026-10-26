import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiTypingIndicator } from "./KapiTypingIndicator";

const root = () => screen.getByTestId("t");

describe("KapiTypingIndicator (DOM)", () => {
  it("una persona: usa `one` con su nombre", () => {
    renderKapi(<KapiTypingIndicator data-testid="t" names={["Lucía"]} />);
    expect(screen.getByText("Lucía está escribiendo…")).toBeInTheDocument();
  });

  it("varias personas: usa `many` con la cantidad", () => {
    renderKapi(<KapiTypingIndicator data-testid="t" names={["Lucía", "Martín", "Ana"]} />);
    expect(screen.getByText("3 personas están escribiendo…")).toBeInTheDocument();
  });

  it("un nombre en blanco: usa `someone`", () => {
    renderKapi(<KapiTypingIndicator data-testid="t" names={["  "]} />);
    expect(screen.getByText("Alguien está escribiendo…")).toBeInTheDocument();
  });

  it("sin nombres no dibuja nada", () => {
    const { container } = renderKapi(<KapiTypingIndicator data-testid="t" names={[]} />);
    expect(screen.queryByTestId("t")).toBeNull();
    expect(container.querySelector(".kapi-typing")).toBeNull();
    const absent = renderKapi(<KapiTypingIndicator data-testid="t2" />);
    expect(absent.container.querySelector(".kapi-typing")).toBeNull();
  });

  it("es una región aria-live educada y los puntos son decorativos", () => {
    renderKapi(<KapiTypingIndicator data-testid="t" names={["Lucía"]} />);
    expect(root()).toHaveAttribute("aria-live", "polite");
    const dots = root().querySelector(".kapi-typing__dots");
    expect(dots).toHaveAttribute("aria-hidden", "true");
    expect(dots?.querySelectorAll(".kapi-typing__dot")).toHaveLength(3);
  });

  it("passthrough: className, style, id, ref y atributos", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiTypingIndicator
        ref={ref}
        data-testid="t"
        id="typing"
        className="extra"
        style={{ marginTop: 3 }}
        names={["Ana"]}
      />
    );
    expect(root()).toHaveClass("kapi-typing", "extra");
    expect(root()).toHaveAttribute("id", "typing");
    expect(root()).toHaveStyle({ marginTop: "3px" });
    expect(ref.current).toBe(root());
  });

  it("el consumidor puede pisar aria-live", () => {
    renderKapi(<KapiTypingIndicator data-testid="t" aria-live="off" names={["Ana"]} />);
    expect(root()).toHaveAttribute("aria-live", "off");
  });

  it("labels: la prop gana sobre el provider, que gana sobre los defaults", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ typingIndicator: { one: "{name} is typing…" } }}>
        <KapiTypingIndicator names={["Ana"]} />
        <KapiTypingIndicator names={["Bo"]} labels={{ one: "{name} typing" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByText("Ana is typing…")).toBeInTheDocument();
    expect(screen.getByText("Bo typing")).toBeInTheDocument();
  });

  it("sin violaciones de axe", async () => {
    const { container } = renderKapi(<KapiTypingIndicator names={["Lucía", "Martín"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
