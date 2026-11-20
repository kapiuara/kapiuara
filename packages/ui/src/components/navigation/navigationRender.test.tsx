import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { createFakeRouter, expectSpaNavigation } from "../../test/fakeRouter";
import { renderKapi } from "../../test/renderKapi";
import { KapiBreadcrumb } from "./KapiBreadcrumb";
import { KapiContextPanel } from "./KapiContextPanel";
import { KapiPanelGroup } from "./KapiPanelGroup";
import { KapiTabs } from "./KapiTabs";
import { KapiPanelItem, KapiPanelList } from "../layout/KapiPanelParts";

/*
 * `render` por ítem en los componentes que navegan (T4).
 *
 * Qué prueba y por qué así. jsdom no navega, así que una carga completa de página no se puede observar
 * directamente. Se prueba el MECANISMO, con un `<Link>` de router de mentira (`createFakeRouter`):
 *
 * - el elemento que queda en el DOM es el del consumidor (`data-router-link`) y lleva el `href` de SU router,
 *   no el `href` que la librería recibió: si la librería dibujara su propio `<a href>`, esos dos atributos
 *   cantarían;
 * - el clic termina con `defaultPrevented` y entregado al router (`expectSpaNavigation`): un `<a href>`
 *   nativo sin frenar es exactamente lo que recarga la página;
 * - el handler del consumidor corre, y corre ANTES que el de la librería.
 *
 * Una aserción sólo de clase viaja en verde con el defecto puesto; el handler y el `defaultPrevented` son
 * los que lo distinguen.
 */

describe("KapiBreadcrumb · render y href", () => {
  it("un ítem con `render` es el <Link> del router: SPA, y `href` no se mete", () => {
    const { Link, navigate } = createFakeRouter();
    renderKapi(
      <KapiBreadcrumb
        items={[
          { label: "Inicio", href: "/recarga-completa", render: <Link to="/" /> },
          { label: "Ana Pérez" }
        ]}
      />
    );
    const crumb = screen.getByRole("link", { name: "Inicio" });
    expect(crumb).toHaveClass("kapi-link");
    expectSpaNavigation(crumb, { to: "/", navigate });
  });

  it("el handler del consumidor corre antes que el `onClick` del ítem", () => {
    const { Link } = createFakeRouter();
    const orden: string[] = [];
    renderKapi(
      <KapiBreadcrumb
        items={[
          {
            label: "Inicio",
            onClick: () => orden.push("ítem"),
            render: <Link to="/" onClick={() => orden.push("consumidor")} />
          },
          { label: "Ana Pérez" }
        ]}
      />
    );
    fireEvent.click(screen.getByRole("link", { name: "Inicio" }));
    expect(orden).toEqual(["consumidor", "ítem"]);
  });

  it("con `href` solo es un <a> real: una miga ES un enlace", () => {
    renderKapi(<KapiBreadcrumb items={[{ label: "Inicio", href: "/inicio" }, { label: "Ana Pérez" }]} />);
    const crumb = screen.getByRole("link", { name: "Inicio" });
    expect(crumb).toHaveAttribute("href", "/inicio");
    expect(crumb).toHaveClass("kapi-link");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("la miga actual nunca es un enlace, aunque traiga `render`", () => {
    const { Link } = createFakeRouter();
    renderKapi(
      <KapiBreadcrumb items={[{ label: "Inicio" }, { label: "Ana", render: <Link to="/ana" /> }]} />
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Ana")).toHaveAttribute("aria-current", "page");
  });

  it("no tiene violaciones de axe", async () => {
    const { Link } = createFakeRouter();
    const { container } = renderKapi(
      <KapiBreadcrumb
        items={[
          { label: "Inicio", render: <Link to="/" /> },
          { label: "Personas", href: "/p" },
          { label: "Ana" }
        ]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiPanelItem · render", () => {
  it("dibuja el <Link> del router con la clase, `aria-current` y el contenido del ítem", () => {
    const { Link, navigate } = createFakeRouter();
    renderKapi(
      <KapiPanelList>
        <KapiPanelItem active badge={3} render={<Link to="/listado" />}>
          Listado
        </KapiPanelItem>
      </KapiPanelList>
    );
    const item = screen.getByRole("link", { name: /Listado/ });
    expect(item).toHaveClass("kapi-ctxitem", "kapi-ctxitem--on");
    expect(item).toHaveAttribute("aria-current", "page");
    expectSpaNavigation(item, { to: "/listado", navigate });
  });

  it("el `onClick` propio y el del consumidor corren, el del consumidor primero", () => {
    const { Link } = createFakeRouter();
    const orden: string[] = [];
    renderKapi(
      <KapiPanelItem
        onClick={() => orden.push("ítem")}
        render={<Link to="/x" onClick={() => orden.push("link")} />}
      >
        Uno
      </KapiPanelItem>
    );
    fireEvent.click(screen.getByRole("link", { name: "Uno" }));
    expect(orden).toEqual(["link", "ítem"]);
  });

  it("apagado: `aria-disabled` y el clic no llega al router", () => {
    const { Link, navigate } = createFakeRouter();
    renderKapi(
      <KapiPanelItem disabled render={<Link to="/x" />}>
        Uno
      </KapiPanelItem>
    );
    const item = screen.getByRole("link", { name: "Uno" });
    expect(item).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(item);
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe("KapiContextPanel · render por ítem", () => {
  it("un ítem con `render` navega como SPA y, como `href`, no llama a `onSelect`", () => {
    const { Link: RouterLink, navigate } = createFakeRouter();
    const onSelect = vi.fn();
    renderKapi(
      <KapiContextPanel
        title="Panel"
        activeId="altas"
        onSelect={onSelect}
        sections={[
          {
            id: "s",
            items: [
              { id: "altas", label: "Altas", render: <RouterLink to="/altas" /> },
              { id: "bajas", label: "Bajas", href: "/bajas-completa" }
            ]
          }
        ]}
      />
    );
    const altas = screen.getByRole("link", { name: "Altas" });
    expect(altas).toHaveAttribute("aria-current", "page");
    expectSpaNavigation(altas, { to: "/altas", navigate });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("`href` sigue siendo un enlace nativo que no llama a `onSelect` (contrato publicado)", () => {
    const onSelect = vi.fn();
    renderKapi(
      <KapiContextPanel
        title="Panel"
        onSelect={onSelect}
        sections={[{ id: "s", items: [{ id: "bajas", label: "Bajas", href: "#bajas" }] }]}
      />
    );
    fireEvent.click(screen.getByRole("link", { name: "Bajas" }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("un ítem 'reciente' (con detail) también acepta `render`", () => {
    const { Link: RouterLink, navigate } = createFakeRouter();
    renderKapi(
      <KapiContextPanel
        title="Panel"
        sections={[
          {
            id: "s",
            items: [{ id: "r", label: "Ana", detail: "hace 2 h", render: <RouterLink to="/ana" /> }]
          }
        ]}
      />
    );
    expectSpaNavigation(screen.getByRole("link", { name: /Ana/ }), { to: "/ana", navigate });
  });

  it("plegado en modo mini, el ícono sigue siendo el <Link> del router", () => {
    const { Link: RouterLink, navigate } = createFakeRouter();
    renderKapi(
      <KapiContextPanel
        title="Panel"
        collapsed
        collapsedMode="mini"
        sections={[{ id: "s", items: [{ id: "altas", label: "Altas", render: <RouterLink to="/altas" /> }] }]}
      />
    );
    expectSpaNavigation(screen.getByRole("link", { name: /Altas/ }), { to: "/altas", navigate });
  });

  it("un ítem apagado con `render` no navega", () => {
    const { Link: RouterLink, navigate } = createFakeRouter();
    renderKapi(
      <KapiContextPanel
        title="Panel"
        sections={[
          {
            id: "s",
            items: [{ id: "altas", label: "Altas", disabled: true, render: <RouterLink to="/altas" /> }]
          }
        ]}
      />
    );
    const altas = screen.getByRole("link", { name: "Altas" });
    expect(altas).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(altas);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de axe", async () => {
    const { Link: RouterLink } = createFakeRouter();
    const { container } = renderKapi(
      <KapiContextPanel
        title="Panel"
        activeId="altas"
        sections={[{ id: "s", items: [{ id: "altas", label: "Altas", render: <RouterLink to="/altas" /> }] }]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiPanelGroup · render por subítem", () => {
  it("un subítem con `render` navega como SPA y no llama a `onSelect`", () => {
    const { Link, navigate } = createFakeRouter();
    const onSelect = vi.fn();
    renderKapi(
      <KapiPanelGroup
        label="Trámites"
        defaultOpen
        activeId="a"
        onSelect={onSelect}
        items={[
          { id: "a", label: "Abiertos", count: 4, render: <Link to="/abiertos" /> },
          { id: "b", label: "Cerrados", href: "/cerrados-completa" }
        ]}
      />
    );
    const abiertos = screen.getByRole("link", { name: /Abiertos/ });
    expect(abiertos).toHaveAttribute("aria-current", "page");
    expectSpaNavigation(abiertos, { to: "/abiertos", navigate });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de axe", async () => {
    const { Link } = createFakeRouter();
    const { container } = renderKapi(
      <KapiPanelGroup
        label="Trámites"
        defaultOpen
        items={[{ id: "a", label: "Abiertos", render: <Link to="/a" /> }]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiTabs · render por pestaña", () => {
  const tabs = (Link: ReturnType<typeof createFakeRouter>["Link"]) => [
    { id: "altas", label: "Altas", render: <Link to="/altas" /> },
    { id: "bajas", label: "Bajas", render: <Link to="/bajas" /> }
  ];

  it("la pestaña es el <Link> del router y conserva rol, `aria-selected` y roving tabindex", () => {
    const { Link, navigate } = createFakeRouter();
    renderKapi(<KapiTabs value="altas" onChange={() => {}} items={tabs(Link)} />);
    const altas = screen.getByRole("tab", { name: "Altas" });
    const bajas = screen.getByRole("tab", { name: "Bajas" });
    expect(altas).toHaveAttribute("aria-selected", "true");
    expect(altas).toHaveAttribute("tabindex", "0");
    expect(bajas).toHaveAttribute("tabindex", "-1");
    expectSpaNavigation(bajas, { to: "/bajas", navigate });
  });

  it("controlado: el clic es del enlace y no llama a `onChange`; las flechas sí lo siguen llamando", async () => {
    const { Link } = createFakeRouter();
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiTabs value="altas" onChange={onChange} items={tabs(Link)} />);
    await user.click(screen.getByRole("tab", { name: "Bajas" }));
    expect(onChange).not.toHaveBeenCalled();
    screen.getByRole("tab", { name: "Altas" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("bajas");
    expect(screen.getByRole("tab", { name: "Bajas" })).toHaveFocus();
  });

  it("sin `value` (no controlado) el clic sí guarda la pestaña elegida", async () => {
    const { Link } = createFakeRouter();
    const { user } = renderKapi(<KapiTabs defaultValue="altas" items={tabs(Link)} />);
    await user.click(screen.getByRole("tab", { name: "Bajas" }));
    expect(screen.getByRole("tab", { name: "Bajas" })).toHaveAttribute("aria-selected", "true");
  });

  it("una pestaña apagada con `render` no navega", () => {
    const { Link, navigate } = createFakeRouter();
    renderKapi(
      <KapiTabs
        value="altas"
        onChange={() => {}}
        items={[
          { id: "altas", label: "Altas", render: <Link to="/altas" /> },
          { id: "bajas", label: "Bajas", disabled: true, render: <Link to="/bajas" /> }
        ]}
      />
    );
    const bajas = screen.getByRole("tab", { name: "Bajas" });
    expect(bajas).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(bajas);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de axe", async () => {
    const { Link } = createFakeRouter();
    const { container } = renderKapi(
      <KapiTabs aria-label="Secciones" value="altas" onChange={() => {}} items={tabs(Link)} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
