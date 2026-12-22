import { fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiRankList } from "./KapiRankList";

const FRUITS = [
  { id: "apple", label: "Manzana" },
  { id: "pear", label: "Pera", description: "De estación" },
  { id: "grape", label: "Uva" },
  { id: "fig", label: "Higo" }
];

/** The option labels in the order they are drawn. */
const drawn = (container: HTMLElement): string[] =>
  [...container.querySelectorAll('[data-slot="rankList-label"]')].map((node) => node.textContent ?? "");

const handle = (name: string) => screen.getByRole("button", { name: `Reordenar ${name}` });

describe("KapiRankList", () => {
  it("lists the options in their given order, numbered, inside a named group", async () => {
    const { container } = renderKapi(<KapiRankList label="Ordena las frutas" options={FRUITS} />);
    expect(screen.getByRole("group", { name: "Ordena las frutas" })).toBeTruthy();
    expect(drawn(container)).toEqual(["Manzana", "Pera", "Uva", "Higo"]);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(within(items[1] as HTMLElement).getByText("2")).toBeTruthy();
    expect(within(items[1] as HTMLElement).getByText("De estación")).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("moves with the up and down buttons and disables them at the ends", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiRankList label="Frutas" options={FRUITS} onChange={onChange} />
    );
    expect((screen.getByRole("button", { name: "Subir Manzana" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Bajar Higo" }) as HTMLButtonElement).disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: "Bajar Manzana" }));
    expect(onChange).toHaveBeenLastCalledWith(["pear", "apple", "grape", "fig"]);
    expect(drawn(container)).toEqual(["Pera", "Manzana", "Uva", "Higo"]);
    await user.click(screen.getByRole("button", { name: "Subir Higo" }));
    expect(onChange).toHaveBeenLastCalledWith(["pear", "apple", "fig", "grape"]);
  });

  it("moves with the keyboard on the handle and keeps the focus on the moved item", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiRankList label="Frutas" options={FRUITS} onChange={onChange} />
    );
    handle("Pera").focus();
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith(["apple", "grape", "pear", "fig"]);
    expect(document.activeElement).toBe(handle("Pera"));
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(drawn(container)).toEqual(["Pera", "Manzana", "Uva", "Higo"]);
    expect(document.activeElement).toBe(handle("Pera"));
    await user.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith(["apple", "grape", "fig", "pear"]);
    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith(["pear", "apple", "grape", "fig"]);
    expect(document.activeElement).toBe(handle("Pera"));
    // A key that cannot move (already first) does not report a change.
    onChange.mockClear();
    await user.keyboard("{ArrowUp}");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps the focus on the moved item after a button move, even at the end of the list", async () => {
    const { user } = renderKapi(<KapiRankList label="Frutas" options={FRUITS} />);
    await user.click(screen.getByRole("button", { name: "Bajar Uva" }));
    // Uva is last now: its «down» button is disabled, so the focus falls on its handle.
    expect(document.activeElement).toBe(handle("Uva"));
    await user.click(screen.getByRole("button", { name: "Subir Uva" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Subir Uva" }));
  });

  it("announces each move with the label and the new position", async () => {
    const { user } = renderKapi(<KapiRankList label="Frutas" options={FRUITS} />);
    const live = screen.getByRole("status");
    expect(live.textContent).toBe("");
    await user.click(screen.getByRole("button", { name: "Bajar Manzana" }));
    expect(live.textContent).toBe("Manzana, posición 2 de 4");
    expect(live.getAttribute("aria-live")).toBe("polite");
  });

  it("takes the announcement copy from labels", async () => {
    const { user } = renderKapi(
      <KapiRankList
        label="Frutas"
        options={FRUITS}
        labels={{ moved: (label, position, total) => `${label}: ${position}/${total}` }}
      />
    );
    await user.click(screen.getByRole("button", { name: "Bajar Manzana" }));
    expect(screen.getByRole("status").textContent).toBe("Manzana: 2/4");
  });

  it("separates what is below max with a divider and still reports the whole order", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiRankList label="Tus dos favoritas" options={FRUITS} max={2} onChange={onChange} />
    );
    const [ranked, rest] = screen.getAllByRole("list");
    expect(within(ranked as HTMLElement).getAllByRole("listitem")).toHaveLength(2);
    expect(within(rest as HTMLElement).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Sin ordenar")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Sin ordenar" })).toBe(rest);

    handle("Uva").focus();
    await user.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith(["apple", "grape", "pear", "fig"]);
    expect(screen.getByRole("status").textContent).toBe("Uva, posición 2 de 2");
    // The item crossed the divider (another list): the focus still follows it.
    expect(document.activeElement).toBe(handle("Uva"));
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("status").textContent).toBe("Uva, sin ordenar");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("draws no divider when max covers every option", () => {
    renderKapi(<KapiRankList label="Frutas" options={FRUITS} max={4} />);
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.queryByText("Sin ordenar")).toBeNull();
  });

  it("starts unranked: no value until the first move or until the order is confirmed", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <form>
        <KapiRankList label="Frutas" name="fruits" options={FRUITS} onChange={onChange} />
      </form>
    );
    expect(container.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
    expect(container.querySelector('[data-slot="rankList"]')?.hasAttribute("data-unranked")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Confirmar este orden" }));
    expect(onChange).toHaveBeenLastCalledWith(["apple", "pear", "grape", "fig"]);
    expect(screen.queryByRole("button", { name: "Confirmar este orden" })).toBeNull();
    expect(container.querySelector('[data-slot="rankList"]')?.hasAttribute("data-unranked")).toBe(false);
    expect(document.activeElement).toBe(handle("Manzana"));
    expect(screen.getByRole("status").textContent).toBe("Orden confirmado");
  });

  it("submits the ordered ids, one hidden input per id", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiRankList label="Frutas" name="fruits" options={FRUITS} defaultValue={["fig", "apple"]} />
      </form>
    );
    const sent = () => new FormData(container.querySelector("form") as HTMLFormElement).getAll("fruits");
    expect(sent()).toEqual(["fig", "apple"]);
    await user.click(screen.getByRole("button", { name: "Bajar Higo" }));
    expect(sent()).toEqual(["apple", "fig", "pear", "grape"]);
  });

  it("starts from defaultValue and appends the options it does not name", () => {
    const { container } = renderKapi(
      <KapiRankList label="Frutas" options={FRUITS} defaultValue={["fig", "apple"]} />
    );
    expect(drawn(container)).toEqual(["Higo", "Manzana", "Pera", "Uva"]);
    expect(screen.queryByRole("button", { name: "Confirmar este orden" })).toBeNull();
  });

  it("stays put when controlled and the parent ignores the change", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiRankList
        label="Frutas"
        options={FRUITS}
        value={["apple", "pear", "grape", "fig"]}
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("button", { name: "Bajar Manzana" }));
    expect(onChange).toHaveBeenCalledWith(["pear", "apple", "grape", "fig"]);
    expect(drawn(container)).toEqual(["Manzana", "Pera", "Uva", "Higo"]);
  });

  it("follows a controlled value", async () => {
    const Controlled = () => {
      const [value, setValue] = useState<string[]>([]);
      return <KapiRankList label="Frutas" options={FRUITS} value={value} onChange={setValue} />;
    };
    const { user, container } = renderKapi(<Controlled />);
    await user.click(screen.getByRole("button", { name: "Subir Higo" }));
    expect(drawn(container)).toEqual(["Manzana", "Pera", "Higo", "Uva"]);
  });

  it("reorders by dragging the handle with the pointer", () => {
    const onChange = vi.fn();
    const { container } = renderKapi(<KapiRankList label="Frutas" options={FRUITS} onChange={onChange} />);
    // jsdom has no layout: each row gets a 40px box, 50px apart.
    screen.getAllByRole("listitem").forEach((item, index) => {
      item.getBoundingClientRect = () => ({ top: index * 50, bottom: index * 50 + 40 }) as DOMRect;
    });
    const grip = handle("Manzana");
    fireEvent.pointerDown(grip, { pointerId: 1, button: 0, clientY: 20 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 22 });
    expect(container.querySelector(".is-dragged")).toBeNull();
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 125 });
    expect(container.querySelector(".is-dragged")?.textContent).toContain("Manzana");
    fireEvent.pointerUp(grip, { pointerId: 1, clientY: 125 });
    expect(onChange).toHaveBeenLastCalledWith(["pear", "grape", "apple", "fig"]);
    expect(container.querySelector(".is-dragged")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Manzana, posición 3 de 4");
  });

  it("drops nothing when the drag is cancelled", () => {
    const onChange = vi.fn();
    renderKapi(<KapiRankList label="Frutas" options={FRUITS} onChange={onChange} />);
    screen.getAllByRole("listitem").forEach((item, index) => {
      item.getBoundingClientRect = () => ({ top: index * 50, bottom: index * 50 + 40 }) as DOMRect;
    });
    const grip = handle("Manzana");
    fireEvent.pointerDown(grip, { pointerId: 1, button: 0, clientY: 20 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 125 });
    fireEvent.pointerCancel(grip, { pointerId: 1 });
    fireEvent.pointerUp(grip, { pointerId: 1, clientY: 125 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("disables every control with disabled and hides the confirmation", () => {
    renderKapi(<KapiRankList label="Frutas" options={FRUITS} disabled />);
    expect((screen.getByRole("group") as HTMLFieldSetElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Confirmar este orden" })).toBeNull();
  });

  it("shows the error as an alert, marks the group invalid and the legend required", () => {
    const { container } = renderKapi(
      <KapiRankList label="Frutas" options={FRUITS} required help="Ayuda" error="Ordena las opciones" />
    );
    const group = screen.getByRole("group");
    expect(screen.getByRole("alert").textContent).toContain("Ordena las opciones");
    expect(group.getAttribute("data-invalid")).toBe("true");
    expect(group.getAttribute("aria-describedby")).toContain(screen.getByRole("alert").id);
    expect(container.querySelector("legend")?.textContent).toContain("*");
  });

  it("goes back to the initial order on a native form reset", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiRankList label="Frutas" options={FRUITS} />
        <button type="reset">Limpiar</button>
      </form>
    );
    await user.click(screen.getByRole("button", { name: "Bajar Manzana" }));
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    await vi.waitFor(() => expect(drawn(container)).toEqual(["Manzana", "Pera", "Uva", "Higo"]));
    expect(screen.getByRole("button", { name: "Confirmar este orden" })).toBeTruthy();
  });
});
