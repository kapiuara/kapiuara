import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAutocomplete } from "./KapiAutocomplete";
import { KapiChecklist } from "./KapiChecklist";
import { KapiCuitInput } from "./KapiMaskedInput";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiInput } from "./KapiInput";
import { KapiNumberInput } from "./KapiNumberInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiPinInput } from "./KapiPinInput";
import { KapiRating } from "./KapiRating";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiSlider } from "./KapiSlider";
import { KapiTagInput } from "./KapiTagInput";
import { KapiTextarea } from "./KapiTextarea";

/*
 * `errorAnnounce` and `helpPosition` are props of the FIELD, and a control that wraps itself in its
 * own `KapiField` has to forward them one by one. Declaring the prop and forgetting to hand it to
 * `useOwnField` compiles and leaves it mute, so this is checked per control, in the DOM.
 */
const OPTIONS = [{ value: "a", label: "A" }];
const CONTROLS = [
  { name: "KapiInput", render: (p: object) => <KapiInput label="Campo" {...p} /> },
  { name: "KapiNumberInput", render: (p: object) => <KapiNumberInput label="Campo" {...p} /> },
  { name: "KapiCuitInput", render: (p: object) => <KapiCuitInput label="Campo" {...p} /> },
  { name: "KapiTextarea", render: (p: object) => <KapiTextarea label="Campo" {...p} /> },
  { name: "KapiSelect", render: (p: object) => <KapiSelect label="Campo" options={OPTIONS} {...p} /> },
  {
    name: "KapiAutocomplete",
    render: (p: object) => <KapiAutocomplete label="Campo" options={OPTIONS} {...p} />
  },
  { name: "KapiNumberStepper", render: (p: object) => <KapiNumberStepper label="Campo" {...p} /> },
  { name: "KapiDatePicker", render: (p: object) => <KapiDatePicker variant="field" label="Campo" {...p} /> },
  {
    name: "KapiDateRangePicker",
    render: (p: object) => <KapiDateRangePicker variant="field" label="Campo" {...p} />
  },
  { name: "KapiTagInput", render: (p: object) => <KapiTagInput label="Campo" {...p} /> },
  { name: "KapiPinInput", render: (p: object) => <KapiPinInput label="Campo" {...p} /> },
  { name: "KapiRating", render: (p: object) => <KapiRating label="Campo" defaultValue={3} {...p} /> },
  {
    name: "KapiSegmented",
    render: (p: object) => <KapiSegmented label="Campo" items={[{ id: "a", label: "A" }]} {...p} />
  },
  { name: "KapiSlider", render: (p: object) => <KapiSlider label="Campo" {...p} /> },
  {
    name: "KapiChecklist",
    render: (p: object) => <KapiChecklist label="Campo" items={[{ id: "a", label: "A" }]} {...p} />
  }
];

/** Whether some element of the control is described by the element with `id`. */
const isDescribedBy = (container: HTMLElement, id: string): boolean =>
  [...container.querySelectorAll("[aria-describedby]")].some((el) =>
    (el.getAttribute("aria-describedby") ?? "").split(/\s+/).includes(id)
  );

describe("`errorAnnounce` on the controls that wrap themselves in a field", () => {
  for (const { name, render } of CONTROLS) {
    it(`${name}: by default the error interrupts`, () => {
      const { container } = renderKapi(render({ error: "Falta el nombre" }));
      const message = screen.getByText("Falta el nombre");
      expect(message).toHaveAttribute("role", "alert");
      expect(isDescribedBy(container, message.id)).toBe(true);
    });

    it(`${name}: errorAnnounce={false} drops the alert and keeps the description`, async () => {
      const { container } = renderKapi(render({ error: "Falta el nombre", errorAnnounce: false }));
      const message = screen.getByText("Falta el nombre");
      expect(message).not.toHaveAttribute("role");
      expect(container.querySelector("[role='alert']")).toBeNull();
      expect(message.id).not.toBe("");
      expect(isDescribedBy(container, message.id)).toBe(true);
      expect(container.querySelector("[aria-invalid='true']")).not.toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});

describe("`helpPosition` on the controls that wrap themselves in a field", () => {
  const isBefore = (a: Element, b: Element) =>
    Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const control = (container: HTMLElement, help: HTMLElement) =>
    [...container.querySelectorAll("[aria-describedby]")].find((el) =>
      (el.getAttribute("aria-describedby") ?? "").split(/\s+/).includes(help.id)
    )!;

  for (const { name, render } of CONTROLS) {
    it(`${name}: the help goes below by default and above with helpPosition="above"`, () => {
      const below = renderKapi(render({ help: "Hasta 50 caracteres" }));
      const helpBelow = screen.getByText("Hasta 50 caracteres");
      expect(isBefore(control(below.container, helpBelow), helpBelow)).toBe(true);
      below.unmount();

      const above = renderKapi(render({ help: "Hasta 50 caracteres", helpPosition: "above" }));
      const helpAbove = screen.getByText("Hasta 50 caracteres");
      expect(isBefore(helpAbove, control(above.container, helpAbove))).toBe(true);
    });
  }
});
