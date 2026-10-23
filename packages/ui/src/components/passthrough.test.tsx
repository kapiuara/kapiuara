import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useEffect, useRef, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapiuara } from "../test/renderKapiuara";
import { KapiuaraAnnotation } from "./display/KapiuaraAnnotation";
import { KapiuaraDescriptionList } from "./display/KapiuaraDescriptionList";
import { KapiuaraTimeline } from "./display/KapiuaraTimeline";
import { KapiuaraComment } from "./display/KapiuaraComment";
import { KapiuaraFileItem, KapiuaraFileList } from "./display/KapiuaraFileItem";
import { KapiuaraBulkBar } from "./feedback/KapiuaraBulkBar";
import { KapiuaraCountdown } from "./feedback/KapiuaraCountdown";
import { KapiuaraOfflineBanner } from "./feedback/KapiuaraOfflineBanner";
import { KapiuaraSkeleton } from "./feedback/KapiuaraSkeleton";
import { KapiuaraToastContainer } from "./feedback/KapiuaraToastContainer";
import { KapiuaraTour } from "./feedback/KapiuaraTour";
import { KapiuaraUnsavedBar } from "./feedback/KapiuaraUnsavedBar";
import { KapiuaraAccountMenu } from "./layout/KapiuaraAccountMenu";
import { KapiuaraContextSlot } from "./layout/KapiuaraContextSlot";
import { KapiuaraContextPanel } from "./navigation/KapiuaraContextPanel";
import { KapiuaraContextMenu } from "./overlays/KapiuaraContextMenu";
import { KapiuaraPhotoView } from "./overlays/KapiuaraPhotoView";
import { KapiuaraShapeSheet } from "./overlays/KapiuaraShapeSheet";
import { KapiuaraAlert } from "./feedback/KapiuaraAlert";
import { KapiuaraFab } from "./feedback/KapiuaraFab";
import { KapiuaraProgress } from "./feedback/KapiuaraProgress";
import { KapiuaraSegmented } from "./inputs/KapiuaraSegmented";
import { KapiuaraRail } from "./layout/KapiuaraRail";
import { KapiuaraCollapsiblePanel } from "./navigation/KapiuaraCollapsiblePanel";
import { KapiuaraWizard } from "./navigation/KapiuaraWizard";
import { KapiuaraBreadcrumb } from "./navigation/KapiuaraBreadcrumb";
import { KapiuaraLocaleProvider } from "./locale/KapiuaraLocaleProvider";
import { KapiuaraPanelGroup } from "./navigation/KapiuaraPanelGroup";
import { KapiuaraAccessCard } from "./layout/KapiuaraAccessCard";
import { KapiuaraDivider } from "./layout/KapiuaraDivider";
import { KapiuaraRating } from "./inputs/KapiuaraRating";
import { KapiuaraConfirm } from "./overlays/KapiuaraConfirm";
import { KapiuaraDropdown } from "./overlays/KapiuaraDropdown";
import { KapiuaraLoading } from "./overlays/KapiuaraLoading";
import { KapiuaraMenuButton } from "./overlays/KapiuaraMenuButton";
import { KapiuaraTooltip } from "./overlays/KapiuaraTooltip";
import { KapiuaraPagination } from "./data/KapiuaraPagination";
import { KapiuaraTableFilter } from "./data/KapiuaraTableFilter";
import { KapiuaraFacetedSearch } from "./inputs/KapiuaraFacetedSearch";
import { KapiuaraField } from "./inputs/KapiuaraField";
import { KapiuaraFileUpload } from "./inputs/KapiuaraFileUpload";
import { KapiuaraPageHeader } from "./layout/KapiuaraPageHeader";
import { KapiuaraShell } from "./layout/KapiuaraShell";
import { KapiuaraCanvasForm } from "./overlays/KapiuaraCanvasForm";
import { KapiuaraSplitModal } from "./overlays/KapiuaraSplitModal";
import { KapiuaraTable } from "./data/KapiuaraTable";
import { KapiuaraInputGroup } from "./inputs/KapiuaraInputGroup";
import { KapiuaraAccordion } from "./navigation/KapiuaraAccordion";
import { KapiuaraFilterChips } from "./navigation/KapiuaraFilterChips";
import { KapiuaraTabs } from "./navigation/KapiuaraTabs";
import { KapiuaraSteps } from "./navigation/KapiuaraSteps";
import { KapiuaraCommandPalette } from "./overlays/KapiuaraCommandPalette";
import { KapiuaraOffcanvas } from "./overlays/KapiuaraOffcanvas";
import { KapiuaraOffcanvasStack, useKapiuaraOffcanvasStack } from "./overlays/KapiuaraOffcanvasStack";
import { KapiuaraPopover } from "./overlays/KapiuaraPopover";
import { KapiuaraModal } from "./overlays/KapiuaraModal";
import { KapiuaraSelect } from "./inputs/KapiuaraSelect";
import { KapiuaraDatePicker } from "./inputs/KapiuaraDatePicker";
import { KapiuaraDateRangePicker } from "./inputs/KapiuaraDateRangePicker";
import { KapiuaraCuitInput, KapiuaraCurrencyInput, KapiuaraDniInput } from "./inputs/KapiuaraMaskedInput";
import { KapiuaraAvatar } from "./display/KapiuaraAvatar";
import { KapiuaraAvatarGroup } from "./display/KapiuaraAvatarGroup";
import { KapiuaraBadge } from "./display/KapiuaraBadge";
import { KapiuaraIconTile } from "./display/KapiuaraIconTile";
import { KapiuaraStat } from "./display/KapiuaraStat";
import { KapiuaraTag } from "./display/KapiuaraTag";
import { KapiuaraEmpty } from "./feedback/KapiuaraEmpty";
import {
  KapiuaraCard,
  KapiuaraCardBody,
  KapiuaraCardFooter,
  KapiuaraCardHeader
} from "./layout/KapiuaraCard";
import { KapiuaraCluster } from "./layout/KapiuaraCluster";
import { KapiuaraGrid } from "./layout/KapiuaraGrid";
import { KapiuaraStack } from "./layout/KapiuaraStack";
import {
  KapiuaraPanelDivider,
  KapiuaraPanelHint,
  KapiuaraPanelItem,
  KapiuaraPanelLabel,
  KapiuaraPanelList
} from "./layout/KapiuaraPanelParts";
import { KapiuaraCollapsiblePanelStripItem } from "./navigation/KapiuaraCollapsiblePanel";
import { KapiuaraInput } from "./inputs/KapiuaraInput";
import { KapiuaraTextarea } from "./inputs/KapiuaraTextarea";
import { KapiuaraNumberStepper } from "./inputs/KapiuaraNumberStepper";
import { KapiuaraSlider } from "./inputs/KapiuaraSlider";
import { KapiuaraButton } from "./inputs/KapiuaraButton";
import { KapiuaraCheckbox } from "./inputs/KapiuaraCheckbox";
import { KapiuaraRadio } from "./inputs/KapiuaraRadio";
import { KapiuaraSwitch } from "./inputs/KapiuaraSwitch";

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
    renderKapiuara(
      <>
        <KapiuaraTimeline {...native} id="tl" data-testid="tl" items={[{ text: "Alta" }]} />
        <KapiuaraAlert {...native} id="al" data-testid="al" aria-live="off" title="Ojo" />
        <KapiuaraProgress {...native} data-testid="pr" id="pr" value={40} aria-label="Avance" />
      </>
    );
    expect(screen.getByTestId("tl")).toHaveClass("kapiuara-timeline", "extra");
    expect(screen.getByTestId("tl").tagName).toBe("OL");
    const alert = screen.getByTestId("al");
    expect(alert).toHaveClass("kapiuara-alert", "extra");
    expect(alert).toHaveAttribute("role", "status");
    expect(alert).toHaveAttribute("aria-live", "off");
    expect(screen.getByTestId("pr")).toHaveAttribute("id", "pr");
    expect(screen.getByRole("progressbar", { name: "Avance" })).toBeInTheDocument();
    // aria-label nombra al indicador, no al contenedor.
    expect(screen.getByTestId("pr")).not.toHaveAttribute("aria-label");
  });

  it("KapiuaraSteps: rest y ref en el <ol>", () => {
    const ref = createRef<HTMLOListElement>();
    renderKapiuara(
      <KapiuaraSteps {...native} ref={ref} aria-label="Circuito" steps={[{ id: "a", label: "A" }]} />
    );
    const list = screen.getByRole("list", { name: "Circuito" });
    expectRoot(list, "kapiuara-steps");
    expect(ref.current).toBe(list);
  });

  it("KapiuaraSegmented: data-* y clase en el radiogroup sin perder el rol", () => {
    renderKapiuara(
      <KapiuaraSegmented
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
    expectRoot(group, "kapiuara-seg");
    expect(group).toHaveAttribute("data-testid", "pt");
  });

  it("KapiuaraRail, KapiuaraCollapsiblePanel, KapiuaraWizard y KapiuaraDropdown", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraRail {...native} items={[{ id: "x", label: "Inicio", icon: null }]} />
    );
    expectRoot(screen.getByRole("navigation", { name: "Navegación principal" }), "kapiuara-rail");
    unmount();

    const panel = renderKapiuara(<KapiuaraCollapsiblePanel {...native}>Contenido</KapiuaraCollapsiblePanel>);
    const aside = screen.getByRole("complementary", { name: "Panel lateral" });
    expectRoot(aside, "kapiuara-cpanel");
    // El ancho propio (--cpanel-w) convive con el style del consumidor.
    expect(aside.style.getPropertyValue("--cpanel-w")).toBe("320px");
    panel.unmount();

    const wizard = renderKapiuara(<KapiuaraWizard {...native} steps={[{ title: "Uno", content: "Paso" }]} />);
    expectRoot(screen.getByTestId("pt"), "kapiuara-wz");
    wizard.unmount();

    renderKapiuara(
      <KapiuaraDropdown {...native} value="Activo" options={["Activo", "Baja"]} onChange={() => {}} />
    );
    expectRoot(screen.getByTestId("pt"), "kapiuara-dropdown");
  });
});

describe("passthrough nativo: KapiuaraBreadcrumb", () => {
  const items = [{ label: "Inicio", onClick: () => {} }, { label: "Ana" }];

  it("rest completo, ref y nombre por defecto en el <nav>", () => {
    const ref = createRef<HTMLElement>();
    renderKapiuara(<KapiuaraBreadcrumb {...native} ref={ref} items={items} />);
    const nav = screen.getByRole("navigation", { name: "Ubicación" });
    expectRoot(nav, "kapiuara-breadcrumb");
    expect(nav).toHaveAttribute("data-testid", "pt");
    expect(ref.current).toBe(nav);
  });

  it("nombre: labels del provider < prop labels < aria-label", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraLocaleProvider labels={{ breadcrumb: { navigation: "Breadcrumb" } }}>
        <KapiuaraBreadcrumb items={items} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    unmount();

    const second = renderKapiuara(<KapiuaraBreadcrumb items={items} labels={{ navigation: "Ruta" }} />);
    expect(screen.getByRole("navigation", { name: "Ruta" })).toBeInTheDocument();
    second.unmount();

    const third = renderKapiuara(
      <KapiuaraBreadcrumb items={items} labels={{ navigation: "Ruta" }} aria-label="Migas" />
    );
    expect(screen.getByRole("navigation", { name: "Migas" })).toBeInTheDocument();
    third.unmount();
  });
});

describe("passthrough nativo: rezagados de la auditoría", () => {
  it("KapiuaraDivider con label: rest en el separador etiquetado", () => {
    renderKapiuara(<KapiuaraDivider {...native} label="o" />);
    const sep = screen.getByRole("separator");
    expectRoot(sep, "kapiuara-divider-labeled");
    expect(sep).toHaveAttribute("data-testid", "pt");
    expect(sep).toHaveTextContent("o");
  });

  it("KapiuaraDivider y KapiuaraRating: rest completo sin perder rol ni nombre", () => {
    const { unmount } = renderKapiuara(<KapiuaraDivider {...native} />);
    const sep = screen.getByRole("separator");
    expectRoot(sep, "kapiuara-divider");
    expect(sep).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapiuara(<KapiuaraRating {...native} value={2} onChange={() => {}} />);
    const slider = screen.getByRole("slider", { name: "Calificación" });
    expectRoot(slider, "kapiuara-rating");
    expect(slider).toHaveAttribute("data-testid", "pt");
  });

  it("KapiuaraPanelGroup y KapiuaraAccessCard: className/style/id en la raíz", () => {
    const { unmount } = renderKapiuara(<KapiuaraPanelGroup {...native} label="Grupo" items={[]} />);
    expectRoot(document.getElementById("pt"), "kapiuara-panelgroup");
    unmount();

    const link = renderKapiuara(<KapiuaraAccessCard {...native} icon={null} title="Ir" href="/x" />);
    expectRoot(screen.getByRole("link"), "kapiuara-accesscard");
    link.unmount();

    renderKapiuara(<KapiuaraAccessCard {...native} icon={null} title="Ir" onClick={() => {}} />);
    expectRoot(screen.getByRole("button"), "kapiuara-accesscard");
  });
});

describe("passthrough nativo: compuestos y portaleados (className/style/id en la superficie)", () => {
  it("KapiuaraConfirm: en la tarjeta del modal", () => {
    renderKapiuara(
      <KapiuaraConfirm {...native} open title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />
    );
    expectRoot(document.getElementById("pt"), "kapiuara-modal");
  });

  it("KapiuaraLoading: en la tarjeta del spinner", () => {
    renderKapiuara(<KapiuaraLoading {...native} open />);
    expectRoot(document.getElementById("pt"), "kapiuara-loading");
  });

  it("KapiuaraTooltip y KapiuaraMenuButton: en el envoltorio del disparador", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraTooltip {...native} label="Ayuda">
        <button type="button">?</button>
      </KapiuaraTooltip>
    );
    expectRoot(document.getElementById("pt"), "kapiuara-tip");
    unmount();

    renderKapiuara(<KapiuaraMenuButton {...native} label="Acciones" items={[{ label: "Editar" }]} />);
    expectRoot(document.getElementById("pt"), "kapiuara-menubtn");
  });

  it("KapiuaraFab: en el contenedor flotante", () => {
    renderKapiuara(<KapiuaraFab {...native} label="Nuevo" />);
    expectRoot(document.getElementById("pt"), "kapiuara-fab-wrap");
  });
});

describe("passthrough nativo: resto de display/feedback de raíz plana", () => {
  it("KapiuaraDescriptionList: el style del consumidor se combina con --kapiuara-dl-cols", () => {
    renderKapiuara(
      <KapiuaraDescriptionList {...native} columns={3} items={[{ label: "CUIT", value: "20-1" }]} />
    );
    const dl = screen.getByTestId("pt");
    expect(dl.tagName).toBe("DL");
    expectRoot(dl, "kapiuara-dl");
    expect(dl.style.getPropertyValue("--kapiuara-dl-cols")).toBe("3");
  });

  it("KapiuaraSkeleton: style gana sobre las medidas (como promete el JSDoc)", () => {
    renderKapiuara(<KapiuaraSkeleton {...native} width={100} style={{ width: 40, marginTop: 3 }} />);
    const sk = screen.getByTestId("pt");
    expectRoot(sk, "kapiuara-sk");
    expect(sk).toHaveStyle({ width: "40px" });
  });

  it("KapiuaraOfflineBanner (forceOffline): en la barra, con role=status propio", () => {
    renderKapiuara(<KapiuaraOfflineBanner {...native} forceOffline />);
    const bar = screen.getByTestId("pt");
    expectRoot(bar, "kapiuara-offline-banner");
    expect(bar).toHaveAttribute("role", "status");
  });

  it("KapiuaraBulkBar y KapiuaraUnsavedBar: en la región, que conserva rol y nombre", () => {
    const { unmount } = renderKapiuara(<KapiuaraBulkBar {...native} count={2} onClear={() => {}} />);
    const bulk = screen.getByTestId("pt");
    expectRoot(bulk, "kapiuara-bulk-bar");
    expect(bulk).toHaveAttribute("role", "region");
    expect(bulk).toHaveAccessibleName();
    unmount();

    renderKapiuara(<KapiuaraUnsavedBar {...native} count={1} onDiscard={() => {}} onSave={() => {}} />);
    const unsaved = screen.getByTestId("pt");
    expectRoot(unsaved, "kapiuara-unsaved-bar");
    expect(unsaved).toHaveAttribute("role", "region");
    expect(unsaved).toHaveAccessibleName();
  });

  it("KapiuaraCountdown: en el chip (role=timer)", () => {
    renderKapiuara(<KapiuaraCountdown {...native} to={Date.now() + 60_000} />);
    expectRoot(screen.getByRole("timer"), "kapiuara-countdown");
  });

  it("KapiuaraAnnotation: en el término", () => {
    renderKapiuara(
      <KapiuaraAnnotation {...native} info="Clave">
        CUIT
      </KapiuaraAnnotation>
    );
    expectRoot(screen.getByTestId("pt"), "kapiuara-annotation");
  });
});

describe("passthrough nativo: superficies de compuestos y portaleados", () => {
  it("KapiuaraToastContainer: en la pila", () => {
    renderKapiuara(<KapiuaraToastContainer {...native} />);
    expectRoot(document.getElementById("pt"), "kapiuara-toasts");
  });

  it("KapiuaraAccountMenu: en el menú", () => {
    renderKapiuara(
      <KapiuaraAccountMenu {...native} open onClose={() => {}} user={{ name: "Ana Gómez", email: "a@x" }} />
    );
    const menu = document.getElementById("pt");
    expectRoot(menu, "kapiuara-acct");
    expect(menu).toHaveAttribute("role", "menu");
  });

  it("KapiuaraContextSlot: en el contenedor del panel", () => {
    renderKapiuara(
      <KapiuaraContextSlot {...native} title="Filtros" defaultOpen>
        Contenido
      </KapiuaraContextSlot>
    );
    expectRoot(document.getElementById("pt"), "kapiuara-ctxslot");
  });

  it("KapiuaraPhotoView: en el botón del thumbnail", () => {
    renderKapiuara(
      <KapiuaraPhotoView {...native} content="MG" label="Foto de María">
        MG
      </KapiuaraPhotoView>
    );
    const thumb = document.getElementById("pt");
    expectRoot(thumb, "kapiuara-photo-thumb");
    expect(thumb?.tagName).toBe("BUTTON");
  });
});

describe("passthrough nativo: la geometría calculada gana sobre style", () => {
  const geo = { ...native, style: { marginTop: 3, top: 999, left: 999, width: 999, height: 999 } };

  it("KapiuaraTour: la posición del popover gana; el resto del style llega", () => {
    renderKapiuara(
      <>
        <div id="paso">A</div>
        <KapiuaraTour
          {...geo}
          open
          onClose={() => {}}
          steps={[{ element: "#paso", title: "Uno", description: "Paso" }]}
        />
      </>
    );
    const pop = screen.getByRole("dialog", { name: "Uno" });
    expectRoot(pop, "kapiuara-tour__pop");
    expect(pop.style.top).not.toBe("999px");
    expect(pop.style.left).not.toBe("999px");
  });

  it("KapiuaraContextMenu: left/top/width calculados ganan", () => {
    renderKapiuara(
      <KapiuaraContextMenu {...geo} open x={10} y={20} items={[{ label: "Copiar" }]} onClose={() => {}} />
    );
    const menu = screen.getByRole("menu");
    expectRoot(menu, "kapiuara-ctxmenu");
    expect(menu.style.left).not.toBe("999px");
    expect(menu.style.top).not.toBe("999px");
    expect(menu.style.width).toBe("210px");
  });

  it("KapiuaraContextPanel: sin redimensionar respeta style; redimensionado, el ancho gana", () => {
    renderKapiuara(
      <KapiuaraContextPanel
        {...geo}
        title="Panel"
        resizable
        sections={[{ id: "s", items: [{ id: "a", label: "Uno" }] }]}
      />
    );
    const aside = document.getElementById("pt") as HTMLElement;
    expectRoot(aside, "kapiuara-ctxpanel");
    expect(aside.style.width).toBe("999px");
    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
    expect(aside.style.width).not.toBe("999px");
    expect(aside).toHaveStyle({ marginTop: "3px" });
  });

  it("KapiuaraShapeSheet: cerrado respeta style; abierto, width/height ganan", async () => {
    const { user } = renderKapiuara(
      <KapiuaraShapeSheet {...geo} title="Rápido" label="Abrir rápido" width={300} height={250}>
        Hola
      </KapiuaraShapeSheet>
    );
    const shape = document.getElementById("pt") as HTMLElement;
    expectRoot(shape, "kapiuara-shape");
    expect(shape.style.width).toBe("999px");
    await user.click(screen.getByRole("button", { name: "Abrir rápido" }));
    expect(shape).toHaveStyle({ width: "300px", height: "250px", marginTop: "3px" });
  });

  it("KapiuaraFab: arrastrado, la posición gana sobre style", () => {
    renderKapiuara(<KapiuaraFab {...geo} label="Nuevo" draggable />);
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
  it("KapiuaraPagination: rest en el <nav>; aria-label gana sobre labels.nav", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraPagination {...native} page={1} pageSize={10} total={42} onPageChange={() => {}} />
    );
    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expectRoot(nav, "kapiuara-tablefoot");
    expect(nav).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapiuara(
      <KapiuaraPagination aria-label="Páginas" page={1} pageSize={10} total={42} onPageChange={() => {}} />
    );
    expect(screen.getByRole("navigation", { name: "Páginas" })).toBeInTheDocument();
  });

  it("KapiuaraTableFilter y KapiuaraFacetedSearch: rest en la región search", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraTableFilter
        {...native}
        value={{ text: "", column: null }}
        onChange={() => {}}
        columns={[{ key: "a", label: "A" }]}
      />
    );
    const filter = screen.getByRole("search");
    expectRoot(filter, "kapiuara-tablefilter");
    expect(filter).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapiuara(<KapiuaraFacetedSearch {...native} facets={[]} chips={[]} onText={() => {}} />);
    const facets = screen.getByRole("search");
    expectRoot(facets, "kapiuara-facets");
    expect(facets).toHaveAttribute("data-testid", "pt");
  });

  it("KapiuaraField y KapiuaraPageHeader: rest en la raíz", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraField {...native} label="Nombre">
        <input />
      </KapiuaraField>
    );
    expectRoot(screen.getByTestId("pt"), "kapiuara-field");
    unmount();

    renderKapiuara(<KapiuaraPageHeader {...native} title="Personas" />);
    const header = screen.getByTestId("pt");
    expect(header.tagName).toBe("HEADER");
    expectRoot(header, "kapiuara-pageheader");
  });

  it("KapiuaraFileUpload: className/style en el envoltorio; id sigue yendo a la zona", () => {
    renderKapiuara(<KapiuaraFileUpload className="extra" style={{ marginTop: 3 }} id="zona" />);
    const zone = screen.getByRole("button");
    expect(zone).toHaveAttribute("id", "zona");
    const wrap = zone.parentElement;
    expect(wrap).toHaveClass("kapiuara-upload-wrap", "extra");
    expect(wrap).toHaveStyle({ marginTop: "3px" });
  });

  it("KapiuaraShell: rest en la raíz .kapiuara; las variables del tema conviven con style", () => {
    renderKapiuara(<KapiuaraShell {...native}>Hola</KapiuaraShell>);
    const shell = screen.getByTestId("pt");
    expectRoot(shell, "kapiuara");
    expect(shell).toHaveAttribute("data-theme");
    expect(shell.style.getPropertyValue("--kapiuara-font")).not.toBe("");
  });

  it("KapiuaraCanvasForm: en el <dialog> del offcanvas", () => {
    renderKapiuara(
      <KapiuaraCanvasForm {...native} open title="Editar" onClose={() => {}} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </KapiuaraCanvasForm>
    );
    const dialog = document.getElementById("pt") as HTMLElement;
    expectRoot(dialog, "kapiuara-offc");
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.style.getPropertyValue("--kapiuara-offc-push-x")).not.toBe("");
  });

  it("KapiuaraSplitModal: en la tarjeta principal", () => {
    renderKapiuara(<KapiuaraSplitModal {...native} open title="Detalle" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapiuara-modal");
  });
});

describe("passthrough nativo: cobertura de los no verificados (T2)", () => {
  it("KapiuaraTable: en la carcasa", () => {
    renderKapiuara(
      <KapiuaraTable {...native} columns={[{ key: "n", label: "N" }]} rows={[{ id: 1, n: "Ana" }]} />
    );
    expectRoot(document.getElementById("pt"), "kapiuara-table-shell");
  });

  it("KapiuaraInputGroup, KapiuaraAccordion y KapiuaraTabs: rest en la raíz sin perder el rol", () => {
    const g = renderKapiuara(
      <KapiuaraInputGroup {...native} aria-label="Monto">
        <KapiuaraInput aria-label="Valor" />
      </KapiuaraInputGroup>
    );
    const group = screen.getByRole("group", { name: "Monto" });
    expectRoot(group, "kapiuara-inputgroup");
    expect(group).toHaveAttribute("data-testid", "pt");
    g.unmount();

    const a = renderKapiuara(
      <KapiuaraAccordion {...native} items={[{ id: "a", title: "A", content: "x" }]} />
    );
    expectRoot(screen.getByTestId("pt"), "kapiuara-accordion");
    a.unmount();

    renderKapiuara(
      <KapiuaraTabs
        {...native}
        aria-label="Vistas"
        tabs={[{ id: "a", label: "A" }]}
        value="a"
        onChange={() => {}}
      />
    );
    const tablist = screen.getByRole("tablist", { name: "Vistas" });
    expectRoot(tablist, "kapiuara-tabs");
    expect(tablist).toHaveAttribute("data-testid", "pt");
  });

  it("KapiuaraFilterChips: rest en el grupo; aria-label nativo gana sobre el default", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraFilterChips {...native} items={[{ id: "a", label: "A" }]} value="a" onChange={() => {}} />
    );
    const group = screen.getByRole("group", { name: "Filtros" });
    expectRoot(group, "kapiuara-filterchips");
    expect(group).toHaveAttribute("data-testid", "pt");
    unmount();

    renderKapiuara(<KapiuaraFilterChips aria-label="Estado" items={[]} value="a" onChange={() => {}} />);
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
  });

  it("KapiuaraCommandPalette, KapiuaraOffcanvas y KapiuaraModal: en el diálogo / la tarjeta", () => {
    const c = renderKapiuara(<KapiuaraCommandPalette {...native} open onClose={() => {}} groups={[]} />);
    expectRoot(document.getElementById("pt"), "kapiuara-cmdk");
    c.unmount();

    const o = renderKapiuara(<KapiuaraOffcanvas {...native} open title="Panel" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapiuara-offc");
    o.unmount();

    renderKapiuara(<KapiuaraModal {...native} open title="Modal" onClose={() => {}} />);
    expectRoot(document.getElementById("pt"), "kapiuara-modal");
  });

  it("KapiuaraOffcanvasStack: la config del panel lleva className/style/id al diálogo", () => {
    const Opener = () => {
      const stack = useKapiuaraOffcanvasStack();
      useEffect(() => {
        stack.push({ ...native, title: "Apilado", content: "x" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return null;
    };
    renderKapiuara(
      <KapiuaraOffcanvasStack>
        <Opener />
      </KapiuaraOffcanvasStack>
    );
    expectRoot(document.getElementById("pt"), "kapiuara-offc");
  });

  it("KapiuaraPopover: en la superficie; la posición calculada gana sobre style", () => {
    const Anchored = () => {
      const anchor = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={anchor} type="button">
            Abrir
          </button>
          <KapiuaraPopover
            {...native}
            style={{ marginTop: 3, top: 999 }}
            open
            anchorRef={anchor}
            onClose={() => {}}
          >
            Hola
          </KapiuaraPopover>
        </>
      );
    };
    renderKapiuara(<Anchored />);
    const pop = document.getElementById("pt") as HTMLElement;
    expectRoot(pop, "kapiuara-popover");
    expect(pop.style.top).not.toBe("999px");
  });

  it("KapiuaraSelect y selectores de fecha: className/style en el envoltorio; id sigue en el control", () => {
    const rendered: Array<[ReactElement, string]> = [
      [
        <KapiuaraSelect
          key="s"
          className="extra"
          style={{ marginTop: 3 }}
          id="pt"
          options={[]}
          aria-label="S"
        />,
        "kapiuarasel"
      ],
      [
        <KapiuaraDatePicker key="d" className="extra" style={{ marginTop: 3 }} id="pt" aria-label="D" />,
        "kapiuara-dp"
      ],
      [
        <KapiuaraDateRangePicker key="r" className="extra" style={{ marginTop: 3 }} id="pt" aria-label="R" />,
        "kapiuara-dp"
      ]
    ];
    for (const [el, base] of rendered) {
      const { unmount } = renderKapiuara(el);
      const control = document.getElementById("pt") as HTMLElement;
      const wrap = control.closest(`.${base}`);
      expect(wrap).toHaveClass("extra");
      expect(wrap).toHaveStyle({ marginTop: "3px" });
      unmount();
    }
  });

  it("inputs enmascarados: atributos nativos al <input> (vía KapiuaraInput)", () => {
    for (const el of [
      <KapiuaraDniInput key="dni" {...native} aria-label="DNI" />,
      <KapiuaraCuitInput key="cuit" {...native} aria-label="CUIT" />,
      <KapiuaraCurrencyInput key="cur" {...native} aria-label="Monto" />
    ]) {
      const { container, unmount } = renderKapiuara(el);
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
    ["KapiuaraAvatar", <KapiuaraAvatar key="x" {...native} name="Ana Gómez" />, "kapiuara-avatar"],
    [
      "KapiuaraAvatarGroup",
      <KapiuaraAvatarGroup key="x" {...native} items={[{ name: "Ana" }]} />,
      "kapiuara-avatargroup"
    ],
    [
      "KapiuaraBadge",
      <KapiuaraBadge key="x" {...native}>
        Nuevo
      </KapiuaraBadge>,
      "kapiuara-badge"
    ],
    ["KapiuaraIconTile", <KapiuaraIconTile key="x" {...native} icon={null} />, "kapiuara-icontile"],
    ["KapiuaraStat", <KapiuaraStat key="x" {...native} label="Alumnos" value={3} />, "kapiuara-statcard"],
    [
      "KapiuaraTag",
      <KapiuaraTag key="x" {...native}>
        Activo
      </KapiuaraTag>,
      "kapiuara-tag"
    ],
    ["KapiuaraEmpty", <KapiuaraEmpty key="x" {...native} title="Nada" />, "kapiuara-empty"],
    ["KapiuaraCard", <KapiuaraCard key="x" {...native} />, "kapiuara-card"],
    ["KapiuaraCardHeader", <KapiuaraCardHeader key="x" {...native} title="T" />, "kapiuara-panelcard__head"],
    ["KapiuaraCardBody", <KapiuaraCardBody key="x" {...native} />, "kapiuara-card__body"],
    ["KapiuaraCardFooter", <KapiuaraCardFooter key="x" {...native} />, "kapiuara-card__foot"],
    ["KapiuaraCluster", <KapiuaraCluster key="x" {...native} />, "kapiuara-clusterx"],
    ["KapiuaraGrid", <KapiuaraGrid key="x" {...native} />, "kapiuara-gridx"],
    ["KapiuaraStack", <KapiuaraStack key="x" {...native} />, "kapiuara-stackx"],
    [
      "KapiuaraPanelLabel",
      <KapiuaraPanelLabel key="x" {...native}>
        Sección
      </KapiuaraPanelLabel>,
      "kapiuara-ct"
    ],
    ["KapiuaraPanelDivider", <KapiuaraPanelDivider key="x" {...native} />, "kapiuara-ctxdivider"],
    [
      "KapiuaraPanelHint",
      <KapiuaraPanelHint key="x" {...native}>
        Ayuda
      </KapiuaraPanelHint>,
      "kapiuara-hint"
    ],
    [
      "KapiuaraPanelList",
      <KapiuaraPanelList key="x" {...native}>
        x
      </KapiuaraPanelList>,
      "kapiuara-ctxlist"
    ],
    [
      "KapiuaraPanelItem",
      <KapiuaraPanelItem key="x" {...native}>
        Ítem
      </KapiuaraPanelItem>,
      "kapiuara-ctxitem"
    ],
    [
      "KapiuaraPanelItem con icon",
      <KapiuaraPanelItem key="x" {...native} icon={<svg />}>
        Ítem
      </KapiuaraPanelItem>,
      "kapiuara-ctxitem"
    ],
    ["KapiuaraComment", <KapiuaraComment key="x" {...native} author="Ana" body="Hola" />, "kapiuara-comment"],
    [
      "KapiuaraFileList",
      <KapiuaraFileList key="x" {...native}>
        <li>a</li>
      </KapiuaraFileList>,
      "kapiuara-filelist"
    ],
    [
      "KapiuaraFileItem",
      <ul key="x">
        <KapiuaraFileItem {...native} name="a.pdf" />
      </ul>,
      "kapiuara-file"
    ],
    [
      "KapiuaraCollapsiblePanelStripItem",
      <KapiuaraCollapsiblePanelStripItem key="x" {...native} icon={null} label="Filtros" />,
      "kapiuara-cpanel__stripbtn"
    ]
  ];

  it.each(cases)("%s: className/style/id en la raíz", (_name, el, base) => {
    renderKapiuara(el);
    expectRoot(document.getElementById("pt"), base);
  });

  it("KapiuaraPanelItem: rest antes de las props propias (aria-current no se pisa)", () => {
    renderKapiuara(
      <KapiuaraPanelItem active aria-current={false}>
        Ítem
      </KapiuaraPanelItem>
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-current", "page");
  });

  const controls: Array<[string, ReactElement, string]> = [
    ["KapiuaraInput", <KapiuaraInput key="x" {...native} aria-label="A" />, "INPUT"],
    ["KapiuaraTextarea", <KapiuaraTextarea key="x" {...native} aria-label="A" />, "TEXTAREA"],
    [
      "KapiuaraNumberStepper",
      <KapiuaraNumberStepper key="x" {...native} value={1} onChange={() => {}} />,
      "INPUT"
    ],
    [
      "KapiuaraSlider",
      <KapiuaraSlider key="x" {...native} value={1} onChange={() => {}} aria-label="A" />,
      "INPUT"
    ],
    [
      "KapiuaraButton",
      <KapiuaraButton key="x" {...native}>
        Ir
      </KapiuaraButton>,
      "BUTTON"
    ]
  ];

  it.each(controls)("%s: className/style/id en el control nativo", (_name, el, tag) => {
    renderKapiuara(el);
    const control = document.getElementById("pt") as HTMLElement;
    expect(control.tagName).toBe(tag);
    expect(control).toHaveClass("extra");
    expect(control).toHaveStyle({ marginTop: "3px" });
  });

  it.each([
    ["KapiuaraCheckbox", <KapiuaraCheckbox key="x" {...native} label="Acepto" />],
    ["KapiuaraRadio", <KapiuaraRadio key="x" {...native} label="Uno" />],
    ["KapiuaraSwitch", <KapiuaraSwitch key="x" {...native} aria-label="Activo" />]
  ])("%s: id/style al <input>, className a la etiqueta", (_name, el) => {
    renderKapiuara(el);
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

  it("KapiuaraTabs onKeyDown: el del consumidor corre y la navegación sigue", () => {
    const onKeyDown = vi.fn();
    const onChange = vi.fn();
    renderKapiuara(<KapiuaraTabs tabs={tabs} value="a" onChange={onChange} onKeyDown={onKeyDown} />);
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("KapiuaraTabs onKeyDown con preventDefault: no navega", () => {
    const onChange = vi.fn();
    renderKapiuara(
      <KapiuaraTabs tabs={tabs} value="a" onChange={onChange} onKeyDown={(e) => e.preventDefault()} />
    );
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("KapiuaraFacetedSearch onMouseDown: el del consumidor corre y el foco va al campo", () => {
    const onMouseDown = vi.fn();
    renderKapiuara(
      <KapiuaraFacetedSearch facets={[]} chips={[]} onText={() => {}} onMouseDown={onMouseDown} />
    );
    fireEvent.mouseDown(screen.getByRole("search"));
    expect(onMouseDown).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("KapiuaraFacetedSearch onMouseDown con preventDefault: no enfoca ni abre", () => {
    renderKapiuara(
      <KapiuaraFacetedSearch
        facets={[]}
        chips={[]}
        onText={() => {}}
        onMouseDown={(e) => e.preventDefault()}
      />
    );
    fireEvent.mouseDown(screen.getByRole("search"));
    const input = screen.getByRole("combobox");
    expect(input).not.toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
