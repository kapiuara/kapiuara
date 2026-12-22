import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KAPI_CHOICE_OTHER, KapiChoiceList } from "./KapiChoiceList";
import { validateChoice } from "./choiceListLogic";

const FRUITS = [
  { id: "apple", label: "Manzana" },
  { id: "pear", label: "Pera", description: "De estación" },
  { id: "grape", label: "Uva" }
];

describe("KapiChoiceList · single", () => {
  it("renders a named group of radios and chooses one by click", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiChoiceList label="Fruta favorita" options={FRUITS} onChange={onChange} />
    );
    expect(screen.getByRole("group", { name: "Fruta favorita" })).toBeTruthy();
    await user.click(screen.getByRole("radio", { name: /Pera/ }));
    expect(onChange).toHaveBeenLastCalledWith("pear");
    expect((screen.getByRole("radio", { name: /Pera/ }) as HTMLInputElement).checked).toBe(true);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("chooses with the keyboard (Tab + Space, then arrows)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiChoiceList label="Fruta" options={FRUITS} onChange={onChange} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: /Manzana/ }));
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith("apple");
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith("pear");
  });

  it("stays put when controlled and the parent ignores the change", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiChoiceList label="Fruta" options={FRUITS} value="apple" onChange={onChange} />
    );
    await user.click(screen.getByRole("radio", { name: /Uva/ }));
    expect(onChange).toHaveBeenCalledWith("grape");
    expect((screen.getByRole("radio", { name: /Manzana/ }) as HTMLInputElement).checked).toBe(true);
  });

  it("starts from defaultValue when uncontrolled", () => {
    renderKapi(<KapiChoiceList label="Fruta" options={FRUITS} defaultValue="grape" />);
    expect((screen.getByRole("radio", { name: /Uva/ }) as HTMLInputElement).checked).toBe(true);
  });
});

describe("KapiChoiceList · multiple", () => {
  it("toggles checkboxes by click and by keyboard", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiChoiceList label="Frutas" multiple options={FRUITS} onChange={onChange} />
    );
    await user.click(screen.getByRole("checkbox", { name: /Manzana/ }));
    expect(onChange).toHaveBeenLastCalledWith(["apple"]);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: /Pera/ }));
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(["apple", "pear"]);
    await user.click(screen.getByRole("checkbox", { name: /Manzana/ }));
    expect(onChange).toHaveBeenLastCalledWith(["pear"]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("follows a controlled value", async () => {
    const Harness = () => {
      const [value, setValue] = useState<string[]>(["grape"]);
      return (
        <>
          <KapiChoiceList label="Frutas" multiple options={FRUITS} value={value} onChange={setValue} />
          <output>{value.join(",")}</output>
        </>
      );
    };
    const { user } = renderKapi(<Harness />);
    expect((screen.getByRole("checkbox", { name: /Uva/ }) as HTMLInputElement).checked).toBe(true);
    await user.click(screen.getByRole("checkbox", { name: /Pera/ }));
    expect(screen.getByRole("status").textContent).toBe("grape,pear");
  });

  it("disables the unchosen options at the max and says it", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiChoiceList
        label="Frutas"
        multiple
        max={2}
        options={FRUITS}
        defaultValue={["apple"]}
        onChange={onChange}
      />
    );
    const grape = screen.getByRole("checkbox", { name: /Uva/ });
    expect(grape.getAttribute("aria-disabled")).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: /Pera/ }));
    expect(onChange).toHaveBeenLastCalledWith(["apple", "pear"]);
    expect(grape.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("checkbox", { name: /Pera/ }).getAttribute("aria-disabled")).toBeNull();
    await user.click(grape);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((grape as HTMLInputElement).checked).toBe(false);
    const hint = screen.getByText("Elige hasta 2");
    expect(screen.getByRole("group", { name: "Frutas" }).getAttribute("aria-describedby")).toContain(hint.id);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiChoiceList · «Otro»", () => {
  it("shows a focused text field under «Otro» and emits its text", async () => {
    const onChange = vi.fn();
    const onOtherTextChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiChoiceList
        label="Transporte"
        options={[{ id: "bus", label: "Ómnibus" }]}
        other={{ placeholder: "¿Cuál?" }}
        onChange={onChange}
        onOtherTextChange={onOtherTextChange}
      />
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Otro" }));
    expect(onChange).toHaveBeenLastCalledWith(KAPI_CHOICE_OTHER);
    const field = screen.getByRole("textbox", { name: "Otro" });
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("placeholder")).toBe("¿Cuál?");
    await user.type(field, "Bici");
    expect(onOtherTextChange).toHaveBeenLastCalledWith("Bici");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("uses a custom label and a controlled text", () => {
    renderKapi(
      <KapiChoiceList
        label="Transporte"
        multiple
        options={[{ id: "bus", label: "Ómnibus" }]}
        other={{ label: "Otro medio" }}
        value={[KAPI_CHOICE_OTHER]}
        otherText="Tren"
      />
    );
    const field = screen.getByRole("textbox", { name: "Otro medio" }) as HTMLInputElement;
    expect(field.value).toBe("Tren");
    expect(document.activeElement).not.toBe(field);
  });

  it("hides the text field when «Otro» is unchosen", async () => {
    const { user } = renderKapi(
      <KapiChoiceList label="Transporte" multiple options={FRUITS} other defaultValue={[KAPI_CHOICE_OTHER]} />
    );
    expect(screen.getByRole("textbox")).toBeTruthy();
    await user.click(screen.getByRole("checkbox", { name: "Otro" }));
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("KapiChoiceList · field contract and images", () => {
  it("renders an image with its alt above the text", async () => {
    const { container } = renderKapi(
      <KapiChoiceList
        label="Diseño"
        options={[
          { id: "a", label: "Opción A", image: { src: "a.png", alt: "Logo azul" } },
          { id: "b", label: "Opción B", image: { src: "b.png", alt: "Logo verde" } }
        ]}
      />
    );
    expect(screen.getByRole("img", { name: "Logo azul" }).getAttribute("src")).toBe("a.png");
    expect(screen.getByRole("radio", { name: /Logo azul/ })).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows the error, marks the options invalid and submits by name", async () => {
    const { container } = renderKapi(
      <form>
        <KapiChoiceList
          label="Fruta"
          name="fruit"
          required
          options={FRUITS}
          defaultValue="pear"
          help="Una sola"
          error="Elige una fruta"
        />
      </form>
    );
    expect(screen.getByRole("alert").textContent).toContain("Elige una fruta");
    const pear = screen.getByRole("radio", { name: /Pera/ }) as HTMLInputElement;
    expect(pear.getAttribute("aria-invalid")).toBe("true");
    expect(pear.required).toBe(true);
    expect(new FormData(container.querySelector("form")!).get("fruit")).toBe("pear");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("disables every option with disabled and per option", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiChoiceList
        label="Fruta"
        options={[...FRUITS, { id: "kiwi", label: "Kiwi", disabled: true }]}
        onChange={onChange}
      />
    );
    expect((screen.getByRole("radio", { name: "Kiwi" }) as HTMLInputElement).disabled).toBe(true);
    await user.click(screen.getByRole("radio", { name: "Kiwi" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies columns as a class on the root", () => {
    renderKapi(<KapiChoiceList label="Fruta" columns={2} options={FRUITS} />);
    expect(screen.getByRole("group").className).toContain("kapi-choicelist--cols-2");
  });
});

describe("KapiChoiceList · campos y layout", () => {
  it("other.fieldLabel is a visible label of the text field and maxLength reaches it", async () => {
    const { container } = renderKapi(
      <KapiChoiceList
        label="Transporte"
        options={[{ id: "bus", label: "Ómnibus" }]}
        other={{ fieldLabel: "¿Cuál?", maxLength: 40 }}
        defaultValue={KAPI_CHOICE_OTHER}
      />
    );
    const field = screen.getByRole("textbox", { name: "¿Cuál?" }) as HTMLInputElement;
    expect(screen.getByText("¿Cuál?").tagName).toBe("LABEL");
    expect(field.maxLength).toBe(40);
    expect(field).not.toHaveAttribute("aria-label");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("without fieldLabel or maxLength the text field is named by the option and unbounded", () => {
    renderKapi(<KapiChoiceList label="Transporte" options={FRUITS} other defaultValue={KAPI_CHOICE_OTHER} />);
    const field = screen.getByRole("textbox", { name: "Otro" });
    expect(field).toHaveAttribute("aria-label", "Otro");
    expect(field).not.toHaveAttribute("maxlength");
    expect(document.querySelector(".kapi-choicelist__other label")).toBeNull();
  });

  it("maxBehavior allow: nothing is blocked, no automatic hint, validateChoice reports too-many", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiChoiceList
        label="Frutas"
        multiple
        max={1}
        maxBehavior="allow"
        options={FRUITS}
        defaultValue={["apple"]}
        onChange={onChange}
      />
    );
    const pear = screen.getByRole("checkbox", { name: /Pera/ });
    expect(pear).not.toHaveAttribute("aria-disabled");
    expect(screen.queryByText("Elige hasta 1")).toBeNull();
    expect(screen.getByRole("group", { name: "Frutas" })).not.toHaveAttribute("aria-describedby");
    await user.click(pear);
    expect(onChange).toHaveBeenLastCalledWith(["apple", "pear"]);
    expect((pear as HTMLInputElement).checked).toBe(true);
    expect(validateChoice({ value: onChange.mock.lastCall![0], max: 1 })).toBe("too-many");
  });

  it("help stays below the options by default", () => {
    renderKapi(<KapiChoiceList label="Fruta" options={FRUITS} help="Una sola" />);
    const help = screen.getByText("Una sola");
    expect(document.querySelector(".kapi-choicelist__options")!.compareDocumentPosition(help)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it("helpPosition above puts the help between the title and the options, still describing the group", async () => {
    const { container } = renderKapi(
      <KapiChoiceList label="Fruta" options={FRUITS} help="Una sola" helpPosition="above" />
    );
    const help = screen.getByText("Una sola");
    expect(help.previousElementSibling?.tagName).toBe("LEGEND");
    expect(help.nextElementSibling).toHaveClass("kapi-choicelist__options");
    expect(screen.getByRole("group", { name: "Fruta" })).toHaveAccessibleDescription("Una sola");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("errorAnnounce false drops the alert and keeps the error linked and the options invalid", () => {
    renderKapi(
      <KapiChoiceList label="Fruta" options={FRUITS} error="Elige una fruta" errorAnnounce={false} />
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Elige una fruta")).not.toHaveAttribute("aria-live");
    expect(screen.getByRole("group", { name: "Fruta" })).toHaveAccessibleDescription("Elige una fruta");
    expect(screen.getByRole("radio", { name: /Pera/ })).toHaveAttribute("aria-invalid", "true");
  });

  it("the required asterisk of the legend is unchanged", () => {
    renderKapi(<KapiChoiceList label="Fruta" required options={FRUITS} />);
    const mark = document.querySelector("legend > .kapi-field__req");
    expect(mark).toHaveTextContent("*");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("group", { name: "Fruta" })).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("group", { name: "Fruta" })).not.toHaveClass("kapi-fieldset--help");
  });
});

describe("KapiChoiceList · native form", () => {
  it("submits the «Otro» text under `<name>-other`", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiChoiceList label="Fruta" name="fruta" options={FRUITS} other />
      </form>
    );
    await user.click(screen.getByRole("radio", { name: "Otro" }));
    await user.keyboard("Kiwi");
    const data = new FormData(container.querySelector("form")!);
    expect(data.get("fruta")).toBe(KAPI_CHOICE_OTHER);
    expect(data.get("fruta-other")).toBe("Kiwi");
  });
});
