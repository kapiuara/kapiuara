import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDragHandle } from "./KapiDragHandle";

const CSS = readFileSync(join(import.meta.dirname, "KapiDragHandle.css"), "utf8");

describe("KapiDragHandle", () => {
  it("es un botón con nombre y recibe los atributos de dnd-kit tal cual", async () => {
    const onPointerDown = () => undefined;
    const { container } = renderKapi(
      <KapiDragHandle
        role="button"
        tabIndex={0}
        aria-roledescription="sortable"
        aria-describedby="dnd-ayuda"
        onPointerDown={onPointerDown}
      />
    );
    const asa = screen.getByRole("button", { name: "Reordenar" });
    expect(asa).toHaveClass("kapi-btn", "kapi-draghandle");
    expect(asa).toHaveAttribute("type", "button");
    expect(asa).toHaveAttribute("aria-roledescription", "sortable");
    expect(asa.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el nombre sale de labels o de aria-label", () => {
    renderKapi(
      <>
        <KapiDragHandle labels={{ label: "Mover Agenda" }} />
        <KapiDragHandle aria-label="Mover Correo" />
      </>
    );
    expect(screen.getByRole("button", { name: "Mover Agenda" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mover Correo" })).toBeInTheDocument();
  });

  it("cursor de agarrar y touch-action none para el arrastre con el dedo", () => {
    expect(CSS).toMatch(/\.kapi \.kapi-btn\.kapi-draghandle \{\s*touch-action: none;/);
    expect(CSS).toMatch(/\.kapi-draghandle:not\(:disabled, \[aria-disabled="true"\]\) \{\s*cursor: grab;/);
    expect(CSS).toMatch(
      /\.kapi-draghandle:not\(:disabled, \[aria-disabled="true"\]\):active \{\s*cursor: grabbing;/
    );
  });
});
