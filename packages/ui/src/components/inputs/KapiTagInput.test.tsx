import { fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiTagInput, type KapiTagInputProps } from "./KapiTagInput";

const Controlled = ({ initial = [], ...props }: Partial<KapiTagInputProps> & { initial?: string[] }) => {
  const [values, setValues] = useState<string[]>(initial);
  return (
    <KapiTagInput
      aria-label="Correos"
      {...props}
      value={values}
      onChange={(next) => {
        setValues(next);
        props.onChange?.(next);
      }}
    />
  );
};

const input = () => screen.getByRole("textbox");
const chips = () =>
  screen.queryAllByRole("listitem").map((li) => li.querySelector(".kapi-tag__text")?.textContent);
const formEntries = (name: string) => new FormData(document.querySelector("form")!).getAll(name);
const isEmail = (t: string) => (t.includes("@") ? null : "Ingresa un correo válido");

describe("KapiTagInput (DOM)", () => {
  it("commits with Enter and comma, and has no axe violations", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<Controlled onChange={onChange} />);
    await user.type(input(), "ana@x.com{Enter}beto@x.com,");
    expect(onChange).toHaveBeenLastCalledWith(["ana@x.com", "beto@x.com"]);
    expect(chips()).toEqual(["ana@x.com", "beto@x.com"]);
    expect(input()).toHaveValue("");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("Enter during IME composition does not commit (it confirms the composed text)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Controlled onChange={onChange} />);
    await user.type(input(), "かな");
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue("かな");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith(["かな"]);
  });

  it("paste splits on commas and newlines", async () => {
    const { user } = renderKapi(<Controlled />);
    await user.click(input());
    await user.paste("a@x.com, b@x.com\nc@x.com");
    expect(chips()).toEqual(["a@x.com", "b@x.com", "c@x.com"]);
    expect(input()).toHaveValue("");
  });

  it("Backspace on an empty input removes the last tag", async () => {
    const { user } = renderKapi(<Controlled initial={["a", "b"]} />);
    await user.click(input());
    await user.keyboard("{Backspace}");
    expect(chips()).toEqual(["a"]);
    await user.keyboard("x{Backspace}");
    expect(chips()).toEqual(["a"]);
  });

  it("each chip has a remove button named after its tag; removing returns focus to the input", async () => {
    const { user } = renderKapi(<Controlled initial={["ana@x.com", "beto@x.com"]} />);
    await user.click(screen.getByRole("button", { name: "Quitar ana@x.com" }));
    expect(chips()).toEqual(["beto@x.com"]);
    expect(input()).toHaveFocus();
  });

  it("an invalid tag shows the validate message, stays in the input and is not committed", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<Controlled validate={isEmail} onChange={onChange} />);
    await user.type(input(), "nope{Enter}");
    expect(onChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue("nope");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Ingresa un correo válido");
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(input()).toHaveAccessibleDescription("Ingresa un correo válido");
    expect(await axe(container)).toHaveNoViolations();
    await user.type(input(), "@x.com");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("duplicates (case-insensitive) and maxTags are rejected with a message", async () => {
    const { user } = renderKapi(<Controlled initial={["Ana"]} maxTags={2} />);
    await user.type(input(), "ana{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("Ya está en la lista");
    await user.clear(input());
    await user.type(input(), "beto{Enter}carla{Enter}");
    expect(chips()).toEqual(["Ana", "beto"]);
    expect(screen.getByRole("alert")).toHaveTextContent("Llegaste al máximo de 2");
  });

  it("field contract: name renders one hidden input per value; onBlur fires only when focus leaves", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <form>
        <Controlled name="emails" initial={["a@x.com", "b@x.com"]} onBlur={onBlur} />
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("emails")).toEqual(["a@x.com", "b@x.com"]);
    await user.click(input());
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Quitar b@x.com" })).toHaveFocus();
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(input());
    await user.type(input(), "c@x.com");
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
    // Leaving the control commits the pending text.
    expect(formEntries("emails")).toEqual(["a@x.com", "b@x.com", "c@x.com"]);
  });

  it("ref points to the text input; KapiField names, describes and marks it invalid/required", async () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = renderKapi(
      <KapiField label="Correos" help="Separa con coma" invalid required>
        <KapiTagInput ref={ref} defaultValue={["a@x.com"]} />
      </KapiField>
    );
    const box = screen.getByRole("textbox", { name: /Correos/ });
    expect(ref.current).toBe(box);
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveAttribute("aria-required", "true");
    expect(box).toHaveAccessibleDescription("Separa con coma");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("invalid/required props without a field; passthrough on the wrapper; labels override the copy", () => {
    renderKapi(
      <KapiTagInput
        aria-label="Códigos"
        invalid
        required
        className="extra"
        style={{ maxWidth: 300 }}
        data-testid="tags"
        defaultValue={["A1"]}
        labels={{ remove: "Remove" }}
      />
    );
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(input()).toHaveAttribute("aria-required", "true");
    const root = screen.getByTestId("tags");
    expect(root).toHaveClass("kapi-taginput", "kapi-taginput--err", "extra");
    expect(root).toHaveStyle({ maxWidth: "300px" });
    expect(screen.getByRole("button", { name: "Remove A1" })).toBeInTheDocument();
  });

  it("disabled: no typing, no remove buttons, still submits nothing extra", () => {
    renderKapi(<KapiTagInput aria-label="Correos" disabled defaultValue={["a"]} />);
    expect(input()).toBeDisabled();
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.keyDown(input(), { key: "Backspace" });
    expect(chips()).toEqual(["a"]);
  });

  it("uncontrolled: adds and removes tags on its own and reports each change", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiTagInput aria-label="Códigos" defaultValue={["A1"]} onChange={onChange} />
    );
    await user.type(input(), "B2{Enter}");
    expect(chips()).toEqual(["A1", "B2"]);
    expect(onChange).toHaveBeenLastCalledWith(["A1", "B2"]);
    await user.click(screen.getByRole("button", { name: "Quitar A1" }));
    expect(chips()).toEqual(["B2"]);
    expect(onChange).toHaveBeenLastCalledWith(["B2"]);
  });
});
