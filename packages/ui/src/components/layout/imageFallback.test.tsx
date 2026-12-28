import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiAppLauncher } from "./KapiAppLauncher";
import { KapiProductCard } from "./KapiProductCard";

/* A blocked or missing logo must not leave an empty tile: it falls back, and a new URL is tried again. */
const img = () => document.querySelector("img");

describe("KapiAppLauncher: image that does not load", () => {
  const ui = (image: string, icon?: string) => (
    <KapiAppLauncher items={[{ id: "wiki", label: "Wiki", image, icon }]} />
  );

  it("shows the initial, and tries again when the URL changes", async () => {
    const { user, rerender } = renderKapi(ui("/a.png"));
    await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
    const tile = screen.getByRole("button", { name: "Wiki" });
    fireEvent.error(img()!);
    expect(img()).toBeNull();
    expect(tile.querySelector("[data-slot='appLauncher-initial']")).toHaveTextContent("W");
    expect(tile).toHaveAccessibleName("Wiki");
    rerender(ui("/b.png"));
    expect(img()).toHaveAttribute("src", "/b.png");
    expect(tile.querySelector("[data-slot='appLauncher-initial']")).toBeNull();
  });

  it("prefers the icon over the initial", async () => {
    const { user } = renderKapi(ui("/a.png", "✉"));
    await user.click(screen.getByRole("button", { name: "Aplicaciones" }));
    fireEvent.error(img()!);
    expect(screen.getByRole("button", { name: "Wiki" })).toHaveTextContent("✉");
  });
});

describe("KapiProductCard: image that does not load", () => {
  it("goes from logo to symbol to initial, and tries again when the logo changes", () => {
    const { rerender } = renderKapi(<KapiProductCard name="Wiki" logo="/logo.png" symbol="/symbol.png" />);
    fireEvent.error(img()!);
    expect(img()).toHaveAttribute("src", "/symbol.png");
    fireEvent.error(img()!);
    expect(img()).toBeNull();
    expect(document.querySelector("[data-slot='productCard-media']")).toHaveTextContent("W");
    rerender(<KapiProductCard name="Wiki" logo="/new.png" symbol="/symbol.png" />);
    expect(img()).toHaveAttribute("src", "/new.png");
  });
});
