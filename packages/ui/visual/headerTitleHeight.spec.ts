import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * The first line of the title starts at the same height in every screen, whatever the header carries
 * around it. Only a real browser lays this out.
 */
const BACK =
  '<div class="kapi-pageheader__back"><button class="kapi-btn kapi-btn--ghost kapi-btn--sm kapi-btn--iconbtn">x</button></div>';
const ACTIONS = '<div class="kapi-pageheader__actions"><button class="kapi-btn">Guardar</button></div>';
const SUBTITLE = '<div class="kapi-pageheader__subtitle">Subtítulo</div>';
const HELP = '<button class="kapi-btn kapi-btn--ghost">Ayuda</button>';
const LONG = "Un título bastante largo para que ocupe más de un renglón ".repeat(4);
const CASES = [
  { name: "title", html: ["", "", ""], sticky: false, title: "Título" },
  { name: "back", html: [BACK, "", ""], sticky: false, title: "Título" },
  { name: "actions", html: ["", "", ACTIONS], sticky: false, title: "Título" },
  { name: "subtitle", html: ["", SUBTITLE, ""], sticky: false, title: "Título" },
  { name: "everything, sticky", html: [BACK, SUBTITLE, ACTIONS], sticky: true, title: "Título" },
  { name: "long title", html: [BACK, "", ACTIONS], sticky: true, title: LONG },
  { name: "not responsive", html: [BACK, "", ACTIONS], sticky: true, title: "Título", fixed: true },
  { name: "button beside", html: ["", "", ""], sticky: false, title: "Título", beside: HELP },
  {
    name: "wrapped button beside",
    html: ["", "", ""],
    sticky: false,
    title: "Título",
    beside: `<span>${HELP}</span>`
  },
  {
    name: "button beside, not responsive",
    html: ["", "", ""],
    sticky: false,
    title: "Título",
    beside: HELP,
    fixed: true
  }
];

for (const { width, expected } of [
  { width: 1400, expected: 28 },
  { width: 390, expected: 23 }
]) {
  test.describe(`${width}px`, () => {
    // On touch a control is 44px tall, more than the line of the title.
    test.use({ hasTouch: width === 390 });
    test(`the title of KapiPageHeader is always at the same height at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await openRoute(page, { group: "overlays", section: "toasts-alertas" }, "light");
      const found = await page.evaluate((cases) => {
        const root = document.querySelector('.kapi[data-slot="shell"]')!;
        const looks = ["kapi-frame--inset", ""].flatMap((surface) =>
          [22, 28].flatMap((size) => ["", "serif", "monospace"].map((font) => ({ surface, size, font })))
        );
        const pen = document.createElement("canvas").getContext("2d")!;
        return looks.flatMap(({ surface, size, font }) =>
          cases.map(({ name, html, sticky, title, fixed, beside = "" }) => {
            const frame = document.createElement("div");
            frame.className = `kapi-frame ${surface}`;
            frame.style.cssText = `position:fixed;inset:0;--kapi-pageheader-title-fs:${size}px`;
            if (font) frame.style.fontFamily = font;
            const [back, below, actions] = html;
            frame.innerHTML =
              '<div class="kapi-frame__body"><main class="kapi-frame__content"><div class="kapi-stackx">' +
              (sticky ? '<div class="kapi-pageheader__sentinel" data-kapi-marker></div>' : "") +
              `<header class="kapi-pageheader ${fixed ? "" : "kapi-pageheader--cq"} ${back ? "kapi-pageheader--lead" : ""}">${back}` +
              `<div class="kapi-pageheader__main"><div class="kapi-pageheader__titlerow">` +
              `<h1 class="kapi-pageheader__title">${title}</h1>${beside}</div>${below}</div>${actions}</header></div></main></div>`;
            root.append(frame);
            const content = frame.querySelector("main")!;
            const range = document.createRange();
            const h1 = frame.querySelector("h1")!;
            range.selectNodeContents(h1);
            const line = range.getClientRects()[0]!;
            const button = frame.querySelector(".kapi-pageheader__back button")?.getBoundingClientRect();
            // Where the capital is drawn, from the metrics of the font in use.
            const { fontWeight, fontSize, fontFamily } = getComputedStyle(h1);
            pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
            const ink = pen.measureText("H");
            const cap = line.top + ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent;
            const top = cap - content.getBoundingClientRect().top - content.clientTop;
            const arrow = button
              ? button.top + button.height / 2 - (cap + ink.actualBoundingBoxAscent / 2)
              : 0;
            frame.remove();
            return { name: `${surface} ${size}px ${font} ${name}`, top, arrow };
          })
        );
      }, CASES);
      for (const { name, top, arrow } of found) {
        expect(Math.abs(top - expected), `${name}: ${top}`).toBeLessThanOrEqual(1);
        expect(Math.abs(arrow), `${name}: arrow off by ${arrow}`).toBeLessThanOrEqual(1.5);
      }
    });
  });
}
