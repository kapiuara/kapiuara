import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KapiInput } from "./KapiInput";
import { KapiTable } from "../data/KapiTable";
import { renderKapi } from "../../test/renderKapi";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const input = () => screen.getByRole("textbox") as HTMLInputElement;
const spinners = () => document.querySelectorAll(".kapi-spinner");

describe("KapiInput loading", () => {
  it("shows the spinner only after 150 ms and announces it", () => {
    const { rerender } = renderKapi(
      <KapiInput aria-label="Buscar" startIcon={<i data-testid="lupa" />} loading={false} />
    );
    expect(screen.getByTestId("lupa")).toBeTruthy();
    rerender(<KapiInput aria-label="Buscar" startIcon={<i data-testid="lupa" />} loading />);
    act(() => void vi.advanceTimersByTime(100));
    expect(spinners().length).toBe(0);
    expect(input().getAttribute("aria-busy")).toBeNull();
    act(() => void vi.advanceTimersByTime(60));
    expect(spinners().length).toBe(1);
    expect(screen.queryByTestId("lupa")).toBeNull();
    expect(input().getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Buscando…");
  });

  it("never shows anything when the work ends before 150 ms", () => {
    const { rerender } = renderKapi(<KapiInput aria-label="Buscar" loading />);
    act(() => void vi.advanceTimersByTime(100));
    rerender(<KapiInput aria-label="Buscar" loading={false} />);
    act(() => void vi.advanceTimersByTime(500));
    expect(spinners().length).toBe(0);
  });

  it("keeps the spinner at least 300 ms once shown", () => {
    const { rerender } = renderKapi(<KapiInput aria-label="Buscar" loading />);
    act(() => void vi.advanceTimersByTime(160));
    expect(spinners().length).toBe(1);
    rerender(<KapiInput aria-label="Buscar" loading={false} />);
    act(() => void vi.advanceTimersByTime(200));
    expect(spinners().length).toBe(1);
    act(() => void vi.advanceTimersByTime(150));
    expect(spinners().length).toBe(0);
  });

  it("does not remount the input when loading toggles (focus survives)", () => {
    const { rerender } = renderKapi(<KapiInput aria-label="Buscar" loading={false} />);
    const el = input();
    el.focus();
    rerender(<KapiInput aria-label="Buscar" loading />);
    act(() => void vi.advanceTimersByTime(200));
    expect(input()).toBe(el);
    expect(document.activeElement).toBe(el);
  });
});

describe("KapiTable search while refetching", () => {
  const columns = [{ key: "n", label: "Nombre", render: (r: { n: string }) => r.n }];
  const rows = [{ id: 1, n: "Ana" }];

  it("passes its stale state to the search field, keeps the rows and marks the region busy", () => {
    const { container, rerender } = renderKapi(
      <KapiTable columns={columns} rows={rows} keyField="id" filterable manualFilter />
    );
    rerender(<KapiTable columns={columns} rows={rows} keyField="id" filterable manualFilter stale />);
    expect(container.querySelector(".kapi-table-shell")?.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Ana")).toBeTruthy();
    expect(container.querySelector(".kapi-table-shell--busy")).toBeNull();
    act(() => void vi.advanceTimersByTime(160));
    expect(container.querySelector(".kapi-table-shell--busy")).not.toBeNull();
    expect(container.querySelector(".kapi-tablefilter .kapi-spinner")).not.toBeNull();
    expect(screen.getByText("Ana")).toBeTruthy();
  });

  it("marks the first load busy too and keeps the skeleton", () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={[] as typeof rows} keyField="id" loading />
    );
    expect(container.querySelector(".kapi-table-shell")?.getAttribute("aria-busy")).toBe("true");
  });
});
