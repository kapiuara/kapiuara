import { screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiAccessCard } from "../layout/KapiAccessCard";
import { KapiRail } from "../layout/KapiRail";
import { KapiContextPanel } from "../navigation/KapiContextPanel";
import { KapiPanelGroup } from "../navigation/KapiPanelGroup";
import { KapiWizard } from "../navigation/KapiWizard";
import { KapiFab } from "../feedback/KapiFab";
import { KapiRating } from "../inputs/KapiRating";
import { KapiCuitInput } from "../inputs/KapiMaskedInput";
import { KapiFileUpload } from "../inputs/KapiFileUpload";
import { isValidCuit } from "../inputs/maskLogic";
import { KapiLocaleProvider } from "./KapiLocaleProvider";
import type { KapiLabelOverrides } from "./labelRegistry";

const EN: KapiLabelOverrides = {
  link: { newTab: "(opens in a new tab)" },
  wizard: { cancel: "Cancel", next: "Next" },
  fab: { action: "Action" },
  rating: { rating: "Rating", of: "of" },
  cuitInput: { invalid: "Invalid CUIT" },
  rail: { navigation: "Main navigation" }
};

const inEn = (node: ReactNode) =>
  renderKapi(
    <KapiLocaleProvider locale="en" labels={EN}>
      {node}
    </KapiLocaleProvider>
  );

const LINK = { id: "a", label: "A", href: "/a", newTab: true };
// Complete CUIT with a wrong check digit.
const BAD_CUIT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
  .map((d) => `2012345678${d}`)
  .find((v) => !isValidCuit(v)) as string;

describe("shared `link` key: the new-tab hint", () => {
  const cases: [string, (labels?: { newTab?: string }) => ReactElement][] = [
    ["KapiPanelGroup", (labels) => <KapiPanelGroup label="G" defaultOpen items={[LINK]} labels={labels} />],
    [
      "KapiContextPanel",
      (labels) => <KapiContextPanel title="T" sections={[{ id: "s", items: [LINK] }]} labels={labels} />
    ],
    ["KapiRail", (labels) => <KapiRail items={[{ ...LINK, icon: null }]} labels={labels} />],
    ["KapiAccessCard", (labels) => <KapiAccessCard icon={null} title="A" href="/a" newTab labels={labels} />]
  ];

  it.each(cases)("%s: Spanish default, provider override, prop wins", (_name, render) => {
    const { unmount } = renderKapi(render());
    expect(screen.getByText(/\(se abre en una pestaña nueva\)/)).toBeInTheDocument();
    unmount();

    const en = inEn(render());
    expect(screen.getByText(/\(opens in a new tab\)/)).toBeInTheDocument();
    en.unmount();

    inEn(render({ newTab: "(new tab)" }));
    expect(screen.getByText(/\(new tab\)/)).toBeInTheDocument();
  });
});

describe("components with new label keys", () => {
  const steps = [
    { title: "Uno", content: "1" },
    { title: "Dos", content: "2" }
  ];

  it("KapiWizard: labels from the provider; the old props still win", () => {
    const { unmount } = inEn(<KapiWizard steps={steps} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next/ })).toBeInTheDocument();
    unmount();

    inEn(<KapiWizard steps={steps} cancelLabel="Salir" labels={{ next: "Seguir" }} />);
    expect(screen.getByRole("button", { name: "Salir" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Seguir/ })).toBeInTheDocument();
  });

  it("KapiWizard: Spanish defaults without provider", () => {
    renderKapi(<KapiWizard steps={steps} />);
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Siguiente/ })).toBeInTheDocument();
  });

  it("KapiWizard: back and finish from the provider; backLabel/finishLabel win", async () => {
    const EN_WZ: KapiLabelOverrides = { wizard: { back: "Back", finish: "Finish", next: "Next" } };
    const first = renderKapi(
      <KapiLocaleProvider labels={EN_WZ}>
        <KapiWizard steps={steps} />
      </KapiLocaleProvider>
    );
    await first.user.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByRole("button", { name: /Back/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Finish" })).toBeInTheDocument();
    first.unmount();

    const second = renderKapi(
      <KapiLocaleProvider labels={EN_WZ}>
        <KapiWizard steps={steps} defaultStep={1} backLabel="Volver" finishLabel="Listo" />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: /Volver/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Listo" })).toBeInTheDocument();
    second.unmount();
  });

  it("KapiWizard: an explicit null label renders nothing (no fallback to labels)", () => {
    const { container, unmount } = renderKapi(
      <KapiWizard steps={steps} nextLabel={null} cancelLabel={null} />
    );
    const [cancel, next] = Array.from(container.querySelectorAll(".kapi-wz__nav button"));
    expect(cancel).toHaveTextContent(/^$/);
    expect(next).toHaveTextContent(/^$/);
    unmount();

    const last = renderKapi(<KapiWizard steps={steps} defaultStep={1} backLabel={null} finishLabel={null} />);
    expect(last.container.querySelector(".kapi-wz__nav")).toHaveTextContent(/^$/);
  });

  it("KapiFab: accessible name from the provider; `label` wins", () => {
    const { unmount } = inEn(<KapiFab />);
    expect(screen.getByRole("button", { name: "Action" })).toBeInTheDocument();
    unmount();
    inEn(<KapiFab label="Nuevo" />);
    expect(screen.getByRole("button", { name: "Nuevo" })).toBeInTheDocument();
  });

  it("KapiRating: name and value text localized; `aria-label` wins", () => {
    const { unmount } = inEn(<KapiRating value={3} />);
    expect(screen.getByRole("img", { name: "Rating: 3 of 5" })).toBeInTheDocument();
    unmount();
    inEn(<KapiRating value={2} onChange={() => {}} aria-label="Score" />);
    const slider = screen.getByRole("slider", { name: "Score" });
    expect(slider).toHaveAttribute("aria-valuetext", "2 of 5");
  });

  it("KapiRating: Spanish default", () => {
    renderKapi(<KapiRating value={3} />);
    expect(screen.getByRole("img", { name: "Calificación: 3 de 5" })).toBeInTheDocument();
  });

  it("KapiCuitInput: invalid message from the provider; `invalidMessage` wins; neutral default", () => {
    const first = renderKapi(<KapiCuitInput label="CUIT" defaultValue={BAD_CUIT} />);
    expect(screen.getByText("CUIT inválido: revisa el dígito verificador")).toBeInTheDocument();
    first.unmount();
    const en = inEn(<KapiCuitInput label="CUIT" defaultValue={BAD_CUIT} />);
    expect(screen.getByText("Invalid CUIT")).toBeInTheDocument();
    en.unmount();
    inEn(<KapiCuitInput label="CUIT" defaultValue={BAD_CUIT} invalidMessage="Revisar" />);
    expect(screen.getByText("Revisar")).toBeInTheDocument();
  });

  it("KapiRail: navigation name from the provider; `aria-label` wins", () => {
    const { unmount } = inEn(<KapiRail items={[]} />);
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    unmount();
    inEn(<KapiRail items={[]} aria-label="Sistemas" />);
    expect(screen.getByRole("navigation", { name: "Sistemas" })).toBeInTheDocument();
  });
});

describe("neutral Spanish defaults (no voseo)", () => {
  it("KapiFileUpload", () => {
    renderKapi(<KapiFileUpload onChange={() => {}} />);
    expect(screen.getByText(/Arrastra archivos o/)).toBeInTheDocument();
    expect(screen.getByText("elige")).toBeInTheDocument();
  });
});
