import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { DEFAULT_SAVE_STATUS_LABELS, KapiSaveStatus, type KapiSaveStatusProps } from "./KapiSaveStatus";

const NOW = new Date("2026-03-12T10:00:00Z");
const FIVE_MINUTES_AGO = new Date("2026-03-12T09:55:00Z");

const render = (props: KapiSaveStatusProps) => renderKapi(<KapiSaveStatus {...props} />);
const icon = (container: HTMLElement) => container.querySelector(".kapi-save-status__icon");

describe("KapiSaveStatus", () => {
  it("is a polite live region that never takes focus", () => {
    render({ status: "saving" });
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).not.toHaveAttribute("tabindex");
    expect(region.ownerDocument.activeElement).toBe(region.ownerDocument.body);
  });

  it("idle keeps the live region mounted and draws nothing", () => {
    const { container } = render({ status: "idle" });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(icon(container)).toBeNull();
  });

  it("saving draws the library spinner and its text", () => {
    const { container } = render({ status: "saving" });
    expect(screen.getByRole("status")).toHaveTextContent("Guardando…");
    expect(icon(container)).toHaveClass("kapi-spinner", "kapi-spinner--xs");
    expect(icon(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("saved draws a check and its text", () => {
    const { container } = render({ status: "saved" });
    expect(screen.getByRole("status")).toHaveTextContent("Guardado");
    expect(icon(container)).toHaveClass("lucide-check");
    expect(container.querySelector("time")).toBeNull();
  });

  it("saved shows the relative time of savedAt against a fixed now", () => {
    const { container } = render({ status: "saved", savedAt: FIVE_MINUTES_AGO, now: NOW });
    expect(screen.getByRole("status")).toHaveTextContent("Guardado hace 5 minutos");
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("hace 5 minutos");
    expect(time).toHaveAttribute("datetime", "2026-03-12T09:55:00.000Z");
  });

  it("accepts savedAt as a timestamp", () => {
    render({ status: "saved", savedAt: FIVE_MINUTES_AGO.getTime(), now: NOW });
    expect(screen.getByRole("status")).toHaveTextContent("Guardado hace 5 minutos");
  });

  it("only saved shows the time", () => {
    const { container } = render({ status: "saving", savedAt: FIVE_MINUTES_AGO, now: NOW });
    expect(container.querySelector("time")).toBeNull();
  });

  it("error draws an alert icon, its text in the danger tone and the retry button, which calls onRetry", async () => {
    const onRetry = vi.fn();
    const { container, user } = render({ status: "error", onRetry });
    const region = screen.getByRole("status");
    expect(region).toHaveTextContent("No se pudo guardar");
    expect(region).toHaveClass("kapi-save-status--error");
    expect(icon(container)).toHaveClass("lucide-circle-alert");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("error without onRetry draws no button", () => {
    render({ status: "error" });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("the retry button only exists in error", () => {
    render({ status: "offline", onRetry: vi.fn() });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offline draws a cloud-off icon and its text", () => {
    const { container } = render({ status: "offline" });
    expect(screen.getByRole("status")).toHaveTextContent("Sin conexión: se guarda cuando vuelvas");
    expect(icon(container)).toHaveClass("lucide-cloud-off");
  });

  it("takes its copy from labels", () => {
    render({ status: "error", onRetry: vi.fn(), labels: { error: "Falló", retry: "Otra vez" } });
    expect(screen.getByRole("status")).toHaveTextContent("Falló");
    expect(screen.getByRole("button", { name: "Otra vez" })).toBeInTheDocument();
    expect(DEFAULT_SAVE_STATUS_LABELS.saving).toBe("Guardando…");
  });

  it("passes native attributes and classNames per part, keeping its own role", () => {
    const { container } = renderKapi(
      <KapiSaveStatus
        status="saved"
        savedAt={FIVE_MINUTES_AGO}
        now={NOW}
        id="draft"
        className="mine"
        classNames={{ text: "my-text", time: "my-time" }}
      />
    );
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("id", "draft");
    expect(region).toHaveClass("kapi-save-status", "kapi-save-status--saved", "mine");
    expect(container.querySelector(".kapi-save-status__text")).toHaveClass("my-text");
    expect(container.querySelector(".kapi-save-status__time")).toHaveClass("my-time");
  });

  it.each(["idle", "saving", "saved", "error", "offline"] as const)(
    "%s has no axe violations",
    async (status) => {
      const { container } = render({ status, savedAt: FIVE_MINUTES_AGO, now: NOW, onRetry: vi.fn() });
      expect(await axe(container)).toHaveNoViolations();
    }
  );
});
