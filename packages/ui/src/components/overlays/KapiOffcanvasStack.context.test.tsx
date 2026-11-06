import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import {
  KapiOffcanvasStack,
  useKapiOffcanvasPanel,
  useKapiOffcanvasStack,
  type KapiOffcanvasPanelApi
} from "./KapiOffcanvasStack";

describe("KapiOffcanvasStack: handle del panel", () => {
  it("useKapiOffcanvasPanel devuelve el mismo objeto cuando el stack se vuelve a dibujar", async () => {
    const seen: KapiOffcanvasPanelApi[] = [];
    const Probe = () => {
      seen.push(useKapiOffcanvasPanel());
      return <span>Contenido</span>;
    };
    const content = <Probe />;
    const Opener = ({ tick }: { tick: number }) => {
      const stack = useKapiOffcanvasStack();
      return (
        <button type="button" data-tick={tick} onClick={() => stack.push({ title: "Ficha", content })}>
          Abrir
        </button>
      );
    };
    const { user, rerender } = renderKapi(
      <KapiOffcanvasStack>
        <Opener tick={0} />
      </KapiOffcanvasStack>
    );
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(screen.getByText("Contenido")).toBeInTheDocument();
    const renders = seen.length;
    // El padre se vuelve a dibujar (hijos nuevos): el panel abierto no cambia.
    rerender(
      <KapiOffcanvasStack>
        <Opener tick={1} />
      </KapiOffcanvasStack>
    );
    rerender(
      <KapiOffcanvasStack>
        <Opener tick={2} />
      </KapiOffcanvasStack>
    );
    expect(new Set(seen).size).toBe(1);
    // Con el valor estable, el contenido que sólo lee el contexto ni siquiera se vuelve a dibujar.
    expect(seen.length).toBe(renders);
    expect(seen[0]).toMatchObject({ level: 0 });
  });

  it("el handle sigue cerrando su panel y abriendo otro encima", async () => {
    const Inner = () => {
      const panel = useKapiOffcanvasPanel();
      return (
        <>
          <button type="button" onClick={() => panel.push({ title: "Detalle", content: <Inner /> })}>
            Abrir detalle (nivel {panel.level})
          </button>
          <button type="button" onClick={panel.close}>
            Cerrar nivel {panel.level}
          </button>
        </>
      );
    };
    const Opener = () => {
      const stack = useKapiOffcanvasStack();
      return (
        <>
          <span data-testid="size">{stack.size}</span>
          <button type="button" onClick={() => stack.push({ title: "Ficha", content: <Inner /> })}>
            Abrir
          </button>
        </>
      );
    };
    const { user } = renderKapi(
      <KapiOffcanvasStack>
        <Opener />
      </KapiOffcanvasStack>
    );
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.click(screen.getByRole("button", { name: "Abrir detalle (nivel 0)" }));
    expect(screen.getByTestId("size")).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: "Cerrar nivel 1" })).toBeInTheDocument();
    // Cerrar el de abajo cierra también el de arriba.
    await user.click(screen.getByRole("button", { name: "Cerrar nivel 0", hidden: true }));
    expect(screen.getByTestId("size")).toHaveTextContent("0");
  });
});
