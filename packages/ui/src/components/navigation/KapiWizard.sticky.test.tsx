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
    expect(rule?.props.get("bottom")?.value.trim()).toBe("0");
    // Sin fondo, el contenido que le pasa por debajo se lee encimado con los botones.
    expect(rule?.props.get("background")?.value.trim()).toBe("var(--kapi-card)");
    expect(rule?.props.get("z-index")?.value.trim()).toBe("var(--kapi-z-sticky)");
  });

  it("no agrega violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<KapiWizard steps={steps} sticky />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
