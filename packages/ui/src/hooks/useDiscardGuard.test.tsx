import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import type { KapiCloseReason } from "../components/closeReason";
import { KapiButton } from "../components/inputs/KapiButton";
import { KapiLocaleProvider } from "../components/locale/KapiLocaleProvider";
import { KapiModal } from "../components/overlays/KapiModal";
import { KapiOffcanvas } from "../components/overlays/KapiOffcanvas";
import { useDiscardGuard, type UseDiscardGuardOptions } from "./useDiscardGuard";

type FormProps = {
  dirty: boolean;
  onClose: (reason: KapiCloseReason) => void;
  labels?: UseDiscardGuardOptions["labels"];
};

/** A form in a modal: Escape, backdrop, X and the app's own «Cancelar» all go through the guard. */
const ModalForm = ({ dirty, onClose, labels }: FormProps) => {
  const [open, setOpen] = useState(true);
  const guard = useDiscardGuard({
    dirty,
    labels,
    onClose: (reason) => {
      onClose(reason);
      setOpen(false);
    }
  });
  return (
    <>
      <KapiModal
        open={open}
        title="Editar alumno"
        onClose={guard.onClose}
        footer={
          <>
            <KapiButton onClick={() => guard.onClose("cancel")}>Cancelar</KapiButton>
            {/* A successful save closes on its own: it never goes through the guard. */}
            <KapiButton tone="primary" onClick={() => setOpen(false)}>
              Guardar
            </KapiButton>
          </>
        }
      >
        <input aria-label="Nombre" />
      </KapiModal>
      {guard.confirm}
    </>
  );
};

const QUESTION = "¿Descartar los cambios?";
const modal = () => screen.getByRole("dialog", { name: "Editar alumno", hidden: true });
const question = () => screen.queryByText(QUESTION);

type User = ReturnType<typeof renderKapi>["user"];
const PATHS: [string, KapiCloseReason, (user: User) => Promise<void>][] = [
  ["Escape", "escape", (user) => user.keyboard("{Escape}")],
  [
    "the backdrop",
    "backdrop",
    async () => {
      fireEvent.mouseDown(modal());
      fireEvent.click(modal());
    }
  ],
  [
    "the X",
    "close-button",
    (user) => user.click(screen.getByRole("button", { name: "Cerrar", hidden: true }))
  ],
  [
    "«Cancelar»",
    "cancel",
    (user) => user.click(screen.getByRole("button", { name: "Cancelar", hidden: true }))
  ]
];

describe("useDiscardGuard with unsaved changes", () => {
  it.each(PATHS)("%s asks first and does not close", async (_name, _reason, close) => {
    const onClose = vi.fn();
    const { user } = renderKapi(<ModalForm dirty onClose={onClose} />);
    await close(user);
    expect(await screen.findByText(QUESTION)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descartar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seguir editando" })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(modal()).toBeInTheDocument();
  });

  it.each(PATHS)(
    "%s then «Descartar» closes once, with the original reason",
    async (_name, reason, close) => {
      const onClose = vi.fn();
      const { user } = renderKapi(<ModalForm dirty onClose={onClose} />);
      await close(user);
      await user.click(await screen.findByRole("button", { name: "Descartar" }));
      expect(onClose).toHaveBeenCalledExactlyOnceWith(reason);
      await waitFor(() => expect(question()).not.toBeInTheDocument());
      await waitFor(() => expect(screen.queryByText("Editar alumno")).not.toBeInTheDocument());
    }
  );

  it("«Seguir editando» keeps the modal open and returns the focus to where it was", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<ModalForm dirty onClose={onClose} />);
    const field = screen.getByLabelText("Nombre");
    await user.click(field);
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Seguir editando" }));
    await waitFor(() => expect(question()).not.toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
    expect(modal()).toBeInTheDocument();
    expect(field).toHaveFocus();
  });

  it("Escape on the question means keep editing", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<ModalForm dirty onClose={onClose} />);
    await user.keyboard("{Escape}");
    await screen.findByText(QUESTION);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(question()).not.toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
    expect(modal()).toBeInTheDocument();
  });

  it("the app's own close after saving is not intercepted", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<ModalForm dirty onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(screen.queryByText("Editar alumno")).not.toBeInTheDocument());
    expect(question()).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("the question is a danger confirm with no accessibility violations", async () => {
    const { user, baseElement } = renderKapi(<ModalForm dirty onClose={() => {}} />);
    await user.keyboard("{Escape}");
    const dialog = await screen.findByRole("dialog", { name: QUESTION });
    expect(dialog.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    expect(
      screen.getByText("Si cierras ahora, se van a perder los cambios que no guardaste.")
    ).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it("copy: provider override, and the `labels` option wins", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider
        locale="en"
        labels={{ discardGuard: { title: "Discard changes?", keep: "Keep editing" } }}
      >
        <ModalForm dirty onClose={() => {}} labels={{ discard: "Throw away" }} />
      </KapiLocaleProvider>
    );
    await user.keyboard("{Escape}");
    expect(await screen.findByText("Discard changes?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keep editing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Throw away" })).toBeInTheDocument();
  });

  it("guards a KapiOffcanvas the same way", async () => {
    const onClose = vi.fn();
    const Panel = () => {
      const guard = useDiscardGuard({ dirty: true, onClose });
      return (
        <>
          <KapiOffcanvas open title="Filtros" onClose={guard.onClose}>
            <input aria-label="Desde" />
          </KapiOffcanvas>
          {guard.confirm}
        </>
      );
    };
    const { user } = renderKapi(<Panel />);
    await screen.findByText("Filtros");
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Descartar" }));
    expect(onClose).toHaveBeenCalledExactlyOnceWith("escape");
  });
});

describe("useDiscardGuard without unsaved changes", () => {
  it.each(PATHS)("%s closes right away, as without the guard", async (_name, reason, close) => {
    const onClose = vi.fn();
    const { user } = renderKapi(<ModalForm dirty={false} onClose={onClose} />);
    await close(user);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(reason);
    expect(question()).not.toBeInTheDocument();
  });
});
