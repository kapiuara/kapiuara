import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import { renderKapi } from "../../../../src/test/renderKapi";
import { axe } from "../../../../src/test/axe";
import { renderScreen } from "../index";
import { resetChatStore } from "./store";

const ctx = { go: vi.fn(), demoChrome: null };
const mount = () => {
  const s = renderScreen("chat", "", ctx);
  return renderKapi(
    <>
      {s.panel}
      {s.content}
      {s.overlays}
    </>
  );
};

// Recorre la pantalla de Chat clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("Chat (demo, DOM)", () => {
  beforeEach(() => {
    act(() => resetChatStore());
  });

  it("compone la familia: lista, hilo con separadores, quien escribe y el campo", () => {
    mount();
    const list = screen.getByRole("group", { name: "Conversaciones" });
    expect(within(list).getAllByRole("button")).toHaveLength(4);
    expect(screen.getByRole("heading", { name: "Lucía Fernández" })).toBeInTheDocument();
    // Separadores de día armados con formatDayLabel y el marcador de no leídos de groupChatMessages.
    expect(screen.getByText("ayer")).toBeInTheDocument();
    expect(screen.getByText("hoy")).toBeInTheDocument();
    expect(screen.getByText("2 mensajes sin leer")).toBeInTheDocument();
    expect(screen.getByText("Lucía Fernández está escribiendo…")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Mensaje" })).toBeInTheDocument();
  });

  it("Enter envía: el mensaje queda al final del hilo y el campo se vacía", async () => {
    const { user } = mount();
    const box = screen.getByRole("textbox", { name: "Mensaje" });
    await user.type(box, "Ya te lo mandé{Enter}");
    expect(screen.getByText("Ya te lo mandé")).toBeInTheDocument();
    expect(box).toHaveValue("");
    // El preview de la lista sigue al último mensaje.
    expect(screen.getByText("Tú: Ya te lo mandé")).toBeInTheDocument();
  });

  it("abrir otra conversación cambia el hilo, quien escribe y limpia los no leídos", async () => {
    const { user } = mount();
    await user.click(screen.getByRole("button", { name: /Evaluación de entradas/ }));
    expect(screen.getByRole("heading", { name: "Evaluación de entradas" })).toBeInTheDocument();
    expect(screen.getByText("2 personas están escribiendo…")).toBeInTheDocument();
    expect(screen.queryByText("Lucía Fernández está escribiendo…")).toBeNull();
    expect(screen.getByRole("button", { name: /Evaluación de entradas/ })).toHaveAttribute(
      "aria-current",
      "page"
    );
    // Abrir la conversación la marca como leída: desaparece el contador de la lista.
    expect(screen.getByRole("button", { name: /Evaluación de entradas/ })).not.toHaveTextContent("99+");
  });

  it("una conversación sin nadie escribiendo no dibuja el indicador", async () => {
    const { user, container } = mount();
    await user.click(screen.getByRole("button", { name: /Martín Giménez/ }));
    expect(container.querySelector(".kapi-typing")).toBeNull();
  });

  it("sin violaciones de axe", async () => {
    const { container } = mount();
    expect(await axe(container)).toHaveNoViolations();
  });
});
