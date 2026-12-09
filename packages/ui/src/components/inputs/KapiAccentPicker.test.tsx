import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KAPI_ACCENTS } from "../../hooks/accentLogic";
import { tintedNeutrals } from "../../hooks/neutralTintLogic";
import { axe } from "../../test/axe";
import { KapiRoot } from "../layout/KapiRoot";
import { KapiAccentPicker } from "./KapiAccentPicker";

afterEach(() => localStorage.clear());

const page = () =>
  (screen.getByRole("radiogroup").closest(".kapi") as HTMLElement).style.getPropertyValue("--kapi-bg");
const tint = (seed: string) => tintedNeutrals(seed, "light")?.bg;

const mount = (props: Partial<Parameters<typeof KapiAccentPicker>[0]> = {}, namespace?: string) =>
  render(
    <KapiRoot theme="light" accent="indigo" {...(namespace ? { storageNamespace: namespace } : {})}>
      <KapiAccentPicker {...props} />
    </KapiRoot>
  );

describe("KapiAccentPicker", () => {
  it("offers the system's colour and every preset, with the system's checked by default", () => {
    mount();
    expect(screen.getByRole("radiogroup", { name: "Color" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(1 + Object.keys(KAPI_ACCENTS).length);
    expect(screen.getByRole("radio", { name: "Por defecto" })).toBeChecked();
    expect(page()).toBe(tint(KAPI_ACCENTS.indigo));
  });

  it("picking a preset recolours the page, stores it and tells the app", async () => {
    const onChange = vi.fn();
    mount({ onChange });
    await userEvent.click(screen.getByRole("radio", { name: "Verde azulado" }));
    expect(screen.getByRole("radio", { name: "Verde azulado" })).toBeChecked();
    expect(page()).toBe(tint(KAPI_ACCENTS.teal));
    expect(localStorage.getItem("kapi:accent")).toBe("teal");
    expect(onChange).toHaveBeenCalledWith("teal");
  });

  it("«Por defecto» goes back to the system's colour", async () => {
    localStorage.setItem("kapi:accent", "orange");
    const onChange = vi.fn();
    mount({ onChange });
    expect(page()).toBe(tint(KAPI_ACCENTS.orange));
    await userEvent.click(screen.getByRole("radio", { name: "Por defecto" }));
    expect(page()).toBe(tint(KAPI_ACCENTS.indigo));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("moves with the arrow keys, like any radio group", async () => {
    mount();
    screen.getByRole("radio", { name: "Por defecto" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Rojo" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Rojo" })).toBeChecked();
    expect(page()).toBe(tint(KAPI_ACCENTS.red));
  });

  it("takes a colour of the person's own from the colour input", () => {
    const onChange = vi.fn();
    mount({ onChange });
    fireEvent.change(screen.getByLabelText("Otro color"), { target: { value: "#2e7d32" } });
    expect(page()).toBe(tint("#2e7d32"));
    expect(onChange).toHaveBeenCalledWith("#2e7d32");
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  });

  it("hides the colour input with `custom={false}`", () => {
    mount({ custom: false });
    expect(screen.queryByLabelText("Otro color")).toBeNull();
  });

  it("keeps each person's choice to themselves through the root's namespace", async () => {
    const { rerender } = mount({}, "app:ana");
    await userEvent.click(screen.getByRole("radio", { name: "Verde azulado" }));
    const as = (ns: string) => (
      <KapiRoot theme="light" accent="indigo" storageNamespace={ns}>
        <KapiAccentPicker />
      </KapiRoot>
    );
    rerender(as("app:luis"));
    expect(screen.getByRole("radio", { name: "Por defecto" })).toBeChecked();
    expect(page()).toBe(tint(KAPI_ACCENTS.indigo));
    rerender(as("app:ana"));
    expect(screen.getByRole("radio", { name: "Verde azulado" })).toBeChecked();
    expect(page()).toBe(tint(KAPI_ACCENTS.teal));
  });

  it("takes its texts from `labels`", () => {
    mount({ labels: { label: "Tu color", teal: "Turquesa" } });
    expect(screen.getByRole("radiogroup", { name: "Tu color" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Turquesa" })).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = mount();
    expect(await axe(container)).toHaveNoViolations();
  });
});
