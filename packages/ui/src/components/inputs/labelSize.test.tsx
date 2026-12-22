import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { ReactElement } from "react";
import { renderKapi } from "../../test/renderKapi";
import type { KapiSize } from "../scaleLogic";
import { KapiAutocomplete } from "./KapiAutocomplete";
import { KapiChoiceList } from "./KapiChoiceList";
import { KapiConstantSum } from "./KapiConstantSum";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiField } from "./KapiField";
import { KapiFieldset } from "./KapiFieldset";
import { KapiInput } from "./KapiInput";
import { KapiCuitInput } from "./KapiMaskedInput";
import { KapiMatrix } from "./KapiMatrix";
import { KapiNumberInput } from "./KapiNumberInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiPinInput } from "./KapiPinInput";
import { KapiRankList } from "./KapiRankList";
import { KapiRating } from "./KapiRating";
import { KapiRepeater } from "./KapiRepeater";
import { KapiScale } from "./KapiScale";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiTagInput } from "./KapiTagInput";
import { KapiTextarea } from "./KapiTextarea";

/*
 * `labelSize`: the size of the label (or legend) of a field. One implementation, on the root of
 * `KapiField` and `KapiFieldset`; every control that draws its own label forwards it there.
 */
const SIZES: KapiSize[] = ["xs", "sm", "md", "lg", "xl"];
const OPTIONS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
];
const noop = () => {};
const here = dirname(fileURLToPath(import.meta.url));
const css = (file: string) => readFileSync(join(here, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("labelSize on the shared roots", () => {
  it.each(SIZES)("KapiField labelSize=%s is read in the class of the root", (size) => {
    const { container } = renderKapi(
      <KapiField label="Name" labelSize={size}>
        <KapiInput />
      </KapiField>
    );
    expect(container.querySelector(".kapi-field")!.classList.contains(`kapi-field--label-${size}`)).toBe(
      true
    );
  });

  it.each(SIZES)("KapiFieldset labelSize=%s is read in the class of the root", (size) => {
    const { container } = renderKapi(
      <KapiFieldset legend="Group" labelSize={size}>
        <KapiInput aria-label="n" />
      </KapiFieldset>
    );
    expect(
      container.querySelector(".kapi-fieldset")!.classList.contains(`kapi-fieldset--label-${size}`)
    ).toBe(true);
  });

  it("without labelSize neither root carries a size class (the look of always)", () => {
    const { container } = renderKapi(
      <>
        <KapiField label="Name">
          <KapiInput />
        </KapiField>
        <KapiFieldset legend="Group">
          <KapiInput aria-label="n" />
        </KapiFieldset>
      </>
    );
    expect(container.querySelector(".kapi-field")!.className).toBe("kapi-field");
    expect(container.querySelector(".kapi-fieldset")!.className).toBe("kapi-fieldset");
  });
});

const FIELD = ".kapi-field--label-xl";
const FIELDSET = ".kapi-fieldset--label-xl";

const CONTROLS: Array<[string, string, ReactElement]> = [
  ["KapiInput", FIELD, <KapiInput label="Q" labelSize="xl" />],
  ["KapiTextarea", FIELD, <KapiTextarea label="Q" labelSize="xl" />],
  ["KapiNumberInput", FIELD, <KapiNumberInput label="Q" labelSize="xl" />],
  ["KapiCuitInput", FIELD, <KapiCuitInput label="Q" labelSize="xl" />],
  ["KapiNumberStepper", FIELD, <KapiNumberStepper label="Q" labelSize="xl" value={1} onChange={noop} />],
  ["KapiSelect", FIELD, <KapiSelect label="Q" labelSize="xl" options={[]} />],
  [
    "KapiAutocomplete",
    FIELD,
    <KapiAutocomplete label="Q" labelSize="xl" value="" onChange={noop} options={[]} />
  ],
  ["KapiTagInput", FIELD, <KapiTagInput label="Q" labelSize="xl" value={[]} onChange={noop} />],
  ["KapiDatePicker", FIELD, <KapiDatePicker label="Q" labelSize="xl" />],
  ["KapiDateRangePicker", FIELD, <KapiDateRangePicker label="Q" labelSize="xl" />],
  ["KapiPinInput", FIELD, <KapiPinInput label="Q" labelSize="xl" />],
  ["KapiRating", FIELD, <KapiRating label="Q" labelSize="xl" />],
  ["KapiSegmented", FIELD, <KapiSegmented label="Q" labelSize="xl" items={OPTIONS} />],
  ["KapiScale", FIELD, <KapiScale label="Q" labelSize="xl" min={1} max={5} />],
  ["KapiChoiceList", FIELDSET, <KapiChoiceList label="Q" labelSize="xl" options={OPTIONS} />],
  ["KapiMatrix", FIELDSET, <KapiMatrix label="Q" labelSize="xl" rows={OPTIONS} columns={OPTIONS} />],
  ["KapiRankList", FIELDSET, <KapiRankList label="Q" labelSize="xl" options={OPTIONS} />],
  ["KapiConstantSum", FIELDSET, <KapiConstantSum label="Q" labelSize="xl" options={OPTIONS} total={100} />],
  [
    "KapiRepeater",
    FIELDSET,
    <KapiRepeater label="Q" labelSize="xl" renderRow={() => null} createRow={() => ({})} />
  ]
];

describe("every control with its own label forwards labelSize to the shared root", () => {
  it.each(CONTROLS)("%s", (_name, selector, element) => {
    const { container } = renderKapi(element);
    expect(container.querySelectorAll(selector)).toHaveLength(1);
  });
});

describe("labelSize in the CSS", () => {
  const STEPS = ["xs", "sm", "lg", "xl"] as const;

  it.each([
    ["KapiField.css", "kapi-field--label-"],
    ["KapiFieldset.css", "kapi-fieldset--label-"]
  ])("%s sets label size, gap and help size on every step but md, which stays the base", (file, prefix) => {
    const sheet = css(file);
    for (const step of STEPS) {
      const block = new RegExp(`\\.${prefix}${step}\\s*\\{([^}]*)\\}`).exec(sheet)?.[1] ?? "";
      expect(block, `${prefix}${step}`).toMatch(/--kapi-field-label-fs:\s*var\(--kapi-fs-/);
      expect(block, `${prefix}${step}`).toMatch(/--kapi-field-label-gap:\s*var\(--kapi-space-/);
      expect(block, `${prefix}${step}`).toMatch(/--kapi-field-help-fs:\s*var\(--kapi-fs-/);
    }
    expect(sheet).not.toMatch(new RegExp(`\\.${prefix}md(?![\\w-])`));
  });

  it("a bigger label never brings a smaller help than the default one", () => {
    const px: Record<string, number> = {
      caption: 11.5,
      xs: 12,
      sm: 12.5,
      base: 13,
      body: 13.5,
      md: 14,
      lg: 15
    };
    for (const file of ["KapiField.css", "KapiFieldset.css"]) {
      const sizes = [...css(file).matchAll(/--kapi-field-help-fs:\s*var\(--kapi-fs-([a-z0-9]+)\)/g)].map(
        (m) => px[m[1]!]
      );
      expect(sizes).toHaveLength(4);
      expect(sizes.every((size) => size !== undefined && size >= 11.5)).toBe(true);
    }
  });
});
