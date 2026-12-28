import { expect, test } from "@playwright/test";
import { readCatalogRoutes } from "./catalogRoutes";
import { openRoute } from "./openRoute";

/*
 * Every catalog route on a narrow phone (360px, touch): nothing wider than the screen and no letter under
 * 12px. The screenshots only cover a subset of phone routes, and a single component is where a fixed width
 * usually hides. A demo that shows small letters on purpose is not a reason to skip a route: the few
 * exceptions are parts, each with its why.
 */
test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

const MIN_LETTER = 12;
/** The number inside a 22 to 32px ring: at 12px it does not fit. */
const SMALL_ON_PURPOSE = ".kapi-progress__center";

for (const route of readCatalogRoutes())
  test(`360px · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light");
    const found = await page.locator("main.kapi-content").evaluate(
      (main, { min, except }) => ({
        overflow: Math.max(
          document.documentElement.scrollWidth - innerWidth,
          main.scrollWidth - main.clientWidth
        ),
        small: [
          ...new Set(
            [...main.querySelectorAll<HTMLElement>("*")]
              .filter(
                (el) =>
                  [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== "") &&
                  el.getBoundingClientRect().height > 2 &&
                  parseFloat(getComputedStyle(el).fontSize) < min &&
                  parseFloat(getComputedStyle(el).fontSize) > 0 &&
                  el.closest(`${except}, svg`) === null
              )
              .map((el) => `${el.tagName}.${el.getAttribute("class")} ${getComputedStyle(el).fontSize}`)
          )
        ]
      }),
      { min: MIN_LETTER, except: SMALL_ON_PURPOSE }
    );
    expect(found.overflow, "px de más a lo ancho").toBeLessThanOrEqual(1);
    expect(found.small).toEqual([]);
  });
