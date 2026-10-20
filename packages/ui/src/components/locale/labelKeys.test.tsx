import { screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderSuave } from "../../test/renderSuave";
import { CapyAccessCard } from "../layout/CapyAccessCard";
import { CapyRail } from "../layout/CapyRail";
import { CapyContextPanel } from "../navigation/CapyContextPanel";
import { CapyPanelGroup } from "../navigation/CapyPanelGroup";
import { CapyWizard } from "../navigation/CapyWizard";
import { CapyFab } from "../feedback/CapyFab";
import { CapyRating } from "../inputs/CapyRating";
import { CapyCuitInput } from "../inputs/CapyMaskedInput";
import { CapyFileUpload } from "../inputs/CapyFileUpload";
import { isValidCuit } from "../inputs/maskLogic";
import { CapyLocaleProvider } from "./CapyLocaleProvider";
import type { CapyLabelOverrides } from "./labelRegistry";

const EN: CapyLabelOverrides = {
  link: { newTab: "(opens in a new tab)" },
  wizard: { cancel: "Cancel", next: "Next" },
  fab: { action: "Action" },
  rating: { rating: "Rating", of: "of" },
  cuitInput: { invalid: "Invalid CUIT" },
  rail: { navigation: "Main navigation" }
};

const inEn = (node: ReactNode) =>
  renderSuave(
    <CapyLocaleProvider locale="en" labels={EN}>
      {node}
    </CapyLocaleProvider>
  );

const LINK = { id: "a", label: "A", href: "/a", newTab: true };
// Complete CUIT with a wrong check digit.
const BAD_CUIT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
  .map((d) => `2012345678${d}`)
  .find((v) => !isValidCuit(v)) as string;

describe("shared `link` key: the new-tab hint", () => {
  const cases: [string, (labels?: { newTab?: string }) => ReactElement][] = [
    ["CapyPanelGroup", (labels) => <CapyPanelGroup label="G" defaultOpen items={[LINK]} labels={labels} />],
    [
      "CapyContextPanel",
      (labels) => <CapyContextPanel title="T" sections={[{ id: "s", items: [LINK] }]} labels={labels} />
    ],
    ["CapyRail", (labels) => <CapyRail items={[{ ...LINK, icon: null }]} labels={labels} />],
    ["CapyAccessCard", (labels) => <CapyAccessCard icon={null} title="A" href="/a" newTab labels={labels} />]
  ];

  it.each(cases)("%s: Spanish default, provider override, prop wins", (_name, render) => {
    const { unmount } = renderSuave(render());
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

  it("CapyWizard: labels from the provider; the old props still win", () => {
    const { unmount } = inEn(<CapyWizard steps={steps} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next/ })).toBeInTheDocument();
    unmount();

    inEn(<CapyWizard steps={steps} cancelLabel="Salir" labels={{ next: "Seguir" }} />);
    expect(screen.getByRole("button", { name: "Salir" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Seguir/ })).toBeInTheDocument();
  });

  it("CapyWizard: Spanish defaults without provider", () => {
    renderSuave(<CapyWizard steps={steps} />);
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Siguiente/ })).toBeInTheDocument();
  });

  it("CapyWizard: back and finish from the provider; backLabel/finishLabel win", async () => {
    const EN_WZ: CapyLabelOverrides = { wizard: { back: "Back", finish: "Finish", next: "Next" } };
    const first = renderSuave(
      <CapyLocaleProvider labels={EN_WZ}>
        <CapyWizard steps={steps} />
      </CapyLocaleProvider>
    );
    await first.user.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByRole("button", { name: /Back/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Finish" })).toBeInTheDocument();
    first.unmount();

    const second = renderSuave(
      <CapyLocaleProvider labels={EN_WZ}>
        <CapyWizard steps={steps} defaultStep={1} backLabel="Volver" finishLabel="Listo" />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("button", { name: /Volver/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Listo" })).toBeInTheDocument();
    second.unmount();
  });

  it("CapyWizard: an explicit null label renders nothing (no fallback to labels)", () => {
    const { container, unmount } = renderSuave(
      <CapyWizard steps={steps} nextLabel={null} cancelLabel={null} />
    );
    const [cancel, next] = Array.from(container.querySelectorAll(".capy-wz__nav button"));
    expect(cancel).toHaveTextContent(/^$/);
    expect(next).toHaveTextContent(/^$/);
    unmount();

    const last = renderSuave(
      <CapyWizard steps={steps} defaultStep={1} backLabel={null} finishLabel={null} />
    );
    expect(last.container.querySelector(".capy-wz__nav")).toHaveTextContent(/^$/);
  });

  it("CapyFab: accessible name from the provider; `label` wins", () => {
    const { unmount } = inEn(<CapyFab />);
    expect(screen.getByRole("button", { name: "Action" })).toBeInTheDocument();
    unmount();
    inEn(<CapyFab label="Nuevo" />);
    expect(screen.getByRole("button", { name: "Nuevo" })).toBeInTheDocument();
  });

  it("CapyRating: name and value text localized; `aria-label` wins", () => {
    const { unmount } = inEn(<CapyRating value={3} />);
    expect(screen.getByRole("img", { name: "Rating: 3 of 5" })).toBeInTheDocument();
    unmount();
    inEn(<CapyRating value={2} onChange={() => {}} aria-label="Score" />);
    const slider = screen.getByRole("slider", { name: "Score" });
    expect(slider).toHaveAttribute("aria-valuetext", "2 of 5");
  });

  it("CapyRating: Spanish default", () => {
    renderSuave(<CapyRating value={3} />);
    expect(screen.getByRole("img", { name: "Calificación: 3 de 5" })).toBeInTheDocument();
  });

  it("CapyCuitInput: invalid message from the provider; `invalidMessage` wins; neutral default", () => {
    const first = renderSuave(<CapyCuitInput label="CUIT" defaultValue={BAD_CUIT} />);
    expect(screen.getByText("CUIT inválido: revisa el dígito verificador")).toBeInTheDocument();
    first.unmount();
    const en = inEn(<CapyCuitInput label="CUIT" defaultValue={BAD_CUIT} />);
    expect(screen.getByText("Invalid CUIT")).toBeInTheDocument();
    en.unmount();
    inEn(<CapyCuitInput label="CUIT" defaultValue={BAD_CUIT} invalidMessage="Revisar" />);
    expect(screen.getByText("Revisar")).toBeInTheDocument();
  });

  it("CapyRail: navigation name from the provider; `aria-label` wins", () => {
    const { unmount } = inEn(<CapyRail items={[]} />);
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    unmount();
    inEn(<CapyRail items={[]} aria-label="Sistemas" />);
    expect(screen.getByRole("navigation", { name: "Sistemas" })).toBeInTheDocument();
  });
});

describe("neutral Spanish defaults (no voseo)", () => {
  it("CapyFileUpload", () => {
    renderSuave(<CapyFileUpload onChange={() => {}} />);
    expect(screen.getByText(/Arrastra archivos o/)).toBeInTheDocument();
    expect(screen.getByText("elige")).toBeInTheDocument();
  });
});
