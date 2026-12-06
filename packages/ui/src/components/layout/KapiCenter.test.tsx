import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCenter } from "./KapiCenter";

describe("KapiCenter (DOM)", () => {
  it("es un KapiCluster centrado en los dos ejes y sin salto de línea", () => {
    renderKapi(<KapiCenter data-testid="c">x</KapiCenter>);
    const el = screen.getByTestId("c");
    expect(el).toHaveClass("kapi-clusterx", "kapi-center");
    expect(el.style.justifyContent).toBe("center");
    expect(el.style.alignItems).toBe("center");
    expect(el.style.flexWrap).toBe("nowrap");
  });

  it("gap se resuelve igual que en KapiCluster (número = px)", () => {
    renderKapi(
      <KapiCenter gap={8} data-testid="c">
        x
      </KapiCenter>
    );
    expect(screen.getByTestId("c").style.gap).toBe("8px");
  });

  it("passthrough y ref", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiCenter ref={ref} className="mia" data-testid="c">
        x
      </KapiCenter>
    );
    expect(screen.getByTestId("c")).toHaveClass("mia");
    expect(ref.current).toBe(screen.getByTestId("c"));
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<KapiCenter>contenido</KapiCenter>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("fullScreen ocupa la ventana; por defecto no", () => {
    const { rerender } = renderKapi(<KapiCenter data-testid="c">x</KapiCenter>);
    expect(screen.getByTestId("c")).not.toHaveClass("kapi-center--screen");
    rerender(
      <KapiCenter data-testid="c" fullScreen className="mia">
        x
      </KapiCenter>
    );
    expect(screen.getByTestId("c")).toHaveClass("kapi-center", "kapi-center--screen", "mia");
  });
});
