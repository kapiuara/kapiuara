import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useEffect, useRef, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { KapiAnnotation } from "./display/KapiAnnotation";
import { KapiDescriptionList } from "./display/KapiDescriptionList";
import { KapiTimeline } from "./display/KapiTimeline";
import { KapiComment } from "./display/KapiComment";
import { KapiMessageBubble } from "./chat/KapiMessageBubble";
import { KapiChatDivider } from "./chat/KapiChatDivider";
import { KapiChatList } from "./chat/KapiChatList";
import { KapiChatThread } from "./chat/KapiChatThread";
import { KapiTypingIndicator } from "./chat/KapiTypingIndicator";
import { KapiComposer } from "./chat/KapiComposer";
import { KapiFileItem, KapiFileList } from "./display/KapiFileItem";
import { KapiBulkBar } from "./feedback/KapiBulkBar";
import { KapiCountdown } from "./feedback/KapiCountdown";
import { KapiOfflineBanner } from "./feedback/KapiOfflineBanner";
import { KapiSkeleton } from "./feedback/KapiSkeleton";
import { KapiToastContainer } from "./feedback/KapiToastContainer";
import { KapiTour } from "./feedback/KapiTour";
import { KapiUnsavedBar } from "./feedback/KapiUnsavedBar";
import { KapiAccountMenu } from "./layout/KapiAccountMenu";
import { KapiContextSlot } from "./layout/KapiContextSlot";
import { KapiContextPanel } from "./navigation/KapiContextPanel";
import { KapiContextMenu } from "./overlays/KapiContextMenu";
import { KapiPhotoView } from "./overlays/KapiPhotoView";
import { KapiShapeSheet } from "./overlays/KapiShapeSheet";
import { KapiAlert } from "./feedback/KapiAlert";
import { KapiFab } from "./feedback/KapiFab";
import { KapiProgress } from "./feedback/KapiProgress";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiRail } from "./layout/KapiRail";
import { KapiCollapsiblePanel } from "./navigation/KapiCollapsiblePanel";
import { KapiWizard } from "./navigation/KapiWizard";
import { KapiBreadcrumb } from "./navigation/KapiBreadcrumb";
import { KapiLocaleProvider } from "./locale/KapiLocaleProvider";
import { KapiPanelGroup } from "./navigation/KapiPanelGroup";
import { KapiAccessCard } from "./layout/KapiAccessCard";
import { KapiDivider } from "./layout/KapiDivider";
import { KapiRating } from "./inputs/KapiRating";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { KapiDropdown } from "./overlays/KapiDropdown";
import { KapiLoading } from "./overlays/KapiLoading";
import { KapiMenuButton } from "./overlays/KapiMenuButton";
import { KapiTooltip } from "./overlays/KapiTooltip";
import { KapiPagination } from "./data/KapiPagination";
import { KapiTableFilter } from "./data/KapiTableFilter";
import { KapiFacetedSearch } from "./inputs/KapiFacetedSearch";
import { KapiField } from "./inputs/KapiField";
import { KapiFileUpload } from "./inputs/KapiFileUpload";
import { KapiPageHeader } from "./layout/KapiPageHeader";
import { KapiShell } from "./layout/KapiShell";
import { KapiCanvasForm } from "./overlays/KapiCanvasForm";
import { KapiSplitModal } from "./overlays/KapiSplitModal";
import { KapiTable } from "./data/KapiTable";
import { KapiInputGroup } from "./inputs/KapiInputGroup";
import { KapiAccordion } from "./navigation/KapiAccordion";
import { KapiFilterChips } from "./navigation/KapiFilterChips";
import { KapiTabs } from "./navigation/KapiTabs";
import { KapiSteps } from "./navigation/KapiSteps";
import { KapiCommandPalette } from "./overlays/KapiCommandPalette";
import { KapiOffcanvas } from "./overlays/KapiOffcanvas";
import { KapiOffcanvasStack, useKapiOffcanvasStack } from "./overlays/KapiOffcanvasStack";
import { KapiPopover } from "./overlays/KapiPopover";
import { KapiModal } from "./overlays/KapiModal";
import { KapiSelect } from "./inputs/KapiSelect";
import { KapiDatePicker } from "./inputs/KapiDatePicker";
import { KapiDateRangePicker } from "./inputs/KapiDateRangePicker";
import { KapiCuitInput, KapiCurrencyInput, KapiDniInput } from "./inputs/KapiMaskedInput";
import { KapiAvatar } from "./display/KapiAvatar";
import { KapiAvatarGroup } from "./display/KapiAvatarGroup";
import { KapiBadge } from "./display/KapiBadge";
import { KapiIconTile } from "./display/KapiIconTile";
import { KapiStat } from "./display/KapiStat";
import { KapiTag } from "./display/KapiTag";
import { KapiEmpty } from "./feedback/KapiEmpty";
import { KapiCard, KapiCardBody, KapiCardFooter, KapiCardHeader } from "./layout/KapiCard";
import { KapiCluster } from "./layout/KapiCluster";
import { KapiGrid } from "./layout/KapiGrid";
import { KapiStack } from "./layout/KapiStack";
import {
  KapiPanelDivider,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "./layout/KapiPanelParts";
import { KapiCollapsiblePanelStripItem } from "./navigation/KapiCollapsiblePanel";
import { KapiInput } from "./inputs/KapiInput";
import { KapiTextarea } from "./inputs/KapiTextarea";
import { KapiNumberStepper } from "./inputs/KapiNumberStepper";
import { KapiSlider } from "./inputs/KapiSlider";
import { KapiButton } from "./inputs/KapiButton";
import { KapiCheckbox } from "./inputs/KapiCheckbox";
import { KapiRadio } from "./inputs/KapiRadio";
import { KapiSwitch } from "./inputs/KapiSwitch";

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
    renderKapi(
      <>
        <KapiTimeline {...native} id="tl" data-testid="tl" items={[{ text: "Alta" }]} />
        <KapiAlert {...native} id="al" data-testid="al" aria-live="off" title="Ojo" />
        <KapiProgress {...native} data-testid="pr" id="pr" value={40} aria-label="Avance" />
      </>
    );
    expect(screen.getByTestId("tl")).toHaveClass("kapi-timeline", "extra");
    expect(screen.getByTestId("tl").tagName).toBe("OL");
    const alert = screen.getByTestId("al");
    expect(alert).toHaveClass("kapi-alert", "extra");
    expect(alert).toHaveAttribute("role", "status");
    expect(alert).toHaveAttribute("aria-live", "off");
    expect(screen.getByTestId("pr")).toHaveAttribute("id", "pr");
    expect(screen.getByRole("progressbar", { name: "Avance" })).toBeInTheDocument();
    // aria-label nombra al indicador, no al contenedor.
    expect(screen.getByTestId("pr")).not.toHaveAttribute("aria-label");
  });

  it("KapiSteps: rest y ref en el <ol>", () => {
    const ref = createRef<HTMLOListElement>();
    renderKapi(<KapiSteps {...native} ref={ref} aria-label="Circuito" steps={[{ id: "a", label: "A" }]} />);
    const list = screen.getByRole("list", { name: "Circuito" });
    expectRoot(list, "kapi-steps");
    expect(ref.current).toBe(list);
  });

  it("KapiSegmented: data-* y clase en el radiogroup sin perder el rol", () => {
    renderKapi(
      <KapiSegmented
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
    expectRoot(group, "kapi-seg");
    expect(group).toHaveAttribute("data-testid", "pt");
  });

  it("KapiRail, KapiCollapsiblePanel, KapiWizard y KapiDropdown", () => {
    const { unmount } = renderKapi(
      <KapiRail {...native} items={[{ id: "x", label: "Inicio", icon: null }]} />
    );
    expectRoot(screen.getByRole("navigation", { name: "Navegación principal" }), "kapi-rail");
    unmount();

    const panel = renderKapi(<KapiCollapsiblePanel {...native}>Contenido</KapiCollapsiblePanel>);
    const aside = screen.getByRole("complementary", { name: "Panel lateral" });
    expectRoot(aside, "kapi-cpanel");
    // El ancho propio (--cpanel-w) convive con el style del consumidor.
    expect(aside.style.getPropertyValue("--cpanel-w")).toBe("320px");
    panel.unmount();

    const wizard = renderKapi(<KapiWizard {...native} steps={[{ title: "Uno", content: "Paso" }]} />);
    expectRoot(screen.getByTestId("pt"), "kapi-wz");
    wizard.unmount();

    // Envoltorio de KapiSelect (S10): el resto va a `.kapi-dropdown`; `id`, como en todo control, al
    // combobox enfocable.
    renderKapi(<KapiDropdown {...native} value="Activo" options={["Activo", "Baja"]} onChange={() => {}} />);
    const dropdown = screen.getByTestId("pt");
    expect(dropdown).toHaveClass("kapi-dropdown", "extra");
    expect(dropdown).toHaveStyle({ marginTop: "3px" });
    expect(screen.getByRole("combobox")).toHaveAttribute("id", "pt");
  });
});

describe("passthrough nativo: KapiBreadcrumb", () => {
  const items = [{ label: "Inicio", onClick: () => {} }, { label: "Ana" }];

  it("rest completo, ref y nombre por defecto en el <nav>", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(<KapiBreadcrumb {...native} ref={ref} items={items} />);
    const nav = screen.getByRole("navigation", { name: "Ubicación" });
    expectRoot(nav, "kapi-breadcrumb");
    expect(nav).toHaveAttribute("data-testid", "pt");
    expect(ref.current).toBe(nav);
  });

  it("nombre: labels del provider < prop labels < aria-label", () => {
    const { unmount } = renderKapi(
      <KapiLocaleProvider labels={{ breadcrumb: { navigation: "Breadcrumb" } }}>
        <KapiBreadcrumb items={items} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    unmount();

    const second = renderKapi(<KapiBreadcrumb items={items} labels={{ navigation: "Ruta" }} />);
    expect(screen.getByRole("navigation", { name: "Ruta" })).toBeInTheDocument();
    second.unmount();

    const third = renderKapi(
      <KapiBreadcrumb items={items} labels={{ navigation: "Ruta" }} aria-label="Migas" />
    );
    expect(screen.getByRole("navigation", { name: "Migas" })).toBeInTheDocument();
    third.unmount();
  });
});

describe("passthrough nativo: rezagados de la auditoría", () => {
  it("KapiDivider con label: rest en el separador etiquetado", () => {
    renderKapi(<KapiDivider {...native} label="o" />);
    const sep = screen.getByRole("separator");
    expectRoot(sep, "kapi-divider-labeled");
    expect(sep).toHaveAttribute("data-testid", "pt");
    expect(sep).toHaveTextContent("o");
  });

  it("KapiDivider y KapiRating: rest completo sin perder rol ni nombre", () => {
    const { unmount } = renderKapi(<KapiDivider {...native} />);
    const sep = screen.getByRole("separator");
    expectRoot(sep, "kapi-divider");
    expect(sep).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapi(<KapiRating {...native} value={2} onChange={() => {}} />);
    const slider = screen.getByRole("slider", { name: "Calificación" });
    expectRoot(slider, "kapi-rating");
    expect(slider).toHaveAttribute("data-testid", "pt");
  });

  it("KapiPanelGroup y KapiAccessCard: className/style/id en la raíz", () => {
    const { unmount } = renderKapi(<KapiPanelGroup {...native} label="Grupo" items={[]} />);
    expectRoot(document.getElementById("pt"), "kapi-panelgroup");
    unmount();

    const link = renderKapi(<KapiAccessCard {...native} icon={null} title="Ir" href="/x" />);
    expectRoot(screen.getByRole("link"), "kapi-accesscard");
    link.unmount();

    renderKapi(<KapiAccessCard {...native} icon={null} title="Ir" onClick={() => {}} />);
    expectRoot(screen.getByRole("button"), "kapi-accesscard");
  });
});

describe("passthrough nativo: compuestos y portaleados (className/style/id en la superficie)", () => {
  it("KapiConfirm: en la tarjeta del modal", () => {
    renderKapi(<KapiConfirm {...native} open title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapi-modal");
  });

  it("KapiLoading: en la tarjeta del spinner", () => {
    renderKapi(<KapiLoading {...native} open />);
    expectRoot(document.getElementById("pt"), "kapi-loading");
  });

  it("KapiTooltip y KapiMenuButton: en el envoltorio del disparador", () => {
    const { unmount } = renderKapi(
      <KapiTooltip {...native} label="Ayuda">
        <button type="button">?</button>
      </KapiTooltip>
    );
    expectRoot(document.getElementById("pt"), "kapi-tip");
    unmount();

    renderKapi(<KapiMenuButton {...native} label="Acciones" items={[{ label: "Editar" }]} />);
    expectRoot(document.getElementById("pt"), "kapi-menubtn");
  });

  it("KapiFab: en el contenedor flotante", () => {
    renderKapi(<KapiFab {...native} label="Nuevo" />);
    expectRoot(document.getElementById("pt"), "kapi-fab-wrap");
  });
});

describe("passthrough nativo: resto de display/feedback de raíz plana", () => {
  it("KapiDescriptionList: el style del consumidor se combina con --kapi-dl-cols", () => {
    renderKapi(<KapiDescriptionList {...native} columns={3} items={[{ label: "CUIT", value: "20-1" }]} />);
    const dl = screen.getByTestId("pt");
    expect(dl.tagName).toBe("DL");
    expectRoot(dl, "kapi-dl");
    expect(dl.style.getPropertyValue("--kapi-dl-cols")).toBe("3");
  });

  it("KapiSkeleton: style gana sobre las medidas (como promete el JSDoc)", () => {
    renderKapi(<KapiSkeleton {...native} width={100} style={{ width: 40, marginTop: 3 }} />);
    const sk = screen.getByTestId("pt");
    expectRoot(sk, "kapi-sk");
    expect(sk).toHaveStyle({ width: "40px" });
  });

  it("KapiOfflineBanner (forceOffline): en la barra, con role=status propio", () => {
    renderKapi(<KapiOfflineBanner {...native} forceOffline />);
    const bar = screen.getByTestId("pt");
    expectRoot(bar, "kapi-offline-banner");
    expect(bar).toHaveAttribute("role", "status");
  });

  it("KapiBulkBar y KapiUnsavedBar: en la región, que conserva rol y nombre", () => {
    const { unmount } = renderKapi(<KapiBulkBar {...native} count={2} onClear={() => {}} />);
    const bulk = screen.getByTestId("pt");
    expectRoot(bulk, "kapi-bulk-bar");
    expect(bulk).toHaveAttribute("role", "region");
    expect(bulk).toHaveAccessibleName();
    unmount();

    renderKapi(<KapiUnsavedBar {...native} count={1} onDiscard={() => {}} onSave={() => {}} />);
    const unsaved = screen.getByTestId("pt");
    expectRoot(unsaved, "kapi-unsaved-bar");
    expect(unsaved).toHaveAttribute("role", "region");
    expect(unsaved).toHaveAccessibleName();
  });

  it("KapiCountdown: en el chip (role=timer)", () => {
    renderKapi(<KapiCountdown {...native} to={Date.now() + 60_000} />);
    expectRoot(screen.getByRole("timer"), "kapi-countdown");
  });

  it("KapiAnnotation: en el término", () => {
    renderKapi(
      <KapiAnnotation {...native} info="Clave">
        CUIT
      </KapiAnnotation>
    );
    expectRoot(screen.getByTestId("pt"), "kapi-annotation");
  });
});

describe("passthrough nativo: superficies de compuestos y portaleados", () => {
  it("KapiToastContainer: en la pila", () => {
    renderKapi(<KapiToastContainer {...native} />);
    expectRoot(document.getElementById("pt"), "kapi-toasts");
  });

  it("KapiAccountMenu: en el menú", () => {
    renderKapi(
      <KapiAccountMenu {...native} open onClose={() => {}} user={{ name: "Ana Gómez", email: "a@x" }} />
    );
    const menu = document.getElementById("pt");
    expectRoot(menu, "kapi-acct");
    expect(menu).toHaveAttribute("role", "menu");
  });

  it("KapiContextSlot: en el contenedor del panel", () => {
    renderKapi(
      <KapiContextSlot {...native} title="Filtros" defaultOpen>
        Contenido
      </KapiContextSlot>
    );
    expectRoot(document.getElementById("pt"), "kapi-ctxslot");
  });

  it("KapiPhotoView: en el botón del thumbnail", () => {
    renderKapi(
      <KapiPhotoView {...native} content="MG" label="Foto de María">
        MG
      </KapiPhotoView>
    );
    const thumb = document.getElementById("pt");
    expectRoot(thumb, "kapi-photo-thumb");
    expect(thumb?.tagName).toBe("BUTTON");
  });
});

describe("passthrough nativo: la geometría calculada gana sobre style", () => {
  const geo = { ...native, style: { marginTop: 3, top: 999, left: 999, width: 999, height: 999 } };

  it("KapiTour: la posición del popover gana; el resto del style llega", () => {
    renderKapi(
      <>
        <div id="paso">A</div>
        <KapiTour
          {...geo}
          open
          onClose={() => {}}
          steps={[{ element: "#paso", title: "Uno", description: "Paso" }]}
        />
      </>
    );
    const pop = screen.getByRole("dialog", { name: "Uno" });
    expectRoot(pop, "kapi-tour__pop");
    expect(pop.style.top).not.toBe("999px");
    expect(pop.style.left).not.toBe("999px");
  });

  it("KapiContextMenu: left/top/width calculados ganan", () => {
    renderKapi(
      <KapiContextMenu {...geo} open x={10} y={20} items={[{ label: "Copiar" }]} onClose={() => {}} />
    );
    const menu = screen.getByRole("menu");
    expectRoot(menu, "kapi-ctxmenu");
    expect(menu.style.left).not.toBe("999px");
    expect(menu.style.top).not.toBe("999px");
    expect(menu.style.width).toBe("210px");
  });

  it("KapiContextPanel: sin redimensionar respeta style; redimensionado, el ancho gana", () => {
    renderKapi(
      <KapiContextPanel
        {...geo}
        title="Panel"
        resizable
        sections={[{ id: "s", items: [{ id: "a", label: "Uno" }] }]}
      />
    );
    const aside = document.getElementById("pt") as HTMLElement;
    expectRoot(aside, "kapi-ctxpanel");
    expect(aside.style.width).toBe("999px");
    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
    expect(aside.style.width).not.toBe("999px");
    expect(aside).toHaveStyle({ marginTop: "3px" });
  });

  it("KapiShapeSheet: cerrado respeta style; abierto, width/height ganan", async () => {
    const { user } = renderKapi(
      <KapiShapeSheet {...geo} title="Rápido" label="Abrir rápido" width={300} height={250}>
        Hola
      </KapiShapeSheet>
    );
    const shape = document.getElementById("pt") as HTMLElement;
    expectRoot(shape, "kapi-shape");
    expect(shape.style.width).toBe("999px");
    await user.click(screen.getByRole("button", { name: "Abrir rápido" }));
    expect(shape).toHaveStyle({ width: "300px", height: "250px", marginTop: "3px" });
  });

  it("KapiFab: arrastrado, la posición gana sobre style", () => {
    renderKapi(<KapiFab {...geo} label="Nuevo" draggable />);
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
  it("KapiPagination: rest en el <nav>; aria-label gana sobre labels.nav", () => {
    const { unmount } = renderKapi(
      <KapiPagination {...native} page={1} pageSize={10} total={42} onPageChange={() => {}} />
    );
    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expectRoot(nav, "kapi-tablefoot");
    expect(nav).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapi(
      <KapiPagination aria-label="Páginas" page={1} pageSize={10} total={42} onPageChange={() => {}} />
    );
    expect(screen.getByRole("navigation", { name: "Páginas" })).toBeInTheDocument();
  });

  it("KapiTableFilter y KapiFacetedSearch: rest en la región search", () => {
    const { unmount } = renderKapi(
      <KapiTableFilter
        {...native}
        value={{ text: "", column: null }}
        onChange={() => {}}
        columns={[{ key: "a", label: "A" }]}
      />
    );
    const filter = screen.getByRole("search");
    expectRoot(filter, "kapi-tablefilter");
    expect(filter).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapi(<KapiFacetedSearch {...native} facets={[]} chips={[]} onText={() => {}} />);
    const facets = screen.getByRole("search");
    expectRoot(facets, "kapi-facets");
    expect(facets).toHaveAttribute("data-testid", "pt");
  });

  it("KapiField y KapiPageHeader: rest en la raíz", () => {
    const { unmount } = renderKapi(
      <KapiField {...native} label="Nombre">
        <input />
      </KapiField>
    );
    expectRoot(screen.getByTestId("pt"), "kapi-field");
    unmount();

    renderKapi(<KapiPageHeader {...native} title="Personas" />);
    const header = screen.getByTestId("pt");
    expect(header.tagName).toBe("HEADER");
    expectRoot(header, "kapi-pageheader");
  });

  it("KapiFileUpload: className/style en el envoltorio; id sigue yendo a la zona", () => {
    renderKapi(<KapiFileUpload className="extra" style={{ marginTop: 3 }} id="zona" />);
    const zone = screen.getByRole("button");
    expect(zone).toHaveAttribute("id", "zona");
    const wrap = zone.parentElement;
    expect(wrap).toHaveClass("kapi-upload-wrap", "extra");
    expect(wrap).toHaveStyle({ marginTop: "3px" });
  });

  it("KapiShell: rest en la raíz .kapi; las variables del tema conviven con style", () => {
    renderKapi(<KapiShell {...native}>Hola</KapiShell>);
    const shell = screen.getByTestId("pt");
    expectRoot(shell, "kapi");
    expect(shell).toHaveAttribute("data-theme");
    expect(shell.style.getPropertyValue("--kapi-font")).not.toBe("");
  });

  it("KapiCanvasForm: en el <dialog> del offcanvas", () => {
    renderKapi(
      <KapiCanvasForm {...native} open title="Editar" onClose={() => {}} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    const dialog = document.getElementById("pt") as HTMLElement;
    expectRoot(dialog, "kapi-offc");
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.style.getPropertyValue("--kapi-offc-push-x")).not.toBe("");
  });

  it("KapiSplitModal: en la tarjeta principal", () => {
    renderKapi(<KapiSplitModal {...native} open title="Detalle" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapi-modal");
  });
});

describe("passthrough nativo: cobertura de los no verificados (T2)", () => {
  it("KapiTable: en la carcasa", () => {
    renderKapi(<KapiTable {...native} columns={[{ key: "n", label: "N" }]} rows={[{ id: 1, n: "Ana" }]} />);
    expectRoot(document.getElementById("pt"), "kapi-table-shell");
  });

  it("KapiInputGroup, KapiAccordion y KapiTabs: rest en la raíz sin perder el rol", () => {
    const g = renderKapi(
      <KapiInputGroup {...native} aria-label="Monto">
        <KapiInput aria-label="Valor" />
      </KapiInputGroup>
    );
    const group = screen.getByRole("group", { name: "Monto" });
    expectRoot(group, "kapi-inputgroup");
    expect(group).toHaveAttribute("data-testid", "pt");
    g.unmount();

    const a = renderKapi(<KapiAccordion {...native} items={[{ id: "a", title: "A", content: "x" }]} />);
    expectRoot(screen.getByTestId("pt"), "kapi-accordion");
    a.unmount();

    renderKapi(
      <KapiTabs
        {...native}
        aria-label="Vistas"
        items={[{ id: "a", label: "A" }]}
        value="a"
        onChange={() => {}}
      />
    );
    const tablist = screen.getByRole("tablist", { name: "Vistas" });
    expectRoot(tablist, "kapi-tabs");
    expect(tablist).toHaveAttribute("data-testid", "pt");
  });

  it("KapiFilterChips: rest en el grupo; aria-label nativo gana sobre el default", () => {
    const { unmount } = renderKapi(
      <KapiFilterChips {...native} items={[{ id: "a", label: "A" }]} value="a" onChange={() => {}} />
    );
    const group = screen.getByRole("group", { name: "Filtros" });
    expectRoot(group, "kapi-filterchips");
    expect(group).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapi(<KapiFilterChips aria-label="Estado" items={[]} value="a" onChange={() => {}} />);
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
  });

  it("KapiCommandPalette, KapiOffcanvas y KapiModal: en el diálogo / la tarjeta", () => {
    const c = renderKapi(<KapiCommandPalette {...native} open onClose={() => {}} groups={[]} />);
    expectRoot(document.getElementById("pt"), "kapi-cmdk");
    c.unmount();

    const o = renderKapi(<KapiOffcanvas {...native} open title="Panel" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapi-offc");
    o.unmount();

    renderKapi(<KapiModal {...native} open title="Modal" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapi-modal");
  });

  it("KapiOffcanvasStack: la config del panel lleva className/style/id al diálogo", () => {
    const Opener = () => {
      const stack = useKapiOffcanvasStack();
      useEffect(() => {
        stack.push({ ...native, title: "Apilado", content: "x" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return null;
    };
    renderKapi(
      <KapiOffcanvasStack>
        <Opener />
      </KapiOffcanvasStack>
    );
    expectRoot(document.getElementById("pt"), "kapi-offc");
  });

  it("KapiPopover: en la superficie; la posición calculada gana sobre style", () => {
    const Anchored = () => {
      const anchor = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={anchor} type="button">
            Abrir
          </button>
          <KapiPopover
            {...native}
            style={{ marginTop: 3, top: 999 }}
            open
            anchorRef={anchor}
            onClose={() => {}}
          >
            Hola
          </KapiPopover>
        </>
      );
    };
    renderKapi(<Anchored />);
    const pop = document.getElementById("pt") as HTMLElement;
    expectRoot(pop, "kapi-popover");
    expect(pop.style.top).not.toBe("999px");
  });

  it("KapiSelect y selectores de fecha: className/style en el envoltorio; id sigue en el control", () => {
    const rendered: Array<[ReactElement, string]> = [
      [
        <KapiSelect key="s" className="extra" style={{ marginTop: 3 }} id="pt" options={[]} aria-label="S" />,
        "kapisel"
      ],
      [
        <KapiDatePicker key="d" className="extra" style={{ marginTop: 3 }} id="pt" aria-label="D" />,
        "kapi-dp"
      ],
      [
        <KapiDateRangePicker key="r" className="extra" style={{ marginTop: 3 }} id="pt" aria-label="R" />,
        "kapi-dp"
      ]
    ];
    for (const [el, base] of rendered) {
      const { unmount } = renderKapi(el);
      const control = document.getElementById("pt") as HTMLElement;
      const wrap = control.closest(`.${base}`);
      expect(wrap).toHaveClass("extra");
      expect(wrap).toHaveStyle({ marginTop: "3px" });
      unmount();
    }
  });

  it("inputs enmascarados: atributos nativos al <input> (vía KapiInput)", () => {
    for (const el of [
      <KapiDniInput key="dni" {...native} aria-label="DNI" />,
      <KapiCuitInput key="cuit" {...native} aria-label="CUIT" />,
      <KapiCurrencyInput key="cur" {...native} aria-label="Monto" />
    ]) {
      const { container, unmount } = renderKapi(el);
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
    ["KapiAvatar", <KapiAvatar key="x" {...native} name="Ana Gómez" />, "kapi-avatar"],
    [
      "KapiAvatarGroup",
      <KapiAvatarGroup key="x" {...native} items={[{ name: "Ana" }]} />,
      "kapi-avatargroup"
    ],
    [
      "KapiBadge",
      <KapiBadge key="x" {...native}>
        Nuevo
      </KapiBadge>,
      "kapi-badge"
    ],
    ["KapiIconTile", <KapiIconTile key="x" {...native} icon={null} />, "kapi-icontile"],
    ["KapiStat", <KapiStat key="x" {...native} label="Alumnos" value={3} />, "kapi-statcard"],
    [
      "KapiTag",
      <KapiTag key="x" {...native}>
        Activo
      </KapiTag>,
      "kapi-tag"
    ],
    ["KapiEmpty", <KapiEmpty key="x" {...native} title="Nada" />, "kapi-empty"],
    ["KapiCard", <KapiCard key="x" {...native} />, "kapi-card"],
    ["KapiCardHeader", <KapiCardHeader key="x" {...native} title="T" />, "kapi-panelcard__head"],
    ["KapiCardBody", <KapiCardBody key="x" {...native} />, "kapi-card__body"],
    ["KapiCardFooter", <KapiCardFooter key="x" {...native} />, "kapi-card__foot"],
    ["KapiCluster", <KapiCluster key="x" {...native} />, "kapi-clusterx"],
    ["KapiGrid", <KapiGrid key="x" {...native} />, "kapi-gridx"],
    ["KapiStack", <KapiStack key="x" {...native} />, "kapi-stackx"],
    [
      "KapiPanelLabel",
      <KapiPanelLabel key="x" {...native}>
        Sección
      </KapiPanelLabel>,
      "kapi-ct"
    ],
    ["KapiPanelDivider", <KapiPanelDivider key="x" {...native} />, "kapi-ctxdivider"],
    [
      "KapiPanelHint",
      <KapiPanelHint key="x" {...native}>
        Ayuda
      </KapiPanelHint>,
      "kapi-hint"
    ],
    [
      "KapiPanelList",
      <KapiPanelList key="x" {...native}>
        x
      </KapiPanelList>,
      "kapi-ctxlist"
    ],
    [
      "KapiPanelItem",
      <KapiPanelItem key="x" {...native}>
        Ítem
      </KapiPanelItem>,
      "kapi-ctxitem"
    ],
    [
      "KapiPanelItem con icon",
      <KapiPanelItem key="x" {...native} icon={<svg />}>
        Ítem
      </KapiPanelItem>,
      "kapi-ctxitem"
    ],
    ["KapiComment", <KapiComment key="x" {...native} author="Ana" body="Hola" />, "kapi-comment"],
    [
      "KapiMessageBubble",
      <KapiMessageBubble key="x" {...native}>
        Hola
      </KapiMessageBubble>,
      "kapi-bubble"
    ],
    [
      "KapiChatDivider",
      <KapiChatDivider key="x" {...native}>
        Hoy
      </KapiChatDivider>,
      "kapi-chatdiv"
    ],
    [
      "KapiChatList",
      <KapiChatList key="x" {...native} items={[{ id: "a", name: "Ana" }]} />,
      "kapi-chatlist"
    ],
    [
      "KapiChatThread",
      <KapiChatThread key="x" {...native}>
        <span>Hola</span>
      </KapiChatThread>,
      "kapi-chatthread"
    ],
    ["KapiTypingIndicator", <KapiTypingIndicator key="x" {...native} names={["Ana"]} />, "kapi-typing"],
    [
      "KapiFileList",
      <KapiFileList key="x" {...native}>
        <li>a</li>
      </KapiFileList>,
      "kapi-filelist"
    ],
    [
      "KapiFileItem",
      <ul key="x">
        <KapiFileItem {...native} name="a.pdf" />
      </ul>,
      "kapi-file"
    ],
    [
      "KapiCollapsiblePanelStripItem",
      <KapiCollapsiblePanelStripItem key="x" {...native} icon={null} label="Filtros" />,
      "kapi-cpanel__stripbtn"
    ]
  ];

  it.each(cases)("%s: className/style/id en la raíz", (_name, el, base) => {
    renderKapi(el);
    expectRoot(document.getElementById("pt"), base);
  });

  it("KapiComposer: className/style a la barra; id y data-* al textarea", () => {
    renderKapi(<KapiComposer {...native} onSubmit={() => {}} />);
    const box = screen.getByRole("textbox");
    const root = box.closest(".kapi-chatcomposer");
    expect(root).toHaveClass("kapi-chatcomposer", "extra");
    expect(root).toHaveStyle({ marginTop: "3px" });
    expect(box).toHaveAttribute("id", "pt");
    expect(box).toHaveAttribute("data-testid", "pt");
  });

  it("KapiPanelItem: rest antes de las props propias (aria-current no se pisa)", () => {
    renderKapi(
      <KapiPanelItem active aria-current={false}>
        Ítem
      </KapiPanelItem>
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-current", "page");
  });

  const controls: Array<[string, ReactElement, string]> = [
    ["KapiInput", <KapiInput key="x" {...native} aria-label="A" />, "INPUT"],
    ["KapiTextarea", <KapiTextarea key="x" {...native} aria-label="A" />, "TEXTAREA"],
    ["KapiNumberStepper", <KapiNumberStepper key="x" {...native} value={1} onChange={() => {}} />, "INPUT"],
    ["KapiSlider", <KapiSlider key="x" {...native} value={1} onChange={() => {}} aria-label="A" />, "INPUT"],
    [
      "KapiButton",
      <KapiButton key="x" {...native}>
        Ir
      </KapiButton>,
      "BUTTON"
    ]
  ];

  it.each(controls)("%s: className/style/id en el control nativo", (_name, el, tag) => {
    renderKapi(el);
    const control = document.getElementById("pt") as HTMLElement;
    expect(control.tagName).toBe(tag);
    expect(control).toHaveClass("extra");
    expect(control).toHaveStyle({ marginTop: "3px" });
  });

  it.each([
    ["KapiCheckbox", <KapiCheckbox key="x" {...native} label="Acepto" />],
    ["KapiRadio", <KapiRadio key="x" {...native} label="Uno" />],
    ["KapiSwitch", <KapiSwitch key="x" {...native} aria-label="Activo" />]
  ])("%s: id/style al <input>, className a la etiqueta", (_name, el) => {
    renderKapi(el);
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

  it("KapiTabs onKeyDown: el del consumidor corre y la navegación sigue", () => {
    const onKeyDown = vi.fn();
    const onChange = vi.fn();
    renderKapi(<KapiTabs items={tabs} value="a" onChange={onChange} onKeyDown={onKeyDown} />);
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("KapiTabs onKeyDown con preventDefault: no navega", () => {
    const onChange = vi.fn();
    renderKapi(<KapiTabs items={tabs} value="a" onChange={onChange} onKeyDown={(e) => e.preventDefault()} />);
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("KapiFacetedSearch onMouseDown: el del consumidor corre y el foco va al campo", () => {
    const onMouseDown = vi.fn();
    renderKapi(<KapiFacetedSearch facets={[]} chips={[]} onText={() => {}} onMouseDown={onMouseDown} />);
    fireEvent.mouseDown(screen.getByRole("search"));
    expect(onMouseDown).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("KapiFacetedSearch onMouseDown con preventDefault: no enfoca ni abre", () => {
    renderKapi(
      <KapiFacetedSearch facets={[]} chips={[]} onText={() => {}} onMouseDown={(e) => e.preventDefault()} />
    );
    fireEvent.mouseDown(screen.getByRole("search"));
    const input = screen.getByRole("combobox");
    expect(input).not.toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
