import { act, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTour } from "./KapiuaraTour";

const STEPS = [
  { element: "#paso-a", title: "Primero", description: "Este es el primer paso" },
  { element: "#paso-b", title: "Segundo", description: "Este es el segundo paso" }
];

const Owner = ({ onClose }: { onClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Iniciar tour
      </button>
      <div id="paso-a">A</div>
      <div id="paso-b">B</div>
      <KapiuaraTour
        steps={STEPS}
        open={open}
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
      />
    </>
  );
};

let bumpRender: () => void = () => {};

/** Padre que pasa `steps` inline (referencia nueva en cada render) y puede re-renderizar desde afuera. */
const InlineOwner = () => {
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);
  bumpRender = () => setTick((t) => t + 1);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Iniciar tour
      </button>
      <div id="paso-a">A</div>
      <div id="paso-b">B</div>
      <KapiuaraTour
        steps={[
          { element: "#paso-a", title: "Primero", description: "Este es el primer paso" },
          { element: "#paso-b", title: "Segundo", description: "Este es el segundo paso" }
        ]}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
};

describe("KapiuaraTour (DOM)", () => {
  it("un re-render del padre con steps inline no le quita el foco a los botones", async () => {
    const { user } = renderKapiuara(<InlineOwner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    const dialog = await screen.findByRole("dialog", { name: "Primero" });
    await waitFor(() => expect(dialog).toHaveFocus());
    await user.tab();
    await user.tab();
    const next = screen.getByRole("button", { name: "Siguiente" });
    expect(next).toHaveFocus();
    act(() => bumpRender());
    expect(next).toHaveFocus();
  });

  it("al abrir y en cada paso el foco va al diálogo del tour", async () => {
    const { user } = renderKapiuara(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    const first = await screen.findByRole("dialog", { name: "Primero" });
    await waitFor(() => expect(first).toHaveFocus());
    expect(first).toHaveAccessibleDescription("Este es el primer paso");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Segundo" })).toHaveFocus());
  });

  it("Tab queda atrapado dentro del diálogo", async () => {
    const { user } = renderKapiuara(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    const dialog = await screen.findByRole("dialog", { name: "Primero" });
    await waitFor(() => expect(dialog).toHaveFocus());
    await user.tab();
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Siguiente" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Siguiente" })).toHaveFocus();
  });

  it("Escape cierra y el foco vuelve a quien abrió el tour", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Owner onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar tour" })).toHaveFocus();
  });

  it("al terminar con Listo el foco vuelve a quien abrió el tour", async () => {
    const { user } = renderKapiuara(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Listo" }));
    expect(screen.getByRole("button", { name: "Iniciar tour" })).toHaveFocus();
  });

  it("no tiene violaciones de axe", async () => {
    const { user } = renderKapiuara(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    await screen.findByRole("dialog");
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
