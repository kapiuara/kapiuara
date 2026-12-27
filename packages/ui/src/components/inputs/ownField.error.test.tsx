import { useState, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiAutocomplete } from "./KapiAutocomplete";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiField } from "./KapiField";
import { KapiInput } from "./KapiInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiSelect } from "./KapiSelect";
import { KapiTagInput } from "./KapiTagInput";
import { KapiTextarea } from "./KapiTextarea";

/*
 * Without a label the wrapper used to appear with the first error: another tree, so React mounted the
 * control again and it lost the focus and what was being typed.
 */
const CONTROLS: Record<string, (error: string | undefined) => ReactElement> = {
  KapiInput: (error) => <KapiInput aria-label="c" error={error} />,
  KapiTextarea: (error) => <KapiTextarea aria-label="c" error={error} />,
  KapiSelect: (error) => <KapiSelect aria-label="c" options={[]} error={error} />,
  KapiAutocomplete: (error) => (
    <KapiAutocomplete aria-label="c" options={[]} value="" onChange={() => {}} error={error} />
  ),
  KapiDatePicker: (error) => <KapiDatePicker aria-label="c" error={error} />,
  KapiDateRangePicker: (error) => <KapiDateRangePicker aria-label="c" error={error} />,
  KapiNumberStepper: (error) => <KapiNumberStepper aria-label="c" error={error} />,
  KapiTagInput: (error) => <KapiTagInput aria-label="c" error={error} />
};
const FOCUSABLE = "input, textarea, button, [tabindex='0']";

describe("a control without label keeps its element when `error` comes and goes", () => {
  it.each(Object.entries(CONTROLS))("%s", (_name, render) => {
    const { container, rerender } = renderKapi(render(undefined));
    const control = container.querySelector<HTMLElement>(FOCUSABLE)!;
    control.focus();
    rerender(render("Revisa este dato"));
    expect(container.textContent).toContain("Revisa este dato");
    expect(container.querySelector(FOCUSABLE)).toBe(control);
    expect(control).toHaveFocus();
    rerender(render(undefined));
    expect(container.querySelector(FOCUSABLE)).toBe(control);
  });

  it("keeps what is being typed when the error shows up mid-word", async () => {
    const Form = () => {
      const [text, setText] = useState("");
      return (
        <KapiInput
          aria-label="c"
          value={text}
          onChange={(e) => setText(e.target.value)}
          error={text.length > 2 ? "Muy largo" : undefined}
        />
      );
    };
    const { user, getByRole } = renderKapi(<Form />);
    await user.type(getByRole("textbox"), "abcdef");
    expect(getByRole("textbox")).toHaveValue("abcdef");
  });

  it("without `error` nothing wraps it, and inside a KapiField there is a single field", () => {
    expect(renderKapi(<KapiInput aria-label="c" />).container.querySelector(".kapi-field")).toBeNull();
    const { container } = renderKapi(
      <KapiField label="Nombre">
        <KapiInput error={undefined} />
      </KapiField>
    );
    expect(container.querySelectorAll(".kapi-field")).toHaveLength(1);
  });
});
