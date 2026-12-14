import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader, PAGE_HEADER_PHONE_QUERY } from "./KapiPageHeader";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import { setMediaMatches } from "../../test/matchMedia";

/** IntersectionObserver controlable: el centinela "sale de vista" cuando el test lo pide. */
const stubIntersection = () => {
  const callbacks: IntersectionObserverCallback[] = [];
  class FakeIntersectionObserver {
    constructor(cb: IntersectionObserverCallback) {
      callbacks.push(cb);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  const setSentinelVisible = (isIntersecting: boolean) =>
    act(() => {
      for (const cb of callbacks) {
        cb([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
      }
    });
  return { setSentinelVisible };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KapiPageHeader (DOM)", () => {
  it("sin layout (jsdom) no impone un alto inline ni reserva", () => {
    renderKapi(<KapiPageHeader title="Inscripciones" subtitle="Segundo semestre" />);
    const header = screen.getByRole("banner");
    expect(header.style.height).toBe("");
    expect(header.style.getPropertyValue("--kapi-pageheader-reserve")).toBe("0px");
  });

  it("al colapsar sin layout tampoco impone alto, y la clase de animación no queda pegada", async () => {
    const { setSentinelVisible } = stubIntersection();
    renderKapi(<KapiPageHeader title="Inscripciones" subtitle="Segundo semestre" />);
    const header = screen.getByRole("banner");
    await setSentinelVisible(false);
    expect(header).toHaveClass("kapi-pageheader--collapsed");
    expect(header.style.height).toBe("");
    await waitFor(() => expect(header).not.toHaveClass("kapi-pageheader--animating"));
    await setSentinelVisible(true);
    expect(header).not.toHaveClass("kapi-pageheader--collapsed");
    await waitFor(() => expect(header).not.toHaveClass("kapi-pageheader--animating"));
  });

  it("con collapseOnScroll={false} nunca colapsa", async () => {
    const { setSentinelVisible } = stubIntersection();
    renderKapi(<KapiPageHeader title="Inscripciones" collapseOnScroll={false} />);
    await setSentinelVisible(false);
    expect(screen.getByRole("banner")).not.toHaveClass("kapi-pageheader--collapsed");
  });

  it("no tiene violaciones de accesibilidad, expandido ni colapsado", async () => {
    const { setSentinelVisible } = stubIntersection();
    const { container } = renderKapi(
      <KapiPageHeader title="Inscripciones" subtitle="Segundo semestre" meta="12 pendientes" />
    );
    expect(await axe(container)).toHaveNoViolations();
    await setSentinelVisible(false);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiPageHeader · a KapiMenuButton among the actions", () => {
  afterEach(() => act(() => setMediaMatches({ [PAGE_HEADER_PHONE_QUERY]: false })));

  it("on a phone its items go loose inside the ⋯ menu, with no menu trigger inside it", async () => {
    act(() => setMediaMatches({ [PAGE_HEADER_PHONE_QUERY]: true }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onShare = vi.fn();
    const { user } = renderKapi(
      <KapiPageHeader
        title="Acta"
        actions={
          <>
            <KapiMenuButton
              label="Opciones"
              items={[{ id: "share", label: "Compartir", onClick: onShare }]}
            />
            <button type="button">Firmar</button>
          </>
        }
      />
    );
    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    expect(document.querySelector('.kapi-overflow-menu [aria-haspopup="menu"]')).toBeNull();
    await user.click(screen.getByRole("menuitem", { name: "Compartir" }));
    expect(onShare).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
