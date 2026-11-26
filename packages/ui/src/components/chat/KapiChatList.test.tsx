import { screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiChatList, type KapiChatConversation } from "./KapiChatList";

const ITEMS: KapiChatConversation[] = [
  { id: "ana", name: "Ana Pérez", preview: "Hola, ¿cómo va?", time: "10:41", unread: 3 },
  { id: "bruno", name: "Bruno Gómez", preview: "Gracias", time: "Ayer" },
  { id: "carla", name: "Carla Díaz", unread: 0 },
  { id: "dario", name: "Darío Ruiz", disabled: true, unread: 5 }
];

const item = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

describe("KapiChatList", () => {
  it("dibuja todos los ítems como botones", () => {
    renderKapi(<KapiChatList items={ITEMS} />);
    expect(screen.getAllByRole("button")).toHaveLength(ITEMS.length);
    expect(screen.getByRole("group", { name: "Conversaciones" })).toBeInTheDocument();
  });

  it("onSelect recibe el id del ítem elegido", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiChatList items={ITEMS} onSelect={onSelect} />);
    await user.click(item("Bruno"));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("bruno");
  });

  it("un ítem disabled no dispara onSelect", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiChatList items={ITEMS} onSelect={onSelect} />);
    expect(item("Darío")).toBeDisabled();
    await user.click(item("Darío"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("activeId marca sólo el actual con aria-current", () => {
    renderKapi(<KapiChatList items={ITEMS} activeId="bruno" />);
    expect(item("Bruno")).toHaveAttribute("aria-current", "page");
    expect(item("Ana")).not.toHaveAttribute("aria-current");
  });

  it("el contador no aparece con unread 0 o ausente", () => {
    renderKapi(<KapiChatList items={ITEMS} />);
    expect(item("Ana").querySelector(".kapi-navbadge")).not.toBeNull();
    expect(item("Bruno").querySelector(".kapi-navbadge")).toBeNull();
    expect(item("Carla").querySelector(".kapi-navbadge")).toBeNull();
  });

  it("el nombre accesible lleva nombre y no leídos una sola vez", () => {
    renderKapi(<KapiChatList items={ITEMS} />);
    const name = item("Ana").textContent ?? "";
    expect(item("Ana")).toHaveAccessibleName(/Ana Pérez.*10:41.*3 sin leer/);
    expect(name.match(/Ana Pérez/g)).toHaveLength(1);
    // El contador se lee como "3 sin leer", no "3" más "3 sin leer".
    expect(within(item("Ana")).getAllByText(/sin leer/)).toHaveLength(1);
    expect(item("Bruno")).not.toHaveAccessibleName(/sin leer/);
  });

  it("el tope visual es 99+ pero el texto accesible lleva el número real", () => {
    renderKapi(<KapiChatList items={[{ id: "x", name: "Ex", unread: 150 }]} />);
    expect(screen.getByText("99+")).toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveAccessibleName(/150 sin leer/);
  });

  it("los labels se pueden pisar por prop y por provider", () => {
    renderKapi(<KapiChatList items={ITEMS} labels={{ list: "Chats", unread: "unread" }} />);
    expect(screen.getByRole("group", { name: "Chats" })).toBeInTheDocument();
    expect(item("Ana")).toHaveAccessibleName(/3 unread/);
  });

  it("sin ítems muestra un KapiEmpty con el texto por defecto", () => {
    renderKapi(<KapiChatList items={[]} />);
    expect(screen.getByText("No hay conversaciones")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sin ítems muestra `emptyMessage` propio en vez del KapiEmpty", () => {
    renderKapi(<KapiChatList items={[]} emptyMessage={<p>Empezá una charla</p>} />);
    expect(screen.getByText("Empezá una charla")).toBeInTheDocument();
    expect(screen.queryByText("No hay conversaciones")).toBeNull();
  });

  it("el estado vacío usa el texto del provider", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ chatList: { empty: "Sin chats" } }}>
        <KapiChatList items={[]} />
      </KapiLocaleProvider>
    );
    expect(screen.getByText("Sin chats")).toBeInTheDocument();
  });

  it("passthrough: className, id y ref van al contenedor", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(<KapiChatList ref={ref} items={ITEMS} id="lst" className="extra" />);
    expect(ref.current).toBe(document.getElementById("lst"));
    expect(ref.current).toHaveClass("kapi-chatlist", "extra");
  });

  it("no tiene violaciones de accesibilidad (con ítems, activo, vacío)", async () => {
    const { container } = renderKapi(<KapiChatList items={ITEMS} activeId="ana" />);
    expect(await axe(container)).toHaveNoViolations();
    const empty = renderKapi(<KapiChatList items={[]} />);
    expect(await axe(empty.container)).toHaveNoViolations();
  });
});
