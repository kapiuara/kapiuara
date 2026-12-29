import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect } from "./KapiSelect";

const options = ["Medicina", "Derecho", "Enfermería"].map((label) => ({ value: label, label }));
const base = { multiple: true, variant: "chip", chipLabel: "Carrera", options } as const;
const chipOf = (container: HTMLElement) => container.querySelector(".kapisel--chip")!;

it.each([true, false])(
  "shows the first value and how many more, in one line (searchable: %s)",
  async (searchable) => {
    const { container } = renderKapi(
      <KapiSelect {...base} searchable={searchable} defaultValue={["Medicina", "Derecho", "Enfermería"]} />
    );
    expect(chipOf(container).querySelectorAll(".kapisel__chip")).toHaveLength(0);
    expect(chipOf(container).querySelector(".kapisel__single")).toHaveTextContent("Medicina");
    expect(chipOf(container).querySelector(".kapisel__more")).toHaveTextContent("+2");
    // The hidden description still names every value.
    expect(screen.getByRole("combobox")).toHaveAccessibleDescription(/Medicina, Derecho, Enfermería/);
    expect(await axe(container)).toHaveNoViolations();
  }
);

it("one value has no counter, and unchecking in the menu updates it", async () => {
  const { container, user } = renderKapi(<KapiSelect {...base} defaultValue={["Medicina", "Derecho"]} />);
  expect(chipOf(container).querySelector(".kapisel__more")).toHaveTextContent("+1");
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name: "Medicina" }));
  expect(chipOf(container).querySelector(".kapisel__single")).toHaveTextContent("Derecho");
  expect(chipOf(container).querySelector(".kapisel__more")).toBeNull();
});

it("`renderValue` still wins", () => {
  const { container } = renderKapi(
    <KapiSelect
      {...base}
      defaultValue={["Medicina", "Derecho"]}
      renderValue={(all) => `${all.length} carreras`}
    />
  );
  expect(chipOf(container)).toHaveTextContent("2 carreras");
  expect(chipOf(container).querySelector(".kapisel__more")).toBeNull();
});

it("a field keeps one chip per value", () => {
  const { container } = renderKapi(
    <KapiSelect multiple options={options} aria-label="Carrera" defaultValue={["Medicina", "Derecho"]} />
  );
  expect(container.querySelectorAll(".kapisel__chip")).toHaveLength(2);
});
