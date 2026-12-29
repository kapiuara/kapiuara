import { expect, test, type Page } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * Modals and menus enter with a `scale` (`kapi-pop`). A component that measures once while mounting must end
 * up as if it had mounted without it: the layout size never changes, so no observer corrects it later.
 * Each case mounts inside a scaled box, drops the scale and compares with a plain mount.
 */
const SCALE = "main.kapi-content > * { transform: scale(0.96); }";

type Mount = { hash: string; selector: string; scaled: boolean; collapse?: boolean };

const mount = async (page: Page, { hash, selector, scaled, collapse }: Mount) => {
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
  // The page header applies its measured compact height only once it collapses.
  if (collapse) {
    await page.locator("#demo-detalle-fijo").evaluate((el) => (el.scrollTop = 200));
    await page.locator("#demo-detalle-fijo .kapi-pageheader--collapsed").waitFor();
    await frames();
  }
  return page.locator(`main.kapi-content ${selector}`).evaluateAll((els) =>
    els.map((el) => {
      const { left, width, height } = el.getBoundingClientRect();
      const cls = el.getAttribute("class")!.replace(" is-ready", "");
      // A masonry item keeps its own height: what it stores is the span.
      const span = (el as HTMLElement).style.gridRowEnd;
      return { cls, span, left, width, height };
    })
  );
};

const CASES: (Omit<Mount, "scaled"> & { name: string })[] = [
  { name: "table edges", hash: "#/data/tabla-totales", selector: ".kapi-tablewrap" },
  { name: "tabs indicator", hash: "#/estructura/tabs-breadcrumb", selector: ".kapi-tabs__indicator" },
  { name: "segmented indicator", hash: "#/data/graficos", selector: ".kapi-seg__indicator" },
  { name: "masonry", hash: "#/estructura/masonry", selector: ".kapi-masonry__item" },
  {
    name: "collapsed page header",
    hash: "#/estructura/header-colapsable",
    selector: "#demo-detalle-fijo .kapi-pageheader",
    collapse: true
  }
];

for (const { name, ...at } of CASES)
  test(`mounting inside a scaled box measures the same · ${name}`, async ({ page }) => {
    const plain = await mount(page, { ...at, scaled: false });
    const scaled = await mount(page, { ...at, scaled: true });
    expect(plain.length).toBeGreaterThan(0);
    expect(scaled.map(({ cls, span }) => ({ cls, span }))).toEqual(
      plain.map(({ cls, span }) => ({ cls, span }))
    );
    // Undoing the scale rounds to whole pixels: about 1px apart is the same box.
    const drift = scaled.flatMap((box, i) =>
      (["left", "width", "height"] as const).map((key) => Math.abs(box[key] - plain[i]![key]))
    );
    expect(Math.max(...drift), "px off").toBeLessThan(1.5);
  });
