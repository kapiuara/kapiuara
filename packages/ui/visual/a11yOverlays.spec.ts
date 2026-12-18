import { expect, test, type Page } from "@playwright/test";
import { format, runAxe } from "./axeInPage";
import { openRoute, type Theme } from "./openRoute";

/*
 * Los seis overlays con scroll, ABIERTOS y con la señal de «sigue más abajo» puesta.
 *
 * Por qué vive acá: `a11y.spec.ts` abre cada ruta y no toca nada, así que un overlay cerrado no está
 * en el DOM y su degradé/máscara no se mide nunca; y es el único lugar que corre en Chromium con los
 * estilos aplicados (el contraste del degradé sobre la superficie no lo ve jsdom). Cada caso exige
 * primero `data-edge-end` en el cuerpo: si el demo pierde su contenido largo, el caso falla en vez de
 * pasar en verde sin haber visto la señal (que es lo que le pasó a una función de la 2.34.0).
 */

const THEMES: readonly Theme[] = ["light", "dark"];

type Case = {
  name: string;
  route: { group: string; section: string };
  open: (page: Page) => Promise<void>;
  scroller: string;
};

const dialogTab = async (page: Page, tab: string) => {
  await page.getByRole("tab", { name: tab }).click();
};

const CASES: Case[] = [
  {
    name: "KapiModal",
    route: { group: "overlays", section: "dialogos" },
    open: async (page) => {
      await dialogTab(page, "Modales");
      await page.getByRole("button", { name: "Abrir", exact: true }).click();
    },
    scroller: ".kapi-modal__body"
  },
  {
    name: "KapiModal fullscreen",
    route: { group: "overlays", section: "dialogos" },
    open: async (page) => {
      await dialogTab(page, "Modales");
      await page.getByRole("radio", { name: "Fullscreen" }).click();
      await page.getByRole("button", { name: "Abrir", exact: true }).click();
    },
    scroller: ".kapi-modal__body"
  },
  {
    name: "KapiOffcanvas",
    route: { group: "overlays", section: "dialogos" },
    open: async (page) => {
      await dialogTab(page, "Modales");
      await page.getByRole("radio", { name: "Offcanvas" }).click();
      await page.getByRole("button", { name: "Abrir", exact: true }).click();
    },
    scroller: ".kapi-offc__body"
  },
  {
    name: "KapiPopover",
    route: { group: "overlays", section: "popovers" },
    open: async (page) => {
      await page.getByRole("button", { name: "Con scroll" }).click();
    },
    scroller: ".kapi-popover"
  },
  {
    name: "KapiCommandPalette",
    route: { group: "overlays", section: "command-palette" },
    open: async (page) => {
      await page.getByRole("button", { name: "Abrir paleta (Ctrl+K)" }).click();
    },
    scroller: ".kapi-cmdk__list"
  },
  {
    name: "KapiMenuButton",
    route: { group: "overlays", section: "menu-contextual" },
    open: async (page) => {
      await page.getByRole("button", { name: "Menú largo", exact: true }).click();
    },
    scroller: "[role='menu']"
  },
  {
    name: "KapiContextMenu (submenú)",
    route: { group: "overlays", section: "menu-contextual" },
    open: async (page) => {
      await page.getByRole("button", { name: "Abrir menú largo (posición fija)" }).click();
      await page.getByRole("menuitem", { name: "Más opciones" }).click();
      await expect(page.getByRole("menu")).toHaveCount(2);
    },
    // El submenú es el segundo menú: el último en el documento.
    scroller: "[role='menu'] >> nth=-1"
  }
];

for (const theme of THEMES) {
  for (const c of CASES) {
    test(`a11y + señal de scroll · ${c.name} · ${theme}`, async ({ page }) => {
      await openRoute(page, c.route, theme);
      await c.open(page);
      await expect(page.locator(c.scroller).last()).toHaveAttribute("data-edge-end", "");
      const violations = await runAxe(page);
      expect(violations, format(violations)).toEqual([]);
    });
  }
}
