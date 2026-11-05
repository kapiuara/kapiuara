// Idiomas, primer día de la semana y RTL: el default (es, lunes, LTR) no cambia y cada eje se puede
// mover desde el KapiLocaleProvider, la prop del componente o el `dir` de la raíz.
import { screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiCalendar } from "../inputs/KapiCalendar";
import { KapiSegmented } from "../inputs/KapiSegmented";
import { KapiTabs } from "../navigation/KapiTabs";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiOffcanvas } from "../overlays/KapiOffcanvas";
import { KapiAvatarGroup } from "../display/KapiAvatarGroup";
import { KapiBulkBar } from "../feedback/KapiBulkBar";
import { KapiUnsavedBar } from "../feedback/KapiUnsavedBar";
import { KapiLocaleProvider, useKapiFormatLocale } from "./KapiLocaleProvider";
import type { KapiLabelOverrides } from "./labelRegistry";

const TODAY = new Date(2026, 9, 21); // miércoles 21 de octubre de 2026

const headers = () => screen.getAllByRole("columnheader").map((h) => h.getAttribute("aria-label"));
const firstCell = () => screen.getAllByRole("gridcell")[0]!;

/** Pone `dir` en la raíz `.kapi` del render (los portales viven adentro y lo heredan). */
const rtl = (container: HTMLElement) => container.setAttribute("dir", "rtl");

describe("primer día de la semana", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: TODAY });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("sin provider: lunes primero (como siempre)", () => {
    renderKapi(<KapiCalendar defaultMonth={TODAY} />);
    expect(headers()[0]).toBe("lunes");
    expect(headers()[6]).toBe("domingo");
    expect(firstCell()).toHaveAccessibleName("lunes 28 de septiembre de 2026");
  });

  it("con locale en-US: domingo primero, derivado del locale", () => {
    renderKapi(
      <KapiLocaleProvider locale="en-US">
        <KapiCalendar defaultMonth={TODAY} />
      </KapiLocaleProvider>
    );
    expect(headers()[0]).toBe("Sunday");
    expect(headers()[6]).toBe("Saturday");
    expect(firstCell()).toHaveAccessibleName("Sunday, September 27, 2026");
  });

  it("weekStartsOn del provider le gana al locale y la prop le gana al provider", () => {
    const { unmount } = renderKapi(
      <KapiLocaleProvider locale="en-US" weekStartsOn={1}>
        <KapiCalendar defaultMonth={TODAY} />
      </KapiLocaleProvider>
    );
    expect(headers()[0]).toBe("Monday");
    unmount();
    renderKapi(
      <KapiLocaleProvider weekStartsOn={1}>
        <KapiCalendar defaultMonth={TODAY} weekStartsOn={0} />
      </KapiLocaleProvider>
    );
    expect(headers()[0]).toBe("domingo");
  });

  it("Home/End siguen el día de inicio", async () => {
    const { user } = renderKapi(<KapiCalendar defaultValue={TODAY} weekStartsOn={0} />);
    await user.click(screen.getByRole("gridcell", { name: "miércoles 21 de octubre de 2026" }));
    await user.keyboard("{Home}");
    expect(screen.getByRole("gridcell", { name: "domingo 18 de octubre de 2026" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("gridcell", { name: "sábado 24 de octubre de 2026" })).toHaveFocus();
  });

  it("RTL: ArrowLeft avanza un día; en LTR retrocede (sin cambios)", async () => {
    const { user, container, unmount } = renderKapi(<KapiCalendar defaultValue={TODAY} />);
    await user.click(screen.getByRole("gridcell", { name: "miércoles 21 de octubre de 2026" }));
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("gridcell", { name: "martes 20 de octubre de 2026" })).toHaveFocus();
    unmount();
    const r = renderKapi(<KapiCalendar defaultValue={TODAY} />);
    rtl(r.container);
    await r.user.click(screen.getByRole("gridcell", { name: "miércoles 21 de octubre de 2026" }));
    await r.user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("gridcell", { name: "jueves 22 de octubre de 2026" })).toHaveFocus();
    expect(container).not.toHaveAttribute("dir");
  });
});

const TABS = [
  { id: "datos", label: "Datos" },
  { id: "notas", label: "Notas", count: 14760 },
  { id: "docs", label: "Documentos" }
];

const TabsOwner = () => {
  const [value, setValue] = useState("datos");
  return <KapiTabs items={TABS} value={value} onChange={setValue} aria-label="Secciones" />;
};

const SEG = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];
const SegOwner = () => {
  const [value, setValue] = useState("todos");
  return <KapiSegmented items={SEG} value={value} onChange={setValue} aria-label="Filtro" />;
};

describe("RTL: las flechas horizontales se espejan", () => {
  it("KapiTabs: LTR ArrowRight avanza; RTL ArrowLeft avanza", async () => {
    const ltr = renderKapi(<TabsOwner />);
    await ltr.user.tab();
    await ltr.user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Notas/ })).toHaveAttribute("aria-selected", "true");
    ltr.unmount();

    const r = renderKapi(<TabsOwner />);
    rtl(r.container);
    await r.user.tab();
    await r.user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: /Notas/ })).toHaveAttribute("aria-selected", "true");
    await r.user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("aria-selected", "true");
  });

  it("KapiSegmented: LTR ArrowRight avanza; RTL ArrowLeft avanza", async () => {
    const ltr = renderKapi(<SegOwner />);
    await ltr.user.tab();
    await ltr.user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Activos" })).toBeChecked();
    ltr.unmount();

    const r = renderKapi(<SegOwner />);
    rtl(r.container);
    await r.user.tab();
    await r.user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Activos" })).toBeChecked();
  });

  it("submenú: LTR abre con ArrowRight; RTL abre con ArrowLeft y vuelve con ArrowRight", async () => {
    const items: KapiMenuItem[] = [
      { label: "Mover a", items: [{ label: "Archivo" }, { label: "Papelera" }] }
    ];
    const Menu = () => {
      const [open, setOpen] = useState(true);
      return <KapiContextMenu open={open} x={40} y={60} items={items} onClose={() => setOpen(false)} />;
    };
    const ltr = renderKapi(<Menu />);
    const parentLtr = await screen.findByRole("menuitem", { name: "Mover a" });
    parentLtr.focus();
    await ltr.user.keyboard("{ArrowLeft}");
    expect(parentLtr).not.toHaveAttribute("aria-expanded", "true");
    await ltr.user.keyboard("{ArrowRight}");
    expect(parentLtr).toHaveAttribute("aria-expanded", "true");
    ltr.unmount();

    const r = renderKapi(<Menu />);
    rtl(r.container);
    const parent = await screen.findByRole("menuitem", { name: "Mover a" });
    parent.focus();
    await r.user.keyboard("{ArrowRight}");
    expect(parent).not.toHaveAttribute("aria-expanded", "true");
    await r.user.keyboard("{ArrowLeft}");
    expect(parent).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Archivo" })).toHaveFocus();
    await r.user.keyboard("{ArrowRight}");
    expect(parent).toHaveFocus();
  });
});

describe("KapiOffcanvas side start/end", () => {
  const panel = () => document.querySelector(".kapi-offc");

  it("sin side sigue siendo la derecha (sin data-side)", () => {
    renderKapi(<KapiOffcanvas open onClose={() => {}} title="Detalle" />);
    expect(panel()).not.toHaveAttribute("data-side");
  });

  it("end es la derecha en LTR y la izquierda en RTL; start al revés", () => {
    const { unmount } = renderKapi(<KapiOffcanvas open onClose={() => {}} title="Detalle" side="end" />);
    expect(panel()).not.toHaveAttribute("data-side");
    unmount();
    const r = renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiOffcanvas open onClose={() => {}} title="Detalle" side="end" />
      </KapiLocaleProvider>
    );
    expect(panel()).toHaveAttribute("data-side", "left");
    r.unmount();
    renderKapi(<KapiOffcanvas open onClose={() => {}} title="Detalle" side="start" />);
    expect(panel()).toHaveAttribute("data-side", "left");
  });

  it("RTL: el cascarón se acomoda en físico (dir=ltr) y la tarjeta conserva el RTL del contenido", () => {
    // Sin esto, `justify-content: flex-end` del cascarón caía a la izquierda en RTL y un `side="right"`
    // se dibujaba del lado contrario.
    renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiOffcanvas open onClose={() => {}} title="Detalle" side="right" />
      </KapiLocaleProvider>
    );
    expect(panel()).toHaveAttribute("dir", "ltr");
    expect(document.querySelector(".kapi-offc__panel")).toHaveAttribute("dir", "rtl");
  });

  it("LTR sin cambios: ni el cascarón ni la tarjeta llevan dir", () => {
    renderKapi(<KapiOffcanvas open onClose={() => {}} title="Detalle" side="left" />);
    expect(panel()).not.toHaveAttribute("dir");
    expect(document.querySelector(".kapi-offc__panel")).not.toHaveAttribute("dir");
  });
});

describe("formatos con el locale del provider", () => {
  const Probe = () => <span data-testid="probe">{useKapiFormatLocale()}</span>;
  const withLocale = (node: ReactNode, locale?: string) =>
    renderKapi(<KapiLocaleProvider locale={locale}>{node}</KapiLocaleProvider>);

  it("useKapiFormatLocale: es sin locale; el del provider si lo hay; es si es inválido", () => {
    const a = renderKapi(<Probe />);
    expect(screen.getByTestId("probe")).toHaveTextContent("es");
    a.unmount();
    const b = withLocale(<Probe />, "en-US");
    expect(screen.getByTestId("probe")).toHaveTextContent("en-US");
    b.unmount();
    withLocale(<Probe />, "no válido");
    expect(screen.getByTestId("probe")).toHaveTextContent("es");
  });

  it("contador de KapiTabs: 14.760 por defecto, 14,760 en en-US", () => {
    const a = renderKapi(<TabsOwner />);
    expect(document.querySelector(".kapi-tabs__count")).toHaveTextContent("14.760");
    a.unmount();
    withLocale(<TabsOwner />, "en-US");
    expect(document.querySelector(".kapi-tabs__count")).toHaveTextContent("14,760");
  });
});

describe("copy que antes no se podía pisar desde el provider", () => {
  const EN: KapiLabelOverrides = {
    avatarGroup: { overflow: "{n} more" },
    bulkBar: { selectedOne: "{n} selected", selectedMany: "{n} selected" },
    unsavedBar: { changesMany: "{n} unsaved changes" }
  };
  const people = ["Ana", "Bruno", "Carla", "Dani", "Eva"].map((name) => ({ name }));

  it("defaults en castellano sin provider", () => {
    renderKapi(
      <>
        <KapiAvatarGroup items={people} max={2} />
        <KapiBulkBar count={3} onClear={() => {}} />
        <KapiUnsavedBar count={2} onSave={() => {}} onDiscard={() => {}} />
      </>
    );
    expect(screen.getByLabelText("3 más")).toBeInTheDocument();
    expect(screen.getByText("3 seleccionadas")).toBeInTheDocument();
    expect(screen.getByText("2 cambios sin guardar")).toBeInTheDocument();
  });

  it("el provider los pisa", () => {
    renderKapi(
      <KapiLocaleProvider labels={EN}>
        <KapiAvatarGroup items={people} max={2} />
        <KapiBulkBar count={3} onClear={() => {}} />
        <KapiUnsavedBar count={2} onSave={() => {}} onDiscard={() => {}} />
      </KapiLocaleProvider>
    );
    expect(screen.getByLabelText("3 more")).toBeInTheDocument();
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    expect(screen.getByText("2 unsaved changes")).toBeInTheDocument();
  });
});
