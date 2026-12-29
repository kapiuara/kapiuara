import { expect, test, type Page } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * Modals and menus enter with a `scale` (`kapi-pop`). A component that measures once while mounting must end
 * up as if it had mounted without it: the layout size never changes, so no observer corrects it later.
 * Each case mounts inside a scaled box, drops the scale and compares with a plain mount.
 */
const SCALE = "main.kapi-content > * { transform: scale(0.96); }";

const mount = async (page: Page, hash: string, selector: string, scaled: boolean) => {
  await openRoute(page, { group: "estructura", section: "divisor" }, "light");
  await page.evaluate(
    ([css, to]) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css!);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      location.hash = to!;
    },
    [scaled ? SCALE : "", hash]
  );
  await page.locator(`main.kapi-content ${selector}`).first().waitFor({ state: "attached" });
  const frames = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));
    });
  await frames();
  await page.evaluate(() => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.slice(0, -1);
  });
  await frames();
  return page.locator(`main.kapi-content ${selector}`).evaluateAll((els) =>
    els.map((el) => {
      const { left, width } = el.getBoundingClientRect();
      const cls = el.getAttribute("class")!.replace(" is-ready", "");
      return {
        cls,
        left: Math.round(left),
        width: Math.round(width),
        span: (el as HTMLElement).style.gridRowEnd
      };
    })
  );
};

for (const [name, hash, selector] of [
  ["table edges", "#/data/tabla-totales", ".kapi-tablewrap"],
  ["tabs indicator", "#/estructura/tabs-breadcrumb", ".kapi-tabs__indicator"],
  ["segmented indicator", "#/data/graficos", ".kapi-seg__indicator"],
  ["masonry", "#/estructura/masonry", ".kapi-masonry__item"]
] as const)
  test(`mounting inside a scaled box measures the same · ${name}`, async ({ page }) => {
    const plain = await mount(page, hash, selector, false);
    const scaled = await mount(page, hash, selector, true);
    expect(plain.length).toBeGreaterThan(0);
    expect(scaled.map(({ cls, span }) => ({ cls, span }))).toEqual(
      plain.map(({ cls, span }) => ({ cls, span }))
    );
    // Undoing the scale rounds to whole pixels: 1px apart is the same box.
    const drift = scaled.flatMap((box, i) => [box.left - plain[i]!.left, box.width - plain[i]!.width]);
    expect(Math.max(...drift.map(Math.abs)), "px off").toBeLessThanOrEqual(1);
  });
