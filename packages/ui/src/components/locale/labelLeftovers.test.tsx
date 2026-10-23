import { act, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard";
import { KapiuaraTable } from "../data/KapiuaraTable";
import { KapiuaraTag } from "../display/KapiuaraTag";
import { KapiuaraBulkBar } from "../feedback/KapiuaraBulkBar";
import { KapiuaraToastContainer } from "../feedback/KapiuaraToastContainer";
import { kapiuaraToast, toastStore } from "../feedback/toastStore";
import { KapiuaraUnsavedBar } from "../feedback/KapiuaraUnsavedBar";
import { KapiuaraAutocomplete } from "../inputs/KapiuaraAutocomplete";
import { KapiuaraFileUpload } from "../inputs/KapiuaraFileUpload";
import { KapiuaraSelect } from "../inputs/KapiuaraSelect";
import { KapiuaraContextSlot } from "../layout/KapiuaraContextSlot";
import { KapiuaraCollapsiblePanel } from "../navigation/KapiuaraCollapsiblePanel";
import { KapiuaraContextPanel } from "../navigation/KapiuaraContextPanel";
import { KapiuaraFilterChips } from "../navigation/KapiuaraFilterChips";
import { KapiuaraCanvasForm } from "../overlays/KapiuaraCanvasForm";
import { KapiuaraCommandPalette } from "../overlays/KapiuaraCommandPalette";
import { KapiuaraConfirm } from "../overlays/KapiuaraConfirm";
import { KapiuaraModal } from "../overlays/KapiuaraModal";
import { KapiuaraOffcanvas } from "../overlays/KapiuaraOffcanvas";
import { KapiuaraShapeSheet } from "../overlays/KapiuaraShapeSheet";
import { KapiuaraSplitModal } from "../overlays/KapiuaraSplitModal";
import { KapiuaraLocaleProvider } from "./KapiuaraLocaleProvider";
import type { KapiuaraLabelOverrides } from "./labelRegistry";

const EN: KapiuaraLabelOverrides = {
  tag: { remove: "Remove" },
  bulkBar: { clear: "Clear" },
  unsavedBar: { discard: "Discard", save: "Save" },
  confirm: { cancel: "Cancel", danger: "Delete" },
  table: { empty: "No rows", loading: "Loading…" },
  canvasForm: { submit: "Save", cancel: "Cancel" },
  shapeSheet: { open: "Open" },
  toast: { close: "Close" },
  modal: { close: "Close" },
  splitModal: { close: "Close" },
  offcanvas: { close: "Close" },
  commandPalette: { placeholder: "Search…", empty: "Nothing found", footerHint: "Esc to close" },
  autocomplete: { noResults: "No matches", loading: "Searching…" },
  fileUpload: { hint: "PDF only" },
  select: { placeholder: "Pick one", noOptions: "No options", loading: "Loading options" },
  filterChips: { group: "Filters" },
  contextPanel: { collapse: "Collapse", expand: "Expand", region: "Context" },
  collapsiblePanel: { collapse: "Collapse side", expand: "Expand side", region: "Side panel" },
  contextSlot: { region: "Context slot" },
  unsavedGuard: { title: "Unsaved changes", stay: "Stay", message: "You will lose them", leave: "Leave" }
};

const inEn = (node: ReactNode) =>
  renderKapiuara(
    <KapiuaraLocaleProvider locale="en" labels={EN}>
      {node}
    </KapiuaraLocaleProvider>
  );

const button = (name: string | RegExp) => screen.getByRole("button", { name });

// `remove` only drops toasts already leaving: dismiss first.
const clearToasts = () =>
  act(() => {
    toastStore.getSnapshot().forEach((t) => {
      toastStore.dismiss(t.id);
      toastStore.remove(t.id);
    });
  });

// In afterEach so a failing assertion never leaks toasts into the next test.
afterEach(clearToasts);

describe("locale leftovers: provider overrides, the old props still win", () => {
  it("KapiuaraTag remove", () => {
    const { unmount } = inEn(<KapiuaraTag onRemove={() => {}}>Ana</KapiuaraTag>);
    expect(button("Remove")).toBeInTheDocument();
    unmount();
    inEn(
      <KapiuaraTag onRemove={() => {}} removeLabel="Quitar Ana">
        Ana
      </KapiuaraTag>
    );
    expect(button("Quitar Ana")).toBeInTheDocument();
  });

  it("KapiuaraBulkBar clear and KapiuaraUnsavedBar discard/save", () => {
    const { unmount } = inEn(
      <>
        <KapiuaraBulkBar count={2} onClear={() => {}} />
        <KapiuaraUnsavedBar count={1} onDiscard={() => {}} onSave={() => {}} />
      </>
    );
    expect(button("Clear")).toBeInTheDocument();
    expect(button("Discard")).toBeInTheDocument();
    expect(button("Save")).toBeInTheDocument();
    unmount();
    inEn(
      <>
        <KapiuaraBulkBar count={2} onClear={() => {}} clearLabel="Vaciar" />
        <KapiuaraUnsavedBar count={1} onDiscard={() => {}} onSave={() => {}} saveLabel="Grabar" />
      </>
    );
    expect(button("Vaciar")).toBeInTheDocument();
    expect(button("Grabar")).toBeInTheDocument();
  });

  it("KapiuaraConfirm cancel and variant confirm label", () => {
    const { unmount } = inEn(
      <KapiuaraConfirm open title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />
    );
    expect(button("Cancel")).toBeInTheDocument();
    expect(button("Delete")).toBeInTheDocument();
    unmount();
    inEn(
      <KapiuaraConfirm
        open
        title="¿Borrar?"
        cancelLabel="Volver"
        confirmLabel="Borrar"
        onConfirm={() => {}}
        onClose={() => {}}
      />
    );
    expect(button("Volver")).toBeInTheDocument();
    expect(button("Borrar")).toBeInTheDocument();
  });

  it("KapiuaraTable empty/loading; emptyMessage wins and null renders nothing", () => {
    const columns = [{ key: "n", label: "N" }];
    const first = inEn(<KapiuaraTable columns={columns} rows={[]} />);
    expect(screen.getByText("No rows")).toBeInTheDocument();
    first.unmount();
    const second = inEn(<KapiuaraTable columns={columns} rows={[]} loading loadingRows={0} />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    second.unmount();
    const third = inEn(<KapiuaraTable columns={columns} rows={[]} emptyMessage="Vacío" />);
    expect(screen.getByText("Vacío")).toBeInTheDocument();
    third.unmount();
    const { container } = inEn(<KapiuaraTable columns={columns} rows={[]} emptyMessage={null} />);
    expect(container.querySelector(".kapiuara-table-state")).toHaveTextContent(/^$/);
  });

  it("KapiuaraCanvasForm submit/cancel", () => {
    const { unmount } = inEn(<KapiuaraCanvasForm open title="Edit" onClose={() => {}} onSubmit={() => {}} />);
    expect(button("Save")).toBeInTheDocument();
    expect(button("Cancel")).toBeInTheDocument();
    unmount();
    inEn(<KapiuaraCanvasForm open title="Edit" onClose={() => {}} onSubmit={() => {}} submitLabel="Crear" />);
    expect(button("Crear")).toBeInTheDocument();
  });

  it("KapiuaraShapeSheet open label", () => {
    const { unmount } = inEn(<KapiuaraShapeSheet title="Quick">Hi</KapiuaraShapeSheet>);
    expect(button("Open")).toBeInTheDocument();
    unmount();
    inEn(
      <KapiuaraShapeSheet title="Quick" label="Abrir rápido">
        Hi
      </KapiuaraShapeSheet>
    );
    expect(button("Abrir rápido")).toBeInTheDocument();
  });

  it("close labels: KapiuaraModal, KapiuaraSplitModal, KapiuaraOffcanvas, KapiuaraToastContainer", () => {
    const modal = inEn(<KapiuaraModal open title="M" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    modal.unmount();
    const own = inEn(<KapiuaraModal open title="M" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    own.unmount();
    const split = inEn(<KapiuaraSplitModal open title="S" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    split.unmount();
    const offc = inEn(<KapiuaraOffcanvas open title="O" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    offc.unmount();

    inEn(<KapiuaraToastContainer />);
    act(() => {
      kapiuaraToast.info("Hola", 60_000);
    });
    expect(button("Close")).toBeInTheDocument();
  });

  it("KapiuaraCommandPalette placeholder/empty/footer; old props win", () => {
    const { unmount } = inEn(<KapiuaraCommandPalette open onClose={() => {}} groups={[]} />);
    expect(screen.getByPlaceholderText("Search…")).toBeInTheDocument();
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
    expect(screen.getByText("Esc to close")).toBeInTheDocument();
    unmount();
    const { container } = inEn(
      <KapiuaraCommandPalette open onClose={() => {}} groups={[]} placeholder="Ir a…" footerHint={null} />
    );
    expect(screen.getByPlaceholderText("Ir a…")).toBeInTheDocument();
    expect(container.ownerDocument.querySelector(".kapiuara-cmdk__foot")).toBeNull();
  });

  it("KapiuaraAutocomplete no results; noResultsText wins", async () => {
    const first = inEn(<KapiuaraAutocomplete aria-label="A" value="" onChange={() => {}} options={[]} />);
    await first.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("No matches")).toBeInTheDocument();
    first.unmount();
    const second = inEn(
      <KapiuaraAutocomplete aria-label="A" value="" onChange={() => {}} options={[]} noResultsText="Nada" />
    );
    await second.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Nada")).toBeInTheDocument();
  });

  it("KapiuaraFileUpload hint and KapiuaraSelect placeholder", () => {
    const { unmount } = inEn(
      <>
        <KapiuaraFileUpload />
        <KapiuaraSelect aria-label="S" options={[]} />
      </>
    );
    expect(screen.getByText("PDF only")).toBeInTheDocument();
    expect(screen.getAllByText("Pick one").length).toBeGreaterThan(0);
    unmount();
    inEn(
      <>
        <KapiuaraFileUpload hint="Solo PDF" />
        <KapiuaraSelect aria-label="S" options={[]} placeholder="Elegir" />
      </>
    );
    expect(screen.getByText("Solo PDF")).toBeInTheDocument();
    expect(screen.getAllByText("Elegir").length).toBeGreaterThan(0);
  });

  it("KapiuaraFilterChips group name; aria-label wins", () => {
    const { unmount } = inEn(<KapiuaraFilterChips items={[]} value="" onChange={() => {}} />);
    expect(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
    unmount();
    inEn(<KapiuaraFilterChips items={[]} value="" onChange={() => {}} aria-label="Estado" />);
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
  });

  it("panels: region names and fold buttons; aria-label and collapseLabel win", () => {
    const ctx = inEn(<KapiuaraContextPanel title="T" onCollapsedChange={() => {}} sections={[]} />);
    expect(screen.getByRole("complementary", { name: "Context" })).toBeInTheDocument();
    expect(button("Collapse")).toBeInTheDocument();
    ctx.unmount();
    const side = inEn(<KapiuaraCollapsiblePanel>Body</KapiuaraCollapsiblePanel>);
    expect(screen.getByRole("complementary", { name: "Side panel" })).toBeInTheDocument();
    expect(button("Collapse side")).toBeInTheDocument();
    side.unmount();
    const slot = inEn(
      <KapiuaraContextSlot title="Slot" defaultOpen>
        Body
      </KapiuaraContextSlot>
    );
    expect(screen.getByRole("complementary", { name: "Context slot" })).toBeInTheDocument();
    slot.unmount();
    inEn(
      <KapiuaraCollapsiblePanel aria-label="Filtros" collapseLabel="Cerrar filtros">
        Body
      </KapiuaraCollapsiblePanel>
    );
    expect(screen.getByRole("complementary", { name: "Filtros" })).toBeInTheDocument();
    expect(button("Cerrar filtros")).toBeInTheDocument();
  });

  it("useUnsavedGuard dialog copy; options win", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiuaraLocaleProvider labels={EN}>{children}</KapiuaraLocaleProvider>
    );
    const { result } = renderHook(() => useUnsavedGuard(true), { wrapper });
    expect(result.current.dialogProps.title).toBe("Unsaved changes");
    expect(result.current.dialogProps.cancelLabel).toBe("Stay");
    expect(result.current.dialogProps.message).toBe("You will lose them");
    expect(result.current.dialogProps.confirmLabel).toBe("Leave");
    const own = renderHook(() => useUnsavedGuard(true, { title: "Ojo" }), { wrapper });
    expect(own.result.current.dialogProps.title).toBe("Ojo");
  });
});

describe("locale leftovers: remaining fields and old props", () => {
  it("KapiuaraSelect noOptions/loading; noOptionsMessage/loadingMessage win", async () => {
    const first = inEn(<KapiuaraSelect aria-label="S" options={[]} />);
    await first.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("No options")).toBeInTheDocument();
    first.unmount();
    const second = inEn(<KapiuaraSelect aria-label="S" options={[]} loading />);
    await second.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Loading options")).toBeInTheDocument();
    second.unmount();
    const third = inEn(<KapiuaraSelect aria-label="S" options={[]} noOptionsMessage="Nada" />);
    await third.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Nada")).toBeInTheDocument();
    third.unmount();
    const fourth = inEn(<KapiuaraSelect aria-label="S" options={[]} loading loadingMessage="Esperá" />);
    await fourth.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Esperá")).toBeInTheDocument();
  });

  it("KapiuaraAutocomplete loading; loadingText wins", async () => {
    const pending = () => new Promise<string[]>(() => {});
    const first = inEn(
      <KapiuaraAutocomplete
        aria-label="A"
        value="a"
        onChange={() => {}}
        loadOptions={pending}
        debounceMs={0}
      />
    );
    await first.user.click(screen.getByRole("combobox"));
    expect(await screen.findByText("Searching…")).toBeInTheDocument();
    first.unmount();
    const second = inEn(
      <KapiuaraAutocomplete
        aria-label="A"
        value="a"
        onChange={() => {}}
        loadOptions={pending}
        debounceMs={0}
        loadingText="Cargando"
      />
    );
    await second.user.click(screen.getByRole("combobox"));
    expect(await screen.findByText("Cargando")).toBeInTheDocument();
  });

  it("KapiuaraCommandPalette: emptyLabel wins over commandPalette.empty", () => {
    inEn(<KapiuaraCommandPalette open onClose={() => {}} groups={[]} emptyLabel="Nada por acá" />);
    expect(screen.getByText("Nada por acá")).toBeInTheDocument();
    expect(screen.queryByText("Nothing found")).toBeNull();
  });

  it("closeLabel wins over offcanvas/toast/splitModal close", () => {
    const offc = inEn(<KapiuaraOffcanvas open title="O" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    offc.unmount();
    const split = inEn(<KapiuaraSplitModal open title="S" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    split.unmount();
    inEn(<KapiuaraToastContainer closeLabel="Salir" />);
    act(() => {
      kapiuaraToast.info("Hola", 60_000);
    });
    expect(button("Salir")).toBeInTheDocument();
  });

  it("KapiuaraContextSlot: aria-label wins over contextSlot.region", () => {
    inEn(
      <KapiuaraContextSlot title="Slot" defaultOpen aria-label="Módulo">
        Body
      </KapiuaraContextSlot>
    );
    expect(screen.getByRole("complementary", { name: "Módulo" })).toBeInTheDocument();
  });
});

describe("brand-new keys: the component `labels` prop beats the provider", () => {
  it("KapiuaraTag, KapiuaraModal, KapiuaraConfirm", () => {
    const tag = inEn(
      <KapiuaraTag onRemove={() => {}} labels={{ remove: "Sacar" }}>
        Ana
      </KapiuaraTag>
    );
    expect(button("Sacar")).toBeInTheDocument();
    tag.unmount();
    const modal = inEn(<KapiuaraModal open title="M" onClose={() => {}} labels={{ close: "Salir" }} />);
    expect(button("Salir")).toBeInTheDocument();
    modal.unmount();
    inEn(
      <KapiuaraConfirm
        open
        title="¿Borrar?"
        labels={{ cancel: "Volver", danger: "Borrar" }}
        onConfirm={() => {}}
        onClose={() => {}}
      />
    );
    expect(button("Volver")).toBeInTheDocument();
    expect(button("Borrar")).toBeInTheDocument();
  });

  it("KapiuaraToastContainer", () => {
    inEn(<KapiuaraToastContainer labels={{ close: "Salir" }} />);
    act(() => {
      kapiuaraToast.info("Hola", 60_000);
    });
    expect(button("Salir")).toBeInTheDocument();
  });

  it("KapiuaraCommandPalette and KapiuaraFilterChips", () => {
    const palette = inEn(
      <KapiuaraCommandPalette
        open
        onClose={() => {}}
        groups={[]}
        labels={{ placeholder: "Ir a…", empty: "Nada" }}
      />
    );
    expect(screen.getByPlaceholderText("Ir a…")).toBeInTheDocument();
    expect(screen.getByText("Nada")).toBeInTheDocument();
    palette.unmount();
    inEn(<KapiuaraFilterChips items={[]} value="" onChange={() => {}} labels={{ group: "Estados" }} />);
    expect(screen.getByRole("group", { name: "Estados" })).toBeInTheDocument();
  });

  it("KapiuaraAutocomplete", async () => {
    const { user } = inEn(
      <KapiuaraAutocomplete
        aria-label="A"
        value=""
        onChange={() => {}}
        options={[]}
        labels={{ noResults: "Nada" }}
      />
    );
    await user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Nada")).toBeInTheDocument();
  });

  it("KapiuaraCollapsiblePanel", () => {
    inEn(
      <KapiuaraCollapsiblePanel labels={{ region: "Lateral", collapse: "Plegar" }}>
        Body
      </KapiuaraCollapsiblePanel>
    );
    expect(screen.getByRole("complementary", { name: "Lateral" })).toBeInTheDocument();
    expect(button("Plegar")).toBeInTheDocument();
  });
});
