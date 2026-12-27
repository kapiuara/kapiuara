import { act, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiVersionHistory, type KapiVersionHistoryProps } from "./KapiVersionHistory";

const NOW = new Date(2026, 5, 10, 12);
const VERSIONS = [
  { id: "v3", label: "Versión 3", author: "Ana", date: new Date(2026, 5, 10, 11), note: "Cambió el asunto" },
  { id: "v2", label: "Versión 2", author: "Luis", date: new Date(2026, 5, 9, 12) },
  { id: "v1", label: "Versión 1", author: "Ana", dateText: "en mayo" }
];
const TEXTS: Record<string, string> = { v3: "Hola\ntres", v2: "Hola\ndos", v1: "Hola\nuno" };
const loadText: KapiVersionHistoryProps["loadText"] = (version) => TEXTS[version.id]!;

const History = (props: Partial<KapiVersionHistoryProps>) => (
  <KapiVersionHistory
    versions={VERSIONS}
    currentId="v3"
    now={NOW}
    loadText={loadText}
    onRestore={() => {}}
    {...props}
  />
);
const button = (name: string) => screen.getByRole("button", { name });
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((ok, no) => {
    resolve = ok;
    reject = no;
  });
  return { promise, resolve, reject };
};

describe("KapiVersionHistory · list", () => {
  it("says who, when and the note of each one, and which is the current", () => {
    renderKapi(<History />);
    const items = within(screen.getByRole("list", { name: "Historial de versiones" })).getAllByRole(
      "listitem"
    );
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Versión 3");
    expect(items[0]).toHaveTextContent("Actual");
    expect(items[0]).toHaveTextContent("Ana");
    expect(items[0]).toHaveTextContent("hace 1 hora");
    expect(items[0]).toHaveTextContent("Cambió el asunto");
    expect(items[0]!.querySelector("time")).toHaveAttribute("datetime");
    expect(items[1]).not.toHaveTextContent("Actual");
    expect(items[2]).toHaveTextContent("en mayo");
  });

  it("offers only what the app can do, and never to restore the current one", () => {
    const { rerender } = renderKapi(<History />);
    expect(screen.queryByRole("button", { name: "Restaurar Versión 3" })).toBeNull();
    expect(button("Restaurar Versión 2")).toBeInTheDocument();
    rerender(<History loadText={undefined} onRestore={undefined} />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<History versions={VERSIONS.slice(0, 1)} />);
    expect(screen.queryByRole("button", { name: /^Comparar/ })).toBeNull();
  });
});

describe("KapiVersionHistory · view", () => {
  it("opens a version with its text, and closing gives the focus back", async () => {
    const { user } = renderKapi(<History />);
    await user.click(button("Ver Versión 2"));
    const dialog = await screen.findByRole("dialog", { name: /Versión 2/ });
    await waitFor(() => expect(dialog).toHaveTextContent("Hola dos"));
    await user.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(button("Ver Versión 2")).toHaveFocus());
  });

  it("lets the app draw the content", async () => {
    const { user } = renderKapi(
      <History renderVersion={(version, text) => <em>{`${version.id}:${text.length}`}</em>} />
    );
    await user.click(button("Ver Versión 1"));
    expect(await screen.findByText("v1:8")).toBeInTheDocument();
  });

  it("waits, and if it fails offers to try again without losing the focus", async () => {
    const first = deferred<string>();
    const load = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce("Ahora sí");
    const { user } = renderKapi(<History loadText={load} />);
    await user.click(button("Ver Versión 2"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Cargando el texto…")).toBeInTheDocument();
    await waitFor(() => expect(load).toHaveBeenCalledOnce());
    expect(load.mock.calls[0]![0]).toBe(VERSIONS[1]);
    expect(load.mock.calls[0]![1].signal).toBeInstanceOf(AbortSignal);
    await act(async () => first.reject(new Error("x")));
    await user.click(await within(dialog).findByRole("button", { name: "Reintentar" }));
    expect(await within(dialog).findByText("Ahora sí")).toBeInTheDocument();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
  });
});

describe("KapiVersionHistory · compare", () => {
  const sides = async () => {
    const dialog = await screen.findByRole("dialog", { name: "Comparar versiones" });
    return {
      dialog,
      before: within(dialog).getByRole("combobox", { name: "Antes" }),
      after: within(dialog).getByRole("combobox", { name: "Después" })
    };
  };

  it("starts against the current one, the older first", async () => {
    const { user } = renderKapi(<History />);
    await user.click(button("Comparar Versión 1"));
    const { dialog, before, after } = await sides();
    expect(before.closest(".kapisel")).toHaveTextContent("Versión 1");
    expect(after.closest(".kapisel")).toHaveTextContent("Versión 3");
    const diff = await within(dialog).findByRole("region", { name: "Diferencias" });
    expect(diff).toHaveTextContent("Quitada:uno");
    expect(diff).toHaveTextContent("Agregada:tres");
  });

  it("the current one starts against the previous", async () => {
    const { user } = renderKapi(<History />);
    await user.click(button("Comparar Versión 3"));
    const { before, after } = await sides();
    expect(before.closest(".kapisel")).toHaveTextContent("Versión 2");
    expect(after.closest(".kapisel")).toHaveTextContent("Versión 3");
  });

  it("changes either side in the dialog", async () => {
    const { user } = renderKapi(<History />);
    await user.click(button("Comparar Versión 1"));
    const { dialog, after } = await sides();
    await within(dialog).findByRole("region", { name: "Diferencias" });
    await user.click(after);
    await user.click(await screen.findByRole("option", { name: /Versión 2/ }));
    await waitFor(() =>
      expect(within(dialog).getByRole("region", { name: "Diferencias" })).toHaveTextContent("Agregada:dos")
    );
  });

  it("a side that leaves the list while comparing keeps its name and its text", async () => {
    const { user, rerender } = renderKapi(<History />);
    await user.click(button("Comparar Versión 1"));
    const { dialog, before, after } = await sides();
    await within(dialog).findByRole("region", { name: "Diferencias" });
    rerender(<History versions={VERSIONS.slice(1)} currentId="v2" />);
    expect(before.closest(".kapisel")).toHaveTextContent("Versión 1");
    expect(after.closest(".kapisel")).toHaveTextContent("Versión 3");
    expect(within(dialog).getByRole("region", { name: "Diferencias" })).toHaveTextContent("Agregada:tres");
  });
});

describe("KapiVersionHistory · restore", () => {
  it("asks first, and canceling does nothing", async () => {
    const onRestore = vi.fn();
    const { user } = renderKapi(<History onRestore={onRestore} />);
    await user.click(button("Restaurar Versión 2"));
    await screen.findByRole("dialog", { name: "¿Restaurar Versión 2?" });
    await user.click(button("Cancelar"));
    expect(onRestore).not.toHaveBeenCalled();
    await waitFor(() => expect(button("Restaurar Versión 2")).toHaveFocus());
  });

  it("waits for the app inside the dialog, once, and announces it", async () => {
    const work = deferred<void>();
    const onRestore = vi.fn(() => work.promise);
    const { user } = renderKapi(<History onRestore={onRestore} />);
    await user.click(button("Restaurar Versión 2"));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Restaurar" });
    await user.dblClick(confirm);
    expect(onRestore).toHaveBeenCalledExactlyOnceWith(VERSIONS[1]);
    expect(confirm).toHaveAttribute("aria-busy", "true");
    await act(async () => work.resolve());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Se restauró Versión 2")).toHaveAttribute("role", "status");
  });

  it("a failure stays in the dialog, with its reason or a general one, and can be tried again", async () => {
    const onRestore = vi
      .fn()
      .mockRejectedValueOnce(new Error("Otra persona la está editando"))
      .mockRejectedValueOnce(undefined)
      .mockResolvedValueOnce(undefined);
    const { user } = renderKapi(<History onRestore={onRestore} />);
    await user.click(button("Restaurar Versión 2"));
    const dialog = await screen.findByRole("dialog");
    const confirm = () => user.click(within(dialog).getByRole("button", { name: "Restaurar" }));
    await confirm();
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Otra persona la está editando");
    await confirm();
    await waitFor(() => expect(within(dialog).getByRole("alert")).toHaveTextContent("No se pudo restaurar"));
    await confirm();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("a failure does not come back in the next dialog, and a throw counts as one", async () => {
    const onRestore = vi.fn(() => {
      throw new Error("No");
    });
    const { user } = renderKapi(<History onRestore={onRestore} />);
    await user.click(button("Restaurar Versión 2"));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Restaurar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No");
    await user.click(button("Cancelar"));
    await user.click(button("Restaurar Versión 1"));
    await screen.findByRole("dialog", { name: "¿Restaurar Versión 1?" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("the question closes if that version becomes the current one or leaves the list", async () => {
    const onRestore = vi.fn();
    const { user, rerender } = renderKapi(<History onRestore={onRestore} />);
    await user.click(button("Restaurar Versión 2"));
    await screen.findByRole("dialog", { name: "¿Restaurar Versión 2?" });
    rerender(<History onRestore={onRestore} currentId="v2" />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    rerender(<History onRestore={onRestore} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(button("Restaurar Versión 1"));
    await screen.findByRole("dialog", { name: "¿Restaurar Versión 1?" });
    rerender(<History onRestore={onRestore} versions={VERSIONS.filter(({ id }) => id !== "v1")} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onRestore).not.toHaveBeenCalled();
  });

  it("the focus does not fall on <body> when the restored one is now the current", async () => {
    const App = () => {
      const [currentId, setCurrentId] = useState("v3");
      return <History currentId={currentId} onRestore={async (version) => setCurrentId(version.id)} />;
    };
    const { user } = renderKapi(<App />);
    await user.click(button("Restaurar Versión 2"));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Restaurar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(button("Ver Versión 2")).toHaveFocus());
  });
});

describe("KapiVersionHistory · loading more and states", () => {
  it("loads more, keeps the focus and says how many came", async () => {
    const App = () => {
      const [count, setCount] = useState(1);
      const [busy, setBusy] = useState(false);
      return (
        <>
          <History
            versions={VERSIONS.slice(0, count)}
            loadingMore={busy}
            hasMore={count < 3}
            onLoadMore={() => setBusy(true)}
          />
          <button onClick={() => (setBusy(false), setCount(3))}>llega</button>
        </>
      );
    };
    const { user } = renderKapi(<App />);
    await user.click(button("Cargar más"));
    expect(button("Cargar más")).toHaveAttribute("aria-busy", "true");
    act(() => button("llega").click());
    expect(screen.getByText("Se cargaron 2 versiones más")).toHaveAttribute("role", "status");
    expect(screen.queryByRole("button", { name: "Cargar más" })).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  it("loading, empty and error with retry", async () => {
    const onRetry = vi.fn();
    const { user, rerender } = renderKapi(<History versions={[]} loading />);
    expect(screen.getByText("Cargando versiones…")).toBeInTheDocument();
    rerender(<History versions={[]} />);
    expect(screen.getByText("Todavía no hay versiones")).toBeInTheDocument();
    rerender(<History versions={[]} emptyMessage="Nada" />);
    expect(screen.getByText("Nada")).toBeInTheDocument();
    rerender(<History versions={[]} error="Sin conexión" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudieron cargar las versiones");
    expect(screen.getByRole("alert")).toHaveTextContent("Sin conexión");
    await user.click(button("Reintentar"));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("an error of «Cargar más» keeps the list and turns its button into the retry", async () => {
    const App = () => {
      const [failed, setFailed] = useState(false);
      return <History onLoadMore={() => setFailed(true)} error={failed} />;
    };
    const { user } = renderKapi(<App />);
    await user.click(button("Cargar más"));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudieron cargar las versiones");
    expect(button("Reintentar")).toHaveFocus();
  });

  it("takes its texts from the provider and from `labels`, and has no axe violations", async () => {
    renderKapi(
      <KapiLocaleProvider labels={{ versionHistory: { view: "View", restore: "Restore" } }}>
        <History labels={{ view: "Open" }} onLoadMore={() => {}} />
      </KapiLocaleProvider>
    );
    expect(button("Open Versión 2")).toBeInTheDocument();
    expect(button("Restore Versión 2")).toBeInTheDocument();
    expect(await axe()).toHaveNoViolations();
  });
});

describe("KapiVersionHistory · what must not repeat or move", () => {
  it("two clicks before the next paint restore once", async () => {
    const onRestore = vi.fn(() => new Promise<void>(() => {}));
    const { user } = renderKapi(<History onRestore={onRestore} />);
    await user.click(button("Restaurar Versión 1"));
    const confirm = within(await screen.findByRole("dialog")).getByRole("button", { name: "Restaurar" });
    act(() => {
      confirm.click();
      confirm.click();
    });
    expect(onRestore).toHaveBeenCalledTimes(1);
  });

  it("a new version on top does not move the focused button to another version", () => {
    const { rerender } = renderKapi(<History />);
    const focused = button("Ver Versión 2");
    act(() => focused.focus());
    rerender(<History versions={[{ id: "v4", label: "Versión 4" }, ...VERSIONS]} />);
    expect(button("Ver Versión 2")).toHaveFocus();
  });

  it("announces only the versions that were asked for", async () => {
    const list = (count: number, loadingMore = false) => (
      <History versions={VERSIONS.slice(0, count)} loadingMore={loadingMore} onLoadMore={() => {}} />
    );
    const { user, rerender } = renderKapi(list(1));
    await user.click(button("Cargar más"));
    rerender(list(1, true));
    rerender(list(2));
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Se cargó 1 versión más");
    rerender(list(3));
    expect(status).toHaveTextContent("Se cargó 1 versión más");
  });
});
