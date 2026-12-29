import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCardList, type KapiCardListProps } from "./KapiCardList";

const ids = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `c${from + i}`);
const base = {
  "aria-label": "Cursos",
  getId: (id: string) => id,
  renderItem: (id: string) => <a href={`#${id}`}>{id}</a>
};

type Props = Partial<KapiCardListProps<string>>;

/** A page of 2 per request, resolved by hand. */
const Paged = ({ last = 4, ...props }: Props & { last?: number }) => {
  const [count, setCount] = useState(2);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <KapiCardList
        {...base}
        items={ids(count)}
        hasMore={count < last}
        loadingMore={busy}
        onLoadMore={() => setBusy(true)}
        {...props}
      />
      <button
        onClick={() => {
          setBusy(false);
          setCount((n) => n + 2);
        }}
      >
        arrive
      </button>
      <input aria-label="elsewhere" />
    </>
  );
};

const arrive = () => act(() => screen.getByText("arrive").click());

describe("KapiCardList", () => {
  it("is a named list of cards, without violations", async () => {
    const { container } = renderKapi(
      <KapiCardList {...base} items={ids(2)} total={13000} onLoadMore={() => {}} />
    );
    expect(screen.getByRole("list", { name: "Cursos" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("2 de 13.000")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("the button brings a page: announces it and the focus goes to the first new card", async () => {
    const { user } = renderKapi(<Paged last={9} />);
    const button = screen.getByRole("button", { name: "Cargar más" });
    await user.click(button);
    expect(button).toHaveFocus();
    arrive();
    expect(screen.getByText("Se cargaron 2 más")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[2]).toHaveFocus();
  });

  it("with the last page the button leaves and the focus is not lost", async () => {
    const { user } = renderKapi(<Paged last={4} />);
    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    arrive();
    expect(screen.queryByRole("button", { name: "Cargar más" })).toBeNull();
    expect(screen.getAllByRole("listitem")[2]).toHaveFocus();
  });

  it("whoever moved the focus while waiting keeps it", async () => {
    const { user } = renderKapi(<Paged last={9} />);
    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    await user.click(screen.getByLabelText("elsewhere"));
    arrive();
    expect(screen.getByLabelText("elsewhere")).toHaveFocus();
  });

  it("a failed page keeps the cards and the same button retries", async () => {
    const onRetry = vi.fn();
    const Failing = () => {
      const [failed, setFailed] = useState(false);
      return (
        <KapiCardList
          {...base}
          items={ids(2)}
          onLoadMore={() => setFailed(true)}
          error={failed ? "Sin conexión." : undefined}
          onRetry={onRetry}
        />
      );
    };
    const { user } = renderKapi(<Failing />);
    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Sin conexión.")).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveFocus();
    await user.click(retry);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("empty, first load and refreshing", () => {
    const { rerender } = renderKapi(<KapiCardList {...base} items={[]} />);
    expect(screen.getByText("No hay nada para mostrar")).toBeInTheDocument();
    rerender(<KapiCardList {...base} items={[]} loading onLoadMore={() => {}} />);
    expect(screen.getByText("Cargando…")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<KapiCardList {...base} items={ids(1)} stale />);
    expect(screen.getByRole("list")).toHaveAttribute("aria-busy", "true");
  });
});

describe("KapiCardList autoLoad", () => {
  const observed: (() => void)[] = [];
  class Observer {
    live = true;
    constructor(callback: IntersectionObserverCallback) {
      observed.push(() => {
        if (this.live)
          callback(
            [{ isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver
          );
      });
    }
    observe() {}
    unobserve() {}
    disconnect() {
      this.live = false;
    }
  }
  const reachEnd = () => act(() => observed.forEach((fire) => fire()));
  afterEach(() => {
    observed.length = 0;
    vi.unstubAllGlobals();
  });

  it("asks at the end without moving the focus, up to the limit; the button starts over", async () => {
    vi.stubGlobal("IntersectionObserver", Observer);
    const { user } = renderKapi(<Paged autoLoad autoLoadLimit={2} last={99} />);
    screen.getByLabelText("elsewhere").focus();
    for (const expected of [4, 6]) {
      reachEnd();
      arrive();
      expect(screen.getAllByRole("listitem")).toHaveLength(expected);
    }
    expect(screen.getByLabelText("elsewhere")).toHaveFocus();
    expect(screen.getByText("Se cargaron 2 más")).toBeInTheDocument();

    reachEnd();
    expect(screen.getByRole("button", { name: "Cargar más" })).not.toHaveAttribute("aria-busy", "true");
    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    arrive();
    reachEnd();
    arrive();
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
  });
});
