import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiField } from "./KapiField";
import { KapiVariableText, type KapiVariableTextProps } from "./KapiVariableText";

const VARIABLES = [
  { name: "nombre", label: "Nombre de la persona", group: "Persona", example: "Ana", required: true },
  { name: "correo", label: "Dirección de correo", group: "Persona" },
  { name: "pedido", label: "Número de pedido", group: "Pedido", example: "1042" }
];

const Text = (props: Partial<KapiVariableTextProps>) => (
  <KapiVariableText label="Mensaje" variables={VARIABLES} multiline {...props} />
);
const Controlled = ({
  initial = "",
  onChange,
  ...props
}: Partial<Omit<KapiVariableTextProps, "value">> & { initial?: string }) => {
  const [value, setValue] = useState(initial);
  return (
    <Text
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
};
const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: /^Mensaje/ });
const chips = () => Array.from(document.querySelectorAll<HTMLElement>("[data-slot='variableText-chip']"));
const insertButton = () => screen.getByRole("button", { name: "Insertar variable" });
const options = () => screen.queryAllByRole("option").map((o) => o.textContent);
const activeOption = () => document.getElementById(field().getAttribute("aria-activedescendant") ?? "-");

afterEach(() => {
  Reflect.deleteProperty(document, "execCommand");
});

describe("KapiVariableText · plain text in and out", () => {
  it("shows the raw text in a native field and reports each change as text", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Controlled initial="Hola {{nombre}}" onChange={onChange} />);
    expect(field()).toHaveValue("Hola {{nombre}}");
    await user.type(field(), "!");
    expect(onChange).toHaveBeenLastCalledWith("Hola {{nombre}}!");
  });

  it("in one line the chips sit on the text the input shows, without line breaks", () => {
    renderKapi(<Text multiline={false} value={"Hola\n{{nombre}}"} />);
    expect(field()).toHaveValue("Hola{{nombre}}");
    expect(chips()[0]!.parentElement!.textContent).toBe("Hola{{nombre}}\u200b");
  });

  it("the direction reaches the text and its chips", () => {
    renderKapi(<Text dir="rtl" value="{{nombre}}" />);
    expect(field().closest("[dir='rtl']")).toContainElement(chips()[0]!);
  });

  it("is a one-line input by default and a textarea with `multiline`", () => {
    const { rerender } = renderKapi(<Text multiline={false} />);
    expect(field().tagName).toBe("INPUT");
    rerender(<Text rows={5} />);
    expect(field().tagName).toBe("TEXTAREA");
    expect(field()).toHaveAttribute("rows", "5");
  });

  it("without `value` keeps its own text and goes back to the initial one with the form", async () => {
    const { user } = renderKapi(
      <form>
        <Text defaultValue="Hola" name="body" />
        <button type="reset">Limpiar</button>
      </form>
    );
    await user.type(field(), " a todos");
    expect(field()).toHaveValue("Hola a todos");
    expect(new FormData(document.querySelector("form")!).get("body")).toBe("Hola a todos");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    await waitFor(() => expect(field()).toHaveValue("Hola"));
  });

  it("keeps showing the value of an app that rejects the change", async () => {
    const { user } = renderKapi(<Text value="Fijo" onChange={() => {}} />);
    await user.type(field(), "x");
    expect(field()).toHaveValue("Fijo");
    expect(document.querySelector("[data-slot='variableText-marks']")!.textContent).toBe("Fijo\u200b");
  });
});

describe("KapiVariableText · chips", () => {
  it("draws each variable as a chip over the same text, hidden from screen readers", () => {
    renderKapi(<Text value={"Hola {{nombre}},\ntu {{ pedido }}"} />);
    expect(chips().map((c) => c.textContent)).toEqual(["{{nombre}}", "{{ pedido }}"]);
    const marks = document.querySelector("[data-slot='variableText-marks']")!;
    expect(marks).toHaveAttribute("aria-hidden", "true");
    expect(marks.textContent).toBe("Hola {{nombre}},\ntu {{ pedido }}\u200b");
  });

  it("says the labels of the variables in use", () => {
    renderKapi(<Text value="{{pedido}} {{nombre}} {{pedido}}" />);
    expect(screen.getByText("En el texto: Número de pedido, Nombre de la persona")).toBeInTheDocument();
  });

  it("marks an unknown one with a class of its own and with text tied to the field", () => {
    renderKapi(<Text value="{{nombre}} {{nombr}} {{x}}" />);
    expect(chips().map((c) => c.classList.contains("kapi-vartext__chip--unknown"))).toEqual([
      false,
      true,
      true
    ]);
    expect(field()).toHaveAccessibleDescription("Variables desconocidas: {{nombr}}, {{x}}");
  });

  it("announces an unknown one once the typing settles", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(field());
    await user.paste("{{nombr}}");
    const status = document.querySelector("[data-announce]")!;
    expect(status).toHaveAttribute("role", "status");
    expect(status).toHaveTextContent("");
    await waitFor(() => expect(status).toHaveTextContent("Variable desconocida: {{nombr}}"), {
      timeout: 2000
    });
  });
});

describe("KapiVariableText · inserting from the button", () => {
  it("lists the variables by group with their name, example and whether they are required", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(insertButton());
    const list = await screen.findByRole("listbox", { name: "Variables" });
    expect(
      within(list)
        .getAllByRole("group")
        .map((g) => g.getAttribute("aria-label"))
    ).toEqual(["Persona", "Pedido"]);
    expect(options()[0]).toContain("Nombre de la persona");
    expect(options()[0]).toContain("{{nombre}}");
    expect(options()[0]).toContain("Ana");
    expect(options()[0]).toContain("Obligatoria");
    expect(options()[2]).not.toContain("Obligatoria");
  });

  it("inserts where the caret was, replacing the selection, and gives the focus back after it", async () => {
    const { user } = renderKapi(<Controlled initial="Hola XX, chau" />);
    await user.click(field());
    field().setSelectionRange(5, 7);
    await user.click(insertButton());
    await user.click(await screen.findByRole("option", { name: /Número de pedido/ }));
    expect(field()).toHaveValue("Hola {{pedido}}, chau");
    expect(field()).toHaveFocus();
    expect([field().selectionStart, field().selectionEnd]).toEqual([15, 15]);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("goes to the end when the field was never focused", async () => {
    const { user } = renderKapi(<Controlled initial="Hola " />);
    field().setSelectionRange(0, 0);
    await user.click(insertButton());
    await user.click(await screen.findByRole("option", { name: /Nombre/ }));
    expect(field()).toHaveValue("Hola {{nombre}}");
  });

  it("searches and picks with the keyboard only", async () => {
    const { user } = renderKapi(<Controlled />);
    insertButton().focus();
    await user.keyboard("{Enter}");
    const search = await screen.findByRole("combobox", { name: "Buscar variable" });
    await waitFor(() => expect(search).toHaveFocus());
    await user.keyboard("persona{ArrowDown}");
    expect(options()).toHaveLength(2);
    expect(document.getElementById(search.getAttribute("aria-activedescendant")!)).toHaveTextContent(
      "Dirección"
    );
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("{{correo}}");
    expect(field()).toHaveFocus();
  });

  it("says when nothing matches, and Enter does nothing", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(insertButton());
    const search = await screen.findByRole("combobox");
    await user.type(search, "zzz{Enter}");
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(field()).toHaveValue("");
  });

  it("Escape closes the list and returns to the button, without closing what is around", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(insertButton());
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(insertButton()).toHaveFocus();
  });

  it("uses the browser's own insertion, the one that can be undone", async () => {
    const execCommand = vi.fn(() => true);
    Object.assign(document, { execCommand });
    const { user } = renderKapi(<Controlled initial="ab" />);
    await user.click(field());
    field().setSelectionRange(1, 1);
    await user.click(insertButton());
    await user.click(await screen.findByRole("option", { name: /Nombre/ }));
    expect(execCommand).toHaveBeenCalledExactlyOnceWith("insertText", false, "{{nombre}}");
  });

  it("does not insert half a variable when it would pass `maxLength`, and says so", async () => {
    const { user } = renderKapi(<Controlled initial="Hola" maxLength={10} />);
    await user.click(insertButton());
    await user.click(await screen.findByRole("option", { name: /Nombre/ }));
    expect(field()).toHaveValue("Hola");
    expect(screen.getByText("No hay lugar para insertar esa variable")).toBeInTheDocument();
    await user.type(field(), "!");
    expect(screen.queryByText("No hay lugar para insertar esa variable")).toBeNull();
  });
});

describe("KapiVariableText · typing {{", () => {
  // En user-event `{{` escribe una llave.
  it("opens the list, filters with what follows and replaces it with Enter", async () => {
    const { user } = renderKapi(<Controlled initial="Hola " />);
    await user.click(field());
    await user.keyboard("{{{{");
    expect(await screen.findAllByRole("option")).toHaveLength(3);
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    await user.keyboard("ped");
    expect(options()).toHaveLength(1);
    expect(activeOption()).toHaveTextContent("Número de pedido");
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("Hola {{pedido}}");
    expect(screen.queryByRole("listbox")).toBeNull();
    await user.keyboard("{Enter}chau");
    expect(field()).toHaveValue("Hola {{pedido}}\nchau");
  });

  it("moves with the arrows, and a click picks without taking the focus", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(field());
    await user.keyboard("{{{{");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Dirección");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(activeOption()).toHaveTextContent("Número de pedido");
    await user.click(screen.getByRole("option", { name: /Dirección/ }));
    expect(field()).toHaveValue("{{correo}}");
    expect(field()).toHaveFocus();
  });

  it("Escape closes it for that variable and the text stays as typed", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(field());
    await user.keyboard("{{{{no");
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}m");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field()).toHaveValue("{{nom");
    await user.keyboard("{Enter}{{{{");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("closes when the caret leaves what was being typed", async () => {
    const { user } = renderKapi(<Controlled initial="Hola " />);
    await user.click(field());
    await user.keyboard("{{{{no");
    await screen.findByRole("listbox");
    field().setSelectionRange(1, 1);
    fireEvent.select(field());
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("does not take the Enter of an IME that is composing", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(field());
    await user.keyboard("{{{{no");
    await screen.findByRole("listbox");
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(field()).toHaveValue("{{no");
  });

  it("without matches it does not take Enter, and prose after {{ closes it", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(field());
    await user.keyboard("{{{{zzz");
    expect(await screen.findByText("Sin resultados")).toBeInTheDocument();
    await user.keyboard(" y");
    expect(screen.queryByText("Sin resultados")).toBeNull();
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("{{zzz y\n");
  });
});

describe("KapiVariableText · field contract", () => {
  it("takes label, required, help and error like the other fields", () => {
    const { rerender } = renderKapi(<Text required help="Se envía por correo." />);
    expect(field()).toBeRequired();
    expect(field()).toHaveAccessibleDescription("Se envía por correo.");
    rerender(<Text error="Falta {{nombre}}" value="{{x}}" />);
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription("Falta {{nombre}} Variable desconocida: {{x}}");
    expect(document.querySelector(".kapi-vartext__box--err")).not.toBeNull();
  });

  it("takes them from the KapiField that contains it", () => {
    renderKapi(
      <KapiField label="Mensaje" invalid help="Revisa" required readOnly>
        <KapiVariableText variables={VARIABLES} />
      </KapiField>
    );
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAttribute("aria-required", "true");
    expect(field()).toHaveAttribute("readonly");
    expect(document.querySelector(".kapi-vartext__box--err")).not.toBeNull();
  });

  it("read-only shows the chips without a way to insert; disabled turns everything off", () => {
    const { rerender } = renderKapi(<Text readOnly value="{{nombre}}" />);
    expect(chips()).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Text disabled value="{{nombre}}" />);
    expect(field()).toBeDisabled();
    expect(insertButton()).toBeDisabled();
  });

  it("the focus does not fall on <body> when the insert button goes away", async () => {
    const { user, rerender } = renderKapi(<Text value="a" />);
    await user.click(insertButton());
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
    rerender(<Text value="a" readOnly />);
    await waitFor(() => expect(field()).toHaveFocus());
  });

  it("has no axe violations, closed or with either list open", async () => {
    const { user } = renderKapi(<Controlled initial="{{nombre}} {{x}}" />);
    expect(await axe()).toHaveNoViolations();
    await user.click(insertButton());
    await screen.findByRole("listbox");
    expect(await axe()).toHaveNoViolations();
    await user.keyboard("{Escape}");
    await user.click(field());
    await user.keyboard("{{{{");
    await screen.findByRole("listbox");
    expect(await axe()).toHaveNoViolations();
  });

  it("takes its texts from the provider and from `labels`", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ variableText: { insert: "Insert", unknownOne: "Unknown: {list}" } }}>
        <Text value="{{x}}" labels={{ insert: "Add" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(screen.getByText("Unknown: {{x}}")).toBeInTheDocument();
  });
});
