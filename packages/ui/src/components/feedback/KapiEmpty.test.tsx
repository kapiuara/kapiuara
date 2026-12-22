import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiButton } from "../inputs/KapiButton";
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

  // S6: the title can enter the page outline. Without `titleAs` it stays the `<div>` it always was.
  it("titleAs chooses the title element; without it the title is still a div and not a heading", async () => {
    const { container, rerender } = renderKapi(<KapiEmpty title="Sin trámites" />);
    expect(container.querySelector(".kapi-empty__title")?.tagName).toBe("DIV");
    expect(screen.queryByRole("heading")).toBeNull();
    rerender(<KapiEmpty title="Sin trámites" titleAs="h2" classNames={{ title: "mio" }} />);
    const heading = screen.getByRole("heading", { level: 2, name: "Sin trámites" });
    expect(heading).toHaveClass("kapi-empty__title", "mio");
    expect(heading.parentElement).toHaveClass("kapi-empty");
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiEmpty title="Sin trámites" titleAs="p" />);
    expect(container.querySelector(".kapi-empty__title")?.tagName).toBe("P");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  // S6: the primary action is the existing `action` slot with a `KapiButton`, alone in its row.
  it("action with a KapiButton is the primary action: it is drawn in the action row and it fires", async () => {
    const onCreate = vi.fn();
    const { container, user } = renderKapi(
      <KapiEmpty
        title="Sin trámites"
        action={
          <KapiButton tone="primary" onClick={onCreate}>
            Crear trámite
          </KapiButton>
        }
      />
    );
    const button = screen.getByRole("button", { name: "Crear trámite" });
    expect(button.parentElement).toHaveClass("kapi-empty__action");
    expect(button).toHaveClass("kapi-btn--primary");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await user.click(button);
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
  });
});
