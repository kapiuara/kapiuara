import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAutocomplete } from "./KapiAutocomplete";
import { KapiCheckbox } from "./KapiCheckbox";
import { KapiCheckCard } from "./KapiCheckCard";
import { KapiChecklist } from "./KapiChecklist";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiField } from "./KapiField";
import { KapiFileUpload } from "./KapiFileUpload";
import { KapiInput } from "./KapiInput";
import { KapiInputGroup } from "./KapiInputGroup";
import { KapiDniInput } from "./KapiMaskedInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiRadio } from "./KapiRadio";
import { KapiRating } from "./KapiRating";
import { KapiSegmented } from "./KapiSegmented";
import { KapiSelect } from "./KapiSelect";
import { KapiSlider } from "./KapiSlider";
import { KapiSwitch } from "./KapiSwitch";
import { KapiTagInput } from "./KapiTagInput";
import { KapiTextarea } from "./KapiTextarea";

// Un solo camino de validación (S2): `invalid` es el flag canónico en todo control de formulario;
// `status="err"` queda como alias deprecado con el mismo resultado; `required` va directo como prop.

const noop = () => {};
const OPTIONS = [{ value: "a", label: "Alfa" }];
const ITEMS = [
  { id: "a", label: "Alfa" },
  { id: "b", label: "Beta" }
];

type Case = {
  title: string;
  /** Renderiza el control con las props de validación dadas. */
  render: (props: { invalid?: boolean; required?: boolean }) => ReactElement;
  /** El elemento enfocable que lleva `aria-invalid`. */
  focusable: () => HTMLElement;
  /** Clase de error que pinta el borde rojo (sólo los controles que antes usaban `status`). */
  errClass?: { el: () => HTMLElement; className: string };
  /** `false` si el control no admite obligatorio (zona `role="button"`). */
  required?: false;
};

const textbox = () => screen.getByRole("textbox");

const cases: Case[] = [
  {
    title: "KapiInput",
    render: (p) => <KapiInput aria-label="Nombre" {...p} />,
    focusable: textbox,
    errClass: { el: textbox, className: "kapi-input--err" }
  },
  {
    title: "KapiInput con adornos",
    render: (p) => <KapiInput aria-label="Nombre" clearable {...p} />,
    focusable: textbox,
    errClass: { el: () => textbox().closest(".kapi-inputbox")!, className: "kapi-inputbox--err" }
  },
  {
    title: "KapiInput multiline",
    render: (p) => <KapiInput multiline aria-label="Nota" {...p} />,
    focusable: textbox,
    errClass: { el: textbox, className: "kapi-input--err" }
  },
  {
    title: "KapiTextarea",
    render: (p) => <KapiTextarea aria-label="Nota" {...p} />,
    focusable: textbox,
    errClass: { el: textbox, className: "kapi-input--err" }
  },
  {
    title: "KapiAutocomplete",
    render: (p) => (
      <KapiAutocomplete aria-label="Ciudad" options={["Paraná"]} value="" onChange={noop} {...p} />
    ),
    focusable: () => screen.getByRole("combobox"),
    errClass: { el: () => screen.getByRole("combobox"), className: "kapi-input--err" }
  },
  {
    title: "KapiNumberStepper",
    render: (p) => <KapiNumberStepper aria-label="Cantidad" value={1} onChange={noop} {...p} />,
    focusable: () => screen.getByRole("spinbutton"),
    errClass: { el: () => screen.getByRole("spinbutton"), className: "kapi-input--err" }
  },
  {
    title: "KapiDniInput",
    render: (p) => <KapiDniInput aria-label="DNI" {...p} />,
    focusable: textbox,
    errClass: { el: textbox, className: "kapi-input--err" }
  },
  {
    title: "KapiTagInput",
    render: (p) => <KapiTagInput aria-label="Correos" {...p} />,
    focusable: textbox,
    errClass: { el: () => textbox().closest(".kapi-taginput")!, className: "kapi-taginput--err" }
  },
  {
    title: "KapiSelect",
    render: (p) => <KapiSelect aria-label="Sede" options={OPTIONS} {...p} />,
    focusable: () => screen.getByRole("combobox")
  },
  {
    title: "KapiDatePicker",
    render: (p) => <KapiDatePicker aria-label="Fecha" {...p} />,
    focusable: textbox
  },
  {
    title: "KapiDateRangePicker",
    render: (p) => <KapiDateRangePicker aria-label="Período" {...p} />,
    focusable: textbox
  },
  {
    title: "KapiChecklist",
    render: (p) => <KapiChecklist aria-label="Columnas" items={ITEMS} searchable={false} {...p} />,
    focusable: () => screen.getByRole("listbox")
  },
  {
    title: "KapiCheckbox",
    render: (p) => <KapiCheckbox aria-label="Acepto" {...p} />,
    focusable: () => screen.getByRole("checkbox")
  },
  {
    title: "KapiSwitch",
    render: (p) => <KapiSwitch aria-label="Avisos" {...p} />,
    focusable: () => screen.getByRole("switch")
  },
  {
    title: "KapiRadio",
    render: (p) => <KapiRadio aria-label="Mañana" name="turno" {...p} />,
    focusable: () => screen.getByRole("radio")
  },
  {
    title: "KapiCheckCard",
    render: (p) => <KapiCheckCard label="Plan" checked={false} onChange={noop} {...p} />,
    focusable: () => screen.getByRole("checkbox")
  },
  {
    title: "KapiSlider",
    render: (p) => <KapiSlider aria-label="Volumen" value={5} onChange={noop} {...p} />,
    focusable: () => screen.getByRole("slider")
  },
  {
    title: "KapiSegmented",
    render: (p) => (
      <KapiSegmented
        aria-label="Turno"
        items={[
          { id: "m", label: "Mañana" },
          { id: "t", label: "Tarde" }
        ]}
        value="m"
        onChange={noop}
        {...p}
      />
    ),
    focusable: () => screen.getByRole("radiogroup")
  },
  {
    title: "KapiRating",
    render: (p) => <KapiRating aria-label="Puntaje" value={3} onChange={noop} {...p} />,
    focusable: () => screen.getByRole("slider")
  },
  {
    title: "KapiFileUpload",
    render: (p) => <KapiFileUpload {...p} />,
    focusable: () => screen.getByRole("button"),
    required: false
  }
];

describe("validación: invalid y required en todo control (DOM)", () => {
  for (const c of cases) {
    it(`${c.title}: invalid marca aria-invalid${c.errClass ? " y el borde de error" : ""}`, () => {
      const { unmount } = renderKapi(c.render({ invalid: true }));
      expect(c.focusable()).toHaveAttribute("aria-invalid", "true");
      if (c.errClass) expect(c.errClass.el()).toHaveClass(c.errClass.className);
      unmount();
      renderKapi(c.render({}));
      expect(c.focusable()).not.toHaveAttribute("aria-invalid");
      if (c.errClass) expect(c.errClass.el()).not.toHaveClass(c.errClass.className);
    });

    if (c.required !== false) {
      it(`${c.title}: required lo marca obligatorio`, () => {
        renderKapi(c.render({ required: true }));
        const el = c.focusable();
        const native = el.hasAttribute("required");
        expect(native || el.getAttribute("aria-required") === "true").toBe(true);
      });
    }
  }

  it("invalid desde el KapiField llega a los selectores (sin prop propia)", () => {
    renderKapi(
      <>
        <KapiField label="Sede" invalid required>
          <KapiSelect options={OPTIONS} />
        </KapiField>
        <KapiField label="Cantidad" invalid>
          <KapiNumberStepper value={1} onChange={noop} />
        </KapiField>
      </>
    );
    const sede = screen.getByRole("combobox", { name: /Sede/ });
    expect(sede).toHaveAttribute("aria-invalid", "true");
    expect(sede).toHaveAttribute("aria-required", "true");
    expect(screen.getByRole("spinbutton", { name: "Cantidad" })).toHaveAttribute("aria-invalid", "true");
  });

  it("invalid={false} en el control gana sobre el KapiField", () => {
    renderKapi(
      <KapiField label="Fecha" invalid>
        <KapiDatePicker invalid={false} />
      </KapiField>
    );
    expect(screen.getByRole("textbox", { name: "Fecha" })).not.toHaveAttribute("aria-invalid");
  });

  it("KapiField invalid: control inválido y ayuda de error que interrumpe", async () => {
    const { container } = renderKapi(
      <KapiField label="Email" help="Revisa el email" invalid>
        <KapiInput />
      </KapiField>
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true");
    const help = screen.getByRole("alert");
    expect(help).toHaveTextContent("Revisa el email");
    expect(help).toHaveClass("kapi-help--err");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiInput con label e invalid: el campo propio pinta la ayuda de error", async () => {
    const { container } = renderKapi(<KapiInput label="Nombre" help="Falta el nombre" invalid />);
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveClass("kapi-help--err");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiInputGroup invalid pinta el borde de error del grupo", () => {
    renderKapi(
      <KapiInputGroup invalid aria-label="Monto">
        <KapiInput aria-label="Monto" />
      </KapiInputGroup>
    );
    expect(screen.getByRole("group")).toHaveClass("kapi-inputgroup--err");
  });

  it("status ok y pending siguen en status (no son errores)", () => {
    renderKapi(
      <>
        <KapiInput aria-label="Ok" status="ok" />
        <KapiInput aria-label="Pendiente" status="pending" />
      </>
    );
    expect(screen.getByRole("textbox", { name: "Ok" })).toHaveClass("kapi-input--ok");
    expect(screen.getByRole("textbox", { name: "Ok" })).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("textbox", { name: "Pendiente" })).toHaveClass("kapi-input--pending");
  });
});

describe("validación: alias deprecados siguen funcionando (DOM)", () => {
  const legacy: { title: string; el: () => HTMLElement; node: ReactElement; className: string }[] = [
    {
      title: "KapiInput",
      node: <KapiInput aria-label="X" status="err" />,
      el: textbox,
      className: "kapi-input--err"
    },
    {
      title: "KapiTextarea",
      node: <KapiTextarea aria-label="X" status="err" />,
      el: textbox,
      className: "kapi-input--err"
    },
    {
      title: "KapiAutocomplete",
      node: <KapiAutocomplete aria-label="X" options={["a"]} value="" onChange={noop} status="err" />,
      el: () => screen.getByRole("combobox"),
      className: "kapi-input--err"
    },
    {
      title: "KapiNumberStepper",
      node: <KapiNumberStepper aria-label="X" value={1} onChange={noop} status="err" />,
      el: () => screen.getByRole("spinbutton"),
      className: "kapi-input--err"
    }
  ];

  for (const { title, node, el, className } of legacy) {
    it(`${title}: status="err" marca aria-invalid y el borde de error`, () => {
      renderKapi(node);
      expect(el()).toHaveAttribute("aria-invalid", "true");
      expect(el()).toHaveClass(className);
    });
  }

  it('KapiField status="err" sigue marcando inválido al control', () => {
    renderKapi(
      <KapiField label="Sede" help="Elige una" status="err">
        <KapiSelect options={OPTIONS} />
      </KapiField>
    );
    expect(screen.getByRole("combobox", { name: "Sede" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveClass("kapi-help--err");
  });

  it('KapiInputGroup status="err" sigue pintando el grupo', () => {
    renderKapi(
      <KapiInputGroup status="err" aria-label="Monto">
        <KapiInput aria-label="Monto" />
      </KapiInputGroup>
    );
    expect(screen.getByRole("group")).toHaveClass("kapi-inputgroup--err");
  });

  it("KapiNumberStepper y KapiSlider: fieldClassName es la canónica; wrapperClassName sigue andando", () => {
    renderKapi(
      <>
        <KapiNumberStepper aria-label="A" value={1} onChange={noop} fieldClassName="nuevo-a" />
        <KapiNumberStepper aria-label="B" value={1} onChange={noop} wrapperClassName="viejo-b" />
        <KapiSlider aria-label="C" value={1} onChange={noop} fieldClassName="nuevo-c" />
        <KapiSlider aria-label="D" value={1} onChange={noop} wrapperClassName="viejo-d" />
      </>
    );
    expect(screen.getByRole("spinbutton", { name: "A" }).closest(".kapi-stepper")).toHaveClass("nuevo-a");
    expect(screen.getByRole("spinbutton", { name: "B" }).closest(".kapi-stepper")).toHaveClass("viejo-b");
    expect(screen.getByRole("slider", { name: "C" }).closest(".kapi-slider")).toHaveClass("nuevo-c");
    expect(screen.getByRole("slider", { name: "D" }).closest(".kapi-slider")).toHaveClass("viejo-d");
  });
});
