import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * In a `KapiStack fill` whose content does not fit, the header is a flex item that can be squeezed. Halfway
 * through collapsing its content is shorter than its height, so it shrank and the page jumped; the 1px marker
 * lost its pixel and moved the title.
 */
test("a long page in a fill stack does not squeeze the header nor its marker", async ({ page }) => {
  await openRoute(page, { group: "overlays", section: "toasts-alertas" }, "light");
  const sizes = await page.evaluate(() => {
    const frame = document.createElement("div");
    frame.className = "kapi-frame";
    frame.style.cssText = "position:fixed;inset:0";
    frame.innerHTML =
      '<div class="kapi-frame__body"><main class="kapi-frame__content"><div class="kapi-stackx kapi-stackx--fill">' +
      '<div class="kapi-pageheader__sentinel" data-kapi-marker></div>' +
      '<header class="kapi-pageheader kapi-pageheader--sticky kapi-pageheader--animating" style="height:120px">' +
      '<div class="kapi-pageheader__main"><h1 class="kapi-pageheader__title">Título</h1></div></header>' +
      '<div style="height:3000px"></div></div></main></div>';
    document.querySelector('.kapi[data-slot="shell"]')!.append(frame);
    const height = (selector: string) => frame.querySelector(selector)!.getBoundingClientRect().height;
    const found = { header: height("header"), marker: height(".kapi-pageheader__sentinel") };
    frame.remove();
    return found;
  });
  expect(sizes).toEqual({ header: 120, marker: 1 });
});
