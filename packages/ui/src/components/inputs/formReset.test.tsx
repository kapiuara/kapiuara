import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiCheckbox } from "./KapiCheckbox";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiCuitInput, KapiCurrencyInput, KapiDniInput } from "./KapiMaskedInput";
import { KapiRating } from "./KapiRating";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiTagInput } from "./KapiTagInput";

/*
 * El `reset` nativo de un `<form>`.
 *
 * Un `<input>` nativo se resetea solo: el navegador le devuelve el valor de su atributo. Un control
 * compuesto de la librería no, porque su valor vive en estado de React y el `<input type="hidden">`
 * que lo envía es controlado. Antes de `useFormReset`, medido: tras `form.reset()`, `KapiSelect`,
 * `KapiSegmented` y los campos con máscara seguían mandando el valor viejo en el `FormData` y
 * mostrándolo en pantalla, mientras un `KapiCheckbox` al lado se limpiaba como corresponde.
 *
 * Por eso cada caso compara el `FormData` DESPUÉS de cambiar el control contra el de después del
 * reset: si la regla se rompe, los dos son iguales y el test lo dice.
 */
const datos = (c: HTMLElement) => Object.fromEntries(new FormData(c.querySelector("form")!).entries());

const conForm = (ui: React.ReactElement) =>
  renderKapi(
    <form>
      {ui}
      <button type="reset">Limpiar</button>
    </form>
  );

const resetear = async (user: ReturnType<typeof renderKapi>["user"]) =>
  user.click(screen.getByRole("button", { name: "Limpiar" }));

describe("reset nativo del formulario", () => {
  it("KapiCheckbox (nativo) ya se reseteaba: queda como control", async () => {
    const { container, user } = conForm(<KapiCheckbox name="ok" label="Ok" />);
    await user.click(screen.getByRole("checkbox"));
    expect(datos(container)).toEqual({ ok: "on" });
    await resetear(user);
    expect(datos(container)).toEqual({});
  });

  it("KapiSegmented vuelve a su valor por defecto", async () => {
    const { container, user } = conForm(
      <KapiSegmented
        name="vista"
        defaultValue="a"
        items={[
          { id: "a", label: "A" },
          { id: "b", label: "B" }
        ]}
      />
    );
    await user.click(screen.getByRole("radio", { name: "B" }));
    expect(datos(container)).toEqual({ vista: "b" });
    await resetear(user);
    expect(datos(container)).toEqual({ vista: "a" });
  });

  it("KapiSelect vuelve a vacío", async () => {
    const { container, user } = conForm(
      <KapiSelect
        name="sede"
        label="Sede"
        options={[
          { value: "x", label: "X" },
          { value: "y", label: "Y" }
        ]}
      />
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Y" }));
    expect(datos(container)).toEqual({ sede: "y" });
    await resetear(user);
    expect(datos(container)).toEqual({ sede: "" });
  });

  it("KapiRating vuelve a su valor por defecto", async () => {
    // Con `defaultValue` la calificación ya es interactiva (`role="slider"`); sin él ni `onChange`
    // se dibuja como `role="img"` de sólo lectura y no hay nada que resetear.
    const { container, user } = conForm(<KapiRating name="estrellas" label="Estrellas" defaultValue={2} />);
    await user.click(screen.getByRole("slider"));
    await user.keyboard("{ArrowRight}");
    expect(datos(container)).toEqual({ estrellas: "3" });
    await resetear(user);
    expect(datos(container)).toEqual({ estrellas: "2" });
  });

  it("KapiTagInput vuelve a su lista inicial", async () => {
    const { container, user } = conForm(<KapiTagInput name="tags" label="Tags" defaultValue={["uno"]} />);
    await user.type(screen.getByRole("textbox", { name: "Tags" }), "dos{Enter}");
    expect(Object.values(datos(container)).join()).toContain("dos");
    await resetear(user);
    expect(Object.values(datos(container)).join()).not.toContain("dos");
  });

  it("los tres campos con máscara vuelven a su valor inicial", async () => {
    const { container, user } = conForm(
      <>
        <KapiDniInput name="dni" label="DNI" />
        <KapiCuitInput name="cuit" label="CUIT" />
        <KapiCurrencyInput name="monto" label="Monto" />
      </>
    );
    await user.type(screen.getByRole("textbox", { name: "DNI" }), "12345678");
    await user.type(screen.getByRole("textbox", { name: "CUIT" }), "20123456789");
    await user.type(screen.getByRole("textbox", { name: "Monto" }), "1234");
    expect(datos(container)).toEqual({ dni: "12345678", cuit: "20123456789", monto: "1234" });

    await resetear(user);
    expect(datos(container)).toEqual({ dni: "", cuit: "", monto: "" });
    // Y lo que ve la persona también, no sólo lo que viaja.
    expect(screen.getByRole("textbox", { name: "DNI" })).toHaveValue("");
  });

  it("KapiDatePicker vuelve a su fecha inicial, en el campo y en lo que se envía", async () => {
    // El texto visible es un `useState` aparte del valor: si sólo volviera el valor, el campo
    // seguiría mostrando lo tipeado. Por eso se miran los dos.
    const { container, user } = conForm(
      <KapiDatePicker name="fecha" label="Fecha" defaultValue={new Date(2026, 0, 10)} />
    );
    const campo = container.querySelector("input:not([type=hidden])") as HTMLInputElement;
    await user.clear(campo);
    await user.type(campo, "15/03/2026");
    await user.tab();
    expect(datos(container)).toEqual({ fecha: "2026-03-15" });

    await resetear(user);
    expect(datos(container)).toEqual({ fecha: "2026-01-10" });
    expect(campo.value).toBe("10/01/2026");
  });

  it("KapiDateRangePicker vuelve a su rango inicial", async () => {
    const { container, user } = conForm(
      <KapiDateRangePicker
        name="periodo"
        label="Periodo"
        defaultValue={{ from: new Date(2026, 0, 10), to: new Date(2026, 0, 20) }}
      />
    );
    expect(datos(container)).toEqual({ "periodo.from": "2026-01-10", "periodo.to": "2026-01-20" });

    const campo = container.querySelector("input:not([type=hidden])") as HTMLInputElement;
    await user.clear(campo);
    await user.type(campo, "01/02/2026 - 05/02/2026");
    await user.tab();
    expect(datos(container)).not.toEqual({
      "periodo.from": "2026-01-10",
      "periodo.to": "2026-01-20"
    });

    await resetear(user);
    expect(datos(container)).toEqual({ "periodo.from": "2026-01-10", "periodo.to": "2026-01-20" });
  });

  it("un control CONTROLADO no se toca: el estado es del consumidor", async () => {
    // Si el componente revirtiera por su cuenta, el padre y lo que se envía quedarían distintos
    // para siempre: la sincronización del importe sólo corre cuando `value` cambia, y tras un
    // reset el padre no cambió nada. Medido antes del guard: padre=900, enviado=500.
    const Controlado = () => {
      const [monto, setMonto] = useState<number | null>(500);
      return (
        <form>
          <KapiCurrencyInput name="monto" label="Monto" value={monto} onValueChange={setMonto} />
          <output data-testid="padre">{String(monto)}</output>
          <button type="reset">Limpiar</button>
        </form>
      );
    };
    const { container, user } = renderKapi(<Controlado />);
    const campo = screen.getByRole("textbox", { name: "Monto" });
    await user.clear(campo);
    await user.type(campo, "900");
    expect(datos(container)).toEqual({ monto: "900" });

    await resetear(user);
    expect(screen.getByTestId("padre")).toHaveTextContent("900");
    expect(datos(container)).toEqual({ monto: "900" });
  });

  it("sin `<form>` alrededor no explota", async () => {
    const { user } = renderKapi(<KapiDniInput label="DNI" />);
    await user.type(screen.getByRole("textbox", { name: "DNI" }), "123");
    expect(screen.getByRole("textbox", { name: "DNI" })).toHaveValue("123");
  });
});
