import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { KapiActionList } from "./display/KapiActionList";
import { KapiAutocomplete } from "./inputs/KapiAutocomplete";
import { KapiSelect } from "./inputs/KapiSelect";
import { KapiVariableText } from "./inputs/KapiVariableText";
import { KapiNav } from "./navigation/KapiNav";
import { KapiCommandPalette } from "./overlays/KapiCommandPalette";

/*
 * A screen reader announces a live region whose text CHANGES; one inserted with its text already in it is
 * often skipped. So "no results" has to land in a region that was there, empty, before searching.
 */
const CASES = [
  {
    name: "KapiNav",
    ui: (
      <KapiNav
        aria-label="Secciones"
        searchable
        groups={[{ id: "g", label: "General", items: [{ id: "a", label: "Salta" }] }]}
      />
    ),
    field: "searchbox"
  },
  {
    name: "KapiActionList",
    ui: (
      <KapiActionList
        searchable
        groups={[{ id: "g", label: "Altas", items: [{ id: "a", title: "Alta" }] }]}
      />
    ),
    field: "searchbox"
  },
  {
    name: "KapiCommandPalette",
    ui: (
      <KapiCommandPalette
        open
        onClose={() => {}}
        groups={[{ id: "g", label: "Ir a", commands: [{ id: "a", label: "Salta", onSelect: () => {} }] }]}
      />
    ),
    field: "combobox"
  },
  {
    name: "KapiAutocomplete",
    ui: <KapiAutocomplete aria-label="Ciudad" options={["Salto"]} />,
    field: "combobox"
  },
  {
    name: "KapiSelect",
    ui: <KapiSelect aria-label="Sede" options={[{ value: "a", label: "Salto" }]} />,
    field: "combobox"
  },
  {
    name: "KapiVariableText",
    ui: <KapiVariableText label="Mensaje" variables={[{ name: "a", label: "Salta" }]} value="" />,
    open: "Insertar variable",
    field: "combobox"
  }
];

describe.each(CASES)("$name: no results", ({ ui, field, open }) => {
  it("changes the text of a region that was already mounted", async () => {
    const { user, container } = renderKapi(ui);
    if (open) await user.click(screen.getByRole("button", { name: open }));
    const input = await screen.findByRole(field);
    await user.click(input);
    await user.type(input, "a");
    const before = screen.getAllByRole("status");
    expect(before.map((el) => el.textContent)).toEqual(before.map(() => ""));
    await user.type(input, "zzz");
    await waitFor(() => expect(before.some((el) => el.isConnected && el.textContent !== "")).toBe(true));
    // The rest of them stay as they were: no second region appears with the message.
    expect(screen.getAllByRole("status")).toEqual(before);
    expect(await axe(container)).toHaveNoViolations();
  });
});
