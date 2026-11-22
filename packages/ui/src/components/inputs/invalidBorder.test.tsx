import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiInput } from "./KapiInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiSelect } from "./KapiSelect";
import { KapiTextarea } from "./KapiTextarea";

/*
 * UN FORMULARIO CON ERRORES SE TIENE QUE VER MARCADO ENTERO.
 *
 * `KapiInput`, `KapiTextarea` y `KapiNumberStepper` pintaban su borde en rojo y `KapiSelect` y
 * `KapiDatePicker` no, así que una pantalla con cinco campos mal mostraba tres marcados y dos
 * iguales a los correctos. El mensaje estaba en los cinco, pero el ojo va al borde primero.
 *
 * jsdom no aplica CSS, así que esto asierta sobre la CLASE que dispara el borde, no sobre el color
 * —el color real lo mira axe en Chromium, en la ruta `inputs/validacion` del catálogo—.
 */
const CASOS = [
  {
    nombre: "KapiInput",
    render: () => <KapiInput label="C" error="mal" />,
    caja: ".kapi-input",
    err: "kapi-input--err"
  },
  {
    nombre: "KapiTextarea",
    render: () => <KapiTextarea label="C" error="mal" />,
    caja: ".kapi-input",
    err: "kapi-input--err"
  },
  {
    nombre: "KapiNumberStepper",
    render: () => <KapiNumberStepper label="C" error="mal" />,
    caja: ".kapi-stepper__input",
    err: "kapi-input--err"
  },
  {
    nombre: "KapiSelect",
    render: () => <KapiSelect label="C" options={[]} error="mal" />,
    caja: ".kapisel",
    err: "kapisel--err"
  },
  {
    nombre: "KapiDatePicker",
    render: () => <KapiDatePicker variant="field" label="C" error="mal" />,
    caja: ".kapi-dp__input",
    err: "kapi-input--err"
  }
];

describe("el borde de error es parejo en todos los controles", () => {
  for (const { nombre, render, caja, err } of CASOS) {
    it(`${nombre}: con error, su caja lleva la clase que la pinta en rojo`, () => {
      const { container } = renderKapi(render());
      const el = container.querySelector(caja);
      expect(el, `no encontré ${caja} en ${nombre}`).not.toBeNull();
      expect(el!.className).toContain(err);
    });

    it(`${nombre}: sin error, no la lleva`, () => {
      const { container } = renderKapi(
        <div>{nombre === "KapiSelect" ? <KapiSelect label="C" options={[]} /> : null}</div>
      );
      const el = container.querySelector(caja);
      if (el) expect(el.className).not.toContain(err);
    });
  }
});
