import { act, type ReactElement } from "react";
import { resolveAccent } from "./accentLogic";
import { tintedNeutrals } from "./neutralTintLogic";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KapiContextSlot } from "../components/layout/KapiContextSlot";
import { KapiRail } from "../components/layout/KapiRail";
import { KapiShell } from "../components/layout/KapiShell";
import { setMediaMatches } from "../test/matchMedia";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY, useMediaQuery } from "./useMediaQuery";
import { kapiThemeScript } from "./themeScript";
import { useKapiTheme } from "./useKapiTheme";
import { usePersistentState } from "./usePersistentState";

// Hidratación (SSR): el HTML del servidor se arma sin storage ni `matchMedia` (no hay ventana), y el
// primer render del cliente con `hydrateRoot` tiene que coincidir con él. Se simula así: el HTML sale
// de `renderToString` con el storage vacío y nada matcheando (lo que ve un servidor), después se
// prepara el "navegador" (tema guardado, viewport angosto) y se hidrata sobre ese HTML. Cualquier
// aviso de React (`console.error`) o error recuperable cuenta como desfasaje.

// Sin testing-library en este archivo: se avisa a React que `act` es el del entorno de tests.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];

/* Corre el script como lo haría el `<head>`: con el documento todavía cargando (jsdom ya está en
   `complete`), así instala el observador que atrapa las raíces que llegan después. */
const runHeadScript = (code: string) => {
  const state = vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
  try {
    new Function(code)();
  } finally {
    state.mockRestore();
  }
};

afterEach(() => {
  // Fin del parseo: el script desconecta su observador (no queda vivo para el test siguiente).
  document.dispatchEvent(new Event("DOMContentLoaded"));
  act(() => roots.splice(0).forEach((r) => r.unmount()));
  document.body.innerHTML = "";
  localStorage.clear();
});

type Hydrated = { container: HTMLElement; errors: string[] };

const hydrate = async (
  ui: ReactElement,
  prepareClient: () => void,
  headScript?: string
): Promise<Hydrated> => {
  localStorage.clear();
  setMediaMatches({});
  const html = renderToString(ui);
  prepareClient();
  const container = document.createElement("div");
  // `innerHTML` no ejecuta scripts: el del tema se corre a mano ANTES de insertar el HTML, como
  // haría el navegador con un `<script>` en el `<head>` (el observador ve llegar la raíz).
  if (headScript) runHeadScript(headScript);
  container.innerHTML = html;
  document.body.append(container);
  await Promise.resolve(); // entrega los registros del MutationObserver (microtarea)
  const errors: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
  try {
    await act(async () => {
      roots.push(
        hydrateRoot(container, ui, {
          onRecoverableError: (error) => errors.push(`recoverable: ${String(error)}`)
        })
      );
    });
  } finally {
    spy.mockRestore();
  }
  return { container, errors };
};

const root = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi")!;

describe("hidratación sin desfasajes", () => {
  it("KapiShell con tema oscuro y movimiento reducido guardados: no avisa y aplica lo guardado", async () => {
    const { container, errors } = await hydrate(<KapiShell>Hola</KapiShell>, () => {
      localStorage.setItem("kapi:theme", "dark");
      localStorage.setItem("kapi:motion", "reduced");
      localStorage.setItem("kapi:accent", "#0f766e");
    });
    expect(errors).toEqual([]);
    expect(root(container).getAttribute("data-theme")).toBe("dark");
    expect(root(container).getAttribute("data-motion")).toBe("reduced");
    // The stored colour is the person's: it tints the page and is lightened until it reads in dark.
    const page = tintedNeutrals("#0f766e", "dark");
    expect(root(container).style.getPropertyValue("--kapi-bg")).toBe(page?.bg);
    expect(root(container).style.getPropertyValue("--kapi-primary")).toBe(
      resolveAccent("#0f766e", "dark", { bg: page?.bg ?? "", card: page?.card ?? "" })
    );
  });

  it("KapiShell con preferencia `system` y el SO en oscuro", async () => {
    const { container, errors } = await hydrate(<KapiShell>Hola</KapiShell>, () => {
      localStorage.setItem("kapi:theme", "system");
      setMediaMatches({ "(prefers-color-scheme: dark)": true });
    });
    expect(errors).toEqual([]);
    expect(root(container).getAttribute("data-theme")).toBe("dark");
  });

  it("no pisa lo guardado con los valores del servidor al hidratar", async () => {
    await hydrate(<KapiShell>Hola</KapiShell>, () => localStorage.setItem("kapi:theme", "dark"));
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
  });

  it("rail y panel en un viewport angosto/móvil", async () => {
    const ui = (
      <KapiShell
        rail={<KapiRail items={[{ id: "a", label: "Inicio", icon: <span /> }]} activeId="a" />}
        panel={<KapiContextSlot title="Módulo">Contenido</KapiContextSlot>}
      >
        Hola
      </KapiShell>
    );
    const { errors } = await hydrate(ui, () =>
      setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true })
    );
    expect(errors).toEqual([]);
  });

  it("KapiContextSlot en escritorio angosto: hidrata abierto (como el servidor) y se pliega como en cliente", async () => {
    const { container, errors } = await hydrate(
      <KapiContextSlot title="Módulo">Contenido</KapiContextSlot>,
      () => setMediaMatches({ [SHELL_NARROW_QUERY]: true })
    );
    expect(errors).toEqual([]);
    expect(container.querySelector(".kapi-ctxslot")).toHaveClass("is-collapsed");
  });

  it("useMediaQuery: el valor real llega después de hidratar", async () => {
    const Probe = () => <span data-testid="m">{String(useMediaQuery("(min-width: 1px)"))}</span>;
    const { container, errors } = await hydrate(<Probe />, () =>
      setMediaMatches({ "(min-width: 1px)": true })
    );
    expect(errors).toEqual([]);
    expect(container.textContent).toBe("true");
  });

  it("usePersistentState: el valor guardado llega después de hidratar y no se pisa", async () => {
    const Probe = () => {
      const [value] = usePersistentState("filtro", "todos");
      return <span>{value}</span>;
    };
    const { container, errors } = await hydrate(<Probe />, () =>
      localStorage.setItem("filtro", JSON.stringify({ v: 1, data: "activos" }))
    );
    expect(errors).toEqual([]);
    expect(container.textContent).toBe("activos");
    expect(JSON.parse(localStorage.getItem("filtro")!)).toEqual({ v: 1, data: "activos" });
  });
});

describe("kapiThemeScript (antes de pintar)", () => {
  it("pone el tema guardado en la raíz que llega del servidor y la hidratación no avisa", async () => {
    const { container, errors } = await hydrate(
      <KapiShell>Hola</KapiShell>,
      () => {
        localStorage.setItem("kapi:theme", "dark");
        localStorage.setItem("kapi:motion", "reduced");
      },
      kapiThemeScript()
    );
    const seen = root(container).getAttribute("data-theme");
    expect(errors).toEqual([]);
    expect(seen).toBe("dark");
    expect(root(container).getAttribute("data-motion")).toBe("reduced");
  });

  it("marca el <html> y la hidratación no lo vuelve al tema del servidor", async () => {
    // Ni un instante: un `light` intermedio sería un destello del fondo de la página.
    const seen: (string | null)[] = [];
    const watch = new MutationObserver(() => seen.push(document.documentElement.getAttribute("data-theme")));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    try {
      await hydrate(
        <KapiShell>Hola</KapiShell>,
        () => localStorage.setItem("kapi:theme", "dark"),
        kapiThemeScript()
      );
      await Promise.resolve();
      expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
      expect(seen).not.toContain("light");
    } finally {
      watch.disconnect();
      document.documentElement.removeAttribute("data-theme");
    }
  });

  it("antes de hidratar ya está oscuro (sin flash)", async () => {
    localStorage.setItem("kapi:theme", "dark");
    runHeadScript(kapiThemeScript());
    const el = document.createElement("div");
    el.className = "kapi";
    el.setAttribute("data-theme", "light");
    document.body.append(el);
    await Promise.resolve();
    expect(el.getAttribute("data-theme")).toBe("dark");
  });

  it("respeta el namespace, `system` y deja en paz lo que no es raíz del tema", async () => {
    localStorage.setItem("otra:theme", "system");
    setMediaMatches({ "(prefers-color-scheme: dark)": true });
    runHeadScript(kapiThemeScript({ namespace: "otra" }));
    const host = document.createElement("section");
    host.innerHTML =
      '<div class="kapi" data-theme="light"></div><div class="kapi"></div><p data-theme="light"></p>';
    document.body.append(host);
    await Promise.resolve();
    const [a, b, p] = Array.from(host.children);
    expect(a!.getAttribute("data-theme")).toBe("dark");
    expect(b!.hasAttribute("data-theme")).toBe(false);
    expect(p!.getAttribute("data-theme")).toBe("light");
  });

  it("sin nada guardado sigue al SO, igual que el hook (sin destello claro en un SO oscuro)", async () => {
    setMediaMatches({ "(prefers-color-scheme: dark)": true });
    runHeadScript(kapiThemeScript());
    const el = document.createElement("div");
    el.className = "kapi";
    el.setAttribute("data-theme", "light");
    document.body.append(el);
    await Promise.resolve();
    expect(el.getAttribute("data-theme")).toBe("dark");
  });

  it("sin storage (bloqueado) no tira", () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(() => runHeadScript(kapiThemeScript())).not.toThrow();
    get.mockRestore();
  });

  it("escapa el namespace: no se puede cerrar el <script>", () => {
    const code = kapiThemeScript({ namespace: '</script><script>alert(1)</script>"' });
    expect(code).not.toContain("</script>");
    expect(() => new Function(code)).not.toThrow();
  });
});

describe("app sólo de cliente (createRoot): sin cambios", () => {
  it("el primer render ya ve el tema guardado (sin flash)", () => {
    localStorage.setItem("kapi:theme", "dark");
    const renders: string[] = [];
    const Probe = () => {
      renders.push(useKapiTheme().theme);
      return null;
    };
    const container = document.body.appendChild(document.createElement("div"));
    const r = createRoot(container);
    roots.push(r);
    act(() =>
      r.render(
        <KapiShell>
          <Probe />
        </KapiShell>
      )
    );
    expect(renders[0]).toBe("dark");
    expect(renders).not.toContain("light");
    expect(root(container).getAttribute("data-theme")).toBe("dark");
  });

  it("useMediaQuery y usePersistentState leen en el primer render", () => {
    setMediaMatches({ "(min-width: 1px)": true });
    localStorage.setItem("filtro", JSON.stringify({ v: 1, data: "activos" }));
    const seen: string[] = [];
    const Probe = () => {
      const m = useMediaQuery("(min-width: 1px)");
      const [v] = usePersistentState("filtro", "todos");
      seen.push(`${m}/${v}`);
      return null;
    };
    const r = createRoot(document.body.appendChild(document.createElement("div")));
    roots.push(r);
    act(() => r.render(<Probe />));
    expect(seen[0]).toBe("true/activos");
  });
});
