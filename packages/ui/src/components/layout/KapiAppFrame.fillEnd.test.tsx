import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "../data/KapiTable";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiStack } from "./KapiStack";

/*
 * Regression (verifier, 2.29.1): an edge-to-edge listing — `contentPadding={0}` with `KapiStack fill`
 * and `KapiTable fill` — must not gain scroll from the end marker of the fill stack. The marker shifts
 * by `--kapi-fill-end`, which `KapiAppFrame.css` caps at `--kapi-frame-pad` (pinned in
 * `styles/fillStackEnd.test.ts`). jsdom does not lay out, so this pins the other half: the prop
 * really writes a 0px pad on the frame, the variable the cap reads. Measured in Chromium: 0px of
 * scroll with the cap, 12px without it.
 */
describe("KapiAppFrame contentPadding={0} with a fill listing", () => {
  it("writes --kapi-frame-pad: 0px, which caps the fill end marker at 0", () => {
    const { container } = renderKapi(
      <KapiAppFrame contentPadding={0}>
        <KapiStack fill>
          <KapiTable
            fill
            keyField="id"
            columns={[{ key: "name", label: "Nombre" }]}
            rows={[{ id: "a", name: "A" }]}
          />
        </KapiStack>
      </KapiAppFrame>
    );
    const frame = container.querySelector<HTMLElement>(".kapi-frame");
    expect(frame?.style.getPropertyValue("--kapi-frame-pad")).toBe("0px");
    expect(
      container.querySelector(".kapi-frame__content .kapi-stackx--fill .kapi-table-shell--fill")
    ).not.toBeNull();
  });
});
