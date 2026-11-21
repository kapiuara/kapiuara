import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { KapiCopyButton } from "./KapiCopyButton";

const conPortapapeles = (writeText: (t: string) => Promise<void>) => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
};

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("KapiCopyButton", () => {
  it("copia el valor y lo confirma", async () => {
    const user = userEvent.setup();
    const escrito: string[] = [];
    conPortapapeles(async (t) => void escrito.push(t));
    render(<KapiCopyButton value="ABC-123" />);
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    expect(escrito).toEqual(["ABC-123"]);
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeInTheDocument();
  });

  it("la confirmación vuelve sola", async () => {
    const user = userEvent.setup();
    conPortapapeles(async () => {});
    render(<KapiCopyButton value="x" />);
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    await screen.findByRole("button", { name: "Copiado" });
    vi.advanceTimersByTime(2500);
    await waitFor(() => expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument());
  });

  /*
   * SI FALLA, NO DICE QUE COPIÓ. El portapapeles pide contexto seguro y permiso: en http sin TLS
   * `navigator.clipboard` ni existe, y en otros casos la promesa se rechaza. Un botón que confirma
   * igual es peor que uno que no confirma: la persona se va creyendo que tiene el valor.
   */
  it("si el portapapeles rechaza, no confirma", async () => {
    const user = userEvent.setup();
    conPortapapeles(() => Promise.reject(new Error("denegado")));
    const onCopy = vi.fn();
    render(<KapiCopyButton value="x" onCopy={onCopy} />);
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith(false));
    expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copiado" })).not.toBeInTheDocument();
  });

  /*
   * OJO: `userEvent.setup()` INSTALA su propio portapapeles de mentira, así que para probar el caso
   * «este navegador no tiene» hay que sacarlo DESPUÉS del setup. Sin eso el test pasaba por el
   * camino equivocado: copiaba bien y afirmaba un fallo que nunca ocurría.
   */
  it("sin portapapeles en el navegador tampoco confirma, y no rompe", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const onCopy = vi.fn();
    render(<KapiCopyButton value="x" onCopy={onCopy} />);
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith(false));
    expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument();
  });

  it("avisa con `true` cuando sí copió", async () => {
    const user = userEvent.setup();
    conPortapapeles(async () => {});
    const onCopy = vi.fn();
    render(<KapiCopyButton value="x" onCopy={onCopy} />);
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith(true));
  });

  it("con texto propio muestra el texto, y sigue confirmando", async () => {
    const user = userEvent.setup();
    conPortapapeles(async () => {});
    render(<KapiCopyButton value="x">Copiar el token</KapiCopyButton>);
    await user.click(screen.getByRole("button", { name: "Copiar el token" }));
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeInTheDocument();
  });

  it("el copy sale del locale", async () => {
    conPortapapeles(async () => {});
    render(<KapiCopyButton value="x" labels={{ copy: "Al portapapeles" }} />);
    expect(screen.getByRole("button", { name: "Al portapapeles" })).toBeInTheDocument();
  });

  it("sin violaciones de accesibilidad", async () => {
    conPortapapeles(async () => {});
    const { container } = render(<KapiCopyButton value="x" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
