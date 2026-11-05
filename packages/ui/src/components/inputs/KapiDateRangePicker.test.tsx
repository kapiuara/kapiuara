import { screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDateRangePicker, type KapiDateRange } from "./KapiDateRangePicker";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";

// Keyboard on the grid, Escape and axe live in KapiDatePicker.test.tsx; this file covers the rest.
// Only `Date` is faked (fixed "today"), timers stay real for user-event.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 9, 21, 10, 0));
});
afterEach(() => vi.useRealTimers());

const Owner = ({
  initial = { from: null, to: null },
  onChange,
  disabled
}: {
  initial?: KapiDateRange;
  onChange?: (r: KapiDateRange) => void;
  disabled?: boolean;
}) => {
  const [value, setValue] = useState<KapiDateRange>(initial);
  return (
    <>
      <KapiDateRangePicker
        aria-label="Período"
        value={value}
        disabled={disabled}
        onChange={(r) => {
          setValue(r);
          onChange?.(r);
        }}
      />
      <button type="button">Afuera</button>
    </>
  );
};

const toggle = () => screen.getByRole("button", { name: "Abrir selector" });
const field = () => screen.getByRole("textbox", { name: "Período" });
const day = (name: string) => screen.getByRole("gridcell", { name });

describe("KapiDateRangePicker (DOM)", () => {
  it("el botón refleja aria-expanded y la pista anuncia qué punta se elige", async () => {
    const { user } = renderKapi(<Owner />);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Elige la fecha de inicio")).toHaveAttribute("aria-live", "polite");
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(screen.getByText("Elige la fecha de fin")).toBeInTheDocument();
  });

  it("con el mouse, dos clicks en cualquier orden forman el rango ordenado y cierran", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("viernes 23 de octubre de 2026"));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(day("lunes 12 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 9, 12), to: new Date(2026, 9, 23) });
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(field()).toHaveValue("12/10/2026 – 23/10/2026");
    expect(field()).toHaveFocus();
  });

  it("cerrar con sólo el inicio elegido (click afuera) vuelve al último rango", async () => {
    const onChange = vi.fn();
    const initial = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) };
    const { user } = renderKapi(<Owner initial={initial} onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("martes 20 de octubre de 2026"));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue("01/10/2026 – 05/10/2026");
  });

  it("tipear un rango lo emite al salir del campo; texto inválido vuelve al anterior", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.type(field(), "0110202610102026");
    expect(field()).toHaveValue("01/10/2026 – 10/10/2026");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 1), to: new Date(2026, 9, 10) });
    await user.clear(field());
    await user.type(field(), "99");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(field()).toHaveValue("01/10/2026 – 10/10/2026");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("Borrar vacía el rango y cierra", async () => {
    const onChange = vi.fn();
    const initial = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) };
    const { user } = renderKapi(<Owner initial={initial} onChange={onChange} />);
    await user.click(toggle());
    await user.click(screen.getByRole("button", { name: "Borrar" }));
    expect(onChange).toHaveBeenCalledWith({ from: null, to: null });
    expect(field()).toHaveValue("");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("deshabilitado no abre", async () => {
    const { user } = renderKapi(<Owner disabled />);
    expect(field()).toBeDisabled();
    expect(toggle()).toBeDisabled();
    await user.click(toggle());
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });
});

/* PUNTA ABIERTA. El pedido real era filtrar por fecha desde solamente, por fecha hasta solamente,
   o por las dos, y eso no depende de una vista: es del componente. Acá se afirma que los cuatro
   estados se alcanzan y se distinguen por los dos canales (calendario y teclado), sin ninguna prop
   que haya que acordarse de encender. */

const openEndBtn = () => screen.getByRole("button", { name: "Desde esta fecha" });
const openStartBtn = () => screen.getByRole("button", { name: "Hasta esta fecha" });
const outside = () => screen.getByRole("button", { name: "Afuera" });

describe("KapiDateRangePicker con punta abierta", () => {
  it("el pie ofrece las dos puntas recién cuando hay un día elegido", async () => {
    const { user } = renderKapi(<Owner />);
    await user.click(toggle());
    expect(screen.queryByRole("button", { name: "Desde esta fecha" })).not.toBeInTheDocument();
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(openEndBtn()).toBeInTheDocument();
    expect(openStartBtn()).toBeInTheDocument();
  });

  it("«Desde esta fecha» emite sólo el desde, el campo lo muestra y cierra", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("jueves 15 de octubre de 2026"));
    await user.click(openEndBtn());
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 9, 15), to: null });
    expect(field()).toHaveValue("15/10/2026 –");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(field()).toHaveFocus();
  });

  it("«Hasta esta fecha» emite sólo el hasta y el campo lo muestra del otro lado", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("jueves 15 de octubre de 2026"));
    await user.click(openStartBtn());
    expect(onChange).toHaveBeenCalledWith({ from: null, to: new Date(2026, 9, 15) });
    expect(field()).toHaveValue("– 15/10/2026");
  });

  it("desde una punta abierta, un click cierra el rango sin perder la punta que ya había", async () => {
    const onChange = vi.fn();
    const initial = { from: null, to: new Date(2026, 9, 20) };
    const { user } = renderKapi(<Owner initial={initial} onChange={onChange} />);
    expect(field()).toHaveValue("– 20/10/2026");
    await user.click(toggle());
    await user.click(day("lunes 12 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 9, 12), to: new Date(2026, 9, 20) });
    expect(field()).toHaveValue("12/10/2026 – 20/10/2026");
  });

  it("por teclado el guion solo alcanza: `10/03/2026 –` y `– 10/03/2026`", async () => {
    const onChange = vi.fn();
    const { user, unmount } = renderKapi(<Owner onChange={onChange} />);
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.type(field(), "10032026-");
    expect(field()).toHaveValue("10/03/2026 –");
    await user.click(outside());
    expect(onChange).toHaveBeenLastCalledWith({ from: new Date(2026, 2, 10), to: null });
    unmount();

    const second = renderKapi(<Owner onChange={onChange} />);
    await second.user.click(field());
    await second.user.keyboard("{Escape}");
    await second.user.type(field(), "-10032026");
    expect(field()).toHaveValue("– 10/03/2026");
    await second.user.click(outside());
    expect(onChange).toHaveBeenLastCalledWith({ from: null, to: new Date(2026, 2, 10) });
  });

  it("los cuatro estados se alcanzan por calendario y se distinguen en el campo", async () => {
    const { user } = renderKapi(<Owner />);
    // Borrar entre estado y estado: desde una punta ya abierta, un click CIERRA el rango (se afirma
    // arriba), así que vaciar es lo que deja volver a elegir qué punta se abre. Y es el 4º estado.
    const clear = () => screen.getByRole("button", { name: "Borrar" });
    expect(field()).toHaveValue("");

    await user.click(toggle());
    await user.click(day("jueves 15 de octubre de 2026"));
    await user.click(openStartBtn());
    expect(field()).toHaveValue("– 15/10/2026");

    await user.click(toggle());
    await user.click(clear());
    await user.click(toggle());
    await user.click(day("martes 20 de octubre de 2026"));
    await user.click(openEndBtn());
    expect(field()).toHaveValue("20/10/2026 –");

    await user.click(toggle());
    await user.click(clear());
    await user.click(toggle());
    await user.click(day("lunes 12 de octubre de 2026"));
    await user.click(day("viernes 23 de octubre de 2026"));
    expect(field()).toHaveValue("12/10/2026 – 23/10/2026");

    await user.click(toggle());
    await user.click(clear());
    expect(field()).toHaveValue("");
  });

  it("cerrar con un día elegido sigue restaurando: un click solo no dice qué punta querés", async () => {
    const onChange = vi.fn();
    const initial = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) };
    const { user } = renderKapi(<Owner initial={initial} onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("martes 20 de octubre de 2026"));
    await user.click(outside());
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue("01/10/2026 – 05/10/2026");
  });

  // Esto AFIRMA EL CAMBIO DE COMPORTAMIENTO: antes las dos puntas independientes vivían detrás de
  // una prop, y sin ella no había botones y el guion tipeado se descartaba. Ahora es lo que el
  // componente hace, sin que el consumidor tenga que acordarse de encender nada.
  it("sin ninguna prop extra, las dos puntas ya son independientes", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Owner onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(screen.getByRole("button", { name: "Desde esta fecha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hasta esta fecha" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.clear(field());
    await user.type(field(), "10032026-");
    expect(field()).toHaveValue("10/03/2026 –");
    await user.click(outside());
    expect(onChange).toHaveBeenCalledWith({ from: expect.any(Date), to: null });
  });

  it("no tiene violaciones de axe con los botones de punta abierta a la vista", async () => {
    const { user, container } = renderKapi(<Owner />);
    await user.click(toggle());
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiDateRangePicker: formato de texto del locale", () => {
  const range = { from: new Date(2026, 2, 9), to: new Date(2026, 2, 20) };

  it("sin provider sigue en dd/mm/aaaa – dd/mm/aaaa", () => {
    renderKapi(<KapiDateRangePicker aria-label="Período" defaultValue={range} />);
    const input = screen.getByRole("textbox", { name: "Período" });
    expect(input).toHaveAttribute("placeholder", "dd/mm/aaaa – dd/mm/aaaa");
    expect(input).toHaveValue("09/03/2026 – 20/03/2026");
  });

  it("con locale de (alemán) usa dd.mm.yyyy a cada lado", () => {
    renderKapi(
      <KapiLocaleProvider locale="de">
        <KapiDateRangePicker aria-label="Zeitraum" defaultValue={range} />
      </KapiLocaleProvider>
    );
    const input = screen.getByRole("textbox", { name: "Zeitraum" });
    expect(input).toHaveAttribute("placeholder", "dd.mm.yyyy – dd.mm.yyyy");
    expect(input).toHaveValue("09.03.2026 – 20.03.2026");
  });
});
