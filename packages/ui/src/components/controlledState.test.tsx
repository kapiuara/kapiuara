import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { KapiHeatmap } from "./data/KapiHeatmap";
import { KapiLineChart } from "./data/KapiLineChart";
import { KapiCalendar } from "./inputs/KapiCalendar";
import { KapiCuitInput, KapiDniInput } from "./inputs/KapiMaskedInput";
import { KapiTagInput } from "./inputs/KapiTagInput";
import { KapiContextPanel } from "./navigation/KapiContextPanel";

/*
 * Pares controlado / sin controlar de los componentes que pasaron a `useControllableState` y no
 * tenían los dos lados cubiertos. Pasan antes y después de la migración: son el ancla de regresión.
 */

describe("KapiDniInput / KapiCuitInput: controlado", () => {
  it("DNI controlado sin actualizar value: queda quieto y avisa los dígitos", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(<KapiDniInput label="DNI" value="1234" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "DNI" });
    expect(input).toHaveValue("1.234");
    await user.type(input, "5");
    expect(onValueChange).toHaveBeenLastCalledWith("12345");
    expect(input).toHaveValue("1.234");
  });

  it("CUIT sin controlar: defaultValue arranca y tipear cambia; controlado queda quieto", async () => {
    const onValueChange = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiCuitInput label="CUIT" defaultValue="2012345678" onValueChange={onValueChange} />
    );
    const input = screen.getByRole("textbox", { name: "CUIT" });
    expect(input).toHaveValue("20-12345678");
    await user.type(input, "6");
    expect(input).toHaveValue("20-12345678-6");
    expect(onValueChange).toHaveBeenLastCalledWith("20123456786", true);
    unmount();

    const onControlled = vi.fn();
    const r = renderKapi(<KapiCuitInput label="CUIT" value="2012345678" onValueChange={onControlled} />);
    const fixed = screen.getByRole("textbox", { name: "CUIT" });
    await r.user.type(fixed, "6");
    expect(onControlled).toHaveBeenLastCalledWith("20123456786", true);
    expect(fixed).toHaveValue("20-12345678");
  });
});

describe("KapiTagInput: controlado sin actualizar", () => {
  it("queda quieto y avisa la lista nueva", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiTagInput aria-label="Códigos" value={["A1"]} onChange={onChange} />);
    await user.type(screen.getByRole("textbox"), "B2{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(["A1", "B2"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("KapiCalendar: mes controlado y sin controlar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 21) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("controlado sin actualizar month: la flecha avisa pero el mes no se mueve", async () => {
    const onMonthChange = vi.fn();
    const { user } = renderKapi(<KapiCalendar month={new Date(2026, 9, 1)} onMonthChange={onMonthChange} />);
    await user.click(screen.getByRole("button", { name: "Mes siguiente" }));
    expect(onMonthChange).toHaveBeenCalledTimes(1);
    expect((onMonthChange.mock.calls[0]![0] as Date).getMonth()).toBe(10);
    expect(screen.getByRole("grid", { name: "octubre 2026" })).toBeInTheDocument();
  });

  it("sin controlar: defaultMonth arranca y la flecha cambia el mes", async () => {
    const { user } = renderKapi(<KapiCalendar defaultMonth={new Date(2026, 9, 1)} />);
    await user.click(screen.getByRole("button", { name: "Mes siguiente" }));
    expect(screen.getByRole("grid", { name: "noviembre 2026" })).toBeInTheDocument();
  });
});

describe("KapiContextPanel: plegado controlado y sin controlar", () => {
  const sections = [{ id: "nav", label: "Secciones", items: [{ id: "legajo", label: "Legajo" }] }];

  it("sin controlar: plegar cambia el estado y avisa", async () => {
    const onCollapsedChange = vi.fn();
    const { user } = renderKapi(
      <KapiContextPanel title="Alumno" sections={sections} onCollapsedChange={onCollapsedChange} />
    );
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Desplegar panel" })).toBeInTheDocument();
  });

  it("controlado sin actualizar collapsed: avisa y queda desplegado", async () => {
    const onCollapsedChange = vi.fn();
    const { user } = renderKapi(
      <KapiContextPanel
        title="Alumno"
        sections={sections}
        collapsed={false}
        onCollapsedChange={onCollapsedChange}
      />
    );
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Plegar panel" })).toBeInTheDocument();
  });
});

describe("Vista de gráficos (KapiLineChart, KapiHeatmap): controlada y sin controlar", () => {
  const line = (props: Partial<Parameters<typeof KapiLineChart>[0]>) => (
    <KapiLineChart
      categories={["Marzo", "Abril"]}
      series={[{ id: "a", label: "Inscriptos", values: [1, 2] }]}
      title="Tendencia"
      {...props}
    />
  );
  const heat = (props: Partial<Parameters<typeof KapiHeatmap>[0]>) => (
    <KapiHeatmap
      rows={["Lunes"]}
      columns={["Mañana", "Tarde"]}
      values={[[1, 2]]}
      title="Ocupación"
      {...props}
    />
  );

  it.each([
    ["KapiLineChart", line],
    ["KapiHeatmap", heat]
  ] as const)("%s sin controlar: elegir Tabla cambia la vista y avisa", async (_, ui) => {
    const onViewChange = vi.fn();
    const { user } = renderKapi(ui({ onViewChange }));
    expect(screen.queryByRole("table")).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(onViewChange).toHaveBeenCalledWith("table");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it.each([
    ["KapiLineChart", line],
    ["KapiHeatmap", heat]
  ] as const)("%s controlado sin actualizar view: avisa y no cambia", async (_, ui) => {
    const onViewChange = vi.fn();
    const { user } = renderKapi(ui({ view: "chart", onViewChange }));
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(onViewChange).toHaveBeenCalledWith("table");
    expect(screen.queryByRole("table")).toBeNull();
  });
});
