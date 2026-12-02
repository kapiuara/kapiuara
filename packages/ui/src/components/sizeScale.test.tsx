import { describe, expect, it } from "vitest";
import type { CSSProperties, ReactElement } from "react";
import { renderKapi } from "../test/renderKapi";
import type { KapiSize } from "./scaleLogic";
import { KapiAvatar } from "./display/KapiAvatar";
import { KapiBadge } from "./display/KapiBadge";
import { KapiTag } from "./display/KapiTag";
import { KapiProgress } from "./feedback/KapiProgress";
import { KapiSpinner } from "./feedback/KapiSpinner";
import { KapiCountdown } from "./feedback/KapiCountdown";
import { KapiAutocomplete } from "./inputs/KapiAutocomplete";
import { KapiButton } from "./inputs/KapiButton";
import { KapiInput } from "./inputs/KapiInput";
import { KapiInputGroup } from "./inputs/KapiInputGroup";
import { KapiNumberStepper } from "./inputs/KapiNumberStepper";
import { KapiRating } from "./inputs/KapiRating";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiSelect } from "./inputs/KapiSelect";
import { KapiTagInput } from "./inputs/KapiTagInput";
import { KapiFilterChips } from "./navigation/KapiFilterChips";
import { KapiNav } from "./navigation/KapiNav";
import { KapiSteps } from "./navigation/KapiSteps";
import { KapiTabs } from "./navigation/KapiTabs";
import { KapiMenuButton } from "./overlays/KapiMenuButton";

/*
 * La escala compartida: cada componente con `size` acepta los cinco pasos (`xs · sm · md · lg · xl`) y
 * el paso se lee en la clase. El CSS de cada paso lo exige `styles/sizeScale.test.ts`.
 */
const SIZES: KapiSize[] = ["xs", "sm", "md", "lg", "xl"];
const noop = () => {};

const CASOS: Array<[string, string, (size: KapiSize) => ReactElement]> = [
  ["KapiButton", "kapi-btn--", (s) => <KapiButton size={s}>Guardar</KapiButton>],
  [
    "KapiMenuButton",
    "kapi-btn--",
    (s) => <KapiMenuButton size={s} label="Acciones" items={[{ label: "A" }]} />
  ],
  ["KapiInput", "kapi-input--", (s) => <KapiInput size={s} aria-label="n" />],
  ["KapiInput con adornos", "kapi-inputbox--", (s) => <KapiInput size={s} aria-label="n" prefix="$" />],
  [
    "KapiAutocomplete",
    "kapi-input",
    (s) => <KapiAutocomplete size={s} aria-label="a" value="" onChange={noop} options={[]} />
  ],
  ["KapiSelect", "kapisel--", (s) => <KapiSelect size={s} aria-label="s" options={[]} />],
  [
    "KapiTagInput",
    "kapi-taginput--",
    (s) => <KapiTagInput size={s} aria-label="t" value={[]} onChange={noop} />
  ],
  [
    "KapiInputGroup",
    "kapi-inputgroup--",
    (s) => (
      <KapiInputGroup size={s} aria-label="Monto">
        <KapiInput aria-label="m" />
      </KapiInputGroup>
    )
  ],
  ["KapiNumberStepper", "kapi-stepper--", (s) => <KapiNumberStepper size={s} value={1} onChange={noop} />],
  ["KapiBadge", "kapi-badge--", (s) => <KapiBadge size={s}>3</KapiBadge>],
  ["KapiCountdown", "kapi-badge--", (s) => <KapiCountdown size={s} to={Date.now() + 60_000} />],
  ["KapiTag", "kapi-tag--", (s) => <KapiTag size={s}>Etiqueta</KapiTag>],
  ["KapiAvatar", "kapi-avatar--", (s) => <KapiAvatar size={s} name="Ana Díaz" />],
  ["KapiSpinner", "kapi-spinner--", (s) => <KapiSpinner size={s} />],
  ["KapiProgress", "kapi-progress--", (s) => <KapiProgress size={s} value={40} label="Avance" />],
  [
    "KapiProgress circular",
    "kapi-progress--",
    (s) => <KapiProgress size={s} variant="circle" value={40} label="A" />
  ],
  ["KapiRating", "kapi-rating--", (s) => <KapiRating size={s} value={3} readOnly />],
  [
    "KapiTabs",
    "kapi-tabs--",
    (s) => (
      <KapiTabs size={s} aria-label="Secciones" items={[{ id: "a", label: "A" }]} value="a" onChange={noop} />
    )
  ],
  [
    "KapiSegmented",
    "kapi-seg--",
    (s) => (
      <KapiSegmented
        size={s}
        aria-label="Filtro"
        items={[{ id: "a", label: "A" }]}
        value="a"
        onChange={noop}
      />
    )
  ],
  [
    "KapiSteps",
    "kapi-steps--",
    (s) => <KapiSteps size={s} aria-label="Circuito" steps={[{ id: "a", label: "A" }]} />
  ],
  [
    "KapiNav",
    "kapi-nav--",
    (s) => <KapiNav size={s} aria-label="S" items={[{ id: "a", label: "A", href: "/a" }]} />
  ],
  [
    "KapiFilterChips",
    "kapi-filterpill--",
    (s) => <KapiFilterChips size={s} items={[{ id: "a", label: "A" }]} value="a" onChange={noop} />
  ]
];

describe("la escala de tamaños xs · sm · md · lg · xl", () => {
  describe.each(CASOS)("%s", (_nombre, prefijo, dibujar) => {
    it.each(SIZES)("size=%s se lee en la clase", (size) => {
      const { container } = renderKapi(dibujar(size));
      // KapiAutocomplete dibuja un KapiInput: el paso llega como `kapi-input--<paso>` o `kapi-inputbox--<paso>`.
      const clases =
        prefijo === "kapi-input" ? [`kapi-input--${size}`, `kapi-inputbox--${size}`] : [`${prefijo}${size}`];
      expect(
        clases.some((c) => container.querySelector(`.${c}`) !== null),
        clases.join(" | ")
      ).toBe(true);
    });
  });
});

describe("un número en `size` de un control es su alto en px", () => {
  const CONTROLES: Array<[string, string, ReactElement]> = [
    ["KapiButton", ".kapi-btn", <KapiButton size={36}>Guardar</KapiButton>],
    ["KapiInput", ".kapi-input", <KapiInput size={36} aria-label="n" />],
    ["KapiInput con adornos", ".kapi-inputbox", <KapiInput size={36} aria-label="n" prefix="$" />],
    ["KapiSelect", ".kapisel", <KapiSelect size={36} aria-label="s" options={[]} />],
    ["KapiTagInput", ".kapi-taginput", <KapiTagInput size={36} aria-label="t" value={[]} onChange={noop} />],
    [
      "KapiInputGroup",
      ".kapi-inputgroup",
      <KapiInputGroup size={36} aria-label="Monto">
        <KapiInput aria-label="m" />
      </KapiInputGroup>
    ],
    ["KapiNumberStepper", ".kapi-stepper", <KapiNumberStepper size={36} value={1} onChange={noop} />]
  ];

  it.each(CONTROLES)("%s dibuja el paso md con --kapi-ctl-h propio", (_nombre, selector, elemento) => {
    const { container } = renderKapi(elemento);
    const el = container.querySelector<HTMLElement>(selector)!;
    expect(el.className).toMatch(/--md\b/);
    expect(el.style.getPropertyValue("--kapi-ctl-h")).toBe("36px");
  });

  it("el style del consumidor gana sobre el alto propio", () => {
    const { container } = renderKapi(
      <KapiButton size={36} style={{ "--kapi-ctl-h": "50px" } as CSSProperties}>
        Guardar
      </KapiButton>
    );
    expect(container.querySelector<HTMLElement>(".kapi-btn")!.style.getPropertyValue("--kapi-ctl-h")).toBe(
      "50px"
    );
  });

  it("un paso con nombre no escribe estilo inline", () => {
    const { container } = renderKapi(<KapiButton size="xl">Guardar</KapiButton>);
    expect(container.querySelector<HTMLElement>(".kapi-btn")!.getAttribute("style")).toBeNull();
  });
});
