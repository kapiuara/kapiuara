import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { renderSuave } from "../test/renderSuave";
import { CapyAnnotation } from "./display/CapyAnnotation";
import { CapyDescriptionList } from "./display/CapyDescriptionList";
import { CapyTimeline } from "./display/CapyTimeline";
import { CapyBulkBar } from "./feedback/CapyBulkBar";
import { CapyCountdown } from "./feedback/CapyCountdown";
import { CapyOfflineBanner } from "./feedback/CapyOfflineBanner";
import { CapySkeleton } from "./feedback/CapySkeleton";
import { CapyToastContainer } from "./feedback/CapyToastContainer";
import { CapyTour } from "./feedback/CapyTour";
import { CapyUnsavedBar } from "./feedback/CapyUnsavedBar";
import { CapyAccountMenu } from "./layout/CapyAccountMenu";
import { CapyContextSlot } from "./layout/CapyContextSlot";
import { CapyContextPanel } from "./navigation/CapyContextPanel";
import { CapyContextMenu } from "./overlays/CapyContextMenu";
import { CapyPhotoView } from "./overlays/CapyPhotoView";
import { CapyShapeSheet } from "./overlays/CapyShapeSheet";
import { CapyAlert } from "./feedback/CapyAlert";
import { CapyFab } from "./feedback/CapyFab";
import { CapyProgress } from "./feedback/CapyProgress";
import { CapySegmented } from "./inputs/CapySegmented";
import { CapyRail } from "./layout/CapyRail";
import { CapyCollapsiblePanel } from "./navigation/CapyCollapsiblePanel";
import { CapyWizard } from "./navigation/CapyWizard";
import { CapyBreadcrumb } from "./navigation/CapyBreadcrumb";
import { CapyLocaleProvider } from "./locale/CapyLocaleProvider";
import { CapyPanelGroup } from "./navigation/CapyPanelGroup";
import { CapyAccessCard } from "./layout/CapyAccessCard";
import { CapyDivider } from "./layout/CapyDivider";
import { CapyRating } from "./inputs/CapyRating";
import { CapyConfirm } from "./overlays/CapyConfirm";
import { CapyDropdown } from "./overlays/CapyDropdown";
import { CapyLoading } from "./overlays/CapyLoading";
import { CapyMenuButton } from "./overlays/CapyMenuButton";
import { CapyTooltip } from "./overlays/CapyTooltip";
import { CapyPagination } from "./data/CapyPagination";
import { CapyTableFilter } from "./data/CapyTableFilter";
import { CapyFacetedSearch } from "./inputs/CapyFacetedSearch";
import { CapyField } from "./inputs/CapyField";
import { CapyFileUpload } from "./inputs/CapyFileUpload";
import { CapyPageHeader } from "./layout/CapyPageHeader";
import { CapyShell } from "./layout/CapyShell";
import { CapyCanvasForm } from "./overlays/CapyCanvasForm";
import { CapySplitModal } from "./overlays/CapySplitModal";

// Política de passthrough: todo componente acepta className/style/id; los de raíz plana además
// data-*/aria-* y el resto de atributos nativos. Las props propias (rol, ARIA, clases base) no se pisan.
const native = { className: "extra", style: { marginTop: 3 }, id: "pt", "data-testid": "pt" } as const;

const expectRoot = (el: Element | null, baseClass: string) => {
  expect(el).not.toBeNull();
  expect(el).toHaveClass(baseClass, "extra");
  expect(el).toHaveAttribute("id", "pt");
  expect(el).toHaveStyle({ marginTop: "3px" });
};

describe("passthrough nativo: raíz plana (rest completo)", () => {
  it("display/feedback: Timeline, Alert, Progress", () => {
    renderSuave(
      <>
        <CapyTimeline {...native} id="tl" data-testid="tl" items={[{ text: "Alta" }]} />
        <CapyAlert {...native} id="al" data-testid="al" aria-live="off" title="Ojo" />
        <CapyProgress {...native} data-testid="pr" id="pr" value={40} ariaLabel="Avance" />
      </>
    );
    expect(screen.getByTestId("tl")).toHaveClass("capy-timeline", "extra");
    expect(screen.getByTestId("tl").tagName).toBe("OL");
    const alert = screen.getByTestId("al");
    expect(alert).toHaveClass("capy-alert", "extra");
    expect(alert).toHaveAttribute("role", "status");
    expect(alert).toHaveAttribute("aria-live", "off");
    expect(screen.getByTestId("pr")).toHaveAttribute("id", "pr");
    expect(screen.getByRole("progressbar", { name: "Avance" })).toBeInTheDocument();
  });

  it("CapySegmented: data-* y clase en el radiogroup sin perder el rol", () => {
    renderSuave(
      <CapySegmented
        {...native}
        aria-label="Vista"
        items={[
          { id: "a", label: "A" },
          { id: "b", label: "B" }
        ]}
        value="a"
        onChange={() => {}}
      />
    );
    const group = screen.getByRole("radiogroup", { name: "Vista" });
    expectRoot(group, "capy-seg");
    expect(group).toHaveAttribute("data-testid", "pt");
  });

  it("CapyRail, CapyCollapsiblePanel, CapyWizard y CapyDropdown", () => {
    const { unmount } = renderSuave(
      <CapyRail {...native} items={[{ id: "x", label: "Inicio", icon: null }]} />
    );
    expectRoot(screen.getByRole("navigation", { name: "Navegación principal" }), "capy-rail");
    unmount();

    const panel = renderSuave(<CapyCollapsiblePanel {...native}>Contenido</CapyCollapsiblePanel>);
    const aside = screen.getByRole("complementary", { name: "Panel lateral" });
    expectRoot(aside, "capy-cpanel");
    // El ancho propio (--cpanel-w) convive con el style del consumidor.
    expect(aside.style.getPropertyValue("--cpanel-w")).toBe("320px");
    panel.unmount();

    const wizard = renderSuave(<CapyWizard {...native} steps={[{ title: "Uno", content: "Paso" }]} />);
    expectRoot(screen.getByTestId("pt"), "capy-wz");
    wizard.unmount();

    renderSuave(<CapyDropdown {...native} value="Activo" options={["Activo", "Baja"]} onChange={() => {}} />);
    expectRoot(screen.getByTestId("pt"), "capy-dropdown");
  });
});

describe("passthrough nativo: CapyBreadcrumb", () => {
  const items = [{ label: "Inicio", onClick: () => {} }, { label: "Ana" }];

  it("rest completo, ref y nombre por defecto en el <nav>", () => {
    const ref = createRef<HTMLElement>();
    renderSuave(<CapyBreadcrumb {...native} ref={ref} items={items} />);
    const nav = screen.getByRole("navigation", { name: "Ubicación" });
    expectRoot(nav, "capy-breadcrumb");
    expect(nav).toHaveAttribute("data-testid", "pt");
    expect(ref.current).toBe(nav);
  });

  it("nombre: labels del provider < prop labels < aria-label (ariaLabel sigue andando)", () => {
    const { unmount } = renderSuave(
      <CapyLocaleProvider labels={{ breadcrumb: { navigation: "Breadcrumb" } }}>
        <CapyBreadcrumb items={items} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    unmount();

    const second = renderSuave(<CapyBreadcrumb items={items} labels={{ navigation: "Ruta" }} />);
    expect(screen.getByRole("navigation", { name: "Ruta" })).toBeInTheDocument();
    second.unmount();

    const third = renderSuave(
      <CapyBreadcrumb items={items} labels={{ navigation: "Ruta" }} aria-label="Migas" />
    );
    expect(screen.getByRole("navigation", { name: "Migas" })).toBeInTheDocument();
    third.unmount();

    renderSuave(<CapyBreadcrumb items={items} ariaLabel="Viejo" />);
    expect(screen.getByRole("navigation", { name: "Viejo" })).toBeInTheDocument();
  });
});

describe("passthrough nativo: rezagados de la auditoría", () => {
  it("CapyDivider con label: rest en el separador etiquetado", () => {
    renderSuave(<CapyDivider {...native} label="o" />);
    const sep = screen.getByRole("separator");
    expectRoot(sep, "capy-divider-labeled");
    expect(sep).toHaveAttribute("data-testid", "pt");
    expect(sep).toHaveTextContent("o");
  });

  it("CapyDivider y CapyRating: rest completo sin perder rol ni nombre", () => {
    const { unmount } = renderSuave(<CapyDivider {...native} />);
    const sep = screen.getByRole("separator");
    expectRoot(sep, "capy-divider");
    expect(sep).toHaveAttribute("data-testid", "pt");
    unmount();

    renderSuave(<CapyRating {...native} value={2} onChange={() => {}} />);
    const slider = screen.getByRole("slider", { name: "Calificación" });
    expectRoot(slider, "capy-rating");
    expect(slider).toHaveAttribute("data-testid", "pt");
  });

  it("CapyPanelGroup y CapyAccessCard: className/style/id en la raíz", () => {
    const { unmount } = renderSuave(<CapyPanelGroup {...native} label="Grupo" items={[]} />);
    expectRoot(document.getElementById("pt"), "capy-panelgroup");
    unmount();

    const link = renderSuave(<CapyAccessCard {...native} icon={null} title="Ir" href="/x" />);
    expectRoot(screen.getByRole("link"), "capy-accesscard");
    link.unmount();

    renderSuave(<CapyAccessCard {...native} icon={null} title="Ir" onClick={() => {}} />);
    expectRoot(screen.getByRole("button"), "capy-accesscard");
  });
});

describe("passthrough nativo: compuestos y portaleados (className/style/id en la superficie)", () => {
  it("CapyConfirm: en la tarjeta del modal", () => {
    renderSuave(<CapyConfirm {...native} open title="¿Borrar?" onConfirm={() => {}} onCancel={() => {}} />);
    expectRoot(document.getElementById("pt"), "capy-modal");
  });

  it("CapyLoading: en la tarjeta del spinner", () => {
    renderSuave(<CapyLoading {...native} open />);
    expectRoot(document.getElementById("pt"), "capy-loading");
  });

  it("CapyTooltip y CapyMenuButton: en el envoltorio del disparador", () => {
    const { unmount } = renderSuave(
      <CapyTooltip {...native} label="Ayuda">
        <button type="button">?</button>
      </CapyTooltip>
    );
    expectRoot(document.getElementById("pt"), "capy-tip");
    unmount();

    renderSuave(<CapyMenuButton {...native} label="Acciones" items={[{ label: "Editar" }]} />);
    expectRoot(document.getElementById("pt"), "capy-menubtn");
  });

  it("CapyFab: en el contenedor flotante", () => {
    renderSuave(<CapyFab {...native} label="Nuevo" />);
    expectRoot(document.getElementById("pt"), "capy-fab-wrap");
  });
});

describe("passthrough nativo: resto de display/feedback de raíz plana", () => {
  it("CapyDescriptionList: el style del consumidor se combina con --capy-dl-cols", () => {
    renderSuave(<CapyDescriptionList {...native} columns={3} items={[{ label: "CUIT", value: "20-1" }]} />);
    const dl = screen.getByTestId("pt");
    expect(dl.tagName).toBe("DL");
    expectRoot(dl, "capy-dl");
    expect(dl.style.getPropertyValue("--capy-dl-cols")).toBe("3");
  });

  it("CapySkeleton: style gana sobre las medidas (como promete el JSDoc)", () => {
    renderSuave(<CapySkeleton {...native} width={100} style={{ width: 40, marginTop: 3 }} />);
    const sk = screen.getByTestId("pt");
    expectRoot(sk, "capy-sk");
    expect(sk).toHaveStyle({ width: "40px" });
  });

  it("CapyOfflineBanner (forceOffline): en la barra, con role=status propio", () => {
    renderSuave(<CapyOfflineBanner {...native} forceOffline />);
    const bar = screen.getByTestId("pt");
    expectRoot(bar, "capy-offline-banner");
    expect(bar).toHaveAttribute("role", "status");
  });

  it("CapyBulkBar y CapyUnsavedBar: en la región, que conserva rol y nombre", () => {
    const { unmount } = renderSuave(<CapyBulkBar {...native} count={2} onClear={() => {}} />);
    const bulk = screen.getByTestId("pt");
    expectRoot(bulk, "capy-bulk-bar");
    expect(bulk).toHaveAttribute("role", "region");
    expect(bulk).toHaveAccessibleName();
    unmount();

    renderSuave(<CapyUnsavedBar {...native} count={1} onDiscard={() => {}} onSave={() => {}} />);
    const unsaved = screen.getByTestId("pt");
    expectRoot(unsaved, "capy-unsaved-bar");
    expect(unsaved).toHaveAttribute("role", "region");
    expect(unsaved).toHaveAccessibleName();
  });

  it("CapyCountdown: en el chip (role=timer)", () => {
    renderSuave(<CapyCountdown {...native} to={Date.now() + 60_000} />);
    expectRoot(screen.getByRole("timer"), "capy-countdown");
  });

  it("CapyAnnotation: en el término", () => {
    renderSuave(
      <CapyAnnotation {...native} info="Clave">
        CUIT
      </CapyAnnotation>
    );
    expectRoot(screen.getByTestId("pt"), "capy-annotation");
  });
});

describe("passthrough nativo: superficies de compuestos y portaleados", () => {
  it("CapyToastContainer: en la pila", () => {
    renderSuave(<CapyToastContainer {...native} />);
    expectRoot(document.getElementById("pt"), "capy-toasts");
  });

  it("CapyAccountMenu: en el menú", () => {
    renderSuave(
      <CapyAccountMenu {...native} open onClose={() => {}} user={{ name: "Ana Gómez", email: "a@x" }} />
    );
    const menu = document.getElementById("pt");
    expectRoot(menu, "capy-acct");
    expect(menu).toHaveAttribute("role", "menu");
  });

  it("CapyContextSlot: en el contenedor del panel", () => {
    renderSuave(
      <CapyContextSlot {...native} title="Filtros" defaultOpen>
        Contenido
      </CapyContextSlot>
    );
    expectRoot(document.getElementById("pt"), "capy-ctxslot");
  });

  it("CapyPhotoView: en el botón del thumbnail", () => {
    renderSuave(
      <CapyPhotoView {...native} content="MG" label="Foto de María">
        MG
      </CapyPhotoView>
    );
    const thumb = document.getElementById("pt");
    expectRoot(thumb, "capy-photo-thumb");
    expect(thumb?.tagName).toBe("BUTTON");
  });
});

describe("passthrough nativo: la geometría calculada gana sobre style", () => {
  const geo = { ...native, style: { marginTop: 3, top: 999, left: 999, width: 999, height: 999 } };

  it("CapyTour: la posición del popover gana; el resto del style llega", () => {
    renderSuave(
      <>
        <div id="paso">A</div>
        <CapyTour
          {...geo}
          open
          onClose={() => {}}
          steps={[{ element: "#paso", title: "Uno", description: "Paso" }]}
        />
      </>
    );
    const pop = screen.getByRole("dialog", { name: "Uno" });
    expectRoot(pop, "capy-tour__pop");
    expect(pop.style.top).not.toBe("999px");
    expect(pop.style.left).not.toBe("999px");
  });

  it("CapyContextMenu: left/top/width calculados ganan", () => {
    renderSuave(<CapyContextMenu {...geo} x={10} y={20} items={[{ label: "Copiar" }]} onClose={() => {}} />);
    const menu = screen.getByRole("menu");
    expectRoot(menu, "capy-ctxmenu");
    expect(menu.style.left).not.toBe("999px");
    expect(menu.style.top).not.toBe("999px");
    expect(menu.style.width).toBe("210px");
  });

  it("CapyContextPanel: sin redimensionar respeta style; redimensionado, el ancho gana", () => {
    renderSuave(
      <CapyContextPanel
        {...geo}
        title="Panel"
        resizable
        sections={[{ id: "s", items: [{ id: "a", label: "Uno" }] }]}
      />
    );
    const aside = document.getElementById("pt") as HTMLElement;
    expectRoot(aside, "capy-ctxpanel");
    expect(aside.style.width).toBe("999px");
    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
    expect(aside.style.width).not.toBe("999px");
    expect(aside).toHaveStyle({ marginTop: "3px" });
  });

  it("CapyShapeSheet: cerrado respeta style; abierto, width/height ganan", async () => {
    const { user } = renderSuave(
      <CapyShapeSheet {...geo} title="Rápido" label="Abrir rápido" width={300} height={250}>
        Hola
      </CapyShapeSheet>
    );
    const shape = document.getElementById("pt") as HTMLElement;
    expectRoot(shape, "capy-shape");
    expect(shape.style.width).toBe("999px");
    await user.click(screen.getByRole("button", { name: "Abrir rápido" }));
    expect(shape).toHaveStyle({ width: "300px", height: "250px", marginTop: "3px" });
  });

  it("CapyFab: arrastrado, la posición gana sobre style", () => {
    renderSuave(<CapyFab {...geo} label="Nuevo" draggable />);
    const wrap = document.getElementById("pt") as HTMLElement;
    expect(wrap.style.top).toBe("999px");
    fireEvent.pointerDown(screen.getByRole("button", { name: "Nuevo" }), {
      button: 0,
      clientX: 0,
      clientY: 0
    });
    act(() => {
      window.dispatchEvent(new MouseEvent("pointermove", { clientX: 30, clientY: 40 }));
      window.dispatchEvent(new MouseEvent("pointerup"));
    });
    expect(wrap.style.top).not.toBe("999px");
    expect(wrap.style.left).not.toBe("999px");
    expect(wrap).toHaveStyle({ marginTop: "3px" });
  });
});

describe("passthrough nativo: barrido de convenciones (T1)", () => {
  it("CapyPagination: rest en el <nav>; aria-label gana sobre labels.nav", () => {
    const { unmount } = renderSuave(
      <CapyPagination {...native} page={1} pageSize={10} total={42} onPageChange={() => {}} />
    );
    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expectRoot(nav, "capy-tablefoot");
    expect(nav).toHaveAttribute("data-testid", "pt");
    unmount();

    renderSuave(
      <CapyPagination aria-label="Páginas" page={1} pageSize={10} total={42} onPageChange={() => {}} />
    );
    expect(screen.getByRole("navigation", { name: "Páginas" })).toBeInTheDocument();
  });

  it("CapyTableFilter y CapyFacetedSearch: rest en la región search", () => {
    const { unmount } = renderSuave(
      <CapyTableFilter
        {...native}
        value={{ text: "", column: null }}
        onChange={() => {}}
        columns={[{ key: "a", label: "A" }]}
      />
    );
    const filter = screen.getByRole("search");
    expectRoot(filter, "capy-tablefilter");
    expect(filter).toHaveAttribute("data-testid", "pt");
    unmount();

    renderSuave(<CapyFacetedSearch {...native} facets={[]} chips={[]} onText={() => {}} />);
    const facets = screen.getByRole("search");
    expectRoot(facets, "capy-facets");
    expect(facets).toHaveAttribute("data-testid", "pt");
  });

  it("CapyField y CapyPageHeader: rest en la raíz", () => {
    const { unmount } = renderSuave(
      <CapyField {...native} label="Nombre">
        <input />
      </CapyField>
    );
    expectRoot(screen.getByTestId("pt"), "capy-field");
    unmount();

    renderSuave(<CapyPageHeader {...native} title="Personas" />);
    const header = screen.getByTestId("pt");
    expect(header.tagName).toBe("HEADER");
    expectRoot(header, "capy-pageheader");
  });

  it("CapyFileUpload: className/style en el envoltorio; id sigue yendo a la zona", () => {
    renderSuave(<CapyFileUpload className="extra" style={{ marginTop: 3 }} id="zona" />);
    const zone = screen.getByRole("button");
    expect(zone).toHaveAttribute("id", "zona");
    const wrap = zone.parentElement;
    expect(wrap).toHaveClass("capy-upload-wrap", "extra");
    expect(wrap).toHaveStyle({ marginTop: "3px" });
  });

  it("CapyShell: rest en la raíz .capy-suave; las variables del tema conviven con style", () => {
    renderSuave(<CapyShell {...native}>Hola</CapyShell>);
    const shell = screen.getByTestId("pt");
    expectRoot(shell, "capy-suave");
    expect(shell).toHaveAttribute("data-theme");
    expect(shell.style.getPropertyValue("--capy-font")).not.toBe("");
  });

  it("CapyCanvasForm: en el <dialog> del offcanvas", () => {
    renderSuave(
      <CapyCanvasForm {...native} open title="Editar" onClose={() => {}} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </CapyCanvasForm>
    );
    const dialog = document.getElementById("pt") as HTMLElement;
    expectRoot(dialog, "capy-offc");
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.style.getPropertyValue("--capy-offc-push-x")).not.toBe("");
  });

  it("CapySplitModal: en la tarjeta principal", () => {
    renderSuave(<CapySplitModal {...native} title="Detalle" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "capy-modal");
  });
});
