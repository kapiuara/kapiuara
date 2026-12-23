import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPushNotice, type KapiPushNoticeProps, type KapiPushNoticeStatus } from "./KapiPushNotice";

const HANDLERS = { onActivate: () => {}, onDeactivate: () => {}, onRecheck: () => {} };

afterEach(() => vi.unstubAllGlobals());

describe("KapiPushNotice · states", () => {
  const cases: [KapiPushNoticeStatus, RegExp, string | null][] = [
    ["off", /están desactivadas en este navegador/, "Activar"],
    ["on", /están activadas en este navegador/, "Desactivar"],
    ["blocked", /El navegador bloquea las notificaciones/, "Volver a comprobar"],
    ["unsupported", /Este navegador no admite notificaciones/, null]
  ];

  it.each(cases)("%s: says it in text and offers only its action", async (status, title, action) => {
    const { container } = renderKapi(<KapiPushNotice status={status} {...HANDLERS} />);
    expect(screen.getByRole("status")).toHaveTextContent(title);
    expect(screen.queryAllByRole("button").map((b) => b.textContent)).toEqual(action ? [action] : []);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("can be dismissed in any state, only with `onClose`", async () => {
    const onClose = vi.fn();
    const { user, rerender } = renderKapi(<KapiPushNotice status="off" onClose={onClose} />);
    for (const status of ["off", "on", "blocked", "unsupported"] as const) {
      rerender(<KapiPushNotice status={status} onClose={onClose} />);
      await user.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    }
    expect(onClose).toHaveBeenCalledTimes(4);
    rerender(<KapiPushNotice status="off" />);
    expect(screen.queryByRole("button", { name: "Cerrar aviso" })).toBeNull();
  });

  it("each action calls its own handler", async () => {
    const spies = { onActivate: vi.fn(), onDeactivate: vi.fn(), onRecheck: vi.fn() };
    const { user, rerender } = renderKapi(<KapiPushNotice status="off" {...spies} />);
    await user.click(screen.getByRole("button"));
    expect(spies.onActivate).toHaveBeenCalledExactlyOnceWith();
    rerender(<KapiPushNotice status="on" {...spies} />);
    await user.click(screen.getByRole("button"));
    expect(spies.onDeactivate).toHaveBeenCalledExactlyOnceWith();
    rerender(<KapiPushNotice status="blocked" {...spies} />);
    await user.click(screen.getByRole("button"));
    expect(spies.onRecheck).toHaveBeenCalledExactlyOnceWith();
  });

  it("without a handler there is no button", () => {
    renderKapi(<KapiPushNotice status="on" onActivate={() => {}} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("KapiPushNotice · how to unblock", () => {
  it("has neutral steps by default, replaces them with the prop and hides them with `null`", () => {
    const { rerender } = renderKapi(<KapiPushNotice status="blocked" />);
    expect(screen.getByText(/Abre los permisos del sitio/)).toBeInTheDocument();
    rerender(
      <KapiPushNotice
        status="blocked"
        unblockHelp={
          <ol>
            <li>Toca el candado</li>
          </ol>
        }
      />
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("Toca el candado");
    expect(screen.queryByText(/Abre los permisos del sitio/)).toBeNull();
    rerender(<KapiPushNotice status="blocked" unblockHelp={null} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText(/Abre los permisos del sitio/)).toBeNull();
  });

  it("only shows them while blocked", () => {
    renderKapi(<KapiPushNotice status="off" unblockHelp="Toca el candado" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Toca el candado")).toBeNull();
  });
});

describe("KapiPushNotice · in progress and error", () => {
  it("while activating the button is busy and the text says what to answer", async () => {
    const onActivate = vi.fn();
    const { user } = renderKapi(<KapiPushNotice status="off" loading onActivate={onActivate} />);
    const button = screen.getByRole("button", { name: "Activar" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText(/elige «Permitir»/)).toBeInTheDocument();
    await user.click(button);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("an error is an alert with the reason and the same button to try again", () => {
    renderKapi(<KapiPushNotice status="off" error="No hay conexión." onActivate={() => {}} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("No hay conexión.");
    expect(alert).toHaveTextContent(/están desactivadas/);
    expect(screen.getByRole("button", { name: "Activar" })).toBeInTheDocument();
  });

  it.each([true, "", null])("an error React does not paint (%j) marks nothing", (error) => {
    renderKapi(<KapiPushNotice status="off" error={error} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("KapiPushNotice · focus", () => {
  const Flow = ({ next, ...props }: { next: KapiPushNoticeStatus } & Partial<KapiPushNoticeProps>) => {
    const [status, setStatus] = useState<KapiPushNoticeStatus>("off");
    return <KapiPushNotice data-testid="n" status={status} onActivate={() => setStatus(next)} {...props} />;
  };

  it("stays on the button when the next state has one", async () => {
    const { user } = renderKapi(<Flow next="on" onDeactivate={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Activar" }));
    expect(screen.getByRole("button", { name: "Desactivar" })).toHaveFocus();
  });

  it("goes to the notice when the button goes away", async () => {
    const { user } = renderKapi(<Flow next="blocked" />);
    await user.click(screen.getByRole("button", { name: "Activar" }));
    expect(screen.getByTestId("n")).toHaveFocus();
  });

  it("a later change that nobody asked for does not take the focus", async () => {
    const onDeactivate = () => {};
    const { user, rerender } = renderKapi(<KapiPushNotice status="off" onActivate={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Activar" }));
    rerender(<KapiPushNotice status="on" onDeactivate={onDeactivate} />);
    act(() => screen.getByRole("button", { name: "Desactivar" }).blur());
    rerender(<KapiPushNotice status="blocked" />);
    expect(document.body).toHaveFocus();
  });
});

it("never asks the browser by itself", async () => {
  const requestPermission = vi.fn();
  const permission = vi.fn(() => "default");
  const serviceWorker = vi.fn();
  vi.stubGlobal(
    "Notification",
    Object.defineProperty({ requestPermission }, "permission", { get: permission })
  );
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, get: serviceWorker });
  try {
    const onActivate = vi.fn();
    const { user, rerender } = renderKapi(<KapiPushNotice status="off" onActivate={onActivate} />);
    await user.click(screen.getByRole("button", { name: "Activar" }));
    rerender(<KapiPushNotice status="on" />);
    rerender(<KapiPushNotice status="blocked" />);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(requestPermission).not.toHaveBeenCalled();
    expect(permission).not.toHaveBeenCalled();
    expect(serviceWorker).not.toHaveBeenCalled();
  } finally {
    Reflect.deleteProperty(navigator, "serviceWorker");
  }
});
