import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraCheckCard } from "./KapiuaraCheckCard";
import { KapiuaraField } from "./KapiuaraField";

const PLANS = [
  { value: "mensual", label: "Mensual", description: "Se renueva cada mes" },
  { value: "anual", label: "Anual", description: "Dos meses gratis" },
  { value: "unico", label: "Pago único", description: "Sin renovación" }
];

const RadioHarness = ({ onPick, invalid }: { onPick?: (v: string) => void; invalid?: boolean }) => {
  const [plan, setPlan] = useState("mensual");
  return (
    <div role="radiogroup" aria-label="Plan">
      {PLANS.map((p) => (
        <KapiuaraCheckCard
          key={p.value}
          type="radio"
          name="plan"
          value={p.value}
          label={p.label}
          description={p.description}
          checked={plan === p.value}
          invalid={invalid}
          onChange={(e) => {
            onPick?.(e.target.value);
            setPlan(e.target.value);
          }}
        />
      ))}
    </div>
  );
};

const Harness = ({ onToggle, disabled }: { onToggle?: (v: boolean) => void; disabled?: boolean }) => {
  const [checked, setChecked] = useState(false);
  return (
    <KapiuaraCheckCard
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

describe("KapiuaraCheckCard (DOM)", () => {
  it("es un checkbox nombrado por toda la tarjeta (título + detalle)", () => {
    renderKapiuara(<Harness />);
    const box = screen.getByRole("checkbox", { name: /Beca/ });
    expect(box).toHaveAccessibleName("Beca Descuento del 50%");
    expect(box).not.toBeChecked();
  });

  it("fuera de un KapiuaraField, un id explícito llega al input (checkbox y radio)", () => {
    renderKapiuara(
      <>
        <KapiuaraCheckCard id="cc-box" label="Beca" checked={false} onChange={() => {}} />
        <KapiuaraCheckCard
          id="cc-radio"
          type="radio"
          name="p"
          value="a"
          label="Anual"
          checked={false}
          onChange={() => {}}
        />
      </>
    );
    expect(screen.getByRole("checkbox", { name: "Beca" })).toHaveAttribute("id", "cc-box");
    expect(screen.getByRole("radio", { name: "Anual" })).toHaveAttribute("id", "cc-radio");
  });

  it("click en cualquier parte de la tarjeta alterna y resalta", async () => {
    const onToggle = vi.fn();
    const { user, container } = renderKapiuara(<Harness onToggle={onToggle} />);
    await user.click(screen.getByText("Descuento del 50%"));
    expect(onToggle).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(container.querySelector(".kapiuara-checkcard")).toHaveClass("kapiuara-checkcard--on");
  });

  it("Space desde el teclado alterna", async () => {
    const onToggle = vi.fn();
    const { user } = renderKapiuara(<Harness onToggle={onToggle} />);
    await user.tab();
    expect(screen.getByRole("checkbox")).toHaveFocus();
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it("deshabilitada no alterna", async () => {
    const onToggle = vi.fn();
    const { user } = renderKapiuara(<Harness onToggle={onToggle} disabled />);
    await user.click(screen.getByText("Beca"));
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiuaraCheckCard type=radio (DOM)", () => {
  it("son radios nativos agrupados por name, nombrados por la tarjeta", () => {
    renderKapiuara(<RadioHarness />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    radios.forEach((r) => expect(r).toHaveAttribute("name", "plan"));
    expect(screen.getByRole("radio", { name: "Anual Dos meses gratis" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /Mensual/ })).toBeChecked();
  });

  it("click en otra tarjeta la elige y mueve el resaltado", async () => {
    const onPick = vi.fn();
    const { user, container } = renderKapiuara(<RadioHarness onPick={onPick} />);
    await user.click(screen.getByText("Dos meses gratis"));
    expect(onPick).toHaveBeenLastCalledWith("anual");
    expect(screen.getByRole("radio", { name: /Anual/ })).toBeChecked();
    const cards = container.querySelectorAll(".kapiuara-checkcard");
    expect(cards[0]).not.toHaveClass("kapiuara-checkcard--on");
    expect(cards[1]).toHaveClass("kapiuara-checkcard--on");
    expect(cards[1]).toHaveClass("kapiuara-checkcard--radio");
  });

  it("flechas mueven la elección como un grupo de radios nativo (un solo tab stop)", async () => {
    const onPick = vi.fn();
    const { user } = renderKapiuara(<RadioHarness onPick={onPick} />);
    await user.tab();
    expect(screen.getByRole("radio", { name: /Mensual/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(onPick).toHaveBeenLastCalledWith("anual");
    expect(screen.getByRole("radio", { name: /Anual/ })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(onPick).toHaveBeenLastCalledWith("mensual");
  });

  it("invalid marca aria-invalid; dentro de un KapiuaraField toma ayuda y obligatorio sin robar el id", () => {
    const { rerender } = renderKapiuara(<RadioHarness invalid />);
    screen.getAllByRole("radio").forEach((r) => expect(r).toHaveAttribute("aria-invalid", "true"));
    rerender(
      <KapiuaraField label="Plan" help="Elige uno" status="err" required>
        <KapiuaraCheckCard type="radio" name="p" value="a" label="A" checked={false} onChange={() => {}} />
      </KapiuaraField>
    );
    const radio = screen.getByRole("radio", { name: "A" });
    expect(radio).toHaveAttribute("aria-invalid", "true");
    expect(radio).toHaveAttribute("aria-required", "true");
    expect(radio).toHaveAccessibleDescription("Elige uno");
    expect(radio.id).toBe("");
  });

  it("name lleva el valor elegido al FormData", async () => {
    const { user, container } = renderKapiuara(
      <form>
        <RadioHarness />
      </form>
    );
    const form = () => new FormData(container.querySelector("form")!);
    expect(form().get("plan")).toBe("mensual");
    await user.click(screen.getByText("Pago único"));
    expect(form().get("plan")).toBe("unico");
  });

  it("required y onBlur llegan al input; ref apunta al input", async () => {
    const onBlur = vi.fn();
    const ref = { current: null as HTMLInputElement | null };
    const { user } = renderKapiuara(
      <KapiuaraCheckCard
        type="radio"
        name="x"
        value="1"
        label="Uno"
        checked={false}
        onChange={() => {}}
        required
        onBlur={onBlur}
        ref={ref}
      />
    );
    const radio = screen.getByRole("radio");
    expect(radio).toBeRequired();
    expect(ref.current).toBe(radio);
    await user.tab();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<RadioHarness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
