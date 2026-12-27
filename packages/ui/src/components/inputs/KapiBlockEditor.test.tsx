import { act, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import {
  KapiBlockEditor,
  type KapiBlockEditorProps,
  type KapiBlockError,
  type KapiBlockTypes
} from "./KapiBlockEditor";
import { KapiInput } from "./KapiInput";

type Block =
  | { id: string; type: "text"; text: string }
  | { id: string; type: "link"; label: string; url: string }
  | { id: string; type: "line" };

const TYPES: KapiBlockTypes<Block> = {
  text: {
    label: "Párrafo",
    create: () => ({ text: "" }),
    summary: ({ text }) => text,
    render: ({ text }, { update, readOnly }) => (
      <KapiInput
        label="Texto"
        value={text}
        readOnly={readOnly}
        onChange={(event) => update({ text: event.target.value })}
      />
    )
  },
  link: {
    label: "Botón",
    create: () => ({ label: "Ver", url: "" }),
    summary: ({ label }) => label,
    render: ({ label, url }, { update }) => (
      <>
        <KapiInput label="Rótulo" value={label} onChange={(event) => update({ label: event.target.value })} />
        <KapiInput
          label="Dirección"
          value={url}
          invalid={url === "mal"}
          onChange={(event) => update({ url: event.target.value })}
        />
      </>
    )
  },
  line: { label: "Separador", create: () => ({}) }
};

const START: Block[] = [
  { id: "a", type: "text", text: "Hola" },
  { id: "b", type: "link", label: "Entrar", url: "mal" },
  { id: "c", type: "line" }
];

type Setup = Partial<Omit<KapiBlockEditorProps<Block>, "value" | "onChange" | "ref">>;

/** `mode`: the app applies at once, keeps every change until `answer()`, or ignores them. */
const setup = (props: Setup = {}, start: Block[] = START, mode: "now" | "late" | "never" = "now") => {
  const sent: Block[][] = [];
  const waiting: Block[][] = [];
  let set: (next: Block[]) => void = () => {};
  let count = 0;
  const createId = () => `n${(count += 1)}`;
  const Host = (extra: Setup) => {
    const [value, setValue] = useState(start);
    set = setValue;
    return (
      <>
        <KapiBlockEditor
          createId={createId}
          {...extra}
          types={extra.types ?? TYPES}
          value={value}
          onChange={(next) => {
            sent.push(next);
            if (mode === "now") setValue(next);
            else waiting.push(next);
          }}
        />
        <button>Afuera</button>
      </>
    );
  };
  const view = renderKapi(<Host {...props} />);
  return {
    ...view,
    sent,
    ids: () => rows().map((row) => row.dataset.block),
    last: () => sent[sent.length - 1]!,
    /** The app answers the oldest change it has not answered. */
    answer: () => act(() => set(waiting.shift()!)),
    replace: (next: Block[]) => act(() => set(next)),
    update: (next: Setup) => view.rerender(<Host {...props} {...next} />)
  };
};

const rows = () => Array.from(document.querySelectorAll<HTMLElement>("[data-block]"));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const status = () => screen.getByRole("status").textContent?.replace("\u00a0", "");
const pick = async (user: ReturnType<typeof setup>["user"], trigger: string | RegExp, item: string) => {
  await user.click(button(trigger));
  await user.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: item }));
};

describe("KapiBlockEditor list", () => {
  it("draws each block with the name of its type and its summary, folded", async () => {
    const { container } = setup();
    expect(rows().map((row) => within(row).queryAllByRole("button")[0]?.textContent)).toEqual([
      "Párrafo Hola",
      "Botón Entrar",
      ""
    ]);
    expect(rows()[2]).toHaveTextContent("Separador");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("opens one block at a time, from its title, which keeps the focus", async () => {
    const { user, container } = setup();
    await user.click(button(/^Párrafo\s?Hola/));
    expect(button(/^Párrafo\s?Hola/)).toHaveAttribute("aria-expanded", "true");
    expect(button(/^Párrafo\s?Hola/)).toHaveFocus();
    expect(screen.getByRole("group", { name: "Párrafo, bloque 1" })).toContainElement(
      screen.getByLabelText("Texto")
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(button(/^Botón\s?Entrar/));
    expect(screen.queryByLabelText("Texto")).toBeNull();
    await user.click(button(/^Botón\s?Entrar/));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("edits a block and leaves the others as they were, by identity", async () => {
    const { user, last } = setup({ defaultOpenId: "a" });
    await user.type(screen.getByLabelText("Texto"), "!");
    expect(last()[0]).toEqual({ id: "a", type: "text", text: "Hola!" });
    expect(last()[1]).toBe(START[1]);
    expect(screen.getByLabelText("Texto")).toHaveFocus();
  });

  it("joins two updates made in the same event, and does not let them change the id or the type", () => {
    let both = () => {};
    const { last } = setup({
      defaultOpenId: "b",
      types: {
        ...TYPES,
        link: {
          label: "Botón",
          render: (_block, { update }) => {
            both = () => {
              update({ label: "Uno" });
              update({ url: "dos", id: "z", type: "text" } as never);
            };
            return null;
          }
        }
      }
    });
    act(() => both());
    expect(last()[1]).toEqual({ id: "b", type: "link", label: "Uno", url: "dos" });
  });

  it("the open block can be controlled", async () => {
    const onOpenIdChange = vi.fn();
    const { user, update } = setup({ openId: null, onOpenIdChange });
    await user.click(button(/^Párrafo\s?Hola/));
    expect(onOpenIdChange).toHaveBeenCalledWith("a");
    expect(screen.queryByLabelText("Texto")).toBeNull();
    update({ openId: "b", onOpenIdChange });
    expect(screen.getByLabelText("Rótulo")).toBeInTheDocument();
  });

  it("keeps and shows a block of an unknown type, also one named like a property of an object", async () => {
    const odd = [
      { id: "v", type: "video", src: "x.mp4" },
      { id: "k", type: "constructor" }
    ] as unknown as Block[];
    const { user, last } = setup({}, [...odd, ...START]);
    expect(rows()[0]).toHaveTextContent("Bloque desconocido (video)");
    expect(rows()[1]).toHaveTextContent("Bloque desconocido (constructor)");
    await user.click(button("Mover abajo: Bloque desconocido (video), bloque 1"));
    expect(last()[1]).toBe(odd[0]);
  });
});

describe("KapiBlockEditor actions", () => {
  it("adds at the end, opens the new block and goes to its first field", async () => {
    const { user, last } = setup();
    await pick(user, "Agregar bloque", "Botón");
    expect(last()).toEqual([...START, { id: "n1", type: "link", label: "Ver", url: "" }]);
    expect(screen.getByLabelText("Rótulo")).toHaveFocus();
    expect(status()).toBe("Se agregó Botón, bloque 4");
  });

  it("adds between two; one without fields takes the focus in its actions", async () => {
    const { user, ids } = setup();
    await pick(user, "Agregar debajo: Párrafo, bloque 1", "Separador");
    expect(ids()).toEqual(["a", "n1", "b", "c"]);
    expect(button("Más: Separador, bloque 2")).toHaveFocus();
  });

  it("makes ids that are not in the list by default", async () => {
    const { user, ids } = setup({ createId: undefined });
    await pick(user, "Agregar bloque", "Separador");
    await pick(user, "Agregar bloque", "Separador");
    expect(new Set(ids()).size).toBe(5);
  });

  it("does not offer a type without create", async () => {
    const { user } = setup({ types: { ...TYPES, line: { label: "Separador" } } });
    await user.click(button("Agregar bloque"));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Párrafo", "Botón"]);
  });

  it("moves with the arrows; at the end the focus goes to the other one", async () => {
    const { user, ids } = setup();
    await user.click(button("Mover arriba: Separador, bloque 3"));
    expect(ids()).toEqual(["a", "c", "b"]);
    expect(button("Mover arriba: Separador, bloque 2")).toHaveFocus();
    expect(status()).toBe("Separador: lugar 2 de 3");
    await user.keyboard("{Enter}");
    expect(ids()).toEqual(["c", "a", "b"]);
    expect(button("Mover arriba: Separador, bloque 1")).toBeDisabled();
    expect(button("Mover abajo: Separador, bloque 1")).toHaveFocus();
  });

  it("moves from the menu, which keeps the focus", async () => {
    const { user, ids } = setup();
    await pick(user, "Más: Párrafo, bloque 1", "Mover abajo");
    expect(ids()).toEqual(["b", "a", "c"]);
    expect(button("Más: Párrafo, bloque 2")).toHaveFocus();
  });

  it("duplicates below, with another id, and opens the copy", async () => {
    const { user, last } = setup();
    await pick(user, "Más: Párrafo, bloque 1", "Duplicar");
    expect(last()[1]).toEqual({ id: "n1", type: "text", text: "Hola" });
    expect(screen.getByRole("group", { name: "Párrafo, bloque 2" })).toContainElement(
      document.activeElement as HTMLElement
    );
    expect(status()).toBe("Se duplicó Párrafo, bloque 1");
  });

  it("removes without asking and offers to undo it, in its place", async () => {
    const { user, ids, last } = setup({ defaultOpenId: "b" });
    await pick(user, "Más: Botón, bloque 2", "Quitar");
    expect(ids()).toEqual(["a", "c"]);
    expect(button("Deshacer")).toHaveFocus();
    expect(status()).toBe("Se quitó Botón, bloque 2");
    expect(button("Deshacer").closest("li")?.previousElementSibling).toBe(rows()[0]);
    await user.keyboard("{Enter}");
    expect(last()).toEqual(START);
    expect(last()[1]).toBe(START[1]);
    expect(button(/^Botón\s?Entrar/)).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
    expect(status()).toBe("Se recuperó Botón, bloque 2");
  });

  it("brings back several, from the last one, also after editing another block", async () => {
    const { user, ids, last } = setup({ defaultOpenId: "a" });
    await pick(user, "Más: Botón, bloque 2", "Quitar");
    await pick(user, "Más: Separador, bloque 2", "Quitar");
    await user.type(screen.getByLabelText("Texto"), "!");
    await user.click(button("Deshacer"));
    expect(ids()).toEqual(["a", "c"]);
    await user.click(button("Deshacer"));
    expect(ids()).toEqual(["a", "b", "c"]);
    expect(last()[0]).toMatchObject({ text: "Hola!" });
  });

  it("the offer ends with the next change to the list, and with another document", async () => {
    const { user, replace } = setup();
    await pick(user, "Más: Botón, bloque 2", "Quitar");
    await user.click(button("Mover abajo: Párrafo, bloque 1"));
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
    await pick(user, "Más: Separador, bloque 1", "Quitar");
    expect(button("Deshacer")).toBeInTheDocument();
    replace([{ id: "z", type: "line" }]);
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
  });

  it("shows the empty state with its action, and there too a removal can be undone", async () => {
    const { user, ids, container } = setup({}, [{ id: "a", type: "line" }]);
    await pick(user, "Más: Separador, bloque 1", "Quitar");
    expect(screen.getByText("Todavía no hay bloques")).toBeInTheDocument();
    expect(button("Deshacer")).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
    await pick(user, "Agregar bloque", "Párrafo");
    expect(screen.getByLabelText("Texto")).toHaveFocus();
    expect(ids()).toEqual(["n1"]);
  });

  it("at the maximum nothing can be added or duplicated, and it says why", async () => {
    const { user, ids } = setup({ max: 4 });
    expect(screen.queryByText("Llegaste al máximo de 4 bloques")).toBeNull();
    await pick(user, "Agregar bloque", "Separador");
    expect(ids()).toHaveLength(4);
    expect(screen.getByText("Llegaste al máximo de 4 bloques")).toBeInTheDocument();
    expect(button("Agregar bloque")).toBeDisabled();
    expect(button("Agregar debajo: Párrafo, bloque 1")).toBeDisabled();
    await user.click(button("Más: Párrafo, bloque 1"));
    expect(screen.getByRole("menuitem", { name: "Duplicar" })).toHaveAttribute("aria-disabled", "true");
  });

  it("readOnly shows the fields and no action; disabled, neither", async () => {
    const { user, update } = setup({ readOnly: true });
    expect(screen.queryByRole("button", { name: /Mover|Más|Agregar/ })).toBeNull();
    await user.click(button(/^Párrafo\s?Hola/));
    expect(screen.getByLabelText("Texto")).toHaveAttribute("readonly");
    update({ readOnly: false, disabled: true });
    expect(screen.getByLabelText("Texto")).toBeDisabled();
    expect(button("Agregar bloque")).toBeDisabled();
    expect(button("Más: Párrafo, bloque 1")).toBeDisabled();
    expect(button("Mover abajo: Párrafo, bloque 1")).toBeDisabled();
  });
});

describe("KapiBlockEditor with an app that answers late or never", () => {
  it("opens and focuses the new block when the app brings it, not before", async () => {
    const { user, answer, ids } = setup({ defaultOpenId: "a" }, START, "late");
    await pick(user, "Agregar bloque", "Botón");
    expect(ids()).toHaveLength(3);
    expect(button("Agregar bloque")).toHaveFocus();
    expect(status()).toBe("");
    expect(screen.getByLabelText("Texto")).toBeInTheDocument();
    answer();
    expect(screen.getByLabelText("Rótulo")).toHaveFocus();
    expect(status()).toBe("Se agregó Botón, bloque 4");
  });

  it("the answer to an earlier edit is not the answer to this one", async () => {
    const { user, answer } = setup({ defaultOpenId: "a" }, START, "late");
    await user.type(screen.getByLabelText("Texto"), "!");
    await pick(user, "Agregar bloque", "Botón");
    answer();
    expect(button("Agregar bloque")).toHaveFocus();
    expect(status()).toBe("");
    answer();
    expect(screen.getByLabelText("Rótulo")).toHaveFocus();
  });

  it("does not take the focus from someone who went somewhere else, but it says it", async () => {
    const { user, answer } = setup({}, START, "late");
    await pick(user, "Agregar bloque", "Botón");
    await user.click(button("Afuera"));
    answer();
    expect(button("Afuera")).toHaveFocus();
    expect(status()).toBe("Se agregó Botón, bloque 4");
  });

  it("a rejected change moves nothing, says nothing and does not come back with the next one", async () => {
    const { user, ids, last } = setup({ defaultOpenId: "a" }, START, "never");
    await pick(user, "Más: Botón, bloque 2", "Quitar");
    expect(ids()).toEqual(["a", "b", "c"]);
    expect(button("Más: Botón, bloque 2")).toHaveFocus();
    expect(status()).toBe("");
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
    await user.type(screen.getByLabelText("Texto"), "!");
    expect(last().map(({ id }) => id)).toEqual(["a", "b", "c"]);
  });

  it("an error that comes after a rejected change of that block still opens it", async () => {
    const { user, update } = setup({}, START, "never");
    await user.click(button("Mover arriba: Botón, bloque 2"));
    update({ errors: [{ blockId: "b", message: "Falta la dirección" }] });
    expect(button(/^Botón/)).toHaveAttribute("aria-expanded", "true");
    expect(status()).toContain("Falta la dirección");
  });

  it("an error that comes while the person writes elsewhere is said, and moves nothing", async () => {
    const { user, update } = setup({ defaultOpenId: "a" });
    const text = screen.getByLabelText("Texto");
    await user.click(text);
    update({ errors: [{ blockId: "b", message: "Falta la dirección" }] });
    expect(text).toHaveFocus();
    // Nothing moved, so the message alone would not say where it is.
    expect(status()).toBe("Botón, bloque 2: Falta la dirección");
    expect(screen.getByText("Falta la dirección", { selector: "[data-slot] div" })).toBeInTheDocument();
  });

  it("holding Enter on an arrow moves the block once", async () => {
    const { user, ids } = setup();
    button("Mover arriba: Botón, bloque 2").focus();
    await user.keyboard("{Enter>4/}");
    expect(ids()).toEqual(["b", "a", "c"]);
  });

  it("an app that copies the blocks before giving them back is an answer too", async () => {
    let value = START;
    const { rerender, user } = renderKapi(<></>);
    const draw = () =>
      rerender(
        <KapiBlockEditor
          types={TYPES}
          value={value}
          onChange={(next) => {
            value = structuredClone(next);
            draw();
          }}
        />
      );
    draw();
    await pick(user, "Más: Botón, bloque 2", "Quitar");
    expect(button("Deshacer")).toHaveFocus();
  });

  it("when the app takes the block with the focus away, it goes to the one in its place", async () => {
    const { user, replace } = setup({ defaultOpenId: "b" });
    await user.click(screen.getByLabelText("Rótulo"));
    replace([START[0]!, START[2]!]);
    expect(rows()[1]).toContainElement(document.activeElement as HTMLElement);
    replace([]);
    expect(document.body).not.toHaveFocus();
  });
});

describe("KapiBlockEditor errors", () => {
  const LINK: KapiBlockError = { blockId: "b", message: "La dirección no es válida" };

  it("opens the first block with a new error and goes to its invalid field", async () => {
    const { update, container } = setup();
    update({ errors: [{ blockId: "c", message: "Sobra" }, LINK] });
    expect(screen.getByLabelText("Dirección")).toHaveFocus();
    expect(screen.getByRole("group", { name: "Botón, bloque 2" })).toHaveAccessibleDescription(LINK.message);
    expect(rows()[2]).toHaveTextContent("Sobra");
    expect(status()).toBe(LINK.message);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows it folded, tied to the title", async () => {
    const { user, update } = setup();
    update({ errors: [LINK] });
    await user.click(button(/^Botón\s?Entrar/));
    expect(screen.queryByLabelText("Dirección")).toBeNull();
    expect(button(/^Botón\s?Entrar/)).toHaveAccessibleDescription(LINK.message);
  });

  it("the ones that were there at the start, or the same ones again, do not move the focus", async () => {
    const { user, update } = setup({ errors: [LINK] });
    expect(document.body).toHaveFocus();
    expect(screen.queryByLabelText("Dirección")).toBeNull();
    await user.click(button("Afuera"));
    update({ errors: [{ ...LINK }] });
    expect(button("Afuera")).toHaveFocus();
  });

  it("an error in the block being edited does not take the person out of the field", async () => {
    const { user, update } = setup({ defaultOpenId: "b" });
    await user.click(screen.getByLabelText("Rótulo"));
    update({ errors: [LINK] });
    expect(screen.getByLabelText("Rótulo")).toHaveFocus();
  });

  it("a block without fields shows it and takes the focus in its actions", () => {
    const { update } = setup();
    update({ errors: [{ blockId: "c", message: "Sobra" }] });
    expect(button("Más: Separador, bloque 3")).toHaveFocus();
  });

  it("in readOnly, a block with nothing to focus takes it itself", () => {
    const { update } = setup({ readOnly: true });
    update({ readOnly: true, errors: [{ blockId: "c", message: "Sobra" }] });
    expect(rows()[2]).toHaveFocus();
  });
});
