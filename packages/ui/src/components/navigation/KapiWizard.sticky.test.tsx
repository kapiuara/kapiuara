import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { KapiWizard, type KapiWizardStep } from "./KapiWizard";

/*
 * `sticky`: la barra de botones clavada al borde inferior del contenedor que scrollea.
 *
 * Un paso largo dejaba «Atrás / Siguiente / Cancelar» abajo de todo el formulario y fuera de la
 * pantalla, incluso a 1920x1080. El arreglo es CSS puro —`position: sticky` en la barra— así que en
 * jsdom no se puede comprobar el efecto: jsdom no aplica CSS y no tiene layout. Lo que sí se puede
 * comprobar, y es donde se rompería un refactor, es el contrato de las dos mitades: que el
 * componente emita la clase (y sólo con la prop), y que la hoja co-locada dibuje esa clase con la
 * receta correcta. El ojo lo pone la regresión visual.
 */

const steps: KapiWizardStep[] = [
  { title: "Datos", content: <p>Paso datos</p> },
  { title: "Confirmar", content: <p>Paso confirmar</p> }
];

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiWizard.css"), "utf8");

describe("KapiWizard · sticky", () => {
  it("no toca nada sin la prop: una barra que ya entra en pantalla se queda en el flujo", () => {
    const { container } = renderKapi(<KapiWizard steps={steps} />);
    expect(container.querySelector(".kapi-wz--sticky")).toBeNull();
  });

  it("marca la raíz en horizontal", () => {
    const { container } = renderKapi(<KapiWizard steps={steps} sticky />);
    expect(container.querySelector(".kapi-wz")).toHaveClass("kapi-wz--sticky");
  });

  it("marca la raíz en vertical, donde la barra cuelga de `__main` y no de la raíz", () => {
    const { container } = renderKapi(<KapiWizard steps={steps} sticky orientation="vertical" />);
    const root = container.querySelector(".kapi-wz--v")!;
    expect(root).toHaveClass("kapi-wz--sticky");
    // La barra sigue adentro de `__main`: el selector del CSS es de descendencia justamente por esto.
    expect(root.querySelector(".kapi-wz__main > .kapi-wz__nav")).not.toBeNull();
  });

  it("la hoja co-locada pega la barra al borde inferior, con fondo y por encima del contenido", () => {
    const rule = parseRules(css).find((r: { selector: string }) => r.selector.includes("kapi-wz--sticky")) as
      { selector: string; props: Map<string, { value: string }> } | undefined;
    expect(rule?.selector).toContain(".kapi-wz__nav");
    expect(rule?.props.get("position")?.value.trim()).toBe("sticky");
    expect(rule?.props.get("bottom")?.value.trim()).toBe(
      "calc(var(--kapi-sticky-edge-end, 0px) + var(--kapi-bottomnav-space, 0px))"
    );
    // Sin fondo, el contenido que le pasa por debajo se lee encimado con los botones.
    expect(rule?.props.get("background")?.value.trim()).toBe("var(--kapi-card)");
    expect(rule?.props.get("z-index")?.value.trim()).toBe("var(--kapi-z-sticky)");
  });

  it("no agrega violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<KapiWizard steps={steps} sticky />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe("navVariant", () => {
    it("por defecto no cambia nada: ni con sticky ni sin él", () => {
      const a = renderKapi(<KapiWizard steps={steps} sticky />).container.querySelector(".kapi-wz")!;
      expect(a.className).toBe("kapi-wz kapi-wz--sticky");
      const b = renderKapi(<KapiWizard steps={steps} />).container.querySelector(".kapi-wz")!;
      expect(b.className).toBe("kapi-wz");
    });

    it("`bar` explícito es igual al default", () => {
      const { container } = renderKapi(<KapiWizard steps={steps} sticky navVariant="bar" />);
      expect(container.querySelector(".kapi-wz")).not.toHaveClass("kapi-wz--nav-floating");
    });

    it("`floating` con sticky marca la raíz, en horizontal y en vertical", () => {
      const h = renderKapi(<KapiWizard steps={steps} sticky navVariant="floating" />).container;
      expect(h.querySelector(".kapi-wz")).toHaveClass("kapi-wz--sticky", "kapi-wz--nav-floating");
      const v = renderKapi(
        <KapiWizard steps={steps} sticky navVariant="floating" orientation="vertical" />
      ).container;
      expect(v.querySelector(".kapi-wz--v")).toHaveClass("kapi-wz--sticky", "kapi-wz--nav-floating");
    });

    it("`floating` sin sticky no hace nada: la forma es del nav pegado", () => {
      const { container } = renderKapi(<KapiWizard steps={steps} navVariant="floating" />);
      expect(container.querySelector(".kapi-wz")).not.toHaveClass("kapi-wz--nav-floating");
    });

    it("la hoja dibuja la card con tokens, sin borde superior, sin valores crudos y sin tocar la alineación", () => {
      const rule = parseRules(css).find((r: { selector: string }) =>
        r.selector.includes("kapi-wz--nav-floating")
      ) as { selector: string; props: Map<string, { value: string }> } | undefined;
      expect(rule?.selector).toContain(".kapi-wz__nav");
      const v = (n: string) => rule?.props.get(n)?.value.trim();
      expect(v("border-top")).toBe("0");
      expect(v("border-radius")).toBe("var(--kapi-radius-xl)");
      expect(v("box-shadow")).toBe("var(--kapi-shadow-sm)");
      expect(v("bottom")).toBe("var(--kapi-space-6)");
      expect(v("padding")).toBe("var(--kapi-space-5) var(--kapi-space-7)");
    });

    it("la variante flotante no agrega violaciones de accesibilidad", async () => {
      const { container } = renderKapi(<KapiWizard steps={steps} sticky navVariant="floating" />);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
