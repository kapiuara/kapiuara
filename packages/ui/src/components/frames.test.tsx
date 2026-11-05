import { fireEvent, render, within } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveKapiRoot } from "../hooks/kapiRoot";
import { KapiPortalRootProvider } from "../index";
import { placementViewport } from "../hooks/viewportInsetLogic";
import { prefersReducedMotion, REDUCED_MOTION_QUERY } from "../hooks/reducedMotion";
import { KapiSelect } from "./inputs/KapiSelect";
import { KapiModal } from "./overlays/KapiModal";
import { KapiPopover } from "./overlays/KapiPopover";

/** Un `<iframe>` con su propio `.kapi`: Kapi se renderiza ahí con un portal/raíz de React. */
const makeFrame = () => {
  const iframe = document.body.appendChild(document.createElement("iframe"));
  const doc = iframe.contentDocument!;
  const root = doc.body.appendChild(doc.createElement("div"));
  root.className = "kapi";
  return { iframe, doc, root };
};

/** Un host con shadow root abierto; adentro, la raíz `.kapi` (la app) y otra raíz de portales. */
const makeShadow = () => {
  const host = document.body.appendChild(document.createElement("div"));
  const shadow = host.attachShadow({ mode: "open" });
  const app = shadow.appendChild(document.createElement("div"));
  return { host, shadow, app };
};

const PopoverProbe = ({ onClose }: { onClose?: () => void }) => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(true);
  return (
    <>
      <button ref={anchorRef} type="button">
        Filtros
      </button>
      <button type="button">Afuera</button>
      <KapiPopover
        aria-label="Panel"
        open={open}
        anchorRef={anchorRef}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
      >
        <input aria-label="Buscar" />
      </KapiPopover>
    </>
  );
};

const escape = (target: Element) => {
  const event = new target.ownerDocument.defaultView!.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
    composed: true
  });
  target.dispatchEvent(event);
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("shadow DOM", () => {
  it("un pointerdown dentro del popover no lo cierra; uno afuera (en el mismo shadow root) sí", () => {
    const { shadow, app } = makeShadow();
    app.className = "kapi";
    const onClose = vi.fn();
    render(<PopoverProbe onClose={onClose} />, { container: app });
    const panel = within(app).getByRole("dialog", { name: "Panel" });
    expect(panel.getRootNode()).toBe(shadow);
    fireEvent.pointerDown(within(panel).getByRole("textbox"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(within(app).getByRole("button", { name: "Afuera" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape desde adentro del shadow root cierra el popover", () => {
    const { app } = makeShadow();
    app.className = "kapi";
    const onClose = vi.fn();
    render(<PopoverProbe onClose={onClose} />, { container: app });
    escape(within(app).getByRole("textbox"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("resolveKapiRoot busca la raíz .kapi dentro del shadow root antes que en el documento", () => {
    const outside = document.body.appendChild(document.createElement("div"));
    outside.className = "kapi";
    const { shadow, app } = makeShadow();
    const inner = shadow.appendChild(document.createElement("div"));
    inner.className = "kapi";
    expect(resolveKapiRoot(app)).toBe(inner);
    // Sin ancla: igual que antes, el primero del documento.
    expect(resolveKapiRoot()).toBe(outside);
  });
});

describe("iframes", () => {
  it("el popover se portalea al .kapi del iframe y escucha el descarte en ESE documento", () => {
    const { doc, root } = makeFrame();
    const onClose = vi.fn();
    render(<PopoverProbe onClose={onClose} />, { container: root });
    const panel = within(root).getByRole("dialog", { name: "Panel" });
    expect(panel.ownerDocument).toBe(doc);
    expect(panel.parentElement).toBe(root);
    fireEvent.pointerDown(within(panel).getByRole("textbox"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(within(root).getByRole("button", { name: "Afuera" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape dentro del iframe cierra el popover", () => {
    const { root } = makeFrame();
    const onClose = vi.fn();
    render(<PopoverProbe onClose={onClose} />, { container: root });
    escape(within(root).getByRole("textbox"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("KapiSelect abre su menú en el .kapi del iframe y cierra con un clic afuera dentro del iframe", () => {
    const { doc, root } = makeFrame();
    const outside = root.appendChild(doc.createElement("button"));
    outside.textContent = "Afuera";
    render(
      <KapiSelect
        aria-label="Letra"
        searchable={false}
        options={[
          { value: "a", label: "Alfa" },
          { value: "b", label: "Beta" }
        ]}
        onChange={() => {}}
      />,
      { container: root.appendChild(doc.createElement("div")) }
    );
    const combo = within(root).getByRole("combobox", { name: "Letra" });
    fireEvent.mouseDown(combo);
    const listbox = within(root).getByRole("listbox");
    expect(listbox.ownerDocument).toBe(doc);
    expect(root.contains(listbox)).toBe(true);
    expect(document.querySelector("[role=listbox]")).toBeNull();
    fireEvent.pointerDown(outside);
    expect(within(root).queryByRole("listbox")).toBeNull();
  });

  it("el viewport de posicionamiento es el de la ventana del iframe", () => {
    const { iframe, root } = makeFrame();
    const view = iframe.contentWindow!;
    Object.defineProperty(view, "innerWidth", { configurable: true, value: 321 });
    Object.defineProperty(view, "innerHeight", { configurable: true, value: 123 });
    expect(placementViewport(root)).toEqual({ width: 321, height: 123 });
    // Sin elemento: la ventana global, como antes.
    expect(placementViewport()).toEqual({ width: window.innerWidth, height: window.innerHeight });
  });

  it("KapiPortalRootProvider manda un KapiModal (sin ancla) al .kapi del iframe", () => {
    const { doc, root } = makeFrame();
    render(
      <KapiPortalRootProvider root={root}>
        <KapiModal open title="Editar" onClose={() => {}}>
          <p>Contenido</p>
        </KapiModal>
      </KapiPortalRootProvider>,
      { container: root.appendChild(doc.createElement("div")) }
    );
    const dialog = within(root).getByRole("dialog", { name: "Editar" });
    expect(dialog.ownerDocument).toBe(doc);
    expect(document.querySelector("dialog")).toBeNull();
    // El bloqueo de scroll es el del body del iframe; el del documento principal no se toca.
    expect(doc.body.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("");
  });

  it("prefersReducedMotion(el) consulta el matchMedia de la ventana del iframe", () => {
    const { iframe, root } = makeFrame();
    const asked: string[] = [];
    Object.defineProperty(iframe.contentWindow!, "matchMedia", {
      configurable: true,
      value: (query: string) => {
        asked.push(query);
        return { matches: true };
      }
    });
    expect(prefersReducedMotion(root)).toBe(true);
    expect(asked).toEqual([REDUCED_MOTION_QUERY]);
  });
});
