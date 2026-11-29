import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAutocomplete } from "./KapiAutocomplete";
import { KapiCheckbox } from "./KapiCheckbox";
import { KapiChecklist } from "./KapiChecklist";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiField } from "./KapiField";
import { KapiInput } from "./KapiInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiRating } from "./KapiRating";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiSlider } from "./KapiSlider";
import { KapiTagInput } from "./KapiTagInput";
import { KapiTextarea } from "./KapiTextarea";

/*
 * `error` TIENE QUE LLEGAR AL DOM EN LOS DOCE, no sólo compilar.
 *
 * La decisión es una función pura ya probada (`resolveFieldMessage`), pero cada control la cablea
 * por su cuenta: declarar la prop en el tipo y olvidarse de pasarla a `useOwnField` compila igual y
 * deja la prop muda. Por eso esto se prueba control por control y no una sola vez.
 */
const OPCIONES = [{ value: "a", label: "A" }];
const CONTROLES = [
  { nombre: "KapiInput", render: (p: object) => <KapiInput label="Campo" {...p} /> },
  { nombre: "KapiTextarea", render: (p: object) => <KapiTextarea label="Campo" {...p} /> },
  { nombre: "KapiSelect", render: (p: object) => <KapiSelect label="Campo" options={OPCIONES} {...p} /> },
  {
    nombre: "KapiAutocomplete",
    render: (p: object) => <KapiAutocomplete label="Campo" options={OPCIONES} {...p} />
  },
  { nombre: "KapiNumberStepper", render: (p: object) => <KapiNumberStepper label="Campo" {...p} /> },
  {
    nombre: "KapiDatePicker",
    render: (p: object) => <KapiDatePicker variant="field" label="Campo" {...p} />
  },
  {
    nombre: "KapiDateRangePicker",
    render: (p: object) => <KapiDateRangePicker variant="field" label="Campo" {...p} />
  },
  { nombre: "KapiTagInput", render: (p: object) => <KapiTagInput label="Campo" {...p} /> },
  // La calificación sólo es un slider enfocable —y por tanto `aria-invalid`— cuando es interactiva.
  { nombre: "KapiRating", render: (p: object) => <KapiRating label="Campo" defaultValue={3} {...p} /> },
  {
    nombre: "KapiSegmented",
    render: (p: object) => <KapiSegmented label="Campo" items={[{ id: "a", label: "A" }]} {...p} />
  },
  { nombre: "KapiSlider", render: (p: object) => <KapiSlider label="Campo" {...p} /> },
  {
    nombre: "KapiChecklist",
    render: (p: object) => <KapiChecklist label="Campo" items={[{ id: "a", label: "A" }]} {...p} />
  },
  {
    // Un `<input>` pelado no consume el contexto del campo: para probar que `error` VIAJA por
    // contexto hace falta un control que lo lea, y el checkbox es el más simple que lo hace.
    nombre: "KapiField (por contexto)",
    render: (p: object) => (
      <KapiField label="Campo" {...p}>
        <KapiCheckbox />
      </KapiField>
    )
  }
];

describe("`error` en todos los controles con campo propio", () => {
  for (const { nombre, render } of CONTROLES) {
    it(`${nombre}: muestra el error, interrumpe y marca inválido`, async () => {
      const { container } = renderKapi(render({ error: "Falta el nombre", help: "Hasta 50 caracteres" }));
      const mensaje = screen.getByText("Falta el nombre");
      expect(mensaje).toHaveAttribute("role", "alert");
      /*
       * La pista SIGUE ahí. Antes este test exigía lo contrario —que el error la reemplazara— y se
       * cambió a propósito: "Hasta 50 caracteres" no deja de ser cierto porque el campo esté mal,
       * es exactamente lo que hay que volver a leer para corregirlo. Esconder la instrucción justo
       * cuando el usuario se equivocó es el peor momento para esconderla. El error se sigue
       * distinguiendo: es el único con `role="alert"` y con el color de alerta.
       */
      const pista = screen.getByText("Hasta 50 caracteres");
      expect(pista).not.toHaveAttribute("role", "alert");
      expect(container.querySelector("[aria-invalid='true']")).not.toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });

    it(`${nombre}: sin error, la pista sigue en gris y el campo válido`, () => {
      const { container } = renderKapi(render({ help: "Hasta 50 caracteres" }));
      const pista = screen.getByText("Hasta 50 caracteres");
      expect(pista).not.toHaveAttribute("role", "alert");
      expect(container.querySelector("[aria-invalid='true']")).toBeNull();
    });

    it(`${nombre}: un error que React no pinta no marca nada`, () => {
      const { container } = renderKapi(render({ error: "", help: "Hasta 50 caracteres" }));
      expect(screen.getByText("Hasta 50 caracteres")).not.toHaveAttribute("role", "alert");
      expect(container.querySelector("[aria-invalid='true']")).toBeNull();
    });
  }
});
