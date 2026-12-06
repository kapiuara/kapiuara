import { useEffect } from "react";
/*
 * The institutional frame: one `KapiAppFrame` that every system composes in its own way. Each part
 * is optional — top bar alone (a portal), top bar + side navigation (an admin system), top bar +
 * bottom tabs on a phone — and the content can keep a named maximum width.
 */
import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { House, LayoutGrid, UserCog } from "lucide-react";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { KapiBottomNav } from "../navigation/KapiBottomNav";
import { KapiNav } from "../navigation/KapiNav";
import { KapiAppBar } from "./KapiAppBar";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiSkipLink } from "../navigation/KapiSkipLink";

afterEach(() => setMediaMatches({}));

const SECCIONES = [
  { id: "inicio", label: "Inicio" },
  { id: "apps", label: "Aplicaciones" }
];

const TABS = [
  { id: "inicio", label: "Inicio", icon: <House size={20} /> },
  { id: "apps", label: "Apps", icon: <LayoutGrid size={20} /> },
  { id: "perfil", label: "Perfil", icon: <UserCog size={20} /> }
];

const Barra = ({ withNav = false }: { withNav?: boolean }) => (
  <KapiAppBar
    title="Sistema"
    {...(withNav ? { nav: <KapiNav aria-label="Secciones" items={SECCIONES} activeId="inicio" /> } : {})}
  />
);

describe("KapiAppFrame · contentWidth", () => {
  it.each([
    ["sm", "var(--kapi-width-sm)"],
    ["md", "var(--kapi-width-md)"],
    ["lg", "var(--kapi-width-lg)"],
    ["xl", "var(--kapi-width-xl)"]
  ] as const)("`%s` centers the content in a column backed by the width token", (width, value) => {
    const { container } = renderKapi(
      <KapiAppFrame contentWidth={width}>
        <p>texto</p>
      </KapiAppFrame>
    );
    const column = container.querySelector<HTMLElement>(".kapi-frame__column");
    expect(column).not.toBeNull();
    expect(column?.getAttribute("data-slot")).toBe("frame-column");
    expect(column?.parentElement?.classList.contains("kapi-frame__content")).toBe(true);
    expect(within(column as HTMLElement).getByText("texto")).toBeInTheDocument();
    expect(
      container.querySelector<HTMLElement>(".kapi-frame")?.style.getPropertyValue("--kapi-frame-max")
    ).toBe(value);
  });

  it("takes a number (px) or any CSS length as the escape hatch", () => {
    const { container, rerender } = renderKapi(<KapiAppFrame contentWidth={720}>x</KapiAppFrame>);
    const root = () => container.querySelector<HTMLElement>(".kapi-frame");
    expect(root()?.style.getPropertyValue("--kapi-frame-max")).toBe("720px");
    rerender(<KapiAppFrame contentWidth="70ch">x</KapiAppFrame>);
    expect(root()?.style.getPropertyValue("--kapi-frame-max")).toBe("70ch");
  });

  it("`full` and no value leave the content edge to edge: the column is there but is no box", () => {
    const { container, rerender } = renderKapi(<KapiAppFrame contentWidth="full">x</KapiAppFrame>);
    expect(container.querySelector(".kapi-frame__column")).toHaveClass("kapi-frame__column--full");
    rerender(<KapiAppFrame>x</KapiAppFrame>);
    expect(container.querySelector(".kapi-frame__column")).toHaveClass("kapi-frame__column--full");
    expect(
      container.querySelector<HTMLElement>(".kapi-frame")?.style.getPropertyValue("--kapi-frame-max")
    ).toBe("");
  });

  it("toggling contentWidth does not remount the screen below it (regression: a screen that loads on mount looped)", () => {
    let montajes = 0;
    function Pantalla() {
      useEffect(() => {
        montajes += 1;
      }, []);
      return <p>pantalla</p>;
    }
    const { container, rerender } = renderKapi(
      <KapiAppFrame>
        <Pantalla />
      </KapiAppFrame>
    );
    const p = container.querySelector("p");
    rerender(
      <KapiAppFrame contentWidth="md">
        <Pantalla />
      </KapiAppFrame>
    );
    rerender(
      <KapiAppFrame>
        <Pantalla />
      </KapiAppFrame>
    );
    expect(montajes).toBe(1);
    expect(container.querySelector("p")).toBe(p);
    expect(container.querySelector(".kapi-frame__column")).toHaveClass("kapi-frame__column--full");
  });

  it("footer goes inside the content, after the page; without it there is none", () => {
    const { container, rerender } = renderKapi(<KapiAppFrame>x</KapiAppFrame>);
    expect(container.querySelector(".kapi-frame__footer")).toBeNull();
    rerender(<KapiAppFrame footer={<p>Institución</p>}>x</KapiAppFrame>);
    const pie = container.querySelector(".kapi-frame__footer");
    expect(pie?.tagName).toBe("FOOTER");
    expect(pie?.parentElement).toHaveClass("kapi-frame__content");
    expect(pie?.previousElementSibling).toHaveClass("kapi-frame__column");
  });

  it("`classNames.column` reaches the column", () => {
    const { container } = renderKapi(
      <KapiAppFrame contentWidth="md" classNames={{ column: "mi-columna" }}>
        x
      </KapiAppFrame>
    );
    expect(container.querySelector(".kapi-frame__column.mi-columna")).not.toBeNull();
  });
});

describe("KapiAppFrame · bottomNav", () => {
  it("goes after the body, outside the scrolling content, so a fixed bar is not anchored to it", () => {
    const { container } = renderKapi(
      <KapiAppFrame header={<Barra />} bottomNav={<KapiBottomNav items={TABS} activeId="inicio" />}>
        <p>contenido</p>
      </KapiAppFrame>
    );
    const root = container.querySelector(".kapi-frame") as HTMLElement;
    const nav = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(nav.parentElement).toBe(root);
    expect(root.lastElementChild).toBe(nav);
    expect(container.querySelector(".kapi-frame__content")?.contains(nav)).toBe(false);
  });

  it("marks the current tab with aria-current", () => {
    renderKapi(<KapiAppFrame bottomNav={<KapiBottomNav items={TABS} activeId="apps" />}>x</KapiAppFrame>);
    const nav = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(within(nav).getByRole("button", { name: "Apps" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: "Inicio" })).not.toHaveAttribute("aria-current");
  });
});

describe("KapiAppFrame · combinations", () => {
  it("top bar only (a portal): banner, main, skip link, no side navigation", async () => {
    const { container } = renderKapi(
      <KapiAppFrame before={<KapiSkipLink />} header={<Barra withNav />} contentWidth="lg">
        <h1>Inicio</h1>
      </KapiAppFrame>
    );
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Secciones" })).toBeInTheDocument();
    expect(container.querySelector("aside")).toBeNull();
    expect(screen.getByRole("link", { name: "Saltar al contenido" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("top bar + side navigation (an admin system)", async () => {
    const { container } = renderKapi(
      <KapiAppFrame
        header={<Barra />}
        panel={
          <KapiContextSlot title="Secciones">
            <KapiNav orientation="vertical" aria-label="Menú" items={SECCIONES} activeId="apps" />
          </KapiContextSlot>
        }
      >
        <h1>Aplicaciones</h1>
      </KapiAppFrame>
    );
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Secciones" })).toBeInTheDocument();
    const menu = screen.getByRole("navigation", { name: "Menú" });
    expect(within(menu).getByRole("button", { name: "Aplicaciones" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("top bar + bottom tabs on a phone, without a side panel", async () => {
    setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true });
    const { container } = renderKapi(
      <KapiAppFrame header={<Barra withNav />} bottomNav={<KapiBottomNav items={TABS} activeId="inicio" />}>
        <h1>Inicio</h1>
      </KapiAppFrame>
    );
    expect(screen.getByRole("navigation", { name: "Navegación principal" })).toBeInTheDocument();
    expect(container.querySelector("aside")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("side navigation becomes a drawer on a phone that Escape closes", async () => {
    setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true });
    const { container, user } = renderKapi(
      <KapiAppFrame
        header={<Barra />}
        panel={
          <KapiContextSlot title="Secciones" defaultOpen>
            <KapiNav orientation="vertical" aria-label="Menú" items={SECCIONES} activeId="apps" />
          </KapiContextSlot>
        }
      >
        <h1>Aplicaciones</h1>
      </KapiAppFrame>
    );
    const slot = container.querySelector(".kapi-ctxslot") as HTMLElement;
    expect(slot.classList.contains("is-collapsed")).toBe(false);
    await user.click(within(slot).getByRole("button", { name: "Aplicaciones" }));
    await user.keyboard("{Escape}");
    expect(slot.classList.contains("is-collapsed")).toBe(true);
  });
});
