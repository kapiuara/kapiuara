import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTimeline } from "./KapiTimeline";

describe("KapiTimeline · link, ícono y marcador propio", () => {
  it("sin `href` el texto no es un link (lo de siempre no cambia)", () => {
    const { container, queryByRole } = renderKapi(
      <KapiTimeline items={[{ text: "Expediente iniciado", date: "03/10" }]} />
    );
    expect(queryByRole("link")).toBeNull();
    expect(container.querySelector(".kapi-timeline__body")).toHaveTextContent("Expediente iniciado");
  });

  it("`href` convierte el texto en link, y la fecha NO entra adentro", () => {
    const { getByRole } = renderKapi(
      <KapiTimeline items={[{ text: "Resolución 412/26", date: "03/10", href: "/exp/412" }]} />
    );
    const link = getByRole("link", { name: "Resolución 412/26" });
    expect(link).toHaveAttribute("href", "/exp/412");
    // La fecha es contexto, no destino: meterla en el link haría que el lector anuncie
    // «Resolución 412/26 03/10, enlace», que no es el nombre del destino.
    expect(link).not.toHaveTextContent("03/10");
  });

  it("`newTab` avisa que abre en otra pestaña", () => {
    const { getByRole } = renderKapi(
      <KapiTimeline items={[{ text: "Adjunto", href: "/a.pdf", newTab: true }]} />
    );
    const link = getByRole("link");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    // El aviso de pestaña nueva es copy compartido del DS, no algo que invente cada pantalla.
    expect(link.textContent).not.toBe("Adjunto");
  });

  it("`render` deja usar el Link del router sin que la librería lo conozca", () => {
    const { getByRole } = renderKapi(
      <KapiTimeline items={[{ text: "Al expediente", href: "/exp/9", render: <a data-router="1" /> }]} />
    );
    const link = getByRole("link", { name: "Al expediente" });
    expect(link).toHaveAttribute("data-router", "1");
    expect(link).toHaveAttribute("href", "/exp/9");
  });

  it("`icon` va adentro del punto y es decorativo", () => {
    const { container } = renderKapi(
      <KapiTimeline items={[{ text: "Firmado", icon: <svg data-testid="ico" /> }]} />
    );
    const rail = container.querySelector(".kapi-timeline__rail")!;
    expect(rail.querySelector("[data-testid='ico']")).not.toBeNull();
    // El riel entero ya es `aria-hidden`: el ícono no agrega nada al árbol de accesibilidad y el
    // significado tiene que estar en el texto, no en el dibujo.
    expect(rail).toHaveAttribute("aria-hidden");
  });

  it("`marker` reemplaza el punto entero", () => {
    const { container } = renderKapi(
      <KapiTimeline items={[{ text: "Hito", marker: <span className="mio">★</span> }]} />
    );
    const rail = container.querySelector(".kapi-timeline__rail")!;
    expect(rail.querySelector(".mio")).not.toBeNull();
    expect(rail.querySelector(".kapi-tl-dot")).toBeNull();
  });

  it("`marker` gana sobre `icon` y sobre `tone`", () => {
    const { container } = renderKapi(
      <KapiTimeline
        items={[{ text: "Hito", tone: "danger", icon: <svg />, marker: <span className="mio" /> }]}
      />
    );
    const rail = container.querySelector(".kapi-timeline__rail")!;
    expect(rail.querySelector(".mio")).not.toBeNull();
    expect(rail.querySelector("svg")).toBeNull();
  });

  it("el conector sigue sin dibujarse en el último ítem", () => {
    const { container } = renderKapi(
      <KapiTimeline
        items={[
          { text: "Uno", href: "/1" },
          { text: "Dos", marker: <span /> }
        ]}
      />
    );
    expect(container.querySelectorAll(".kapi-tl-line")).toHaveLength(1);
  });

  it("sin violaciones de accesibilidad con link, ícono y marcador", async () => {
    const { container } = renderKapi(
      <KapiTimeline
        items={[
          { text: "Iniciado", date: "03/10", href: "/1", icon: <svg /> },
          { text: "Firmado", date: "05/10", marker: <span>★</span> },
          { text: "Archivado", date: "09/10", tone: "success" }
        ]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `id`, un ítem nuevo arriba no vuelve a crear los que ya estaban", () => {
    const old = { id: "v1", text: "Iniciado", date: <input aria-label="Nota" /> };
    const { getByLabelText, rerender } = renderKapi(<KapiTimeline items={[old]} />);
    const input = getByLabelText("Nota");
    input.focus();
    rerender(<KapiTimeline items={[{ id: "v2", text: "Firmado" }, old]} />);
    expect(getByLabelText("Nota")).toBe(input);
    expect(input).toHaveFocus();
  });
});
