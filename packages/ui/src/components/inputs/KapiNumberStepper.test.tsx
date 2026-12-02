import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiNumberStepper, type KapiNumberStepperBaseProps } from "./KapiNumberStepper";

const Harness = ({
  initial = 2,
  onValue,
  ...props
}: Partial<KapiNumberStepperBaseProps> & {
  initial?: number;
  onValue?: (v: number) => void;
}) => {
  const [value, setValue] = useState(initial);
  return (
    <KapiNumberStepper
      label="Cuotas"
      min={1}
      max={5}
      {...props}
      value={value}
      onChange={(v) => {
        onValue?.(v);
        setValue(v);
      }}
    />
  );
};

const spin = () => screen.getByRole("spinbutton", { name: "Cuotas" });

describe("KapiNumberStepper (DOM)", () => {
  it("es un spinbutton nombrado con valor y límites; los botones quedan fuera del tab", () => {
    renderKapi(<Harness />);
    expect(spin()).toHaveAttribute("aria-valuenow", "2");
    expect(spin()).toHaveAttribute("aria-valuemin", "1");
    expect(spin()).toHaveAttribute("aria-valuemax", "5");
    expect(screen.getByRole("button", { name: "Aumentar" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("button", { name: "Disminuir" })).toHaveAttribute("tabindex", "-1");
  });

  it("flechas Arriba/Abajo pasan de a un paso y respetan los límites", async () => {
    const onValue = vi.fn();
    const { user } = renderKapi(<Harness initial={4} onValue={onValue} />);
    await user.click(spin());
    await user.keyboard("{ArrowUp}");
    expect(spin()).toHaveAttribute("aria-valuenow", "5");
    await user.keyboard("{ArrowUp}");
    expect(onValue).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Aumentar" })).toBeDisabled();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(spin()).toHaveValue("3");
    expect(onValue).toHaveBeenLastCalledWith(3);
  });

  it("los botones − / + pasan de a un paso y se deshabilitan en el mínimo", async () => {
    const { user } = renderKapi(<Harness initial={2} />);
    await user.click(screen.getByRole("button", { name: "Disminuir" }));
    expect(spin()).toHaveValue("1");
    expect(screen.getByRole("button", { name: "Disminuir" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    expect(spin()).toHaveValue("2");
  });

  it("el texto libre se confirma acotado al salir o con Enter; basura vuelve al valor", async () => {
    const onValue = vi.fn();
    const { user } = renderKapi(<Harness onValue={onValue} />);
    await user.clear(spin());
    await user.type(spin(), "9{Enter}");
    expect(onValue).toHaveBeenLastCalledWith(5);
    expect(spin()).toHaveValue("5");
    await user.clear(spin());
    await user.type(spin(), "abc");
    await user.tab();
    expect(spin()).toHaveValue("5");
    expect(onValue).toHaveBeenCalledTimes(1);
  });

  it("status=err marca aria-invalid; disabled deshabilita todo", () => {
    renderKapi(<Harness invalid disabled />);
    expect(spin()).toHaveAttribute("aria-invalid", "true");
    expect(spin()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Aumentar" })).toBeDisabled();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Harness help="Entre 1 y 5" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiNumberStepper: lo que se tipea", () => {
  const abrir = () => {
    const r = renderKapi(<KapiNumberStepper label="N" step={1} min={0} max={100} defaultValue={5} />);
    return { ...r, campo: screen.getByRole("spinbutton") as HTMLInputElement };
  };
  const escribir = async (
    user: ReturnType<typeof renderKapi>["user"],
    campo: HTMLInputElement,
    txt: string
  ) => {
    await user.clear(campo);
    await user.type(campo, txt);
    await user.tab();
    return campo.value;
  };

  it("ajusta al escalón lo que se escribe a mano", async () => {
    // Con `step={1}` los botones nunca producen 2,5: lo tipeado tampoco debería dejarlo ahí.
    const { user, campo } = abrir();
    expect(await escribir(user, campo, "2.5")).toBe("3");
    expect(await escribir(user, campo, "2.4")).toBe("2");
  });

  it("no acepta lo que `Number()` aceptaba de más", async () => {
    // Los cuatro entraban como válidos: hex, binario, infinito y notación exponencial.
    const { user, campo } = abrir();
    for (const raro of ["0x1F", "0b101", "Infinity", "1e99"]) {
      await user.clear(campo);
      await user.type(campo, raro);
      await user.tab();
      expect(campo.value, `tipeando ${raro}`).toBe("5");
    }
  });

  it("las flechas y el botón dan lo mismo desde un borrador fuera de la grilla", async () => {
    // Hacer clic en el botón saca el foco del campo, así que el blur ya ajustaba y el botón daba
    // 4. Las flechas no sacan el foco: daban 3,5. El teclado era el único camino que terminaba
    // fuera de la grilla, y es justamente el que usa quien no puede apuntar.
    const { user, campo } = abrir();
    await user.clear(campo);
    await user.type(campo, "2.5");
    await user.keyboard("{ArrowUp}");
    expect(campo.value).toBe("4");
  });

  it("la coma sigue valiendo como separador decimal", async () => {
    const { user } = renderKapi(<KapiNumberStepper label="N" step={0.5} min={0} max={10} defaultValue={1} />);
    const campo = screen.getByRole("spinbutton") as HTMLInputElement;
    expect(await escribir(user, campo, "2,5")).toBe("2.5");
  });
});

describe("KapiNumberStepper allowEmpty: el campo puede quedar vacío", () => {
  it("borrar todo y salir confirma null; el campo queda vacío y sin aria-valuenow", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiNumberStepper label="Límite" allowEmpty min={1} defaultValue={5} onChange={onChange} />
    );
    const campo = screen.getByRole("spinbutton", { name: "Límite" }) as HTMLInputElement;
    await user.clear(campo);
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(campo.value).toBe("");
    expect(campo).not.toHaveAttribute("aria-valuenow");
  });

  it("sin defaultValue arranca vacío; + lleva al valor de partida (0 acotado a min) y sigue contando", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiNumberStepper label="Límite" allowEmpty min={1} onChange={onChange} />
    );
    const campo = screen.getByRole("spinbutton", { name: "Límite" }) as HTMLInputElement;
    expect(campo.value).toBe("");
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    expect(onChange).toHaveBeenLastCalledWith(1);
    campo.focus();
    await user.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("controlado con value={null} muestra vacío", () => {
    renderKapi(<KapiNumberStepper label="Límite" allowEmpty value={null} onChange={() => {}} />);
    expect((screen.getByRole("spinbutton", { name: "Límite" }) as HTMLInputElement).value).toBe("");
  });

  it("sin allowEmpty, vaciar y salir vuelve al número de antes (como siempre)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberStepper label="Límite" defaultValue={5} onChange={onChange} />);
    const campo = screen.getByRole("spinbutton", { name: "Límite" }) as HTMLInputElement;
    await user.clear(campo);
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(campo.value).toBe("5");
  });
});
