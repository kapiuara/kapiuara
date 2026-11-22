import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { defineToneFamilies } from "../hooks/toneFamilyLogic";
import { KapiAlert } from "./feedback/KapiAlert";
import { KapiBadge } from "./display/KapiBadge";
import { KapiButton } from "./inputs/KapiButton";
import { KapiRoot } from "./layout/KapiRoot";
import { KapiText } from "./display/KapiText";
import { KapiTitle } from "./display/KapiTitle";
import { KapiAccessCard } from "./layout/KapiAccessCard";
import { KapiNavBadge } from "./navigation/KapiNavBadge";

// `ucuBlue` y `ember` se declaran en `tone.types.test.tsx` (la ampliación de `KapiCustomTones`).
const families = defineToneFamilies({
  ucuBlue: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } },
  ember: { color: "#a8431c" }
});

const rootOf = (container: HTMLElement): HTMLElement =>
  container.querySelector<HTMLElement>(".kapi--embed") as HTMLElement;

let warn: MockInstance<typeof console.warn>;
beforeEach(() => {
  localStorage.clear();
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => warn.mockRestore());

describe("familias de tono: la raíz las emite", () => {
  it("pone los cuatro tokens de cada familia como variables inline de la raíz", () => {
    const { container } = renderKapi(<KapiRoot toneFamilies={families}>x</KapiRoot>);
    const style = rootOf(container).style;
    for (const name of ["ucuBlue", "ember"]) {
      for (const suffix of ["", "-bg", "-fg", "-border"]) {
        expect(style.getPropertyValue(`--kapi-family-${name}${suffix}`), `${name}${suffix}`).toMatch(/^#/);
      }
    }
    expect(style.getPropertyValue("--kapi-family-ucuBlue")).toBe("#1f4e9c");
  });

  it("en oscuro emite la mitad oscura, y la familia definida plana se adapta en vez de quedar ilegible", () => {
    localStorage.setItem("kapi:theme", "dark");
    const { container } = renderKapi(<KapiRoot toneFamilies={families}>x</KapiRoot>);
    const style = rootOf(container).style;
    expect(rootOf(container).getAttribute("data-theme")).toBe("dark");
    expect(style.getPropertyValue("--kapi-family-ucuBlue")).toBe("#8fb4f5");
    // `ember` sólo tiene color claro: en oscuro NO es #a8431c, se aclaró.
    expect(style.getPropertyValue("--kapi-family-ember")).not.toBe("#a8431c");
    expect(style.getPropertyValue("--kapi-family-ember")).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("sin `toneFamilies` no emite ninguna variable de familia", () => {
    const { container } = renderKapi(<KapiRoot>x</KapiRoot>);
    expect(rootOf(container).getAttribute("style") ?? "").not.toContain("--kapi-family-");
  });
});

describe("familias de tono: los componentes las dibujan", () => {
  it("KapiBadge: clase de familia y los cuatro slots locales apuntando a los tokens", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiBadge tone="ucuBlue">Vigente</KapiBadge>
        <KapiBadge tone="ucuBlue" variant="solid">
          Pleno
        </KapiBadge>
      </KapiRoot>
    );
    const subtle = screen.getByText("Vigente");
    expect(subtle.className).toContain("kapi-badge--family");
    expect(subtle.className).not.toContain("kapi-badge--neutral");
    expect(subtle.style.getPropertyValue("--kapi-tone")).toBe("var(--kapi-family-ucuBlue)");
    expect(subtle.style.getPropertyValue("--kapi-tone-bg")).toBe("var(--kapi-family-ucuBlue-bg)");
    expect(subtle.style.getPropertyValue("--kapi-tone-fg")).toBe("var(--kapi-family-ucuBlue-fg)");
    expect(subtle.style.getPropertyValue("--kapi-tone-border")).toBe("var(--kapi-family-ucuBlue-border)");
    expect(screen.getByText("Pleno").className).toContain("kapi-badge--solid");
    expect(warn).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el `style` del consumidor se conserva y gana sobre los slots", () => {
    renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiBadge tone="ucuBlue" style={{ marginLeft: 4 }}>
          A
        </KapiBadge>
      </KapiRoot>
    );
    expect(screen.getByText("A").style.marginLeft).toBe("4px");
    expect(screen.getByText("A").style.getPropertyValue("--kapi-tone")).not.toBe("");
  });

  it("KapiButton: las cuatro formas, cada una con su clase, y sigue siendo un botón accesible", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        {(["solid", "outline", "tonal", "ghost"] as const).map((variant) => (
          <KapiButton key={variant} tone="ucuBlue" variant={variant}>
            {variant}
          </KapiButton>
        ))}
        <KapiButton tone="ucuBlue">Sin forma</KapiButton>
      </KapiRoot>
    );
    for (const variant of ["solid", "outline", "tonal", "ghost"]) {
      expect(screen.getByRole("button", { name: variant }).className).toContain(
        `kapi-btn--family-${variant}`
      );
    }
    // Sin `variant` el botón de una familia es sólido, como el de un estado de la librería.
    expect(screen.getByRole("button", { name: "Sin forma" }).className).toContain("kapi-btn--family-solid");
    expect(screen.getByRole("button", { name: "solid" }).style.getPropertyValue("--kapi-tone")).toBe(
      "var(--kapi-family-ucuBlue)"
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiAlert: fondo de la familia, ícono del color de la familia y anuncio cortés", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAlert tone="ucuBlue" title="Aviso">
          Cuerpo
        </KapiAlert>
      </KapiRoot>
    );
    const alert = screen.getByRole("status");
    expect(alert.className).toContain("kapi-alert--family");
    expect(alert.className).not.toContain("kapi-alert--info");
    expect(alert.style.getPropertyValue("--kapi-tone-bg")).toBe("var(--kapi-family-ucuBlue-bg)");
    expect(alert.querySelector(".kapi-alert__ico")?.getAttribute("stroke")).toBe("var(--kapi-tone)");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiText y KapiTitle: el color de la familia, sin tocar el layout", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiText tone="ucuBlue">Texto</KapiText>
        <KapiText tone="ucuBlue" truncate={2}>
          Clamp
        </KapiText>
        <KapiTitle tone="ucuBlue">Título</KapiTitle>
      </KapiRoot>
    );
    expect(screen.getByText("Texto").className).toContain("kapi-text--tone-family");
    expect(screen.getByText("Texto").style.getPropertyValue("--kapi-tone")).toBe(
      "var(--kapi-family-ucuBlue)"
    );
    // El clamp multilínea y el color conviven en el mismo `style`.
    expect(screen.getByText("Clamp").style.getPropertyValue("--kapi-text-lines")).toBe("2");
    expect(screen.getByText("Clamp").style.getPropertyValue("--kapi-tone")).not.toBe("");
    expect(screen.getByRole("heading", { name: "Título" }).className).toContain("kapi-text--tone-family");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiAccessCard: el recuadro del ícono toma el color de marca del sistema que abre", async () => {
    // Es el caso que pedía esto: una grilla de accesos donde cada sistema lleva SU color.
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAccessCard icon={<span />} title="Gestión" tone="ucuBlue" href="#a" />
        <KapiAccessCard icon={<span />} title="Trámites" tone="ember" href="#b" />
        <KapiAccessCard icon={<span />} title="Sin marca" href="#c" />
      </KapiRoot>
    );
    const cards = [...container.querySelectorAll<HTMLElement>(".kapi-accesscard")];
    expect(cards[0]?.className).toContain("kapi-accesscard--family");
    expect(cards[0]?.style.getPropertyValue("--kapi-tone")).toBe("var(--kapi-family-ucuBlue)");
    expect(cards[1]?.style.getPropertyValue("--kapi-tone-bg")).toBe("var(--kapi-family-ember-bg)");
    // Sin tono sigue siendo el primario de la librería, sin slots inline.
    expect(cards[2]?.className).toContain("kapi-accesscard--primary");
    expect(cards[2]?.getAttribute("style")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiAccessCard: una familia SIN registrar cae al primario, no a una card sin color", () => {
    // El otro lado de la promesa: la clase `--family` sin sus variables deja el recuadro del ícono
    // transparente, así que el fallback tiene que ser el primario de la librería y sin slots.
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAccessCard icon={<span />} title="Typo" tone={"ucuBlu" as never} href="#a" />
      </KapiRoot>
    );
    const card = container.querySelector<HTMLElement>(".kapi-accesscard") as HTMLElement;
    expect(card.className).toContain("kapi-accesscard--primary");
    expect(card.className).not.toContain("--family");
    expect(card.getAttribute("style")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("KapiAccessCard");
  });

  it("KapiNavBadge: el aviso de la navegación con el color de la app, y el texto accesible intacto", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiNavBadge value={3} tone="ucuBlue" label="3 trámites nuevos" />
      </KapiRoot>
    );
    const visible = container.querySelector<HTMLElement>(".kapi-badge") as HTMLElement;
    expect(visible.className).toContain("kapi-badge--family");
    expect(visible.style.getPropertyValue("--kapi-tone")).toBe("var(--kapi-family-ucuBlue)");
    // Lo visible es `aria-hidden` y el texto va aparte: la familia no toca eso.
    expect(screen.getByText("3 trámites nuevos")).toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("una raíz anidada sin familias propias sigue viendo las de la de afuera", () => {
    renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiRoot>
          <KapiBadge tone="ucuBlue">Adentro</KapiBadge>
        </KapiRoot>
      </KapiRoot>
    );
    expect(screen.getByText("Adentro").className).toContain("kapi-badge--family");
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("familias de tono: lo que NO se resuelve no falla en silencio", () => {
  it("un tono sin registrar cae al default del componente Y lo avisa, una sola vez", () => {
    const { rerender } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiBadge tone={"ucuBlu" as never}>Typo</KapiBadge>
      </KapiRoot>
    );
    const badge = screen.getByText("Typo");
    expect(badge.className).toContain("kapi-badge--neutral");
    expect(badge.className).not.toContain("kapi-badge--family");
    expect(badge.getAttribute("style")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('tone="ucuBlu"');
    expect(String(warn.mock.calls[0]?.[0])).toContain("KapiBadge");
    rerender(
      <KapiRoot toneFamilies={families}>
        <KapiBadge tone={"ucuBlu" as never}>Typo</KapiBadge>
      </KapiRoot>
    );
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("sin `toneFamilies` en la raíz, una familia conocida tampoco se dibuja a ciegas", () => {
    renderKapi(
      <KapiRoot>
        <KapiButton tone="ucuBlue">Sola</KapiButton>
        <KapiAlert tone="ucuBlue">Aviso</KapiAlert>
      </KapiRoot>
    );
    expect(screen.getByRole("button", { name: "Sola" }).className).not.toContain("family");
    expect(screen.getByRole("status").className).toContain("kapi-alert--info");
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("una familia mal declarada se descarta con el motivo y su `tone` también avisa", () => {
    renderKapi(
      <KapiRoot toneFamilies={{ ucuBlue: { color: "azulito" } } as never}>
        <KapiBadge tone="ucuBlue">Rota</KapiBadge>
      </KapiRoot>
    );
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((m) => m.includes('"ucuBlue"') && m.includes("invalid-color"))).toBe(true);
    expect(messages.some((m) => m.includes("KapiBadge"))).toBe(true);
    expect(screen.getByText("Rota").className).toContain("kapi-badge--neutral");
  });

  it("los tonos de la librería no cambian: sin estilo, sin aviso, mismas clases", () => {
    renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiBadge tone="success">ok</KapiBadge>
        <KapiBadge tone="solid">forma vieja</KapiBadge>
        <KapiButton tone="danger" variant="outline">
          b
        </KapiButton>
        <KapiAlert tone="warning">w</KapiAlert>
      </KapiRoot>
    );
    expect(screen.getByText("ok").className).toContain("kapi-badge--success");
    expect(screen.getByText("ok").getAttribute("style")).toBeNull();
    expect(screen.getByText("forma vieja").className).toContain("kapi-badge--solid");
    expect(screen.getByRole("button", { name: "b" }).className).toContain("kapi-btn--outline-danger");
    expect(screen.getByRole("status").className).toContain("kapi-alert--warning");
    expect(warn).not.toHaveBeenCalled();
  });
});
