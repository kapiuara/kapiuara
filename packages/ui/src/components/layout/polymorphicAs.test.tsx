import { createRef } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTitle, type KapiTitleProps } from "../display/KapiTitle";
import { KapiCluster, type KapiClusterProps } from "./KapiCluster";
import { KapiStack, type KapiStackProps } from "./KapiStack";

/*
 * `as` on the layout primitives and the title. The consumers wrapped a `KapiStack` in a `<ul>` (or
 * a `<ul>` with the stack classes copied by hand) to get a list with the stack spacing, and drew a
 * `<p className="kapi-heading …">` for a title that must not be a heading.
 */
describe("as · KapiStack and KapiCluster", () => {
  it("KapiStack draws the asked element and keeps its classes and ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = renderKapi(
      <KapiStack as="ul" gap="xs" ref={ref}>
        <li>uno</li>
      </KapiStack>
    );
    const root = container.querySelector(".kapi-stackx");
    expect(root?.tagName).toBe("UL");
    expect(ref.current).toBe(root);
  });

  it("KapiCluster draws the asked element", () => {
    const { container } = renderKapi(
      <KapiCluster as="nav" aria-label="Acciones">
        x
      </KapiCluster>
    );
    expect(container.querySelector(".kapi-clusterx")?.tagName).toBe("NAV");
  });

  it("without `as` both stay a div", () => {
    const { container } = renderKapi(
      <>
        <KapiStack>a</KapiStack>
        <KapiCluster>b</KapiCluster>
      </>
    );
    expect(container.querySelector(".kapi-stackx")?.tagName).toBe("DIV");
    expect(container.querySelector(".kapi-clusterx")?.tagName).toBe("DIV");
  });

  it("only containers and lists are accepted, not text or tables", () => {
    expectTypeOf<"ul">().toMatchTypeOf<NonNullable<KapiStackProps["as"]>>();
    expectTypeOf<"form">().toMatchTypeOf<NonNullable<KapiClusterProps["as"]>>();
    // @ts-expect-error a table is not a layout container
    renderKapi(<KapiStack as="table" />);
  });
});

describe("as · KapiTitle", () => {
  it("draws a non-heading element with the title look and the level's size", () => {
    const { container } = renderKapi(
      <KapiTitle as="p" level={3}>
        Título que no es encabezado
      </KapiTitle>
    );
    const p = container.querySelector("p");
    expect(p).toHaveClass("kapi-heading");
    expect(container.querySelector("h3")).toBeNull();
    // The size still comes from the level when `size` is not given.
    const h3 = renderKapi(<KapiTitle level={3}>x</KapiTitle>).container.querySelector("h3");
    const sizeClass = [...(h3?.classList ?? [])].find((c) => c.startsWith("kapi-text--"));
    expect(p).toHaveClass(sizeClass ?? "missing");
  });

  it("without `as` the level decides the heading", () => {
    const { container } = renderKapi(<KapiTitle level={4}>x</KapiTitle>);
    expect(container.querySelector("h4")).toHaveClass("kapi-heading");
  });

  it("accepts only text containers, never another heading level", () => {
    expectTypeOf<"legend">().toMatchTypeOf<NonNullable<KapiTitleProps["as"]>>();
    // @ts-expect-error the heading level goes in `level`
    renderKapi(<KapiTitle as="h1">x</KapiTitle>);
  });
});
