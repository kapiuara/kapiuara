import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * The screen-reader text of a link in the last row of a scroller must not give scroll to the frame
 * around it. Only a real browser computes the scrollable overflow of absolute boxes.
 */
const SCROLLERS = [
  "kapi-tablewrap",
  "kapi-pivot__scroll",
  "kapi-modal__body",
  "kapi-offc__body",
  "kapi-checklist__list",
  "kapi-tree--virtual",
  "kapi-ctxpanel__body"
];

test("screen-reader text inside a scroller does not stretch the frame", async ({ page }) => {
  await openRoute(page, { group: "overlays", section: "toasts-alertas" }, "light");
  const extra = await page.evaluate((classes) => {
    const root = document.querySelector('.kapi[data-slot="shell"]')!;
    return classes.map((name) => {
      const frame = document.createElement("div");
      frame.className = "kapi-frame__content";
      frame.style.cssText = "position:fixed;inset:0;height:400px;padding:0";
      const scroller = document.createElement("div");
      scroller.className = name;
      scroller.style.cssText = "display:block;height:200px;max-height:200px";
      for (let i = 0; i < 40; i++) {
        const row = document.createElement("p");
        row.style.cssText = "height:50px;margin:0;flex:none";
        const link = document.createElement("a");
        link.href = "#";
        link.textContent = `Fila ${i}`;
        const hidden = document.createElement("span");
        hidden.className = "kapi-sr-only";
        hidden.textContent = "(se abre en una pestaña nueva)";
        link.append(hidden);
        row.append(link);
        scroller.append(row);
      }
      frame.append(scroller);
      root.append(frame);
      const result = {
        name,
        extra: frame.scrollHeight - frame.clientHeight,
        scrolls: scroller.scrollHeight > 1000
      };
      frame.remove();
      return result;
    });
  }, SCROLLERS);
  expect(extra).toEqual(SCROLLERS.map((name) => ({ name, extra: 0, scrolls: true })));
});
