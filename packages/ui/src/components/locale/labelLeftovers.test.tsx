import { act, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderSuave } from "../../test/renderSuave";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard";
import { CapyTable } from "../data/CapyTable";
import { CapyTag } from "../display/CapyTag";
import { CapyBulkBar } from "../feedback/CapyBulkBar";
import { CapyToastContainer } from "../feedback/CapyToastContainer";
import { capyToast, toastStore } from "../feedback/toastStore";
import { CapyUnsavedBar } from "../feedback/CapyUnsavedBar";
import { CapyAutocomplete } from "../inputs/CapyAutocomplete";
import { CapyFileUpload } from "../inputs/CapyFileUpload";
import { CapySelect } from "../inputs/CapySelect";
import { CapyContextSlot } from "../layout/CapyContextSlot";
import { CapyCollapsiblePanel } from "../navigation/CapyCollapsiblePanel";
import { CapyContextPanel } from "../navigation/CapyContextPanel";
import { CapyFilterChips } from "../navigation/CapyFilterChips";
import { CapyCanvasForm } from "../overlays/CapyCanvasForm";
import { CapyCommandPalette } from "../overlays/CapyCommandPalette";
import { CapyConfirm } from "../overlays/CapyConfirm";
import { CapyModal } from "../overlays/CapyModal";
import { CapyOffcanvas } from "../overlays/CapyOffcanvas";
import { CapyShapeSheet } from "../overlays/CapyShapeSheet";
import { CapySplitModal } from "../overlays/CapySplitModal";
import { CapyLocaleProvider } from "./CapyLocaleProvider";
import type { CapyLabelOverrides } from "./labelRegistry";

const EN: CapyLabelOverrides = {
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
  unsavedGuard: { title: "Unsaved changes", stay: "Stay" }
};

const inEn = (node: ReactNode) =>
  renderSuave(
    <CapyLocaleProvider locale="en" labels={EN}>
      {node}
    </CapyLocaleProvider>
  );

const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("locale leftovers: provider overrides, the old props still win", () => {
  it("CapyTag remove", () => {
    const { unmount } = inEn(<CapyTag onRemove={() => {}}>Ana</CapyTag>);
    expect(button("Remove")).toBeInTheDocument();
    unmount();
    inEn(
      <CapyTag onRemove={() => {}} removeLabel="Quitar Ana">
        Ana
      </CapyTag>
    );
    expect(button("Quitar Ana")).toBeInTheDocument();
  });

  it("CapyBulkBar clear and CapyUnsavedBar discard/save", () => {
    const { unmount } = inEn(
      <>
        <CapyBulkBar count={2} onClear={() => {}} />
        <CapyUnsavedBar count={1} onDiscard={() => {}} onSave={() => {}} />
      </>
    );
    expect(button("Clear")).toBeInTheDocument();
    expect(button("Discard")).toBeInTheDocument();
    expect(button("Save")).toBeInTheDocument();
    unmount();
    inEn(
      <>
        <CapyBulkBar count={2} onClear={() => {}} clearLabel="Vaciar" />
        <CapyUnsavedBar count={1} onDiscard={() => {}} onSave={() => {}} saveLabel="Grabar" />
      </>
    );
    expect(button("Vaciar")).toBeInTheDocument();
    expect(button("Grabar")).toBeInTheDocument();
  });

  it("CapyConfirm cancel and variant confirm label", () => {
    const { unmount } = inEn(<CapyConfirm open title="¿Borrar?" onConfirm={() => {}} onCancel={() => {}} />);
    expect(button("Cancel")).toBeInTheDocument();
    expect(button("Delete")).toBeInTheDocument();
    unmount();
    inEn(
      <CapyConfirm
        open
        title="¿Borrar?"
        cancelLabel="Volver"
        confirmLabel="Borrar"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(button("Volver")).toBeInTheDocument();
    expect(button("Borrar")).toBeInTheDocument();
  });

  it("CapyTable empty/loading; emptyMessage wins and null renders nothing", () => {
    const columns = [{ key: "n", label: "N" }];
    const first = inEn(<CapyTable columns={columns} rows={[]} />);
    expect(screen.getByText("No rows")).toBeInTheDocument();
    first.unmount();
    const second = inEn(<CapyTable columns={columns} rows={[]} loading loadingRows={0} />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    second.unmount();
    const third = inEn(<CapyTable columns={columns} rows={[]} emptyMessage="Vacío" />);
    expect(screen.getByText("Vacío")).toBeInTheDocument();
    third.unmount();
    const { container } = inEn(<CapyTable columns={columns} rows={[]} emptyMessage={null} />);
    expect(container.querySelector(".capy-table-state")).toHaveTextContent(/^$/);
  });

  it("CapyCanvasForm submit/cancel", () => {
    const { unmount } = inEn(<CapyCanvasForm open title="Edit" onClose={() => {}} onSubmit={() => {}} />);
    expect(button("Save")).toBeInTheDocument();
    expect(button("Cancel")).toBeInTheDocument();
    unmount();
    inEn(<CapyCanvasForm open title="Edit" onClose={() => {}} onSubmit={() => {}} submitLabel="Crear" />);
    expect(button("Crear")).toBeInTheDocument();
  });

  it("CapyShapeSheet open label", () => {
    const { unmount } = inEn(<CapyShapeSheet title="Quick">Hi</CapyShapeSheet>);
    expect(button("Open")).toBeInTheDocument();
    unmount();
    inEn(
      <CapyShapeSheet title="Quick" label="Abrir rápido">
        Hi
      </CapyShapeSheet>
    );
    expect(button("Abrir rápido")).toBeInTheDocument();
  });

  it("close labels: CapyModal, CapySplitModal, CapyOffcanvas, CapyToastContainer", () => {
    const modal = inEn(<CapyModal title="M" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    modal.unmount();
    const own = inEn(<CapyModal title="M" onClose={() => {}} closeLabel="Salir" />);
    expect(button("Salir")).toBeInTheDocument();
    own.unmount();
    const split = inEn(<CapySplitModal title="S" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    split.unmount();
    const offc = inEn(<CapyOffcanvas open title="O" onClose={() => {}} />);
    expect(button("Close")).toBeInTheDocument();
    offc.unmount();

    inEn(<CapyToastContainer />);
    act(() => {
      capyToast.info("Hola", 60_000);
    });
    expect(button("Close")).toBeInTheDocument();
    act(() => {
      toastStore.getSnapshot().forEach((t) => toastStore.remove(t.id));
    });
  });

  it("CapyCommandPalette placeholder/empty/footer; old props win", () => {
    const { unmount } = inEn(<CapyCommandPalette open onClose={() => {}} groups={[]} />);
    expect(screen.getByPlaceholderText("Search…")).toBeInTheDocument();
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
    expect(screen.getByText("Esc to close")).toBeInTheDocument();
    unmount();
    const { container } = inEn(
      <CapyCommandPalette open onClose={() => {}} groups={[]} placeholder="Ir a…" footerHint={null} />
    );
    expect(screen.getByPlaceholderText("Ir a…")).toBeInTheDocument();
    expect(container.ownerDocument.querySelector(".capy-cmdk__foot")).toBeNull();
  });

  it("CapyAutocomplete no results; noResultsText wins", async () => {
    const first = inEn(<CapyAutocomplete aria-label="A" value="" onChange={() => {}} options={[]} />);
    await first.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("No matches")).toBeInTheDocument();
    first.unmount();
    const second = inEn(
      <CapyAutocomplete aria-label="A" value="" onChange={() => {}} options={[]} noResultsText="Nada" />
    );
    await second.user.click(screen.getByRole("combobox"));
    expect(screen.getByText("Nada")).toBeInTheDocument();
  });

  it("CapyFileUpload hint and CapySelect placeholder", () => {
    const { unmount } = inEn(
      <>
        <CapyFileUpload />
        <CapySelect aria-label="S" options={[]} />
      </>
    );
    expect(screen.getByText("PDF only")).toBeInTheDocument();
    expect(screen.getAllByText("Pick one").length).toBeGreaterThan(0);
    unmount();
    inEn(
      <>
        <CapyFileUpload hint="Solo PDF" />
        <CapySelect aria-label="S" options={[]} placeholder="Elegir" />
      </>
    );
    expect(screen.getByText("Solo PDF")).toBeInTheDocument();
    expect(screen.getAllByText("Elegir").length).toBeGreaterThan(0);
  });

  it("CapyFilterChips group name; ariaLabel wins", () => {
    const { unmount } = inEn(<CapyFilterChips items={[]} value="" onChange={() => {}} />);
    expect(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
    unmount();
    inEn(<CapyFilterChips items={[]} value="" onChange={() => {}} ariaLabel="Estado" />);
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
  });

  it("panels: region names and fold buttons; aria-label and collapseLabel win", () => {
    const ctx = inEn(<CapyContextPanel title="T" onCollapse={() => {}} sections={[]} />);
    expect(screen.getByRole("complementary", { name: "Context" })).toBeInTheDocument();
    expect(button("Collapse")).toBeInTheDocument();
    ctx.unmount();
    const side = inEn(<CapyCollapsiblePanel>Body</CapyCollapsiblePanel>);
    expect(screen.getByRole("complementary", { name: "Side panel" })).toBeInTheDocument();
    expect(button("Collapse side")).toBeInTheDocument();
    side.unmount();
    const slot = inEn(
      <CapyContextSlot title="Slot" defaultOpen>
        Body
      </CapyContextSlot>
    );
    expect(screen.getByRole("complementary", { name: "Context slot" })).toBeInTheDocument();
    slot.unmount();
    inEn(
      <CapyCollapsiblePanel aria-label="Filtros" collapseLabel="Cerrar filtros">
        Body
      </CapyCollapsiblePanel>
    );
    expect(screen.getByRole("complementary", { name: "Filtros" })).toBeInTheDocument();
    expect(button("Cerrar filtros")).toBeInTheDocument();
  });

  it("useUnsavedGuard dialog copy; options win", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <CapyLocaleProvider labels={EN}>{children}</CapyLocaleProvider>
    );
    const { result } = renderHook(() => useUnsavedGuard(true), { wrapper });
    expect(result.current.dialogProps.title).toBe("Unsaved changes");
    expect(result.current.dialogProps.cancelLabel).toBe("Stay");
    expect(result.current.dialogProps.confirmLabel).toBe("Descartar y salir");
    const own = renderHook(() => useUnsavedGuard(true, { title: "Ojo" }), { wrapper });
    expect(own.result.current.dialogProps.title).toBe("Ojo");
  });
});
