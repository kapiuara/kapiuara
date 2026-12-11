import { createRef } from "react";
import { act, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTurnstile, type KapiTurnstileHandle } from "./KapiTurnstile";
import { resetTurnstileLoader } from "./turnstileLoader";
import { TURNSTILE_SCRIPT_SRC } from "./turnstileLogic";

type Options = Record<string, (...args: unknown[]) => unknown> & {
  sitekey: string;
  theme: string;
  language: string;
  action?: string;
};

type Fake = {
  render: ReturnType<typeof vi.fn>;
  reset: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  options: () => Options[];
};

const install = (): Fake => {
  let n = 0;
  const render = vi.fn((_el: HTMLElement, _options: Options) => `w${++n}`);
  const fake: Fake = {
    render,
    reset: vi.fn(),
    remove: vi.fn(),
    options: () => render.mock.calls.map((c) => c[1] as Options)
  };
  (globalThis as { turnstile?: unknown }).turnstile = fake;
  return fake;
};

const scripts = () => document.querySelectorAll(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);

beforeEach(() => {
  resetTurnstileLoader();
});
afterEach(() => {
  delete (globalThis as { turnstile?: unknown }).turnstile;
  resetTurnstileLoader();
});

describe("KapiTurnstile", () => {
  it("renders the widget once with sitekey, action, theme and language", async () => {
    const fake = install();
    renderKapi(<KapiTurnstile siteKey="site" action="login" />);
    await waitFor(() => expect(fake.render).toHaveBeenCalledTimes(1));
    expect(fake.options()[0]).toMatchObject({
      sitekey: "site",
      action: "login",
      theme: "light",
      language: "es",
      size: "flexible",
      appearance: "always"
    });
  });

  it("passes an explicit widgetSize to Turnstile", async () => {
    const fake = install();
    renderKapi(<KapiTurnstile siteKey="site" widgetSize="compact" />);
    await waitFor(() => expect(fake.render).toHaveBeenCalledTimes(1));
    expect(fake.options()[0]).toMatchObject({ size: "compact" });
  });

  it("fills the container width with the reserved height", async () => {
    const fake = install();
    const { container } = renderKapi(<KapiTurnstile siteKey="site" />);
    await waitFor(() => expect(fake.render).toHaveBeenCalledTimes(1));
    expect(container.querySelector<HTMLElement>(".kapi-turnstile__widget")?.style.minHeight).toBe("65px");
  });

  it("does not render twice under StrictMode-style remounts of the effect", async () => {
    const fake = install();
    const { StrictMode } = await import("react");
    renderKapi(
      <StrictMode>
        <KapiTurnstile siteKey="site" />
      </StrictMode>
    );
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    await act(async () => {});
    expect(fake.render).toHaveBeenCalledTimes(1);
  });

  it("wires onToken, onExpire and onError", async () => {
    const fake = install();
    const onToken = vi.fn();
    const onExpire = vi.fn();
    const onError = vi.fn();
    const { container } = renderKapi(
      <KapiTurnstile siteKey="site" onToken={onToken} onExpire={onExpire} onError={onError} />
    );
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    const o = fake.options()[0]!;

    act(() => void o.callback!("tok"));
    expect(onToken).toHaveBeenCalledWith("tok");

    act(() => void o["expired-callback"]!());
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("La verificación venció. Vuelve a completarla.");

    act(() => void o["error-callback"]!("110200"));
    expect(onError).toHaveBeenCalledWith("110200");
    expect(container.textContent).toContain("No pudimos cargar la verificación de seguridad");

    act(() => void o.callback!("tok2"));
    expect(container.querySelector(".kapi-turnstile__message")).toBeNull();
  });

  it("resets through handleRef and clears the expired message", async () => {
    const fake = install();
    const handle = createRef<KapiTurnstileHandle>();
    const { container } = renderKapi(<KapiTurnstile siteKey="site" handleRef={handle} />);
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    act(() => void fake.options()[0]!["expired-callback"]!());
    expect(container.querySelector(".kapi-turnstile__message")).not.toBeNull();
    act(() => handle.current!.reset());
    expect(fake.reset).toHaveBeenCalledWith("w1");
    expect(container.querySelector(".kapi-turnstile__message")).toBeNull();
  });

  it("resets when resetKey changes, not on mount", async () => {
    const fake = install();
    const { rerender } = renderKapi(<KapiTurnstile siteKey="site" resetKey={0} />);
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    expect(fake.reset).not.toHaveBeenCalled();
    rerender(<KapiTurnstile siteKey="site" resetKey={1} />);
    await waitFor(() => expect(fake.reset).toHaveBeenCalledTimes(1));
    expect(fake.render).toHaveBeenCalledTimes(1);
  });

  it("loads the script once for two instances", async () => {
    renderKapi(
      <>
        <KapiTurnstile siteKey="a" />
        <KapiTurnstile siteKey="b" />
      </>
    );
    expect(scripts()).toHaveLength(1);
    const fake = install();
    act(() => scripts()[0]!.dispatchEvent(new Event("load")));
    await waitFor(() => expect(fake.render).toHaveBeenCalledTimes(2));
    expect(scripts()).toHaveLength(1);
  });

  it("shows the load failure with a retry that loads the script again", async () => {
    const onError = vi.fn();
    const { container, user, getByRole } = renderKapi(<KapiTurnstile siteKey="site" onError={onError} />);
    act(() => scripts()[0]!.dispatchEvent(new Event("error")));
    await waitFor(() =>
      expect(container.textContent).toContain(
        "No pudimos cargar la verificación de seguridad. Revisa tu conexión y vuelve a intentar."
      )
    );
    expect(onError).toHaveBeenCalledWith("script-load-failed");
    expect(scripts()).toHaveLength(0);

    const fake = install();
    await user.click(getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(fake.render).toHaveBeenCalledTimes(1));
    expect(container.querySelector(".kapi-turnstile__message")).toBeNull();
  });

  it("removes the widget on unmount", async () => {
    const fake = install();
    const { unmount } = renderKapi(<KapiTurnstile siteKey="site" />);
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    unmount();
    expect(fake.remove).toHaveBeenCalledWith("w1");
  });

  it("follows the kapi theme by default and re-renders when it changes", async () => {
    const fake = install();
    const onExpire = vi.fn();
    const { rerender } = renderKapi(<KapiTurnstile siteKey="site" onExpire={onExpire} />, {
      withTheme: true
    });
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    expect(fake.options()[0]!.theme).toBe("light");
    rerender(<KapiTurnstile siteKey="site" theme="dark" onExpire={onExpire} />);
    await waitFor(() => expect(fake.render).toHaveBeenCalledTimes(2));
    expect(fake.options()[1]!.theme).toBe("dark");
    expect(fake.remove).toHaveBeenCalledWith("w1");
  });

  it("takes the theme from the active kapi scheme", async () => {
    const fake = install();
    document.documentElement.removeAttribute("data-theme");
    window.localStorage.setItem("kapi:theme", "dark");
    renderKapi(<KapiTurnstile siteKey="site" />, { withTheme: true });
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    expect(fake.options().at(-1)!.theme).toBe("dark");
    window.localStorage.removeItem("kapi:theme");
  });

  it("reserves its height and lets the labels be overridden", async () => {
    const fake = install();
    const { container } = renderKapi(
      <KapiTurnstile siteKey="site" labels={{ expired: "Venció" }} id="t" className="mine" />
    );
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    expect(container.querySelector<HTMLElement>(".kapi-turnstile__widget")!.style.minHeight).toBe("65px");
    act(() => void fake.options()[0]!["expired-callback"]!());
    expect(container.querySelector(".kapi-turnstile__message")!.textContent).toBe("Venció");
    expect(container.querySelector("#t.mine")).not.toBeNull();
  });

  it("has no accessibility violations", async () => {
    const fake = install();
    const { container } = renderKapi(<KapiTurnstile siteKey="site" />);
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    act(() => void fake.options()[0]!["expired-callback"]!());
    expect(await axe(container)).toHaveNoViolations();
  });
});
