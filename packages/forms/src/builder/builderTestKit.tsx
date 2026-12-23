// Sólo para los tests del armador: un anfitrión que guarda el valor, y el `<dialog>` que jsdom no trae.
import { useState } from "react";
import { act, screen, within } from "@testing-library/react";
import type { KapiQuestionnaire } from "../model";
import { renderKapi } from "../test/renderKapi";
import { counter } from "./builder.fixtures";
import { KapiQuestionnaireBuilder } from "./KapiQuestionnaireBuilder";
import type { KapiQuestionnaireBuilderProps } from "./KapiQuestionnaireBuilder";

const dialog = HTMLDialogElement.prototype;
if (typeof dialog.showModal !== "function") {
  dialog.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
    this.querySelector<HTMLElement>("button, input, [tabindex]")?.focus();
  };
  dialog.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

type Setup = Partial<Omit<KapiQuestionnaireBuilderProps, "questionnaire" | "onChange">>;

/** Monta el armador sobre un valor y devuelve cómo leer el último que recibió `onChange`. */
export const setup = (
  initial: KapiQuestionnaire,
  props: Setup = {}
): Pick<ReturnType<typeof renderKapi>, "user" | "container" | "unmount"> & {
  sent: KapiQuestionnaire[];
  value: () => KapiQuestionnaire;
  replace: (next: KapiQuestionnaire) => void;
  update: (next: Setup) => void;
} => {
  const sent: KapiQuestionnaire[] = [];
  let replace: (next: KapiQuestionnaire) => void = () => {};
  const createId = counter();
  const Host = (extra: Setup) => {
    const [value, setValue] = useState(initial);
    replace = setValue;
    return (
      <KapiQuestionnaireBuilder
        createId={createId}
        {...extra}
        questionnaire={value}
        onChange={(next) => {
          sent.push(next);
          setValue(next);
        }}
      />
    );
  };
  const view = renderKapi(<Host {...props} />);
  return {
    user: view.user,
    container: view.container,
    unmount: view.unmount,
    sent,
    value: () => sent[sent.length - 1] ?? initial,
    replace: (next: KapiQuestionnaire) => replace(next),
    update: (next: Setup) => view.rerender(<Host {...props} {...next} />)
  };
};

export const button = (name: string | RegExp) => screen.getByRole("button", { name });
export const status = () => screen.getByRole("status");
/** La persona sale del campo, como al apretar «Guardar» en la app. */
export const leaveField = () => act(() => (document.activeElement as HTMLElement).blur());
/** Una acción del menú «Más» de una pregunta o una sección. */
export const menuAction = async (
  user: ReturnType<typeof setup>["user"],
  name: string | RegExp,
  action: string
) => {
  await user.click(button(name));
  await user.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: action }));
};
