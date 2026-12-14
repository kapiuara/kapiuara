import { describe, expect, it } from "vitest";
import { kapiThemeScript } from "./hooks/themeScript";
import { kapiThemeBoot } from "./vite";

const INDEX = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>App</title>
  </head>
  <body><div id="root"></div></body>
</html>`;

const transform = (html: string, options?: Parameters<typeof kapiThemeBoot>[0]) => {
  const plugin = kapiThemeBoot(options);
  return plugin.transformIndexHtml(html);
};

describe("kapiThemeBoot (plugin de Vite)", () => {
  it("se llama `kapi-theme-boot`", () => {
    expect(kapiThemeBoot().name).toBe("kapi-theme-boot");
  });

  it("inyecta el script inline al principio del <head>", () => {
    const { tags } = transform(INDEX);
    expect(tags).toEqual([{ tag: "script", children: kapiThemeScript(), injectTo: "head-prepend" }]);
  });

  it("respeta el namespace", () => {
    const { tags } = transform(INDEX, { namespace: "miapp" });
    expect(tags[0]!.children).toBe(kapiThemeScript({ namespace: "miapp" }));
    expect(tags[0]!.children).toContain('"miapp"');
  });

  it('marca el <html> con `data-theme="system"` para pintar el fondo aunque el script no corra', () => {
    const { html } = transform(INDEX);
    expect(html).toContain('<html lang="es" data-theme="system">');
    // Nada más cambia.
    expect(html.replace(' data-theme="system"', "")).toBe(INDEX);
  });

  it("no pisa un `data-theme` que la página ya escribió", () => {
    const own = INDEX.replace('<html lang="es">', '<html data-theme="dark" lang="es">');
    expect(transform(own).html).toBe(own);
  });

  it("acepta un <html> sin atributos", () => {
    expect(transform("<html><head></head></html>").html).toBe(
      '<html data-theme="system"><head></head></html>'
    );
  });

  it("defaultPreference: el script y la marca del <html> usan el default de la app", () => {
    const { html, tags } = transform(INDEX, { defaultPreference: "light" });
    expect(html).toContain('<html lang="es" data-theme="light">');
    expect(tags[0]!.children).toBe(kapiThemeScript({ defaultPreference: "light" }));
  });
});
