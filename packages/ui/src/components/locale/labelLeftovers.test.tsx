import { act, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard";
import { KapiTable } from "../data/KapiTable";
import { KapiTag } from "../display/KapiTag";
import { KapiBulkBar } from "../feedback/KapiBulkBar";
import { KapiToastContainer } from "../feedback/KapiToastContainer";
import { kapiToast, toastStore } from "../feedback/toastStore";
import { KapiUnsavedBar } from "../feedback/KapiUnsavedBar";
import { KapiAutocomplete } from "../inputs/KapiAutocomplete";
import { KapiFileUpload } from "../inputs/KapiFileUpload";
import { KapiSelect } from "../inputs/KapiSelect";
import { KapiContextSlot } from "../layout/KapiContextSlot";
import { KapiCollapsiblePanel } from "../navigation/KapiCollapsiblePanel";
import { KapiContextPanel } from "../navigation/KapiContextPanel";
import { KapiFilterChips } from "../navigation/KapiFilterChips";
import { KapiCanvasForm } from "../overlays/KapiCanvasForm";
import { KapiCommandPalette } from "../overlays/KapiCommandPalette";
import { KapiConfirm } from "../overlays/KapiConfirm";
import { KapiModal } from "../overlays/KapiModal";
import { KapiOffcanvas } from "../overlays/KapiOffcanvas";
import { KapiShapeSheet } from "../overlays/KapiShapeSheet";
import { KapiSplitModal } from "../overlays/KapiSplitModal";
import { KapiLocaleProvider } from "./KapiLocaleProvider";
import type { KapiLabelOverrides } from "./labelRegistry";

const EN: KapiLabelOverrides = {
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
  renderKapi(
    <KapiLocaleProvider locale="en" labels={EN}>
      {node}
    </KapiLocaleProvider>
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
  it("KapiTag remove", () => {
    const { unmount } = inEn(<KapiTag onRemove={() => {}}>Ana</KapiTag>);
    expect(button("Remove")).toBeInTheDocument();
    unmount();
    inEn(
      <KapiTag onRemove={() => {}} removeLabel="Quitar Ana">
        Ana
      </KapiTag>
    );
    expect(button("Quitar Ana")).toBeInTheDocument();
  });

  it("KapiBulkBar clear and KapiUnsavedBar discard/save", () => {
    const { unmount } = inEn(
      <>
        <KapiBulkBar count={2} onClear={() => {}} />
        <KapiUnsavedBar count={1} onDiscard={() => {}} onSave={() => {}} />
      </>
    );
    expect(button("Clear")).toBeInTheDocument();
    expect(button("Discard")).toBeInTheDocument();
    expect(button("Save")).toBeInTheDocument();
    unmount();
    inEn(
      <>
        <KapiBulkBar count={2} onClear={() => {}} clearLabel="Vaciar" />
        <KapiUnsavedBar count={1} onDiscard={() => {}} onSave={() => {}} saveLabel="Grabar" />
      </>
    );
    expect(button("Vaciar")).toBeInTheDocument();
    expect(button("Grabar")).toBeInTheDocument();
  });

  it("KapiConfirm cancel and variant confirm label", () => {
    const { unmount } = inEn(
      <KapiConfirm open tone="danger" title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />
    );
    expect(button("Cancel")).toBeInTheDocument();
    expect(button("Delete")).toBeInTheDocument();
    unmount();
    inEn(
      <KapiConfirm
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

  it("KapiTable empty/loading; emptyMessage wins and null renders nothing", () => {
    const columns = [{ key: "n", label: "N" }];
    const first = inEn(<KapiTable columns={columns} rows={[]} />);
    expect(screen.getByText("No rows")).toBeInTheDocument();
    first.unmount();
    const second = inEn(<KapiTable columns={columns} rows={[]} loading loadingRows={0} />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    second.unmount();
    const third = inEn(<KapiTable columns={columns} rows={[]} emptyMessage="Vacío" />);
    expect(screen.getByText("Vacío")).toBeInTheDocument();
    third.unmount();
    const { container } = inEn(<KapiTable columns={columns} rows={[]} emptyMessage={null} />);
    expect(container.querySelector(".kapi-table-state")).toHaveTextContent(/^$/);
  });

  it("KapiCanvasForm submit/cancel", () => {
    const { unmount } = inEn(<KapiCanvasForm open title="Edit" onClose={() => {}} onSubmit={() => {}} />);
    expect(button("Save")).toBeInTheDocument();
    expect(button("Cancel")).toBeInTheDocument();
    unmount();
    inEn(<KapiCanvasForm open title="Edit" onClose={() => {}} onSubmit={() => {}} submitLabel="Crear" />);
    expect(button("Crear")).toBeInTheDocument();
  });

  it("KapiShapeSheet open label", () => {
    const { unmount } = inEn(<KapiShapeSheet title="Quick">Hi</KapiShapeSheet>);
    expect(button("Open")).toBeInTheDocument();
    unmount();
    inEn(
      <KapiShapeSheet title="Quick" label="Abrir rápido">
        Hi
      </KapiShapeSheet>
    );
    expect(button("Abrir rápido")).toBeInTheDocument();
  });

  it("close labels: KapiModal, KapiSplitModal, KapiOffcanvas, KapiToastContainer", () => {
    const modal = inEn(<KapiModal open title="M" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    modal.unmount();
    const own = inEn(<KapiModal open title="M" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    own.unmount();
    const split = inEn(<KapiSplitModal open title="S" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    split.unmount();
    const offc = inEn(<KapiOffcanvas open title="O" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    offc.unmount();

    inEn(<KapiToastContainer />);
    act(() => {
      kapiToast.info("Hola", 60_000);
    });
    expect(button("Close")).toBeInTheDocument();
  });

  it("KapiCommandPalette placeholder/empty/footer; old props win", () => {
    const { unmount } = inEn(<KapiCommandPalette open onClose={() => {}} groups={[]} />);
    expect(screen.getByPlaceholderText("Search…")).toBeInTheDocument();
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
    expect(screen.getByText("Esc to close")).toBeInTheDocument();
    unmount();
    const { container } = inEn(
      <KapiCommandPalette open onClose={() => {}} groups={[]} placeholder="Ir a…" footerHint={null} />
    );
    expect(screen.getByPlaceholderText("Ir a…")).toBeInTheDocument();
    expect(container.ownerDocument.querySelector(".kapi-cmdk__foot")).toBeNull();
  });

  it("KapiAutocomplete no results; noResultsText wins", async () => {
    const first = inEn(<KapiAutocomplete aria-label="A" value="" onChange={() => {}} options={[]} />);
    await first.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("No matches")).toBeInTheDocument();
    first.unmount();
    const second = inEn(
      <KapiAutocomplete aria-label="A" value="" onChange={() => {}} options={[]} emptyMessage="Nada" />
    );
    await second.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Nada")).toBeInTheDocument();
  });

  it("KapiFileUpload hint and KapiSelect placeholder", () => {
    const { unmount } = inEn(
      <>
        <KapiFileUpload />
        <KapiSelect aria-label="S" options={[]} />
      </>
    );
    expect(screen.getByText("PDF only")).toBeInTheDocument();
    expect(screen.getAllByText("Pick one").length).toBeGreaterThan(0);
    unmount();
    inEn(
      <>
        <KapiFileUpload hint="Solo PDF" />
        <KapiSelect aria-label="S" options={[]} placeholder="Elegir" />
      </>
    );
    expect(screen.getByText("Solo PDF")).toBeInTheDocument();
    expect(screen.getAllByText("Elegir").length).toBeGreaterThan(0);
  });

  it("KapiFilterChips group name; aria-label wins", () => {
    const { unmount } = inEn(<KapiFilterChips items={[]} value="" onChange={() => {}} />);
    expect(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
    unmount();
    inEn(<KapiFilterChips items={[]} value="" onChange={() => {}} aria-label="Estado" />);
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
  });

  it("panels: region names and fold buttons; aria-label and collapseLabel win", () => {
    const ctx = inEn(<KapiContextPanel title="T" onCollapsedChange={() => {}} sections={[]} />);
    expect(screen.getByRole("complementary", { name: "Context" })).toBeInTheDocument();
    expect(button("Collapse")).toBeInTheDocument();
    ctx.unmount();
    const side = inEn(<KapiCollapsiblePanel>Body</KapiCollapsiblePanel>);
    expect(screen.getByRole("complementary", { name: "Side panel" })).toBeInTheDocument();
    expect(button("Collapse side")).toBeInTheDocument();
    side.unmount();
    const slot = inEn(
      // Título que NO es texto: ahí el nombre de la región sale de `labels`, que es lo que este
      // test cuida. Con un título de texto el nombre accesible es ESE texto, para que quien usa
      // lector oiga lo mismo que se lee — lo fija `KapiContextSlot.test.tsx`.
      <KapiContextSlot title={<span aria-hidden="true">▣</span>} defaultOpen>
        Body
      </KapiContextSlot>
    );
    expect(screen.getByRole("complementary", { name: "Context slot" })).toBeInTheDocument();
    slot.unmount();
    inEn(
      <KapiCollapsiblePanel aria-label="Filtros" collapseLabel="Cerrar filtros">
        Body
      </KapiCollapsiblePanel>
    );
    expect(screen.getByRole("complementary", { name: "Filtros" })).toBeInTheDocument();
    expect(button("Cerrar filtros")).toBeInTheDocument();
  });

  it("useUnsavedGuard dialog copy; options win", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiLocaleProvider labels={EN}>{children}</KapiLocaleProvider>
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
  it("KapiSelect noOptions/loading; noOptionsMessage/loadingMessage win", async () => {
    const first = inEn(<KapiSelect aria-label="S" options={[]} />);
    await first.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("No options")).toBeInTheDocument();
    first.unmount();
    const second = inEn(<KapiSelect aria-label="S" options={[]} loading />);
    await second.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Loading options")).toBeInTheDocument();
    second.unmount();
    const third = inEn(<KapiSelect aria-label="S" options={[]} emptyMessage="Nada" />);
    await third.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Nada")).toBeInTheDocument();
    third.unmount();
    const fourth = inEn(<KapiSelect aria-label="S" options={[]} loading loadingMessage="Esperá" />);
    await fourth.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Esperá")).toBeInTheDocument();
  });

  it("KapiAutocomplete loading; loadingText wins", async () => {
    const pending = () => new Promise<string[]>(() => {});
    const first = inEn(
      <KapiAutocomplete aria-label="A" value="a" onChange={() => {}} loadOptions={pending} loadDelay={0} />
    );
    await first.user.click(screen.getByRole("combobox"));
    expect(await screen.findByText("Searching…")).toBeInTheDocument();
    first.unmount();
    const second = inEn(
      <KapiAutocomplete
        aria-label="A"
        value="a"
        onChange={() => {}}
        loadOptions={pending}
        loadDelay={0}
        loadingMessage="Cargando"
      />
    );
    await second.user.click(screen.getByRole("combobox"));
    expect(await screen.findByText("Cargando")).toBeInTheDocument();
  });

  it("KapiCommandPalette: emptyLabel wins over commandPalette.empty", () => {
    inEn(<KapiCommandPalette open onClose={() => {}} groups={[]} emptyMessage="Nada por acá" />);
    expect(screen.getByText("Nada por acá")).toBeInTheDocument();
    expect(screen.queryByText("Nothing found")).toBeNull();
  });

  it("closeLabel wins over offcanvas/toast/splitModal close", () => {
    const offc = inEn(<KapiOffcanvas open title="O" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    offc.unmount();
    const split = inEn(<KapiSplitModal open title="S" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    split.unmount();
    inEn(<KapiToastContainer closeLabel="Salir" />);
    act(() => {
      kapiToast.info("Hola", 60_000);
    });
    expect(button("Salir")).toBeInTheDocument();
  });

  it("KapiContextSlot: aria-label wins over contextSlot.region", () => {
    inEn(
      <KapiContextSlot title="Slot" defaultOpen aria-label="Módulo">
        Body
      </KapiContextSlot>
    );
    expect(screen.getByRole("complementary", { name: "Módulo" })).toBeInTheDocument();
  });
});

describe("brand-new keys: the component `labels` prop beats the provider", () => {
  it("KapiTag, KapiModal, KapiConfirm", () => {
    const tag = inEn(
      <KapiTag onRemove={() => {}} labels={{ remove: "Sacar" }}>
        Ana
      </KapiTag>
    );
    expect(button("Sacar")).toBeInTheDocument();
    tag.unmount();
    const modal = inEn(<KapiModal open title="M" onClose={() => {}} labels={{ close: "Salir" }} />);
    expect(button("Salir")).toBeInTheDocument();
    modal.unmount();
    inEn(
      <KapiConfirm
        open
        // Pisa el label `danger`, así que tiene que ser la variante que lo usa: con el default
        // neutro el botón saldría de `labels.question` y el override no probaría nada.
        tone="danger"
        title="¿Borrar?"
        labels={{ cancel: "Volver", danger: "Borrar" }}
        onConfirm={() => {}}
        onClose={() => {}}
      />
    );
    expect(button("Volver")).toBeInTheDocument();
    expect(button("Borrar")).toBeInTheDocument();
  });

  it("KapiToastContainer", () => {
    inEn(<KapiToastContainer labels={{ close: "Salir" }} />);
    act(() => {
      kapiToast.info("Hola", 60_000);
    });
    expect(button("Salir")).toBeInTheDocument();
  });

  it("KapiCommandPalette and KapiFilterChips", () => {
    const palette = inEn(
      <KapiCommandPalette
        open
        onClose={() => {}}
        groups={[]}
        labels={{ placeholder: "Ir a…", empty: "Nada" }}
      />
    );
    expect(screen.getByPlaceholderText("Ir a…")).toBeInTheDocument();
    expect(screen.getByText("Nada")).toBeInTheDocument();
    palette.unmount();
    inEn(<KapiFilterChips items={[]} value="" onChange={() => {}} labels={{ group: "Estados" }} />);
    expect(screen.getByRole("group", { name: "Estados" })).toBeInTheDocument();
  });

  it("KapiAutocomplete", async () => {
    const { user } = inEn(
      <KapiAutocomplete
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

  it("KapiCollapsiblePanel", () => {
    inEn(
      <KapiCollapsiblePanel labels={{ region: "Lateral", collapse: "Plegar" }}>Body</KapiCollapsiblePanel>
    );
    expect(screen.getByRole("complementary", { name: "Lateral" })).toBeInTheDocument();
    expect(button("Plegar")).toBeInTheDocument();
  });
});
