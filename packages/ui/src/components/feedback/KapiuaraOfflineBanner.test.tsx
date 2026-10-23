import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraOfflineBanner, DEFAULT_OFFLINE_BANNER_LABELS } from "./KapiuaraOfflineBanner";

const { offline: OFFLINE, restored: RESTORED } = DEFAULT_OFFLINE_BANNER_LABELS;

let onLine = true;

beforeEach(() => {
  vi.useFakeTimers();
  onLine = true;
  vi.spyOn(window.navigator, "onLine", "get").mockImplementation(() => onLine);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const goOffline = () =>
  act(() => {
    onLine = false;
    window.dispatchEvent(new Event("offline"));
  });
const goOnline = () =>
  act(() => {
    onLine = true;
    window.dispatchEvent(new Event("online"));
  });

describe("KapiuaraOfflineBanner (DOM)", () => {
  it("con conexión no renderiza nada", () => {
    renderKapiuara(<KapiuaraOfflineBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("forceOffline muestra el aviso; al soltarlo avisa el restablecimiento y lo oculta tras restoredDuration", () => {
    const { rerender } = renderKapiuara(<KapiuaraOfflineBanner forceOffline restoredDuration={1500} />);
    expect(screen.getByRole("status")).toHaveTextContent(OFFLINE);

    rerender(<KapiuaraOfflineBanner forceOffline={false} restoredDuration={1500} />);
    expect(screen.getByRole("status")).toHaveTextContent(RESTORED);

    act(() => vi.advanceTimersByTime(1499));
    expect(screen.getByRole("status")).toHaveTextContent(RESTORED);
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("sigue los eventos reales offline/online de la ventana", () => {
    renderKapiuara(<KapiuaraOfflineBanner />);
    goOffline();
    expect(screen.getByRole("status")).toHaveTextContent(OFFLINE);
    goOnline();
    expect(screen.getByRole("status")).toHaveTextContent(RESTORED);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("con showRestored={false} se oculta apenas vuelve la conexión", () => {
    renderKapiuara(<KapiuaraOfflineBanner showRestored={false} />);
    goOffline();
    expect(screen.getByRole("status")).toBeInTheDocument();
    goOnline();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
