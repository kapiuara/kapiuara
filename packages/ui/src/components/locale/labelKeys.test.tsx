import { screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraAccessCard } from "../layout/KapiuaraAccessCard";
import { KapiuaraRail } from "../layout/KapiuaraRail";
import { KapiuaraContextPanel } from "../navigation/KapiuaraContextPanel";
import { KapiuaraPanelGroup } from "../navigation/KapiuaraPanelGroup";
import { KapiuaraWizard } from "../navigation/KapiuaraWizard";
import { KapiuaraFab } from "../feedback/KapiuaraFab";
import { KapiuaraRating } from "../inputs/KapiuaraRating";
import { KapiuaraCuitInput } from "../inputs/KapiuaraMaskedInput";
import { KapiuaraFileUpload } from "../inputs/KapiuaraFileUpload";
import { isValidCuit } from "../inputs/maskLogic";
import { KapiuaraLocaleProvider } from "./KapiuaraLocaleProvider";
import type { KapiuaraLabelOverrides } from "./labelRegistry";

const EN: KapiuaraLabelOverrides = {
  link: { newTab: "(opens in a new tab)" },
  wizard: { cancel: "Cancel", next: "Next" },
  fab: { action: "Action" },
  rating: { rating: "Rating", of: "of" },
  cuitInput: { invalid: "Invalid CUIT" },
  rail: { navigation: "Main navigation" }
};

const inEn = (node: ReactNode) =>
  renderKapiuara(
    <KapiuaraLocaleProvider locale="en" labels={EN}>
      {node}
    </KapiuaraLocaleProvider>
  );

const LINK = { id: "a", label: "A", href: "/a", newTab: true };
// Complete CUIT with a wrong check digit.
const BAD_CUIT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
  .map((d) => `2012345678${d}`)
  .find((v) => !isValidCuit(v)) as string;

describe("shared `link` key: the new-tab hint", () => {
  const cases: [string, (labels?: { newTab?: string }) => ReactElement][] = [
    [
      "KapiuaraPanelGroup",
      (labels) => <KapiuaraPanelGroup label="G" defaultOpen items={[LINK]} labels={labels} />
    ],
    [
      "KapiuaraContextPanel",
      (labels) => <KapiuaraContextPanel title="T" sections={[{ id: "s", items: [LINK] }]} labels={labels} />
    ],
    ["KapiuaraRail", (labels) => <KapiuaraRail items={[{ ...LINK, icon: null }]} labels={labels} />],
    [
      "KapiuaraAccessCard",
      (labels) => <KapiuaraAccessCard icon={null} title="A" href="/a" newTab labels={labels} />
    ]
  ];

  it.each(cases)("%s: Spanish default, provider override, prop wins", (_name, render) => {
    const { unmount } = renderKapiuara(render());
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

  it("KapiuaraWizard: labels from the provider; the old props still win", () => {
    const { unmount } = inEn(<KapiuaraWizard steps={steps} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next/ })).toBeInTheDocument();
    unmount();

    inEn(<KapiuaraWizard steps={steps} cancelLabel="Salir" labels={{ next: "Seguir" }} />);
    expect(screen.getByRole("button", { name: "Salir" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Seguir/ })).toBeInTheDocument();
  });

  it("KapiuaraWizard: Spanish defaults without provider", () => {
    renderKapiuara(<KapiuaraWizard steps={steps} />);
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Siguiente/ })).toBeInTheDocument();
  });

  it("KapiuaraWizard: back and finish from the provider; backLabel/finishLabel win", async () => {
    const EN_WZ: KapiuaraLabelOverrides = { wizard: { back: "Back", finish: "Finish", next: "Next" } };
    const first = renderKapiuara(
      <KapiuaraLocaleProvider labels={EN_WZ}>
        <KapiuaraWizard steps={steps} />
      </KapiuaraLocaleProvider>
    );
    await first.user.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByRole("button", { name: /Back/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Finish" })).toBeInTheDocument();
    first.unmount();

    const second = renderKapiuara(
      <KapiuaraLocaleProvider labels={EN_WZ}>
        <KapiuaraWizard steps={steps} defaultStep={1} backLabel="Volver" finishLabel="Listo" />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("button", { name: /Volver/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Listo" })).toBeInTheDocument();
    second.unmount();
  });

  it("KapiuaraWizard: an explicit null label renders nothing (no fallback to labels)", () => {
    const { container, unmount } = renderKapiuara(
      <KapiuaraWizard steps={steps} nextLabel={null} cancelLabel={null} />
    );
    const [cancel, next] = Array.from(container.querySelectorAll(".kapiuara-wz__nav button"));
    expect(cancel).toHaveTextContent(/^$/);
    expect(next).toHaveTextContent(/^$/);
    unmount();

    const last = renderKapiuara(
      <KapiuaraWizard steps={steps} defaultStep={1} backLabel={null} finishLabel={null} />
    );
    expect(last.container.querySelector(".kapiuara-wz__nav")).toHaveTextContent(/^$/);
  });

  it("KapiuaraFab: accessible name from the provider; `label` wins", () => {
    const { unmount } = inEn(<KapiuaraFab />);
    expect(screen.getByRole("button", { name: "Action" })).toBeInTheDocument();
    unmount();
    inEn(<KapiuaraFab label="Nuevo" />);
    expect(screen.getByRole("button", { name: "Nuevo" })).toBeInTheDocument();
  });

  it("KapiuaraRating: name and value text localized; `aria-label` wins", () => {
    const { unmount } = inEn(<KapiuaraRating value={3} />);
    expect(screen.getByRole("img", { name: "Rating: 3 of 5" })).toBeInTheDocument();
    unmount();
    inEn(<KapiuaraRating value={2} onChange={() => {}} aria-label="Score" />);
    const slider = screen.getByRole("slider", { name: "Score" });
    expect(slider).toHaveAttribute("aria-valuetext", "2 of 5");
  });

  it("KapiuaraRating: Spanish default", () => {
    renderKapiuara(<KapiuaraRating value={3} />);
    expect(screen.getByRole("img", { name: "Calificación: 3 de 5" })).toBeInTheDocument();
  });

  it("KapiuaraCuitInput: invalid message from the provider; `invalidMessage` wins; neutral default", () => {
    const first = renderKapiuara(<KapiuaraCuitInput label="CUIT" defaultValue={BAD_CUIT} />);
    expect(screen.getByText("CUIT inválido: revisa el dígito verificador")).toBeInTheDocument();
    first.unmount();
    const en = inEn(<KapiuaraCuitInput label="CUIT" defaultValue={BAD_CUIT} />);
    expect(screen.getByText("Invalid CUIT")).toBeInTheDocument();
    en.unmount();
    inEn(<KapiuaraCuitInput label="CUIT" defaultValue={BAD_CUIT} invalidMessage="Revisar" />);
    expect(screen.getByText("Revisar")).toBeInTheDocument();
  });

  it("KapiuaraRail: navigation name from the provider; `aria-label` wins", () => {
    const { unmount } = inEn(<KapiuaraRail items={[]} />);
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    unmount();
    inEn(<KapiuaraRail items={[]} aria-label="Sistemas" />);
    expect(screen.getByRole("navigation", { name: "Sistemas" })).toBeInTheDocument();
  });
});

describe("neutral Spanish defaults (no voseo)", () => {
  it("KapiuaraFileUpload", () => {
    renderKapiuara(<KapiuaraFileUpload onChange={() => {}} />);
    expect(screen.getByText(/Arrastra archivos o/)).toBeInTheDocument();
    expect(screen.getByText("elige")).toBeInTheDocument();
  });
});
