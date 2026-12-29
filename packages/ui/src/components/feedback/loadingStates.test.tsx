import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPagination } from "../data/KapiPagination";
import { KapiTable } from "../data/KapiTable";
import { KapiDescriptionList } from "../display/KapiDescriptionList";
import { KapiStat } from "../display/KapiStat";
import { KapiGrid } from "../layout/KapiGrid";
import { KapiFormSkeleton } from "./KapiFormSkeleton";
import { KapiSkeleton } from "./KapiSkeleton";

const bars = (root: Element) => root.querySelectorAll(".kapi-sk").length;
const columns = [{ key: "name" as const, label: "Nombre" }];
const page = { page: 1, pageSize: 20, onPageChange: vi.fn() };

describe("skeletons with reduced motion", () => {
  it("nothing keeps the shimmer running: the general rule stops it", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/kapi.css"), "utf8");
    const reduced = css.slice(0, css.indexOf('.kapi[data-motion="reduced"] .kapi-btn:active'));
    expect(reduced).toContain("kapi-spinner");
    expect(reduced).not.toMatch(/\.kapi-sk\s*\{/);
  });
});

describe("KapiSkeleton inline", () => {
  it("sits in the text line, so the line keeps its height", () => {
    const { container } = renderKapi(<KapiSkeleton inline width={80} />);
    expect(container.querySelector(".kapi-sk")).toHaveClass("kapi-sk--inline");
  });
});

describe("KapiTable while loading", () => {
  it("does not claim «0–0 de 0» before the first page arrives", () => {
    const { container } = renderKapi(
      <KapiTable<{ id: string; name: string }>
        columns={columns}
        rows={[]}
        loading
        pagination={{ ...page, total: 0 }}
      />
    );
    const foot = container.querySelector('[data-slot="table-pagination"]')!;
    expect(foot).not.toHaveTextContent("0–0");
    expect(foot).not.toHaveTextContent("1 / 1");
    expect(bars(foot)).toBe(2);
  });

  it("keeps the range when the total is already known, and «0–0» for an empty result", () => {
    const table = (loading: boolean, total: number) => (
      <KapiTable<{ id: string; name: string }>
        columns={columns}
        rows={[]}
        loading={loading}
        pagination={{ ...page, total }}
      />
    );
    const { container, rerender } = renderKapi(table(true, 42));
    const foot = () => container.querySelector('[data-slot="table-pagination"]')!;
    expect(foot()).toHaveTextContent("1–20 de 42");
    rerender(table(false, 0));
    expect(foot()).toHaveTextContent("0–0 de 0");
  });

  it("draws only the rows the known page has", () => {
    const { container } = renderKapi(
      <KapiTable<{ id: string; name: string }>
        columns={columns}
        rows={[]}
        loading
        pagination={{ ...page, page: 3, total: 43 }}
      />
    );
    expect(container.querySelectorAll("tbody tr")).toHaveLength(3);
  });
});

it("KapiPagination loading hides an unknown total", () => {
  const { container } = renderKapi(<KapiPagination {...page} total={0} loading />);
  expect(container).not.toHaveTextContent("0–0");
  expect(container.querySelector("nav")).toHaveAttribute("aria-busy", "true");
});

describe("KapiStat loading", () => {
  it("keeps the label and replaces value and note", () => {
    const { container } = renderKapi(<KapiStat label="Inscriptos" value={0} note="+3 hoy" loading />);
    expect(container).toHaveTextContent(/^Inscriptos$/);
    expect(bars(container)).toBe(2);
    expect(container.querySelector(".kapi-statcard")).toHaveAttribute("aria-busy", "true");
  });

  it("is not busy by default", () => {
    const { container } = renderKapi(<KapiStat label="Inscriptos" value={12} />);
    expect(bars(container)).toBe(0);
    expect(container.querySelector(".kapi-statcard")).not.toHaveAttribute("aria-busy");
  });
});

it("KapiDescriptionList loading keeps the labels and replaces the values", () => {
  const items = [
    { label: "Carrera", value: "Medicina" },
    { label: "Sede", value: null }
  ];
  const { container } = renderKapi(<KapiDescriptionList items={items} loading />);
  expect(screen.getByText("Carrera")).toBeInTheDocument();
  expect(screen.queryByText("Medicina")).toBeNull();
  expect(container.querySelectorAll("dd .kapi-sk")).toHaveLength(2);
  expect(container.querySelector("dl")).toHaveAttribute("aria-busy", "true");
});

describe("KapiGrid stale", () => {
  it.each([{ responsive: false }, { responsive: true }, { columns: 12 }])(
    "dims what it shows and marks the grid busy (%o)",
    (props) => {
      const { container } = renderKapi(
        <KapiGrid {...props} stale>
          <p>Mesa 1</p>
        </KapiGrid>
      );
      const grid = container.querySelector(".kapi-gridx")!;
      expect(grid).toHaveClass("kapi-gridx--stale");
      expect(grid).toHaveAttribute("aria-busy", "true");
      expect(grid).toHaveTextContent("Mesa 1");
    }
  );

  it("changes nothing without the prop", () => {
    const { container } = renderKapi(<KapiGrid>x</KapiGrid>);
    expect(container.querySelector(".kapi-gridx")).not.toHaveAttribute("aria-busy");
    expect(container.querySelector(".kapi-gridx--stale")).toBeNull();
  });
});

describe("KapiFormSkeleton", () => {
  it("draws a label and a control per field, and one status for screen readers", async () => {
    const { container } = renderKapi(<KapiFormSkeleton fields={3} cols={2} className="own" />);
    expect(bars(container)).toBe(6);
    const root = screen.getByRole("status");
    expect(root).toHaveClass("own");
    expect(root).toHaveTextContent("Cargando…");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("falls back to one field for a nonsense count", () => {
    const { container } = renderKapi(<KapiFormSkeleton fields={0} />);
    expect(bars(container)).toBe(2);
  });
});
