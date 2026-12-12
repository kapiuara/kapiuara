import { screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiAppLauncher, type KapiAppLauncherItem } from "./KapiAppLauncher";

const APPS: KapiAppLauncherItem[] = [
  { id: "correo", label: "Correo", icon: <span>✉</span> },
  { id: "agenda", label: "Agenda", icon: <span>📅</span>, description: "Turnos y eventos" },
  { id: "archivos", label: "Archivos", image: "/archivos.png" },
  { id: "notas", label: "Notas", unavailable: true },
  { id: "chat", label: "Chat", disabled: true },
  { id: "docs", label: "Documentos", href: "https://docs.ejemplo.com", newTab: true }
];

const openLauncher = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
  return screen.getByRole("dialog", { name: "Aplicaciones" });
};

describe("KapiAppLauncher", () => {
  it("es un botón de grilla con aria-haspopup y aria-expanded", () => {
    renderKapi(<KapiAppLauncher items={APPS} />);
    const btn = screen.getByRole("button", { name: "Aplicaciones" });
    expect(btn).toHaveAttribute("aria-haspopup", "dialog");
    expect(btn).toHaveAttribute("aria-expanded", "false");
  });

  it("abre un panel con un tile por app (ícono o imagen + nombre) y enfoca el primero", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} />);
    const panel = await openLauncher(user);
    const btn = screen.getByRole("button", { name: "Aplicaciones", expanded: true });
    expect(btn).toHaveAttribute("aria-controls", panel.id);
    const list = within(panel).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(APPS.length);
    expect(within(panel).getByRole("button", { name: "Correo" })).toHaveFocus();
    expect(within(panel).getByRole("button", { name: "Archivos" }).querySelector("img")).toHaveAttribute(
      "src",
      "/archivos.png"
    );
    expect(within(panel).getByRole("button", { name: "Agenda" })).toHaveAccessibleDescription(
      "Turnos y eventos"
    );
  });

  it("al abrir enfoca la app actual, que lleva aria-current", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} currentId="agenda" />);
    const panel = await openLauncher(user);
    const actual = within(panel).getByRole("button", { name: "Agenda (actual)" });
    expect(actual).toHaveAttribute("aria-current", "true");
    expect(actual).toHaveFocus();
  });

  it("«no disponible» se dice en el nombre y se ve como un punto, pero se puede elegir", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiAppLauncher items={APPS} onSelect={onSelect} />);
    const panel = await openLauncher(user);
    const notas = within(panel).getByRole("button", { name: "Notas (no disponible)" });
    expect(notas.querySelector(".kapi-launcher__dot")).toHaveAttribute("aria-hidden", "true");
    await user.click(notas);
    expect(onSelect).toHaveBeenCalledWith("notas", expect.anything());
  });

  it("elegir una app llama a onSelect, cierra el panel y devuelve el foco al botón", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiAppLauncher items={APPS} onSelect={onSelect} />);
    const panel = await openLauncher(user);
    await user.click(within(panel).getByRole("button", { name: "Agenda" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]![0]).toBe("agenda");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aplicaciones" })).toHaveFocus();
  });

  it("una app apagada no se elige", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiAppLauncher items={APPS} onSelect={onSelect} />);
    const panel = await openLauncher(user);
    const chat = within(panel).getByRole("button", { name: "Chat" });
    expect(chat).toBeDisabled();
    await user.click(chat);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("con href es un enlace (pestaña nueva con aviso) y con render, el del router", async () => {
    const apps: KapiAppLauncherItem[] = [
      ...APPS,
      { id: "panel", label: "Panel", render: <a href="#/panel" data-router="si" /> }
    ];
    const { user } = renderKapi(<KapiAppLauncher items={apps} />);
    const panel = await openLauncher(user);
    const docs = within(panel).getByRole("link", { name: /^Documentos/ });
    expect(docs).toHaveAttribute("href", "https://docs.ejemplo.com");
    expect(docs).toHaveAttribute("target", "_blank");
    expect(within(panel).getByRole("link", { name: "Panel" })).toHaveAttribute("data-router", "si");
  });

  it("flechas recorren la grilla (filas de `columns`), saltean apagados; Home y End a los extremos", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} columns={3} />);
    const panel = await openLauncher(user);
    const tile = (name: string | RegExp) =>
      within(panel).getByRole(name instanceof RegExp ? "link" : "button", { name });
    await user.keyboard("{ArrowRight}");
    expect(tile("Agenda")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    // Abajo de Agenda está Chat (apagado): salta otra fila, y no hay, así que se queda.
    expect(tile("Agenda")).toHaveFocus();
    await user.keyboard("{ArrowLeft}{ArrowDown}");
    expect(tile("Notas (no disponible)")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(tile("Correo")).toHaveFocus();
    await user.keyboard("{End}");
    expect(tile(/^Documentos/)).toHaveFocus();
    await user.keyboard("{Home}");
    expect(tile("Correo")).toHaveFocus();
  });

  it("Escape cierra y devuelve el foco al botón", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} />);
    await openLauncher(user);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aplicaciones" })).toHaveFocus();
  });

  it("clic afuera cierra", async () => {
    const { user } = renderKapi(
      <>
        <KapiAppLauncher items={APPS} />
        <button type="button">Afuera</button>
      </>
    );
    await openLauncher(user);
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Tab desde el último tile saca el foco y cierra", async () => {
    const { user } = renderKapi(
      <>
        <KapiAppLauncher items={APPS.slice(0, 2)} />
        <button type="button">Después</button>
      </>
    );
    await openLauncher(user);
    await user.keyboard("{End}{Tab}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Sigue desde el botón, no cae fuera de la página.
    expect(screen.getByRole("button", { name: "Después" })).toHaveFocus();
  });

  it("Shift+Tab desde el primer tile vuelve al botón y cierra", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} />);
    await openLauncher(user);
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aplicaciones" })).toHaveFocus();
  });

  it("heading visible nombra el panel", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} heading="Mis aplicaciones" />);
    await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
    expect(screen.getByRole("dialog", { name: "Mis aplicaciones" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mis aplicaciones" })).toBeInTheDocument();
  });

  it("controlado: open + onOpenChange", async () => {
    const onOpenChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiAppLauncher items={APPS} open={false} onOpenChange={onOpenChange} />
    );
    await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<KapiAppLauncher items={APPS} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("textos por locale y por prop", async () => {
    const { user, rerender } = renderKapi(
      <KapiLocaleProvider labels={{ appLauncher: { trigger: "Apps", unavailable: "offline" } }}>
        <KapiAppLauncher items={APPS} />
      </KapiLocaleProvider>
    );
    await user.click(screen.getByRole("button", { name: "Apps" }));
    expect(screen.getByRole("button", { name: "Notas (offline)" })).toBeInTheDocument();
    rerender(<KapiAppLauncher items={APPS} labels={{ trigger: "Productos" }} />);
    expect(screen.getByRole("button", { name: "Productos" })).toBeInTheDocument();
  });

  it("`labels.tile` cambia el nombre accesible de cada tile y conserva el nombre visible y el estado", async () => {
    const { user } = renderKapi(
      <KapiAppLauncher items={APPS} currentId="correo" labels={{ tile: "Ingresar a {name}" }} />
    );
    const panel = await openLauncher(user);
    // La app actual no es una acción: no lleva la plantilla, sólo el nombre y «actual».
    expect(within(panel).getByRole("button", { name: "Correo (actual)" })).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Ingresar a Agenda" })).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Ingresar a Notas (no disponible)" })
    ).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /^Ingresar a Documentos / })).toBeInTheDocument();
    expect(await axe(panel)).toHaveNoViolations();
  });

  it("passthrough: className, id y ref al botón", () => {
    const ref = createRef<HTMLButtonElement>();
    renderKapi(<KapiAppLauncher ref={ref} items={APPS} id="apps" className="mio" />);
    const btn = screen.getByRole("button", { name: "Aplicaciones" });
    expect(ref.current).toBe(btn);
    expect(btn).toHaveAttribute("id", "apps");
    expect(btn).toHaveClass("kapi-launcher", "mio");
  });

  it("sin violaciones de axe, cerrado y abierto", async () => {
    const { user, container } = renderKapi(<KapiAppLauncher items={APPS} currentId="correo" />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

/*
 * The cross-system rule refetches the app list on every open, so the panel has to say «loading» and
 * «it failed» instead of opening empty. Found building a real portal.
 */
describe("KapiAppLauncher · loading and error", () => {
  it("loading with no items shows a status instead of an empty grid, and takes the focus", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={[]} loading />);
    const panel = await openLauncher(user);
    expect(within(panel).queryByRole("list")).toBeNull();
    const status = within(panel).getByRole("status");
    expect(status).toHaveTextContent("Cargando aplicaciones");
    expect(panel.contains(document.activeElement)).toBe(true);
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("loading with items keeps the grid and marks it busy", async () => {
    const { user } = renderKapi(<KapiAppLauncher items={APPS} loading />);
    const panel = await openLauncher(user);
    expect(within(panel).getByRole("list")).toHaveAttribute("aria-busy", "true");
    expect(within(panel).getByRole("button", { name: "Correo" })).toHaveFocus();
  });

  it("error shows an alert with a retry that keeps the panel open", async () => {
    const onRetry = vi.fn();
    const { user } = renderKapi(<KapiAppLauncher items={APPS} error onRetry={onRetry} />);
    const panel = await openLauncher(user);
    expect(within(panel).queryByRole("list")).toBeNull();
    expect(within(panel).getByRole("alert")).toHaveTextContent("No se pudieron cargar las aplicaciones");
    const retry = within(panel).getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveFocus();
    await user.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog", { name: "Aplicaciones" })).toBeInTheDocument();
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("the loading and error texts come from the locale registry", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider labels={{ appLauncher: { loading: "Loading apps", error: "Apps failed" } }}>
        <KapiAppLauncher items={[]} loading />
        <KapiAppLauncher items={[]} error aria-label="Otra" />
      </KapiLocaleProvider>
    );
    await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading apps");
    await user.click(screen.getByRole("button", { name: "Otra" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Apps failed");
  });
});

describe("KapiAppLauncher: app sin ícono ni logo", () => {
  it("muestra la inicial de su nombre en vez de un tile vacío", async () => {
    const { user } = renderKapi(
      <KapiAppLauncher
        items={[
          { id: "wiki", label: "wiki interna" },
          { id: "agenda", label: "Agenda", icon: <svg /> }
        ]}
      />
    );
    await openLauncher(user);
    const iconos = document.querySelectorAll(".kapi-launcher__icon");
    expect(iconos[0]).toHaveTextContent(/^W$/);
    expect(iconos[0]?.querySelector(".kapi-launcher__initial")).not.toBeNull();
    expect(iconos[1]?.querySelector(".kapi-launcher__initial")).toBeNull();
  });
});
