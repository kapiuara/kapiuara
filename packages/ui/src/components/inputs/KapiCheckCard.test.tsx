import { screen } from "@testing-library/react";
import { useState } from "react";
import { Calendar } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCheckCard } from "./KapiCheckCard";
import { KapiField } from "./KapiField";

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
        <KapiCheckCard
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
    <KapiCheckCard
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

describe("KapiCheckCard (DOM)", () => {
  it("es un checkbox nombrado por toda la tarjeta (título + detalle)", () => {
    renderKapi(<Harness />);
    const box = screen.getByRole("checkbox", { name: /Beca/ });
    expect(box).toHaveAccessibleName("Beca Descuento del 50%");
    expect(box).not.toBeChecked();
  });

  it("fuera de un KapiField, un id explícito llega al input (checkbox y radio)", () => {
    renderKapi(
      <>
        <KapiCheckCard id="cc-box" label="Beca" checked={false} onChange={() => {}} />
        <KapiCheckCard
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
    const { user, container } = renderKapi(<Harness onToggle={onToggle} />);
    await user.click(screen.getByText("Descuento del 50%"));
    expect(onToggle).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(container.querySelector(".kapi-checkcard")).toHaveClass("kapi-checkcard--on");
  });

  it("Space desde el teclado alterna", async () => {
    const onToggle = vi.fn();
    const { user } = renderKapi(<Harness onToggle={onToggle} />);
    await user.tab();
    expect(screen.getByRole("checkbox")).toHaveFocus();
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it("deshabilitada no alterna", async () => {
    const onToggle = vi.fn();
    const { user } = renderKapi(<Harness onToggle={onToggle} disabled />);
    await user.click(screen.getByText("Beca"));
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("icon: dibuja el ícono entre el control y el texto, decorativo (no cambia el nombre)", () => {
    const { container } = renderKapi(
      <KapiCheckCard
        type="radio"
        name="r"
        value="anual"
        label="Anual"
        description="Dos meses gratis"
        icon={<Calendar data-testid="ico" />}
        checked
        onChange={() => {}}
      />
    );
    const radio = screen.getByRole("radio");
    expect(radio).toHaveAccessibleName("Anual Dos meses gratis");
    const icon = container.querySelector(".kapi-checkcard__icon");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toContainElement(screen.getByTestId("ico"));
    const card = container.querySelector(".kapi-checkcard");
    expect(Array.from(card?.children ?? []).indexOf(icon as Element)).toBe(1);
    expect(card).toHaveClass("kapi-checkcard--on");
  });

  it("sin icon no dibuja el contenedor del ícono (como antes)", () => {
    const { container } = renderKapi(<KapiCheckCard label="Beca" checked={false} onChange={() => {}} />);
    expect(container.querySelector(".kapi-checkcard__icon")).toBeNull();
    expect(container.querySelector(".kapi-checkcard")?.children).toHaveLength(2);
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiCheckCard type=radio (DOM)", () => {
  it("son radios nativos agrupados por name, nombrados por la tarjeta", () => {
    renderKapi(<RadioHarness />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    radios.forEach((r) => expect(r).toHaveAttribute("name", "plan"));
    expect(screen.getByRole("radio", { name: "Anual Dos meses gratis" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /Mensual/ })).toBeChecked();
  });

  it("click en otra tarjeta la elige y mueve el resaltado", async () => {
    const onPick = vi.fn();
    const { user, container } = renderKapi(<RadioHarness onPick={onPick} />);
    await user.click(screen.getByText("Dos meses gratis"));
    expect(onPick).toHaveBeenLastCalledWith("anual");
    expect(screen.getByRole("radio", { name: /Anual/ })).toBeChecked();
    const cards = container.querySelectorAll(".kapi-checkcard");
    expect(cards[0]).not.toHaveClass("kapi-checkcard--on");
    expect(cards[1]).toHaveClass("kapi-checkcard--on");
    expect(cards[1]).toHaveClass("kapi-checkcard--radio");
  });

  it("flechas mueven la elección como un grupo de radios nativo (un solo tab stop)", async () => {
    const onPick = vi.fn();
    const { user } = renderKapi(<RadioHarness onPick={onPick} />);
    await user.tab();
    expect(screen.getByRole("radio", { name: /Mensual/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(onPick).toHaveBeenLastCalledWith("anual");
    expect(screen.getByRole("radio", { name: /Anual/ })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(onPick).toHaveBeenLastCalledWith("mensual");
  });

  it("invalid marca aria-invalid; dentro de un KapiField toma ayuda y obligatorio sin robar el id", () => {
    const { rerender } = renderKapi(<RadioHarness invalid />);
    screen.getAllByRole("radio").forEach((r) => expect(r).toHaveAttribute("aria-invalid", "true"));
    rerender(
      <KapiField label="Plan" help="Elige uno" invalid required>
        <KapiCheckCard type="radio" name="p" value="a" label="A" checked={false} onChange={() => {}} />
      </KapiField>
    );
    const radio = screen.getByRole("radio", { name: "A" });
    expect(radio).toHaveAttribute("aria-invalid", "true");
    expect(radio).toHaveAttribute("aria-required", "true");
    expect(radio).toHaveAccessibleDescription("Elige uno");
    expect(radio.id).toBe("");
  });

  it("name lleva el valor elegido al FormData", async () => {
    const { user, container } = renderKapi(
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
    const { user } = renderKapi(
      <KapiCheckCard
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
    const { container } = renderKapi(<RadioHarness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
