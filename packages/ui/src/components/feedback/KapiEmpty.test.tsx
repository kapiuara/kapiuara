import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiEmpty } from "./KapiEmpty";

/*
 * The error state with retry. Three real consumers hand-built it from a `KapiAlert` plus a button,
 * each one differently: the error that replaces a list that did not load is the empty state of that
 * list, so it lives here.
 */
describe("KapiEmpty", () => {
  it("by default it is a quiet empty state: no role and no retry", () => {
    const { container } = renderKapi(<KapiEmpty title="Sin trámites" />);
    const root = container.querySelector(".kapi-empty");
    expect(root).not.toHaveAttribute("role");
    expect(root).not.toHaveClass("kapi-empty--danger");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it('tone="danger" is announced as an alert and paints the icon with the danger tone', async () => {
    const { container } = renderKapi(
      <KapiEmpty tone="danger" title="No se pudo cargar" description="Revisa tu conexión." />
    );
    const root = container.querySelector(".kapi-empty");
    expect(root).toHaveAttribute("role", "alert");
    expect(root).toHaveClass("kapi-empty--danger");
    // No icon passed: the danger tone brings its own, hidden from screen readers.
    expect(container.querySelector(".kapi-empty__icon svg")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("onRetry draws a «Reintentar» button that calls it", async () => {
    const onRetry = vi.fn();
    const { user } = renderKapi(<KapiEmpty tone="danger" title="No se pudo cargar" onRetry={onRetry} />);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("retrying keeps the button focusable but busy, and it does not call onRetry again", async () => {
    const onRetry = vi.fn();
    const { user } = renderKapi(
      <KapiEmpty tone="danger" title="No se pudo cargar" onRetry={onRetry} retrying />
    );
    const button = screen.getByRole("button", { name: "Reintentar" });
    expect(button).toHaveAttribute("aria-busy", "true");
    await user.click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("the retry text comes from the locale provider and the labels prop, in that order", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ empty: { retry: "Try again" } }}>
        <KapiEmpty title="x" onRetry={() => {}} />
        <KapiEmpty title="y" onRetry={() => {}} labels={{ retry: "Volver a intentar" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver a intentar" })).toBeInTheDocument();
  });

  it("the retry goes next to the consumer's own action, after it", () => {
    renderKapi(
      <KapiEmpty
        tone="danger"
        title="No se pudo cargar"
        action={<button type="button">Ir al inicio</button>}
        onRetry={() => {}}
      />
    );
    const names = screen.getAllByRole("button").map((b) => b.textContent);
    expect(names).toEqual(["Ir al inicio", "Reintentar"]);
  });

  it("an explicit role wins, and icon={null} hides the danger icon", () => {
    const { container } = renderKapi(<KapiEmpty tone="danger" title="x" role="status" icon={null} />);
    expect(container.querySelector(".kapi-empty")).toHaveAttribute("role", "status");
    expect(container.querySelector(".kapi-empty__icon")).toBeNull();
  });
});
