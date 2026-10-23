import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import {
  KapiuaraOffcanvasStack,
  useKapiuaraOffcanvasPanel,
  useKapiuaraOffcanvasStack,
  type KapiuaraOffcanvasPanelConfig
} from "./KapiuaraOffcanvasStack";

const NotesPanel = () => {
  const panel = useKapiuaraOffcanvasPanel();
  return (
    <button type="button" onClick={panel.close}>
      Listo (nivel {panel.level})
    </button>
  );
};

const App = ({
  notes = {},
  student = {}
}: {
  notes?: Partial<KapiuaraOffcanvasPanelConfig>;
  student?: Partial<KapiuaraOffcanvasPanelConfig>;
}) => {
  const stack = useKapiuaraOffcanvasStack();
  return (
    <>
      <span data-testid="size">{stack.size}</span>
      <button
        type="button"
        onClick={() =>
          stack.push({
            title: "Alumno",
            ...student,
            content: ({ push }) => (
              <button
                type="button"
                onClick={() => push({ title: "Notas", ...notes, content: <NotesPanel /> })}
              >
                Ver notas
              </button>
            )
          })
        }
      >
        Abrir alumno
      </button>
      <button type="button" onClick={stack.closeAll}>
        Cerrar todo
      </button>
    </>
  );
};

const setup = (props: Parameters<typeof App>[0] = {}) =>
  renderKapiuara(
    <KapiuaraOffcanvasStack>
      <App {...props} />
    </KapiuaraOffcanvasStack>
  );

describe("KapiuaraOffcanvasStack (DOM)", () => {
  it("push apila paneles; Escape cierra solo el de arriba y el foco vuelve al botón que lo abrió", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Abrir alumno" }));
    expect(screen.getByRole("dialog", { name: "Alumno" })).toBeInTheDocument();
    const verNotas = screen.getByRole("button", { name: "Ver notas" });
    await user.click(verNotas);
    expect(screen.getByRole("dialog", { name: "Notas" })).toBeInTheDocument();
    expect(screen.getByTestId("size")).toHaveTextContent("2");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Notas" })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "Alumno" })).toBeInTheDocument();
    expect(screen.getByTestId("size")).toHaveTextContent("1");
    expect(verNotas).toHaveFocus();
  });

  it("useKapiuaraOffcanvasPanel expone el nivel y close cierra ese panel", async () => {
    const onClose = vi.fn();
    const onExited = vi.fn();
    const { user } = setup({ notes: { onClose, onExited } });
    await user.click(screen.getByRole("button", { name: "Abrir alumno" }));
    await user.click(screen.getByRole("button", { name: "Ver notas" }));
    await user.click(screen.getByRole("button", { name: "Listo (nivel 1)" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onExited).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog", { name: "Notas" })).not.toBeInTheDocument();
  });

  it("beforeClose que devuelve false veta el cierre", async () => {
    const beforeClose = vi.fn(() => false);
    const onClose = vi.fn();
    const { user } = setup({ notes: { beforeClose, onClose } });
    await user.click(screen.getByRole("button", { name: "Abrir alumno" }));
    await user.click(screen.getByRole("button", { name: "Ver notas" }));
    await user.keyboard("{Escape}");
    expect(beforeClose).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Notas" })).toBeInTheDocument();
  });

  it("cerrar un panel de abajo cierra también los de arriba (y consulta sus guardas)", async () => {
    const notesClose = vi.fn();
    const studentClose = vi.fn();
    const { user } = setup({ notes: { onClose: notesClose }, student: { onClose: studentClose } });
    await user.click(screen.getByRole("button", { name: "Abrir alumno" }));
    await user.click(screen.getByRole("button", { name: "Ver notas" }));
    const closeButtons = screen.getAllByRole("button", { name: "Cerrar" });
    await user.click(closeButtons[0]!);
    expect(studentClose).toHaveBeenCalledTimes(1);
    expect(notesClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByTestId("size")).toHaveTextContent("0");
  });

  it("closeAll cierra todos los paneles", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Abrir alumno" }));
    await user.click(screen.getByRole("button", { name: "Ver notas" }));
    await user.click(screen.getByRole("button", { name: "Cerrar todo" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByTestId("size")).toHaveTextContent("0");
  });

  it("useKapiuaraOffcanvasStack fuera del provider tira un error claro", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderKapiuara(<App />)).toThrow(/falta <KapiuaraOffcanvasStack>/);
    spy.mockRestore();
  });

  it("con dos paneles abiertos no tiene violaciones de axe", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Abrir alumno" }));
    await user.click(screen.getByRole("button", { name: "Ver notas" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
