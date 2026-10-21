import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useEffect, useRef, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderSuave } from "../test/renderSuave";
import { CapyAnnotation } from "./display/CapyAnnotation";
import { CapyDescriptionList } from "./display/CapyDescriptionList";
import { CapyTimeline } from "./display/CapyTimeline";
import { CapyComment } from "./display/CapyComment";
import { CapyFileItem, CapyFileList } from "./display/CapyFileItem";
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
import { CapyTable } from "./data/CapyTable";
import { CapyInputGroup } from "./inputs/CapyInputGroup";
import { CapyAccordion } from "./navigation/CapyAccordion";
import { CapyFilterChips } from "./navigation/CapyFilterChips";
import { CapyTabs } from "./navigation/CapyTabs";
import { CapySteps } from "./navigation/CapySteps";
import { CapyCommandPalette } from "./overlays/CapyCommandPalette";
import { CapyOffcanvas } from "./overlays/CapyOffcanvas";
import { CapyOffcanvasStack, useCapyOffcanvasStack } from "./overlays/CapyOffcanvasStack";
import { CapyPopover } from "./overlays/CapyPopover";
import { CapyModal } from "./overlays/CapyModal";
import { CapySelect } from "./inputs/CapySelect";
import { CapyDatePicker } from "./inputs/CapyDatePicker";
import { CapyDateRangePicker } from "./inputs/CapyDateRangePicker";
import { CapyCuitInput, CapyCurrencyInput, CapyDniInput } from "./inputs/CapyMaskedInput";
import { CapyAvatar } from "./display/CapyAvatar";
import { CapyAvatarGroup } from "./display/CapyAvatarGroup";
import { CapyBadge } from "./display/CapyBadge";
import { CapyIconTile } from "./display/CapyIconTile";
import { CapyStat } from "./display/CapyStat";
import { CapyTag } from "./display/CapyTag";
import { CapyEmpty } from "./feedback/CapyEmpty";
import { CapyCard, CapyCardBody, CapyCardFooter, CapyCardHeader } from "./layout/CapyCard";
import { CapyCluster } from "./layout/CapyCluster";
import { CapyGrid } from "./layout/CapyGrid";
import { CapyStack } from "./layout/CapyStack";
import {
  CapyPanelDivider,
  CapyPanelHint,
  CapyPanelItem,
  CapyPanelLabel,
  CapyPanelList
} from "./layout/CapyPanelParts";
import { CapyCollapsiblePanelStripItem } from "./navigation/CapyCollapsiblePanel";
import { CapyInput } from "./inputs/CapyInput";
import { CapyTextarea } from "./inputs/CapyTextarea";
import { CapyNumberStepper } from "./inputs/CapyNumberStepper";
import { CapySlider } from "./inputs/CapySlider";
import { CapyButton } from "./inputs/CapyButton";
import { CapyCheckbox } from "./inputs/CapyCheckbox";
import { CapyRadio } from "./inputs/CapyRadio";
import { CapySwitch } from "./inputs/CapySwitch";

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
        <CapyProgress {...native} data-testid="pr" id="pr" value={40} aria-label="Avance" />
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
    // aria-label nombra al indicador, no al contenedor.
    expect(screen.getByTestId("pr")).not.toHaveAttribute("aria-label");
  });

  it("CapySteps: rest y ref en el <ol>", () => {
    const ref = createRef<HTMLOListElement>();
    renderSuave(<CapySteps {...native} ref={ref} aria-label="Circuito" steps={[{ id: "a", label: "A" }]} />);
    const list = screen.getByRole("list", { name: "Circuito" });
    expectRoot(list, "capy-steps");
    expect(ref.current).toBe(list);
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

  it("nombre: labels del provider < prop labels < aria-label", () => {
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
    renderSuave(<CapyConfirm {...native} open title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />);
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
    renderSuave(
      <CapyContextMenu {...geo} open x={10} y={20} items={[{ label: "Copiar" }]} onClose={() => {}} />
    );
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
    renderSuave(<CapySplitModal {...native} open title="Detalle" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "capy-modal");
  });
});

describe("passthrough nativo: cobertura de los no verificados (T2)", () => {
  it("CapyTable: en la carcasa", () => {
    renderSuave(<CapyTable {...native} columns={[{ key: "n", label: "N" }]} rows={[{ id: 1, n: "Ana" }]} />);
    expectRoot(document.getElementById("pt"), "capy-table-shell");
  });

  it("CapyInputGroup, CapyAccordion y CapyTabs: rest en la raíz sin perder el rol", () => {
    const g = renderSuave(
      <CapyInputGroup {...native} aria-label="Monto">
        <CapyInput aria-label="Valor" />
      </CapyInputGroup>
    );
    const group = screen.getByRole("group", { name: "Monto" });
    expectRoot(group, "capy-inputgroup");
    expect(group).toHaveAttribute("data-testid", "pt");
    g.unmount();

    const a = renderSuave(<CapyAccordion {...native} items={[{ id: "a", title: "A", content: "x" }]} />);
    expectRoot(screen.getByTestId("pt"), "capy-accordion");
    a.unmount();

    renderSuave(
      <CapyTabs
        {...native}
        aria-label="Vistas"
        tabs={[{ id: "a", label: "A" }]}
        value="a"
        onChange={() => {}}
      />
    );
    const tablist = screen.getByRole("tablist", { name: "Vistas" });
    expectRoot(tablist, "capy-tabs");
    expect(tablist).toHaveAttribute("data-testid", "pt");
  });

  it("CapyFilterChips: rest en el grupo; aria-label nativo gana sobre el default", () => {
    const { unmount } = renderSuave(
      <CapyFilterChips {...native} items={[{ id: "a", label: "A" }]} value="a" onChange={() => {}} />
    );
    const group = screen.getByRole("group", { name: "Filtros" });
    expectRoot(group, "capy-filterchips");
    expect(group).toHaveAttribute("data-testid", "pt");
    unmount();

    renderSuave(<CapyFilterChips aria-label="Estado" items={[]} value="a" onChange={() => {}} />);
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
  });

  it("CapyCommandPalette, CapyOffcanvas y CapyModal: en el diálogo / la tarjeta", () => {
    const c = renderSuave(<CapyCommandPalette {...native} open onClose={() => {}} groups={[]} />);
    expectRoot(document.getElementById("pt"), "capy-cmdk");
    c.unmount();

    const o = renderSuave(<CapyOffcanvas {...native} open title="Panel" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "capy-offc");
    o.unmount();

    renderSuave(<CapyModal {...native} open title="Modal" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "capy-modal");
  });

  it("CapyOffcanvasStack: la config del panel lleva className/style/id al diálogo", () => {
    const Opener = () => {
      const stack = useCapyOffcanvasStack();
      useEffect(() => {
        stack.push({ ...native, title: "Apilado", content: "x" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return null;
    };
    renderSuave(
      <CapyOffcanvasStack>
        <Opener />
      </CapyOffcanvasStack>
    );
    expectRoot(document.getElementById("pt"), "capy-offc");
  });

  it("CapyPopover: en la superficie; la posición calculada gana sobre style", () => {
    const Anchored = () => {
      const anchor = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={anchor} type="button">
            Abrir
          </button>
          <CapyPopover
            {...native}
            style={{ marginTop: 3, top: 999 }}
            open
            anchorRef={anchor}
            onClose={() => {}}
          >
            Hola
          </CapyPopover>
        </>
      );
    };
    renderSuave(<Anchored />);
    const pop = document.getElementById("pt") as HTMLElement;
    expectRoot(pop, "capy-popover");
    expect(pop.style.top).not.toBe("999px");
  });

  it("CapySelect y selectores de fecha: className/style en el envoltorio; id sigue en el control", () => {
    const rendered: Array<[ReactElement, string]> = [
      [
        <CapySelect key="s" className="extra" style={{ marginTop: 3 }} id="pt" options={[]} aria-label="S" />,
        "capysel"
      ],
      [
        <CapyDatePicker key="d" className="extra" style={{ marginTop: 3 }} id="pt" aria-label="D" />,
        "capy-dp"
      ],
      [
        <CapyDateRangePicker key="r" className="extra" style={{ marginTop: 3 }} id="pt" aria-label="R" />,
        "capy-dp"
      ]
    ];
    for (const [el, base] of rendered) {
      const { unmount } = renderSuave(el);
      const control = document.getElementById("pt") as HTMLElement;
      const wrap = control.closest(`.${base}`);
      expect(wrap).toHaveClass("extra");
      expect(wrap).toHaveStyle({ marginTop: "3px" });
      unmount();
    }
  });

  it("inputs enmascarados: atributos nativos al <input> (vía CapyInput)", () => {
    for (const el of [
      <CapyDniInput key="dni" {...native} aria-label="DNI" />,
      <CapyCuitInput key="cuit" {...native} aria-label="CUIT" />,
      <CapyCurrencyInput key="cur" {...native} aria-label="Monto" />
    ]) {
      const { container, unmount } = renderSuave(el);
      const input = screen.getByTestId("pt");
      expect(input.tagName).toBe("INPUT");
      expect(input).toHaveAttribute("id", "pt");
      expect(input).toHaveStyle({ marginTop: "3px" });
      expect(container.querySelector(".extra")).not.toBeNull();
      unmount();
    }
  });
});

describe("passthrough nativo: piezas solo de props (display/layout)", () => {
  const cases: Array<[string, ReactElement, string]> = [
    ["CapyAvatar", <CapyAvatar key="x" {...native} name="Ana Gómez" />, "capy-avatar"],
    [
      "CapyAvatarGroup",
      <CapyAvatarGroup key="x" {...native} items={[{ name: "Ana" }]} />,
      "capy-avatargroup"
    ],
    [
      "CapyBadge",
      <CapyBadge key="x" {...native}>
        Nuevo
      </CapyBadge>,
      "capy-badge"
    ],
    ["CapyIconTile", <CapyIconTile key="x" {...native} icon={null} />, "capy-icontile"],
    ["CapyStat", <CapyStat key="x" {...native} label="Alumnos" value={3} />, "capy-statcard"],
    [
      "CapyTag",
      <CapyTag key="x" {...native}>
        Activo
      </CapyTag>,
      "capy-tag"
    ],
    ["CapyEmpty", <CapyEmpty key="x" {...native} title="Nada" />, "capy-empty"],
    ["CapyCard", <CapyCard key="x" {...native} />, "capy-card"],
    ["CapyCardHeader", <CapyCardHeader key="x" {...native} title="T" />, "capy-panelcard__head"],
    ["CapyCardBody", <CapyCardBody key="x" {...native} />, "capy-card__body"],
    ["CapyCardFooter", <CapyCardFooter key="x" {...native} />, "capy-card__foot"],
    ["CapyCluster", <CapyCluster key="x" {...native} />, "capy-clusterx"],
    ["CapyGrid", <CapyGrid key="x" {...native} />, "capy-gridx"],
    ["CapyStack", <CapyStack key="x" {...native} />, "capy-stackx"],
    [
      "CapyPanelLabel",
      <CapyPanelLabel key="x" {...native}>
        Sección
      </CapyPanelLabel>,
      "capy-ct"
    ],
    ["CapyPanelDivider", <CapyPanelDivider key="x" {...native} />, "capy-ctxdivider"],
    [
      "CapyPanelHint",
      <CapyPanelHint key="x" {...native}>
        Ayuda
      </CapyPanelHint>,
      "capy-hint"
    ],
    [
      "CapyPanelList",
      <CapyPanelList key="x" {...native}>
        x
      </CapyPanelList>,
      "capy-ctxlist"
    ],
    [
      "CapyPanelItem",
      <CapyPanelItem key="x" {...native}>
        Ítem
      </CapyPanelItem>,
      "capy-ctxitem"
    ],
    [
      "CapyPanelItem con icon",
      <CapyPanelItem key="x" {...native} icon={<svg />}>
        Ítem
      </CapyPanelItem>,
      "capy-ctxitem"
    ],
    ["CapyComment", <CapyComment key="x" {...native} author="Ana" body="Hola" />, "capy-comment"],
    [
      "CapyFileList",
      <CapyFileList key="x" {...native}>
        <li>a</li>
      </CapyFileList>,
      "capy-filelist"
    ],
    [
      "CapyFileItem",
      <ul key="x">
        <CapyFileItem {...native} name="a.pdf" />
      </ul>,
      "capy-file"
    ],
    [
      "CapyCollapsiblePanelStripItem",
      <CapyCollapsiblePanelStripItem key="x" {...native} icon={null} label="Filtros" />,
      "capy-cpanel__stripbtn"
    ]
  ];

  it.each(cases)("%s: className/style/id en la raíz", (_name, el, base) => {
    renderSuave(el);
    expectRoot(document.getElementById("pt"), base);
  });

  it("CapyPanelItem: rest antes de las props propias (aria-current no se pisa)", () => {
    renderSuave(
      <CapyPanelItem active aria-current={false}>
        Ítem
      </CapyPanelItem>
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-current", "page");
  });

  const controls: Array<[string, ReactElement, string]> = [
    ["CapyInput", <CapyInput key="x" {...native} aria-label="A" />, "INPUT"],
    ["CapyTextarea", <CapyTextarea key="x" {...native} aria-label="A" />, "TEXTAREA"],
    ["CapyNumberStepper", <CapyNumberStepper key="x" {...native} value={1} onChange={() => {}} />, "INPUT"],
    ["CapySlider", <CapySlider key="x" {...native} value={1} onChange={() => {}} aria-label="A" />, "INPUT"],
    [
      "CapyButton",
      <CapyButton key="x" {...native}>
        Ir
      </CapyButton>,
      "BUTTON"
    ]
  ];

  it.each(controls)("%s: className/style/id en el control nativo", (_name, el, tag) => {
    renderSuave(el);
    const control = document.getElementById("pt") as HTMLElement;
    expect(control.tagName).toBe(tag);
    expect(control).toHaveClass("extra");
    expect(control).toHaveStyle({ marginTop: "3px" });
  });

  it.each([
    ["CapyCheckbox", <CapyCheckbox key="x" {...native} label="Acepto" />],
    ["CapyRadio", <CapyRadio key="x" {...native} label="Uno" />],
    ["CapySwitch", <CapySwitch key="x" {...native} aria-label="Activo" />]
  ])("%s: id/style al <input>, className a la etiqueta", (_name, el) => {
    renderSuave(el);
    const input = document.getElementById("pt") as HTMLElement;
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveStyle({ marginTop: "3px" });
    expect(input.closest("label")).toHaveClass("extra");
  });
});

describe("handlers propios encadenados: primero el del consumidor; preventDefault saltea el interno", () => {
  const tabs = [
    { id: "a", label: "A" },
    { id: "b", label: "B" }
  ];

  it("CapyTabs onKeyDown: el del consumidor corre y la navegación sigue", () => {
    const onKeyDown = vi.fn();
    const onChange = vi.fn();
    renderSuave(<CapyTabs tabs={tabs} value="a" onChange={onChange} onKeyDown={onKeyDown} />);
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("CapyTabs onKeyDown con preventDefault: no navega", () => {
    const onChange = vi.fn();
    renderSuave(<CapyTabs tabs={tabs} value="a" onChange={onChange} onKeyDown={(e) => e.preventDefault()} />);
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("CapyFacetedSearch onMouseDown: el del consumidor corre y el foco va al campo", () => {
    const onMouseDown = vi.fn();
    renderSuave(<CapyFacetedSearch facets={[]} chips={[]} onText={() => {}} onMouseDown={onMouseDown} />);
    fireEvent.mouseDown(screen.getByRole("search"));
    expect(onMouseDown).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("CapyFacetedSearch onMouseDown con preventDefault: no enfoca ni abre", () => {
    renderSuave(
      <CapyFacetedSearch facets={[]} chips={[]} onText={() => {}} onMouseDown={(e) => e.preventDefault()} />
    );
    fireEvent.mouseDown(screen.getByRole("search"));
    const input = screen.getByRole("combobox");
    expect(input).not.toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
