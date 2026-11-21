import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

/*
 * `onCopy` DICE «se llama tras copiar». TIENE QUE SER CIERTO.
 *
 * Se llamaba siempre: la escritura al portapapeles salía sin esperar y el aviso se disparaba fuera
 * del `try`. Una app que muestra «¡Copiado!» en ese callback mentía cada vez que el portapapeles no
 * estaba o rechazaba —sin permiso, sin foco, en un iframe—, y nadie se enteraba.
 */
const FILAS = [{ id: "1", nombre: "Ana Pérez" }];
const COLUMNAS = [{ key: "nombre" as const, label: "Nombre", copyable: true }];

const tabla = (onCopy: (v: unknown) => void) => <KapiTable rows={FILAS} columns={COLUMNAS} onCopy={onCopy} />;

describe("copiar una celda avisa sólo si se copió", () => {
  it("con portapapeles que acepta, avisa con el valor", async () => {
    const onCopy = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    const { user } = renderKapi(tabla(onCopy));
    Object.defineProperty(window.navigator, "clipboard", { value: { writeText }, configurable: true });
    await user.click(screen.getByRole("button", { name: /copiar/i }));
    expect(writeText).toHaveBeenCalledWith("Ana Pérez");
    expect(onCopy).toHaveBeenCalledWith("Ana Pérez");
  });

  it("si el portapapeles RECHAZA, no avisa", async () => {
    const onCopy = vi.fn();
    const { user } = renderKapi(tabla(onCopy));
    Object.defineProperty(window.navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denegado")) },
      configurable: true
    });
    await user.click(screen.getByRole("button", { name: /copiar/i }));
    expect(onCopy).not.toHaveBeenCalled();
  });

  it("y si NO hay portapapeles, tampoco avisa ni rompe", async () => {
    const onCopy = vi.fn();
    const { user } = renderKapi(tabla(onCopy));
    // `userEvent.setup()` instala su propio portapapeles: hay que sacarlo DESPUÉS del setup.
    Object.defineProperty(window.navigator, "clipboard", { value: undefined, configurable: true });
    await user.click(screen.getByRole("button", { name: /copiar/i }));
    expect(onCopy).not.toHaveBeenCalled();
  });
});
