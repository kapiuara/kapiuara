import { useRef, useState, type ReactNode } from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { setMediaMatches } from "../../test/matchMedia";
import { FILTER_BAR_PHONE_QUERY, KapiFilterBar, type KapiFilterBarProps } from "./KapiFilterBar";
import { KapiSelect } from "./KapiSelect";

const Bar = ({ children, onClear, ...props }: Partial<KapiFilterBarProps>) => {
  const [count, setCount] = useState(1);
  return (
    <KapiFilterBar
      {...props}
      activeCount={count}
      onClear={() => {
        onClear?.();
        setCount(0);
      }}
    >
      {children}
    </KapiFilterBar>
  );
};
const filter = (label: string, disabled = false): ReactNode => (
  <KapiSelect key={label} label={label} options={[{ value: "a", label: "A" }]} disabled={disabled} />
);
const clear = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
};

describe("KapiFilterBar: the focus after clearing", () => {
  afterEach(() => act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: false })));
  const toPhone = () => act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: true }));

  it.each(["row", "grid"] as const)("%s: goes to the only filter, not to the search", async (layout) => {
    render(
      <Bar layout={layout} search={<input aria-label="Buscar" />}>
        {filter("Sede")}
      </Bar>
    );
    await clear();
    expect(screen.getByRole("combobox", { name: "Sede" })).toHaveFocus();
  });

  it("skips a disabled first filter", async () => {
    render(
      <Bar>
        {filter("Sede", true)}
        {filter("Estado")}
      </Bar>
    );
    await clear();
    expect(screen.getByRole("combobox", { name: "Estado" })).toHaveFocus();
  });

  it.each(["row", "grid"] as const)(
    "%s: goes to «Filtros» when a phone keeps them behind it",
    async (layout) => {
      toPhone();
      render(<Bar layout={layout}>{filter("Sede")}</Bar>);
      await clear();
      expect(screen.getByRole("button", { name: "Filtros" })).toHaveFocus();
    }
  );

  it("goes to the first filter on a phone with the filters open", async () => {
    toPhone();
    render(<Bar defaultExpanded>{filter("Sede")}</Bar>);
    await clear();
    expect(screen.getByRole("combobox", { name: "Sede" })).toHaveFocus();
  });

  it("goes to the toggle when the only filters are behind it", async () => {
    render(<Bar more={filter("Folio")} />);
    await clear();
    expect(screen.getByRole("button", { name: "Más filtros" })).toHaveFocus();
  });

  it("goes to the search when no filter takes the focus", async () => {
    render(<Bar search={<input aria-label="Buscar" />}>{filter("Sede", true)}</Bar>);
    await clear();
    expect(screen.getByRole("textbox", { name: "Buscar" })).toHaveFocus();
  });

  it("stays on the bar itself when nothing in it takes the focus, only until it leaves", async () => {
    render(<Bar>{filter("Sede", true)}</Bar>);
    const bar = screen.getByRole("group", { name: "Filtros" });
    expect(bar).not.toHaveAttribute("tabindex");
    await clear();
    expect(bar).toHaveFocus();
    act(() => bar.blur());
    expect(bar).not.toHaveAttribute("tabindex");
  });

  it("leaves the focus where the app put it in `onClear`", async () => {
    const App = () => {
      const second = useRef<HTMLElement>(null);
      return (
        <Bar onClear={() => second.current?.focus()}>
          {filter("Sede")}
          <KapiSelect ref={second} label="Estado" options={[{ value: "a", label: "A" }]} />
        </Bar>
      );
    };
    render(<App />);
    await clear();
    expect(screen.getByRole("combobox", { name: "Estado" })).toHaveFocus();
  });

  it("does not take the focus from another control when the count goes to zero on its own", async () => {
    const bar = (count: number) => (
      <>
        <button type="button">Otro</button>
        <KapiFilterBar activeCount={count} onClear={() => {}}>
          {filter("Sede")}
        </KapiFilterBar>
      </>
    );
    const { rerender } = render(bar(1));
    screen.getByRole("button", { name: "Otro" }).focus();
    rerender(bar(0));
    await act(async () => {});
    expect(screen.getByRole("button", { name: "Otro" })).toHaveFocus();
  });
});
