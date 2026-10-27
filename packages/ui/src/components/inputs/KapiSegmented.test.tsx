import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSegmented, type KapiSegmentedItem } from "./KapiSegmented";

const items: KapiSegmentedItem[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const Owner = ({ variant }: { variant?: "text" | "icon" }) => {
  const [value, setValue] = useState("todos");
  return (
    <KapiSegmented
      items={items.map((i) => ({ ...i, icon: <span>·</span> }))}
      value={value}
      onChange={setValue}
      variant={variant}
      aria-label="Estado"
    />
  );
};

describe("KapiSegmented (DOM)", () => {
  it("es un radiogroup nombrado con el valor actual marcado", () => {
    renderKapi(<Owner />);
    expect(screen.getByRole("radiogroup", { name: "Estado" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("aria-checked", "false");
  });

  // Sin el espacio entre label y número, el nombre accesible sale pegado («Alumnos4760») y un lector
  // de pantalla lo lee como una sola palabra. KapiTabs ya lo resuelve igual.
  it("el contador queda separado del label en el nombre accesible", () => {
    renderKapi(
      <KapiSegmented
        aria-label="Conjunto"
        value="alumnos"
        onChange={() => {}}
        items={[
          { id: "alumnos", label: "Alumnos", count: 4760 },
          { id: "docentes", label: "Docentes", count: 14760 }
        ]}
      />
    );
    expect(screen.getByRole("radio", { name: "Alumnos 4760" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Docentes 14.760" })).toBeInTheDocument();
  });

  it("roving tabindex: sólo el marcado entra al orden de tabulación", async () => {
    const { user } = renderKapi(<Owner />);
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveFocus();
  });

  it("flechas (con vuelta), Home y End mueven selección y foco", async () => {
    const { user } = renderKapi(<Owner />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{End}");
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveAttribute("aria-checked", "true");
  });

  it("click selecciona", async () => {
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("radio", { name: "Bajas" }));
    expect(screen.getByRole("radio", { name: "Bajas" })).toHaveAttribute("aria-checked", "true");
  });

  it("variante icon: los radios se nombran por su label y navegan igual", async () => {
    const { user, container } = renderKapi(<Owner variant="icon" />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Activos" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Owner />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
