import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KapiRoot } from "../components/layout/KapiRoot";
import { KapiShell } from "../components/layout/KapiShell";

/*
 * S7: una app que no carga su fuente cae en la del sistema sin que nadie se entere. En desarrollo la
 * raíz espera a que las fuentes se asienten y avisa, una vez por familia, si la de `--kapi-font` o
 * `--kapi-font-heading` no está. jsdom no trae `document.fonts`: se lo pone cada test.
 */

type Face = { family: string; status: string };

const stubFonts = (opts: { faces?: Face[]; local?: string[]; check?: boolean } = {}) => {
  const faces = opts.faces ?? [];
  const local = opts.local ?? [];
  const fonts = {
    ready: Promise.resolve(),
    forEach: (cb: (face: Face) => void) => faces.forEach(cb),
    ...(opts.check === false
      ? {}
      : {
          check: vi.fn((font: string) => local.some((name) => font.includes(`"${name}"`)))
        })
  };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  return fonts;
};

const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

const warnSpy = () => vi.spyOn(console, "warn").mockImplementation(() => {});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  delete (document as { fonts?: unknown }).fonts;
});

describe("chequeo de tipografías en desarrollo", () => {
  it("avisa cuando la familia de la marca no está cargada, nombrándola", async () => {
    stubFonts();
    const warn = warnSpy();
    render(<KapiRoot brandTheme={{ font: `"Fuente Uno", system-ui, sans-serif` }}>x</KapiRoot>);
    await settle();
    const msgs = warn.mock.calls.map((c) => String(c[0]));
    const mine = msgs.filter((m) => m.includes('"Fuente Uno"'));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain("--kapi-font");
    expect(mine[0]).toContain("@font-face");
  });

  it("una vez por familia: dos raíces con la misma fuente avisan una sola vez", async () => {
    stubFonts();
    const warn = warnSpy();
    const brand = { font: `"Fuente Dos", sans-serif` };
    render(
      <>
        <KapiRoot brandTheme={brand}>a</KapiRoot>
        <KapiRoot brandTheme={brand}>b</KapiRoot>
      </>
    );
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes('"Fuente Dos"'))).toHaveLength(1);
  });

  it("no avisa si la app declaró la familia con @font-face", async () => {
    stubFonts({ faces: [{ family: `"Fuente Tres"`, status: "unloaded" }] });
    const warn = warnSpy();
    render(<KapiRoot brandTheme={{ font: `"Fuente Tres", sans-serif` }}>x</KapiRoot>);
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Fuente Tres"))).toHaveLength(0);
  });

  it("avisa si la @font-face declarada falló al cargar", async () => {
    stubFonts({ faces: [{ family: "Fuente Cuatro", status: "error" }] });
    const warn = warnSpy();
    render(<KapiRoot brandTheme={{ font: `"Fuente Cuatro", sans-serif` }}>x</KapiRoot>);
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes('"Fuente Cuatro"'))).toHaveLength(1);
  });

  it("no avisa si la familia está instalada en el sistema (document.fonts.check)", async () => {
    stubFonts({ local: ["Fuente Cinco"] });
    const warn = warnSpy();
    render(<KapiRoot brandTheme={{ font: `"Fuente Cinco", sans-serif` }}>x</KapiRoot>);
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Fuente Cinco"))).toHaveLength(0);
  });

  it("chequea también la familia de titulares, con su propio token", async () => {
    stubFonts({ local: ["Cuerpo Seis"] });
    const warn = warnSpy();
    render(
      <KapiRoot brandTheme={{ font: `"Cuerpo Seis", sans-serif`, fontHeading: `"Titular Seis", serif` }}>
        x
      </KapiRoot>
    );
    await settle();
    const mine = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('"Titular Seis"'));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain("--kapi-font-heading");
  });

  it("KapiShell hace el mismo chequeo", async () => {
    stubFonts();
    const warn = warnSpy();
    render(<KapiShell brandTheme={{ font: `"Fuente Siete", sans-serif` }}>x</KapiShell>);
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes('"Fuente Siete"'))).toHaveLength(1);
  });

  it("en producción no avisa", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const fonts = stubFonts();
    const warn = warnSpy();
    render(<KapiRoot brandTheme={{ font: `"Fuente Ocho", sans-serif` }}>x</KapiRoot>);
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Fuente Ocho"))).toHaveLength(0);
    expect(fonts.check).not.toHaveBeenCalled();
  });

  it("sin document.fonts (o sin check) no hace nada y no rompe", async () => {
    const warn = warnSpy();
    render(<KapiRoot brandTheme={{ font: `"Fuente Nueve", sans-serif` }}>x</KapiRoot>);
    stubFonts({ check: false });
    render(<KapiRoot brandTheme={{ font: `"Fuente Nueve", sans-serif` }}>y</KapiRoot>);
    await settle();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Fuente Nueve"))).toHaveLength(0);
  });

  it("si check tira, no avisa ni rompe el render", async () => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: {
        ready: Promise.resolve(),
        forEach: () => {},
        check: () => {
          throw new SyntaxError("x");
        }
      }
    });
    const warn = warnSpy();
    const { getByText } = render(
      <KapiRoot brandTheme={{ font: `"Fuente Diez", sans-serif` }}>hola</KapiRoot>
    );
    await settle();
    expect(getByText("hola")).toBeInTheDocument();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Fuente Diez"))).toHaveLength(0);
  });

  it("la fuente por defecto sin fonts.css apunta a @kapiuara/ui/fonts.css", async () => {
    stubFonts();
    const warn = warnSpy();
    render(<KapiRoot>x</KapiRoot>);
    await settle();
    const mine = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('"Roboto Variable"'));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain("@kapiuara/ui/fonts.css");
  });
});
