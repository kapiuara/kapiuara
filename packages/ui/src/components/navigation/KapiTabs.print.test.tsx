import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiVisible } from "../layout/KapiVisible";
import { KapiTabPanel, KapiTabs } from "./KapiTabs";

const NAV_CSS = readFileSync(join(import.meta.dirname, "navigation.css"), "utf8");
const VISIBLE_CSS = readFileSync(join(import.meta.dirname, "../layout/KapiVisible.css"), "utf8");
const ROOT_CSS = readFileSync(join(import.meta.dirname, "../layout/KapiRoot.css"), "utf8");

const Pestanas = ({ print }: { print: boolean }) => (
  <>
    <KapiVisible print="hide">
      <KapiTabs
        idBase="t"
        items={[
          { id: "a", label: "Alta" },
          { id: "b", label: "Baja" }
        ]}
        value="a"
      />
    </KapiVisible>
    <KapiTabPanel idBase="t" tabId="a" active printTitle={print ? "Alta" : undefined}>
      Cómo dar de alta
    </KapiTabPanel>
    <KapiTabPanel idBase="t" tabId="b" active={false} printTitle={print ? "Baja" : undefined}>
      Cómo dar de baja
    </KapiTabPanel>
  </>
);

describe("KapiTabPanel printTitle", () => {
  it("monta el panel inactivo con su título sólo de papel; sigue oculto en pantalla", async () => {
    const { container } = renderKapi(<Pestanas print />);
    const baja =
      container.querySelector("#t-panel-b") ??
      screen.getByText("Cómo dar de baja").closest("[role=tabpanel]");
    expect(baja).toHaveAttribute("hidden");
    expect(baja).toHaveClass("kapi-tabpanel--print");
    expect(baja).toHaveTextContent("Cómo dar de baja");
    expect(baja?.querySelector(".kapi-tabpanel__printtitle.kapi-printonly")).toHaveTextContent("Baja");
    expect(container.querySelector(".kapi-visible.kapi-noprint")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin printTitle el panel inactivo no monta su contenido ni lleva la clase", () => {
    const { container } = renderKapi(<Pestanas print={false} />);
    expect(container.querySelector(".kapi-tabpanel--print")).toBeNull();
    expect(screen.queryByText("Cómo dar de baja")).toBeNull();
    expect(container.querySelector(".kapi-printonly")).toBeNull();
  });

  it("el CSS: panel impreso, sólo-papel oculto en pantalla, no-papel oculto al imprimir, @page", () => {
    expect(NAV_CSS).toMatch(/@media print \{\s*\.kapi \.kapi-tabpanel--print\[hidden\] \{\s*display: block;/);
    expect(VISIBLE_CSS).toMatch(
      /@media screen \{\s*\.kapi \.kapi-printonly,\s*\.kapi \.kapi-visible\.kapi-printonly \{\s*display: none;/
    );
    expect(VISIBLE_CSS).toMatch(
      /@media print \{\s*\.kapi \.kapi-noprint,\s*\.kapi \.kapi-visible\.kapi-noprint \{\s*display: none;/
    );
    expect(ROOT_CSS).toMatch(/@page \{\s*margin: 18mm 16mm;/);
  });
});
