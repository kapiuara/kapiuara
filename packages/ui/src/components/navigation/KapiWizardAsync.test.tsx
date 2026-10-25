import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiWizard, type KapiWizardStep } from "./KapiWizard";

/** Un `validate` que resuelve cuando el test quiere, para mirar el estado intermedio. */
const deferred = () => {
  let settle: (ok: boolean) => void = () => {};
  let fail: (e: unknown) => void = () => {};
  const promise = new Promise<boolean>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  return { promise, settle, fail };
};

const steps = (validate?: KapiWizardStep["validate"]): KapiWizardStep[] => [
  { title: "Datos", content: <p>Paso datos</p>, validate },
  { title: "Domicilio", content: <p>Paso domicilio</p> },
  { title: "Confirmar", content: <p>Paso confirmar</p> }
];

const next = () => screen.getByRole("button", { name: /Siguiente|Validando/ });

describe("KapiWizard (DOM): validación asíncrona por paso", () => {
  it("mientras el paso valida no avanza, avisa que está ocupado y no deja apretar de nuevo", async () => {
    const d = deferred();
    const corridas = vi.fn(() => d.promise);
    const { user, container } = renderKapi(<KapiWizard steps={steps(corridas)} />);

    await user.click(next());
    // Todavía en el primer paso: la promesa no resolvió.
    expect(screen.getByText("Paso datos")).toBeInTheDocument();
    expect(next()).toBeDisabled();
    expect(next()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();

    // Un segundo click mientras espera no dispara otra validación.
    await user.click(next());
    expect(corridas).toHaveBeenCalledTimes(1);

    d.settle(true);
    await waitFor(() => expect(screen.getByText("Paso domicilio")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeEnabled();
  });

  it("si la promesa resuelve false, se queda en el paso y vuelve a estar usable", async () => {
    const { user } = renderKapi(<KapiWizard steps={steps(() => Promise.resolve(false))} />);
    await user.click(next());
    await waitFor(() => expect(next()).toBeEnabled());
    expect(screen.getByText("Paso datos")).toBeInTheDocument();
  });

  it("una promesa rechazada no avanza ni deja el botón colgado", async () => {
    const { user } = renderKapi(
      <KapiWizard steps={steps(() => Promise.reject(new Error("se cayó la red")))} />
    );
    await user.click(next());
    await waitFor(() => expect(next()).toBeEnabled());
    expect(screen.getByText("Paso datos")).toBeInTheDocument();
  });

  it("un resultado que llega tarde, después de volver atrás, no mueve el wizard", async () => {
    const d = deferred();
    // El paso 2 valida lento; el usuario se arrepiente y vuelve al 1 antes de que termine.
    const lentos: KapiWizardStep[] = [
      { title: "Datos", content: <p>Paso datos</p> },
      { title: "Domicilio", content: <p>Paso domicilio</p>, validate: () => d.promise },
      { title: "Confirmar", content: <p>Paso confirmar</p> }
    ];
    const { user } = renderKapi(<KapiWizard steps={lentos} />);

    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Paso domicilio")).toBeInTheDocument();
    await user.click(next());
    expect(next()).toBeDisabled();

    // Vuelve atrás tocando el paso anterior en el indicador.
    await user.click(screen.getByRole("button", { name: /Datos/ }));
    expect(screen.getByText("Paso datos")).toBeInTheDocument();

    d.settle(true);
    await waitFor(() => expect(screen.getByRole("button", { name: "Siguiente" })).toBeEnabled());
    // El resultado viejo no empuja al paso 3.
    expect(screen.getByText("Paso datos")).toBeInTheDocument();
  });

  it("el camino sincrónico sigue siendo sincrónico: no espera un tick para avanzar", async () => {
    const { user } = renderKapi(<KapiWizard steps={steps(() => true)} />);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // Sin `waitFor`: si el sync pasara por una promesa, acá todavía estaríamos en el paso 1.
    expect(screen.getByText("Paso domicilio")).toBeInTheDocument();
  });
});
