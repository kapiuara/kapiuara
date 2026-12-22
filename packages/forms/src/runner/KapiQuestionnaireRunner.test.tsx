import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KapiQuestionnaireRunner } from "../index";
import type { KapiFormAnswers, KapiFormFile, KapiQuestionnaire } from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { AREAS, REPEATED, SHUFFLED, WALK, WITH_FILE } from "./runner.fixtures";

const heading = (name: string) => screen.getByRole("heading", { level: 2, name });
const next = () => screen.getByRole("button", { name: "Siguiente" });
const previous = () => screen.getByRole("button", { name: "Anterior" });
const lastCall = <T,>(spy: { mock: { calls: T[][] } }): T => spy.mock.calls.at(-1)?.[0] as T;

describe("KapiQuestionnaireRunner · modo section", () => {
  it("recorre el cuestionario: responde, aparece la condicional, vuelve, revisa y envía lo limpio", async () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} onChange={onChange} onSubmit={onSubmit} />
    );

    expect(heading("Tus datos")).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Anterior" })).not.toBeInTheDocument();
    // La condicional no está, y la numeración no le guarda lugar.
    expect(screen.queryByText(/con qué frecuencia/)).not.toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: /1\. ¿Cómo te llamas\?/ }), "Ana");
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: { nombre: { text: "Ana" } } });
    await user.click(screen.getByRole("radio", { name: "Sí" }));
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({
      answers: { nombre: { text: "Ana" }, usa: { yesNo: true } }
    });

    // Aparece la pregunta condicional, con el nombre en su título, y un paso más.
    expect(screen.getByRole("group", { name: /3\. Ana, ¿con qué frecuencia\?/ })).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 3")).toBeInTheDocument();

    await user.click(next());
    expect(heading("Detalle")).toHaveFocus();
    expect(screen.getByText("Paso 2 de 3")).toBeInTheDocument();
    // El bloque informativo no lleva número; la pregunta siguiente sigue la cuenta.
    expect(screen.getByText("Lo que sigue es opcional.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "4. Ana, cuéntanos más" })).toBeInTheDocument();

    await user.click(previous());
    expect(heading("Tus datos")).toHaveFocus();
    expect(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ })).toHaveValue("Ana");

    await user.click(next());
    await user.click(next());
    expect(heading("Cierre")).toHaveFocus();
    await user.click(screen.getByRole("checkbox", { name: "Acepto" }));
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));

    expect(heading("Revisa tus respuestas")).toHaveFocus();
    const datos = screen.getByRole("heading", { level: 3, name: "Tus datos" }).closest(".kapi-card");
    expect(datos).not.toBeNull();
    expect(within(datos as HTMLElement).getByText("Ana")).toBeInTheDocument();
    expect(within(datos as HTMLElement).getByText("Sí")).toBeInTheDocument();
    // Una pregunta opcional sin responder lo dice.
    expect(screen.getAllByText("Sin respuesta")).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      answers: { nombre: { text: "Ana" }, usa: { yesNo: true }, acepta: { accepted: true } }
    });
  });

  it("«Editar» en la revisión vuelve a la sección", async () => {
    const value: KapiFormAnswers = {
      answers: { nombre: { text: "Ana" }, usa: { yesNo: false }, acepta: { accepted: true } }
    };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} defaultValue={value} onSubmit={() => {}} />
    );
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    await user.click(screen.getByRole("button", { name: "Editar Tus datos" }));
    expect(heading("Tus datos")).toHaveFocus();
  });

  it("sin revisión, el último paso envía", async () => {
    const onSubmit = vi.fn();
    const value: KapiFormAnswers = {
      answers: { nombre: { text: "Ana" }, usa: { yesNo: false }, acepta: { accepted: true } }
    };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WALK}
        cover={false}
        review={false}
        defaultValue={value}
        onSubmit={onSubmit}
      />
    );
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledWith(value);
  });

  it("«Siguiente» valida sólo el paso: resumen con foco, enlace al campo, y al corregir se va", async () => {
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} onSubmit={() => {}} />
    );
    await user.click(next());

    // No avanzó, y el resumen tiene el foco.
    expect(heading("Tus datos")).toBeInTheDocument();
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(within(summary).getByText("Revisa estas respuestas antes de seguir")).toBeInTheDocument();
    expect(within(summary).getAllByRole("link")).toHaveLength(2);
    // Lo anuncia el resumen y nadie más: los campos no llevan su propia alerta.
    expect(screen.getAllByRole("alert")).toHaveLength(1);

    const name = screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ });
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(/Responde esta pregunta\./);

    await user.click(within(summary).getByRole("link", { name: /¿Cómo te llamas\?/ }));
    expect(name).toHaveFocus();

    await user.type(name, "Ana");
    expect(name).not.toHaveAttribute("aria-invalid");
    expect(name).toHaveFocus();
    expect(within(screen.getByRole("alert")).getAllByRole("link")).toHaveLength(1);

    await user.click(screen.getByRole("radio", { name: "No" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(next());
    expect(heading("Cierre")).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("«Anterior» no valida", async () => {
    const value: KapiFormAnswers = { answers: { nombre: { text: "Ana" }, usa: { yesNo: false } } };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} defaultValue={value} onSubmit={() => {}} />
    );
    await user.click(next());
    expect(heading("Cierre")).toBeInTheDocument();
    // El consentimiento es obligatorio y está sin aceptar: volver no lo reclama.
    await user.click(previous());
    expect(heading("Tus datos")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("si el paso desaparece porque cambió una respuesta, queda en el anterior más cercano", async () => {
    const yes: KapiFormAnswers = { answers: { nombre: { text: "Ana" }, usa: { yesNo: true } } };
    const no: KapiFormAnswers = { answers: { nombre: { text: "Ana" }, usa: { yesNo: false } } };
    const props = { questionnaire: WALK, cover: false as const, onSubmit: () => {} };
    const { user, rerender } = renderKapi(<KapiQuestionnaireRunner {...props} value={yes} />);
    await user.click(next());
    expect(heading("Detalle")).toBeInTheDocument();

    rerender(<KapiQuestionnaireRunner {...props} value={no} />);
    expect(screen.queryByRole("heading", { level: 2, name: "Detalle" })).not.toBeInTheDocument();
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 2")).toBeInTheDocument();
  });

  it("un envío rechazado muestra el error y conserva las respuestas", async () => {
    const value: KapiFormAnswers = {
      answers: { nombre: { text: "Ana" }, usa: { yesNo: false }, acepta: { accepted: true } }
    };
    const onSubmit = vi.fn().mockRejectedValue(new Error("sin red"));
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WALK}
        cover={false}
        defaultValue={value}
        onChange={onChange}
        onSubmit={onSubmit}
      />
    );
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudieron enviar tus respuestas");
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    // Se puede volver a intentar.
    expect(screen.getByRole("button", { name: "Enviar" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("mientras envía, los botones quedan deshabilitados y el de enviar ocupado", async () => {
    const value: KapiFormAnswers = {
      answers: { nombre: { text: "Ana" }, usa: { yesNo: false }, acepta: { accepted: true } }
    };
    let finish: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} defaultValue={value} onSubmit={onSubmit} />
    );
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(screen.getByRole("button", { name: "Enviar" })).toHaveAttribute("aria-busy", "true");
    expect(previous()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Editar Tus datos" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    await waitFor(() => expect(previous()).toBeEnabled());
  });

  it("`submitting` deshabilita desde afuera", () => {
    renderKapi(<KapiQuestionnaireRunner questionnaire={WALK} cover={false} submitting onSubmit={() => {}} />);
    expect(next()).toBeDisabled();
  });

  it("dibuja el estado del guardado que pasa la app", () => {
    renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} saveStatus="saving" onSubmit={() => {}} />
    );
    expect(screen.getByRole("status")).toHaveTextContent("Guardando");
  });

  it("el avance por respondidas se lee, y la revisión pasa axe", async () => {
    const value: KapiFormAnswers = {
      answers: { nombre: { text: "Ana" }, usa: { yesNo: false }, acepta: { accepted: true } }
    };
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} defaultValue={value} onSubmit={() => {}} />
    );
    expect(screen.getByText("Respondiste 3 de 3 preguntas.")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Paso 1 de 2" })).toBeInTheDocument();
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiQuestionnaireRunner · modo question", () => {
  it("muestra una pregunta por paso, con «Pregunta N de M»", async () => {
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={WALK} cover={false} mode="question" onSubmit={() => {}} />
    );
    expect(screen.getByText("Pregunta 1 de 3")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Sí" })).not.toBeInTheDocument();

    // Enter en el campo avanza, igual que «Siguiente».
    await user.type(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ }), "Ana{Enter}");
    expect(screen.getByText("Pregunta 2 de 3")).toBeInTheDocument();
    expect(heading("Tus datos")).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Sí" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await user.click(previous());
    expect(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ })).toHaveValue("Ana");
  });
});

describe("KapiQuestionnaireRunner · sección repetida", () => {
  it("da un paso por elemento, con su nombre en el encabezado, y deja saltearlo", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={REPEATED}
        lists={AREAS}
        cover={false}
        review={false}
        onSubmit={onSubmit}
      />
    );
    expect(heading("Área Ventas")).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 2")).toBeInTheDocument();
    const ventas = screen.getByRole("radiogroup", { name: /1\. ¿Qué nota le pones a Ventas\?/ });
    await user.click(within(ventas).getByRole("radio", { name: "4" }));
    await user.click(next());

    expect(heading("Área Compras")).toHaveFocus();
    expect(
      screen.getByRole("radiogroup", { name: /2\. ¿Qué nota le pones a Compras\?/ })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "No corresponde" }));
    // Las preguntas se van; el paso queda para poder arrepentirse.
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(heading("Área Compras")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "No corresponde" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledWith({
      answers: {},
      repeated: {
        por_area: { ventas: { answers: { nota: { number: 4 } } }, compras: { notApplicable: true } }
      }
    });
  });

  it("en modo question, saltear un elemento lo deja en un solo paso y se puede deshacer", async () => {
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={REPEATED}
        lists={AREAS}
        cover={false}
        mode="question"
        onSubmit={() => {}}
      />
    );
    await user.click(screen.getByRole("checkbox", { name: "No corresponde" }));
    expect(heading("Área Ventas")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "No corresponde" }));
    expect(screen.getByRole("radiogroup", { name: /Ventas/ })).toBeInTheDocument();
  });
});

describe("KapiQuestionnaireRunner · mezcla", () => {
  const optionOrder = (seed?: string): string[] => {
    const { unmount } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={SHUFFLED}
        cover={false}
        onSubmit={() => {}}
        {...(seed !== undefined && { seed })}
      />
    );
    const names = screen.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent ?? "");
    unmount();
    return names;
  };

  it("la misma semilla da el mismo orden, otra semilla da otro, y «Otro» queda al final", () => {
    const first = optionOrder("persona-1");
    expect(optionOrder("persona-1")).toEqual(first);
    expect(optionOrder("persona-2")).not.toEqual(first);
    expect([...first].sort()).toEqual([...optionOrder("persona-2")].sort());
    expect(first.at(-1)).toBe("Otro");
  });

  it("sin semilla no se mezcla nada", () => {
    expect(optionOrder().slice(0, 3)).toEqual(["Rojo", "Verde", "Azul"]);
  });
});

describe("KapiQuestionnaireRunner · portada", () => {
  it("muestra la portada primero y «Comenzar» lleva al primer paso", async () => {
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WALK}
        cover={{ anonymous: true, estimatedMinutes: 5 }}
        onSubmit={() => {}}
      />
    );
    expect(heading("Encuesta de uso")).toBeInTheDocument();
    expect(screen.getByText("Queremos saber cómo usas el servicio.")).toBeInTheDocument();
    // Sin respuestas se ven tres preguntas: las condicionales no cuentan todavía.
    expect(screen.getByText("3 preguntas")).toBeInTheDocument();
    expect(screen.getByText("Unos 5 minutos")).toBeInTheDocument();
    expect(screen.getByText(/Tus respuestas son anónimas/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await user.click(screen.getByRole("button", { name: "Comenzar" }));
    expect(heading("Tus datos")).toHaveFocus();
  });

  it("con respuestas ya guardadas, el botón dice «Continuar»", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WALK}
        defaultValue={{ answers: { nombre: { text: "Ana" } } }}
        onSubmit={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: "Continuar" })).toBeInTheDocument();
  });
});

describe("KapiQuestionnaireRunner · archivos y tipos propios", () => {
  it("sin `onUpload`, la pregunta de archivo queda deshabilitada y lo dice", () => {
    renderKapi(<KapiQuestionnaireRunner questionnaire={WITH_FILE} cover={false} onSubmit={() => {}} />);
    expect(screen.getByText("En este momento no se pueden adjuntar archivos.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Adjunta el comprobante/ })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("con `onUpload`, sube el archivo y guarda sus datos", async () => {
    const onChange = vi.fn();
    const uploaded: KapiFormFile = { id: "f-1", name: "comprobante.pdf", size: 4 };
    const onUpload = vi.fn().mockResolvedValue(uploaded);
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        onChange={onChange}
        onUpload={onUpload}
        onSubmit={() => {}}
      />
    );
    const file = new File(["hola"], "comprobante.pdf", { type: "application/pdf" });
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, file);

    await waitFor(() =>
      expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: { comprobante: { files: [uploaded] } } })
    );
    expect(onUpload).toHaveBeenCalledWith(file, {
      questionId: "comprobante",
      sectionId: "adjuntos",
      elementId: null
    });
  });

  it("`renderQuestion` reemplaza el dibujo de una pregunta y deja las demás como están", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WALK}
        cover={false}
        onChange={onChange}
        onSubmit={() => {}}
        renderQuestion={({ question, id, label, onChange: change }) =>
          question.id === "nombre" ? (
            <button type="button" id={id} onClick={() => change({ text: "Bea" })}>
              Propio: {label}
            </button>
          ) : undefined
        }
      />
    );
    await user.click(screen.getByRole("button", { name: "Propio: 1. ¿Cómo te llamas?" }));
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: { nombre: { text: "Bea" } } });
    expect(screen.getByRole("radio", { name: "Sí" })).toBeInTheDocument();
  });
});

describe("KapiQuestionnaireRunner · one announcement per step", () => {
  const GROUPS: KapiQuestionnaire = {
    schemaVersion: 1,
    id: "groups",
    title: "Grupos",
    sections: [
      {
        id: "s1",
        title: "Grupos",
        questions: [
          { id: "edad", type: "number", title: "Edad" },
          {
            id: "m",
            type: "matrix",
            title: "Matriz",
            help: "Ayuda de la matriz",
            required: true,
            rows: [{ id: "r1", label: "Fila" }],
            options: [
              { id: "c1", label: "Uno" },
              { id: "c2", label: "Dos" }
            ]
          },
          {
            id: "r",
            type: "ranking",
            title: "Orden",
            help: "Ayuda del orden",
            required: true,
            options: [
              { id: "a", label: "A" },
              { id: "b", label: "B" }
            ]
          },
          {
            id: "c",
            type: "constant_sum",
            title: "Reparto",
            help: "Ayuda del reparto",
            required: true,
            total: 100,
            options: [
              { id: "a", label: "A" },
              { id: "b", label: "B" }
            ]
          }
        ]
      }
    ]
  };

  it("matrix, ranking and constant sum show their error without a second alert", async () => {
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={GROUPS} cover={false} onSubmit={() => {}} />
    );
    await user.click(screen.getByRole("button", { name: /Revisar|Siguiente|Enviar/ }));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("matrix, ranking and constant sum put their help above the control, like the other questions", () => {
    renderKapi(<KapiQuestionnaireRunner questionnaire={GROUPS} cover={false} onSubmit={() => {}} />);
    const isBefore = (first: Element, second: Element) =>
      (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(isBefore(screen.getByText("Ayuda de la matriz"), screen.getByRole("radio", { name: /Uno/ }))).toBe(
      true
    );
    expect(isBefore(screen.getByText("Ayuda del orden"), screen.getAllByText("A")[0] as Element)).toBe(true);
    expect(isBefore(screen.getByText("Ayuda del reparto"), screen.getByRole("textbox", { name: "A" }))).toBe(
      true
    );
  });

  it("a number outside the range stays as typed: the range is an error, not a silent change", async () => {
    const RANGE: KapiQuestionnaire = {
      ...GROUPS,
      sections: [
        {
          id: "s1",
          title: "Rango",
          questions: [{ id: "edad", type: "number", title: "Edad", min: 18, max: 99 }]
        }
      ]
    };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={RANGE} cover={false} onSubmit={() => {}} />
    );
    const age = screen.getByRole("textbox", { name: /Edad/ });
    await user.type(age, "7");
    await user.tab();
    expect(age).toHaveValue("7");
    await user.clear(age);
    await user.type(age, "3,14159");
    await user.tab();
    expect(age).toHaveValue("3,14159");
  });

  it("a whole number reads back without decimals and a decimal one keeps them", async () => {
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={GROUPS} cover={false} onSubmit={() => {}} />
    );
    const age = screen.getByRole("textbox", { name: /Edad/ });
    await user.type(age, "30");
    await user.tab();
    expect(age).toHaveValue("30");
    await user.clear(age);
    await user.type(age, "3,25");
    await user.tab();
    expect(age).toHaveValue("3,25");
  });
});

describe("KapiQuestionnaireRunner · the «Otro» text limit", () => {
  const withOther = (presentation: "list" | "dropdown"): KapiQuestionnaire => ({
    schemaVersion: 1,
    id: "otro",
    title: "Otro",
    sections: [
      {
        id: "s1",
        title: "S1",
        questions: [
          {
            id: "color",
            type: presentation === "dropdown" ? "single_choice" : "multiple_choice",
            title: "Color",
            other: true,
            ...(presentation === "dropdown" && { presentation }),
            options: [
              { id: "rojo", label: "Rojo" },
              { id: "azul", label: "Azul" }
            ]
          }
        ]
      }
    ]
  });
  const otherOf = (answers: KapiFormAnswers): string => answers.answers?.["color"]?.other ?? "";

  it("counts code points like the evaluator: 300 emoji fit, and the 501st character is cut", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={withOther("list")}
        cover={false}
        onChange={onChange}
        onSubmit={() => {}}
      />
    );
    await user.click(screen.getByRole("checkbox", { name: "Otro" }));
    const field = screen.getByRole("textbox");
    await user.click(field);
    await user.paste("😀".repeat(300));
    expect([...otherOf(lastCall<KapiFormAnswers>(onChange))]).toHaveLength(300);
    await user.paste("😀".repeat(201));
    const kept = otherOf(lastCall<KapiFormAnswers>(onChange));
    expect([...kept]).toHaveLength(500);
    expect(kept).toBe("😀".repeat(500));
    expect(field).toHaveValue(kept);
  });

  it("does the same in the dropdown presentation", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={withOther("dropdown")}
        cover={false}
        value={{ answers: { color: { option: "other", other: "" } } }}
        onChange={onChange}
        onSubmit={() => {}}
      />
    );
    const field = screen.getByRole("textbox");
    await user.click(field);
    await user.paste("😀".repeat(300));
    expect([...otherOf(lastCall<KapiFormAnswers>(onChange))]).toHaveLength(300);
    onChange.mockClear();
    await user.paste("a".repeat(600));
    expect([...otherOf(lastCall<KapiFormAnswers>(onChange))]).toHaveLength(500);
  });
});
