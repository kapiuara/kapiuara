import { screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import type { KapiCloseReason } from "../closeReason";
import { KapiPopover, type KapiPopoverProps } from "./KapiPopover";

type HarnessProps = Partial<Omit<KapiPopoverProps, "open" | "anchorRef" | "children">> & {
  onCloseSpy?: (reason: KapiCloseReason) => void;
};

const Harness = ({ onCloseSpy, ...props }: HarnessProps) => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={anchorRef} type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Filtros
      </button>
      <button type="button">Afuera</button>
      <KapiPopover
        aria-label="Panel de filtros"
        {...props}
        open={open}
        anchorRef={anchorRef}
        onClose={(reason) => {
          onCloseSpy?.(reason);
          setOpen(false);
        }}
      >
        <input aria-label="Buscar" />
      </KapiPopover>
    </>
  );
};

describe("KapiPopover (DOM)", () => {
  it("abre portaleado en la raíz .kapi, con rol dialog y sin tomar el foco", async () => {
    const { user, container } = renderKapi(<Harness />);
    const anchor = screen.getByRole("button", { name: "Filtros" });
    await user.click(anchor);
    const pop = screen.getByRole("dialog", { name: "Panel de filtros" });
    expect(container).toContainElement(pop);
    expect(anchor).toHaveFocus();
    expect(pop).toHaveAttribute("data-side", "bottom");
  });

  it("Escape cierra y devuelve el foco al ancla", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<Harness onCloseSpy={onClose} />);
    const anchor = screen.getByRole("button", { name: "Filtros" });
    await user.click(anchor);
    await user.click(screen.getByRole("textbox", { name: "Buscar" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(anchor).toHaveFocus();
  });

  it("restoreFocus={false}: Escape cierra sin mover el foco al ancla", async () => {
    const { user } = renderKapi(<Harness restoreFocus={false} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    const input = screen.getByRole("textbox", { name: "Buscar" });
    await user.click(input);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filtros" })).not.toHaveFocus();
  });

  it("click afuera cierra; click adentro o en el ancla no dispara onClose por outside", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<Harness onCloseSpy={onClose} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("textbox", { name: "Buscar" }));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closeOnEscape/closeOnOutside en false lo dejan abierto", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <Harness onCloseSpy={onClose} closeOnEscape={false} closeOnOutside={false} />
    );
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("respeta un role propio", async () => {
    const { user } = renderKapi(<Harness role="region" />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.getByRole("region", { name: "Panel de filtros" })).toBeInTheDocument();
  });

  it("cada camino de cierre reporta su razón", async () => {
    // Siete de los doce overlays no tenían NINGUNA aserción sobre la razón: el tipo la prometía y
    // nada verificaba cuál llegaba. Así pasaron en verde tres que reportaban la equivocada.
    // El popover no tiene fondo propio: afuera es `outside`, no `backdrop`.
    const onClose = vi.fn();
    const { user } = renderKapi(<Harness onCloseSpy={onClose} />);

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenLastCalledWith("escape");

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onClose).toHaveBeenLastCalledWith("outside");
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, container } = renderKapi(<Harness />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiPopover: popovers anidados", () => {
  const Nested = ({ onOuter, onInner }: { onOuter: () => void; onInner: () => void }) => {
    const outerRef = useRef<HTMLButtonElement>(null);
    const innerRef = useRef<HTMLButtonElement>(null);
    const [inner, setInner] = useState(false);
    return (
      <>
        <button ref={outerRef}>Exterior</button>
        <KapiPopover open anchorRef={outerRef} onClose={onOuter} aria-label="Exterior">
          <button ref={innerRef} onClick={() => setInner(true)}>
            Abrir interior
          </button>
          <KapiPopover
            open={inner}
            anchorRef={innerRef}
            onClose={() => {
              onInner();
              setInner(false);
            }}
            aria-label="Interior"
          >
            <p>Contenido interior</p>
          </KapiPopover>
        </KapiPopover>
      </>
    );
  };

  it("Escape cierra solo el de arriba", async () => {
    const onOuter = vi.fn();
    const onInner = vi.fn();
    const { user } = renderKapi(<Nested onOuter={onOuter} onInner={onInner} />);
    await user.click(screen.getByRole("button", { name: "Abrir interior" }));
    expect(screen.getByText("Contenido interior")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(onOuter).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onOuter).toHaveBeenCalledTimes(1);
  });
});

describe("KapiPopover: ancho propio", () => {
  // Lo encontró una app real: `usePlacement` devuelve `width: undefined` cuando el ancho es el del
  // contenido, y el spread lo escribía ENCIMA del `style` del consumidor, borrando su `width`.
  it("respeta un `width` en `style` cuando el ancho no sale del ancla", async () => {
    const { user } = renderKapi(<Harness style={{ width: 300, minWidth: 200 }} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    const pop = screen.getByRole("dialog", { name: "Panel de filtros" });
    expect(pop.style.width).toBe("300px");
    expect(pop.style.minWidth).toBe("200px");
  });

  it("con `matchAnchorWidth` el mínimo calculado sigue ganando", async () => {
    const { user } = renderKapi(<Harness matchAnchorWidth style={{ minWidth: 10 }} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    const pop = screen.getByRole("dialog", { name: "Panel de filtros" });
    // jsdom no hace layout: el ancla mide 0, y ese 0 calculado pisa el 10 propio.
    expect(pop.style.minWidth).toBe("0px");
  });
});
