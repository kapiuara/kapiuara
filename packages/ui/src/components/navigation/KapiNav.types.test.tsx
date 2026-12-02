import { describe, expectTypeOf, it } from "vitest";
import { KapiNav, type KapiNavProps } from "./KapiNav";
import { KapiNavItem } from "./KapiNavItem";
import { KapiNavLink } from "./KapiNavLink";

describe("KapiNav · tipos", () => {
  it("infiere Id de los ítems y activeId no lo ensancha", () => {
    const items = [
      { id: "a", label: "A", href: "/a" },
      { id: "b", label: "B", href: "/b" }
    ] as const;
    <KapiNav items={items} activeId="a" onSelect={(id) => expectTypeOf(id).toEqualTypeOf<"a" | "b">()} />;
    // @ts-expect-error un id que no está en los ítems
    <KapiNav items={items} activeId="c" />;
  });

  it("variant, orientation, size y justify son uniones cerradas", () => {
    expectTypeOf<NonNullable<KapiNavProps["variant"]>>().toEqualTypeOf<"underline" | "pills" | "tabs">();
    expectTypeOf<NonNullable<KapiNavProps["orientation"]>>().toEqualTypeOf<"horizontal" | "vertical">();
    expectTypeOf<NonNullable<KapiNavProps["justify"]>>().toEqualTypeOf<
      "start" | "center" | "end" | "fill" | "justified"
    >();
  });

  it("children e items no se mezclan, y activeId/onSelect son sólo de items", () => {
    <KapiNav aria-label="S">
      <KapiNavItem>
        <KapiNavLink href="/a" active>
          A
        </KapiNavLink>
      </KapiNavItem>
    </KapiNav>;
    // @ts-expect-error items y children juntos
    <KapiNav items={[{ id: "a", label: "A" }]}>
      <KapiNavItem />
    </KapiNav>;
    // @ts-expect-error activeId sin items (en la forma compuesta el activo va en cada enlace)
    <KapiNav activeId="a">
      <KapiNavItem />
    </KapiNav>;
  });
});
