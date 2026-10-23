import { screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraPopover, type KapiuaraPopoverProps } from "./KapiuaraPopover";

type HarnessProps = Partial<Omit<KapiuaraPopoverProps, "open" | "anchorRef" | "children">> & {
  onCloseSpy?: () => void;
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
      <KapiuaraPopover
        aria-label="Panel de filtros"
        {...props}
        open={open}
        anchorRef={anchorRef}
        onClose={() => {
          onCloseSpy?.();
          setOpen(false);
        }}
      >
        <input aria-label="Buscar" />
      </KapiuaraPopover>
    </>
  );
};

describe("KapiuaraPopover (DOM)", () => {
  it("abre portaleado en la raíz .kapiuara, con rol dialog y sin tomar el foco", async () => {
    const { user, container } = renderKapiuara(<Harness />);
    const anchor = screen.getByRole("button", { name: "Filtros" });
    await user.click(anchor);
    const pop = screen.getByRole("dialog", { name: "Panel de filtros" });
    expect(container).toContainElement(pop);
    expect(anchor).toHaveFocus();
    expect(pop).toHaveAttribute("data-side", "bottom");
  });

  it("Escape cierra y devuelve el foco al ancla", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Harness onCloseSpy={onClose} />);
    const anchor = screen.getByRole("button", { name: "Filtros" });
    await user.click(anchor);
    await user.click(screen.getByRole("textbox", { name: "Buscar" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(anchor).toHaveFocus();
  });

  it("restoreFocus={false}: Escape cierra sin mover el foco al ancla", async () => {
    const { user } = renderKapiuara(<Harness restoreFocus={false} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    const input = screen.getByRole("textbox", { name: "Buscar" });
    await user.click(input);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filtros" })).not.toHaveFocus();
  });

  it("click afuera cierra; click adentro o en el ancla no dispara onClose por outside", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Harness onCloseSpy={onClose} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("textbox", { name: "Buscar" }));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closeOnEscape/closeOnOutside en false lo dejan abierto", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(
      <Harness onCloseSpy={onClose} closeOnEscape={false} closeOnOutside={false} />
    );
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("respeta un role propio", async () => {
    const { user } = renderKapiuara(<Harness role="region" />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.getByRole("region", { name: "Panel de filtros" })).toBeInTheDocument();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, container } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
