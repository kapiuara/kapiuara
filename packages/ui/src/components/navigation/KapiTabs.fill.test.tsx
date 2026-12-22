import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTabPanel } from "./KapiTabs";

describe("KapiTabPanel fill", () => {
  it("adds the fill class to the panel, next to the consumer's class", () => {
    const { getByRole } = renderKapi(
      <KapiTabPanel idBase="t" tabId="uno" active fill className="mia">
        contenido
      </KapiTabPanel>
    );
    expect(getByRole("tabpanel")).toHaveClass("kapi-tabpanel--fill", "mia");
  });

  it("an inactive filling panel stays hidden", () => {
    const { container } = renderKapi(
      <KapiTabPanel idBase="t" tabId="uno" active={false} fill>
        contenido
      </KapiTabPanel>
    );
    const panel = container.querySelector('[role="tabpanel"]');
    expect(panel).toHaveClass("kapi-tabpanel--fill");
    expect(panel).toHaveAttribute("hidden");
  });

  it("without `fill` the panel has no class of its own", () => {
    const { getByRole } = renderKapi(
      <KapiTabPanel idBase="t" tabId="uno" active>
        contenido
      </KapiTabPanel>
    );
    expect(getByRole("tabpanel")).not.toHaveClass("kapi-tabpanel--fill");
    expect(getByRole("tabpanel").className).toBe("");
  });
});
