import { useState } from "react";
import { act, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { KapiField } from "../components/inputs/KapiField";
import { KapiInput } from "../components/inputs/KapiInput";
import { KapiSelect } from "../components/inputs/KapiSelect";
import { useFieldErrors } from "./useFieldErrors";

const OPTIONS = [
  { value: "doc", label: "Docente" },
  { value: "nodoc", label: "No docente" }
];

const Form = ({ onValid }: { onValid: () => void }) => {
  const [nombre, setNombre] = useState("");
  const [convenio, setConvenio] = useState<string | null>(null);
  const [legajo, setLegajo] = useState("");
  const form = useFieldErrors({
    nombre: !nombre && "Escribe el nombre",
    convenio: !convenio && "Elige el convenio",
    legajo: !legajo && "Escribe el legajo"
  });
  return (
    // `noValidate`: con `required` nativo el navegador frena el envío antes de `onSubmit`.
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (form.submit()) onValid();
      }}
    >
      <KapiInput
        label="Nombre"
        required
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        {...form.fieldProps("nombre")}
      />
      <KapiSelect
        label="Convenio"
        required
        searchable={false}
        options={OPTIONS}
        value={convenio}
        onChange={setConvenio}
        {...form.fieldProps("convenio", "Según el cargo")}
      />
      {/* Sobre un `KapiField` también: el `onBlur` del contenedor oye el blur del control. */}
      <KapiField label="Legajo" {...form.fieldProps("legajo")}>
        <KapiInput value={legajo} onChange={(e) => setLegajo(e.target.value)} />
      </KapiField>
      <button type="submit">Guardar</button>
    </form>
  );
};

describe("useFieldErrors (DOM con KapiInput y KapiSelect)", () => {
  it("el error aparece al salir del campo o al intentar enviar, y se va al corregirlo", async () => {
    let valid = 0;
    const { user, container } = renderKapi(<Form onValid={() => (valid += 1)} />);
    // Sin el asterisco: es decoración y su elemento lleva `aria-hidden`, así que no entra al nombre
    // accesible. Lo que un lector de pantalla anuncia como obligatorio es `aria-required`.
    const nombre = screen.getByRole("textbox", { name: "Nombre" });
    const convenio = screen.getByRole("combobox", { name: "Convenio" });
    // Recién montado: nada en rojo, la ayuda propia del select a la vista.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(nombre).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Según el cargo")).toBeInTheDocument();

    // Entrar y salir del nombre lo marca tocado: solo él muestra el error.
    await user.click(nombre);
    await user.tab();
    expect(nombre).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe el nombre");
    expect(convenio).not.toHaveAttribute("aria-invalid", "true");

    // Enviar con errores: no pasa y todos se muestran.
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(valid).toBe(0);
    expect(convenio).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Elige el convenio")).toBeInTheDocument();
    expect(screen.queryByText("Según el cargo")).toBeNull();
    expect(screen.getByText("Escribe el legajo")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    // Corregir apaga cada error.
    await user.type(nombre, "Ana");
    expect(nombre).not.toHaveAttribute("aria-invalid", "true");
    await user.click(convenio);
    await user.click(screen.getByRole("option", { name: "Docente" }));
    expect(convenio).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Según el cargo")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Legajo" }), "123");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(valid).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("useFieldErrors (hook)", () => {
  it("submit devuelve si no hay errores; reset vuelve a cero tocados y enviado", () => {
    const { result, rerender } = renderHook(({ errors }) => useFieldErrors(errors), {
      initialProps: { errors: { a: "Falta" as string | false } }
    });
    expect(result.current.hasErrors).toBe(true);
    expect(result.current.errorFor("a")).toBeUndefined();
    act(() => result.current.touch("a"));
    expect(result.current.isTouched("a")).toBe(true);
    expect(result.current.errorFor("a")).toBe("Falta");
    let ok = true;
    act(() => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.submitted).toBe(true);
    act(() => result.current.reset());
    expect(result.current.submitted).toBe(false);
    expect(result.current.isTouched("a")).toBe(false);
    expect(result.current.errorFor("a")).toBeUndefined();
    rerender({ errors: { a: false } });
    act(() => {
      ok = result.current.submit();
    });
    expect(ok).toBe(true);
  });
});
