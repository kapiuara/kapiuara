import { act, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTour } from "./KapiTour";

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
      <KapiTour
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
      <KapiTour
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

describe("KapiTour (DOM)", () => {
  it("un re-render del padre con steps inline no le quita el foco a los botones", async () => {
    const { user } = renderKapi(<InlineOwner />);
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
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    const first = await screen.findByRole("dialog", { name: "Primero" });
    await waitFor(() => expect(first).toHaveFocus());
    expect(first).toHaveAccessibleDescription("Este es el primer paso");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Segundo" })).toHaveFocus());
  });

  it("Tab queda atrapado dentro del diálogo", async () => {
    const { user } = renderKapi(<Owner />);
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
    const { user } = renderKapi(<Owner onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar tour" })).toHaveFocus();
  });

  it("al terminar con Listo el foco vuelve a quien abrió el tour", async () => {
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Listo" }));
    expect(screen.getByRole("button", { name: "Iniciar tour" })).toHaveFocus();
  });

  it("sin pasos alcanzables se cierra solo y lo dice: `unavailable`, no `escape`", async () => {
    // Nadie apretó nada: ninguno de los pasos encontró su elemento, así que el tour avisa y se baja.
    // Reportarlo como `escape` le mentía al consumidor justo en la razón que él usa para decidir si
    // un cierre fue accidental (y tiene que avisar: si no, el padre lo deja `open` con nada dibujado).
    const onClose = vi.fn();
    const Huerfano = () => {
      const [open, setOpen] = useState(true);
      return (
        <KapiTour
          steps={[{ element: "#no-existe", title: "Nada", description: "Este paso no tiene elemento" }]}
          open={open}
          onClose={(reason) => {
            onClose(reason);
            setOpen(false);
          }}
        />
      );
    };
    renderKapi(<Huerfano />);
    await waitFor(() => expect(onClose).toHaveBeenCalledWith("unavailable"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("los otros tres caminos reportan su razón: X, Listo y Escape", async () => {
    // `unavailable` ya tenía su test; los tres caminos del usuario no tenían ninguno.
    const onReason = vi.fn();
    const Espia = () => {
      const [open, setOpen] = useState(true);
      return (
        <>
          <div id="paso-a">A</div>
          <div id="paso-b">B</div>
          <KapiTour
            steps={STEPS}
            open={open}
            onClose={(reason) => {
              onReason(reason);
              setOpen(false);
            }}
          />
        </>
      );
    };

    const a = renderKapi(<Espia />);
    await a.user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onReason).toHaveBeenLastCalledWith("close-button");
    a.unmount();

    const b = renderKapi(<Espia />);
    await b.user.keyboard("{Escape}");
    expect(onReason).toHaveBeenLastCalledWith("escape");
    b.unmount();

    // El último paso: terminar el tour no es un descarte, es el final normal del flujo.
    const c = renderKapi(<Espia />);
    await c.user.click(screen.getByRole("button", { name: "Siguiente" }));
    await c.user.click(screen.getByRole("button", { name: "Listo" }));
    expect(onReason).toHaveBeenLastCalledWith("item-selected");
  });

  it("no tiene violaciones de axe", async () => {
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Iniciar tour" }));
    await screen.findByRole("dialog");
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
