import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect } from "../inputs/KapiSelect";
import { KapiMenuButton } from "./KapiMenuButton";
import { KapiPopover } from "./KapiPopover";

const Panel = ({ onClose, onPick }: { onClose: () => void; onPick: (value: string | null) => void }) => {
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchor}>Filtrar</button>
      <button>Afuera</button>
      <KapiPopover open anchorRef={anchor} onClose={onClose} aria-label="Filtro">
        <KapiSelect aria-label="Estado" options={[{ value: "a", label: "Activo" }]} onChange={onPick} />
        <KapiMenuButton label="Más" items={[{ label: "Copiar", onClick: () => onPick("copiar") }]} />
      </KapiPopover>
    </>
  );
};

describe("una capa abierta desde adentro de un popover", () => {
  const setup = () => {
    const onClose = vi.fn();
    const onPick = vi.fn();
    renderKapi(<Panel onClose={onClose} onPick={onPick} />);
    return { onClose, onPick, user: userEvent.setup() };
  };

  it("elegir en el menú de un select no cierra el popover", async () => {
    const { onClose, onPick, user } = setup();
    await user.click(screen.getByRole("combobox", { name: "Estado" }));
    await user.click(screen.getByRole("option", { name: "Activo" }));
    expect(onPick).toHaveBeenCalledWith("a");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("tampoco elegir en un menú de acciones", async () => {
    const { onClose, onPick, user } = setup();
    await user.click(screen.getByRole("button", { name: "Más" }));
    await user.click(screen.getByRole("menuitem", { name: "Copiar" }));
    expect(onPick).toHaveBeenCalledWith("copiar");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("un clic afuera de los dos cierra los dos", async () => {
    const { onClose, user } = setup();
    await user.click(screen.getByRole("combobox", { name: "Estado" }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onClose).toHaveBeenCalledWith("outside");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
