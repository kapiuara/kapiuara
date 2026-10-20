import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyCheckCard } from "./CapyCheckCard";

const Harness = ({ onToggle, disabled }: { onToggle?: (v: boolean) => void; disabled?: boolean }) => {
  const [checked, setChecked] = useState(false);
  return (
    <CapyCheckCard
      label="Beca"
      description="Descuento del 50%"
      checked={checked}
      disabled={disabled}
      onChange={(e) => {
        onToggle?.(e.target.checked);
        setChecked(e.target.checked);
      }}
    />
  );
};

describe("CapyCheckCard (DOM)", () => {
  it("es un checkbox nombrado por toda la tarjeta (título + detalle)", () => {
    renderSuave(<Harness />);
    const box = screen.getByRole("checkbox", { name: /Beca/ });
    expect(box).toHaveAccessibleName("Beca Descuento del 50%");
    expect(box).not.toBeChecked();
  });

  it("click en cualquier parte de la tarjeta alterna y resalta", async () => {
    const onToggle = vi.fn();
    const { user, container } = renderSuave(<Harness onToggle={onToggle} />);
    await user.click(screen.getByText("Descuento del 50%"));
    expect(onToggle).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(container.querySelector(".capy-checkcard")).toHaveClass("capy-checkcard--on");
  });

  it("Space desde el teclado alterna", async () => {
    const onToggle = vi.fn();
    const { user } = renderSuave(<Harness onToggle={onToggle} />);
    await user.tab();
    expect(screen.getByRole("checkbox")).toHaveFocus();
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it("deshabilitada no alterna", async () => {
    const onToggle = vi.fn();
    const { user } = renderSuave(<Harness onToggle={onToggle} disabled />);
    await user.click(screen.getByText("Beca"));
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
