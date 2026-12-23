// El foco cuando React todavía tiene efectos pendientes: `act` los corre todos y tapa el defecto, así
// que aquí los eventos van directo al DOM, como en un navegador.
import { Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KapiFormQuestion, KapiQuestionnaire } from "../model";
import { counter, questionOf } from "./builder.fixtures";
import { KapiQuestionnaireBuilder } from "./KapiQuestionnaireBuilder";

const START: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "T",
  sections: [
    {
      id: "s",
      title: "S",
      questions: [{ id: "q", type: "single_choice", title: "Q", options: [{ id: "a", label: "" }] }]
    }
  ]
};
type Env = { IS_REACT_ACT_ENVIRONMENT?: boolean };
const env = globalThis as Env;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let root: Root;
let value: KapiQuestionnaire;
/** La app trae un cuestionario por su cuenta. */
let load: (questionnaire: KapiQuestionnaire) => void;
let onCommit: (() => void) | null = null;
/** Una app que tarda: cada cambio espera a que el test conteste, así ningún caso depende del reloj. */
let late: (() => void)[] = [];
const hold = (run: () => void) => void late.push(run);
const answerNext = () => late.shift()!();
const focused = (find: () => Element) =>
  vi.waitFor(() => {
    expect(find()).toBeDefined();
    expect(document.activeElement).toBe(find());
  });
/** `apply` decide cuándo la app aplica el cambio. */
const mount = async (apply: (run: () => void) => void) => {
  const container = document.body.appendChild(document.createElement("div"));
  container.className = "kapi";
  root = createRoot(container);
  const createId = counter();
  const Host = () => {
    const [current, setCurrent] = useState(START);
    value = current;
    load = setCurrent;
    return (
      <Profiler id="host" onRender={() => onCommit?.()}>
        <KapiQuestionnaireBuilder
          questionnaire={current}
          createId={createId}
          onChange={(next) => apply(() => setCurrent(next))}
        />
      </Profiler>
    );
  };
  root.render(<Host />);
  await wait(30);
  toggle().click();
  await wait(30);
};
const byName = <T extends Element>(selector: string, name: string) =>
  [...document.querySelectorAll<T>(selector)].find(
    (element) => element.getAttribute("aria-label") === name || element.textContent === name
  )!;
const toggle = () => byName<HTMLButtonElement>("button", "1. Q");
const option = (n: number) => byName<HTMLInputElement>("input", `Opción ${n}`);
const type = (input: HTMLInputElement, text: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
};
const press = (key: string) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
  );
const labels = () =>
  (questionOf(value, "q") as Extract<KapiFormQuestion, { type: "single_choice" }>).options.map(
    (o) => o.label
  );

let before: boolean | undefined;
beforeEach(() => {
  before = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(async () => {
  onCommit = null;
  late = [];
  root.unmount();
  await wait(0);
  document.body.innerHTML = "";
  env.IS_REACT_ACT_ENVIRONMENT = before as boolean;
});

describe("builder: focus with effects still pending", () => {
  it("Enter right after a letter goes to the new option, not to the title that closes the card", async () => {
    await mount((run) => run());
    option(1).focus();
    const seen: string[] = [];
    document.addEventListener("focusin", (event) =>
      seen.push(
        (event.target as Element).getAttribute("aria-label") ?? (event.target as Element).textContent!
      )
    );
    await new Promise<void>((resolve) => {
      const index = document.querySelector("[role=tree]")!;
      const pending = index.textContent;
      // El índice va un paso atrás: se dibuja aparte, después de la letra. Si eso tarda más de lo que
      // React toma de corrido, suelta el hilo con los efectos de ese dibujo pendientes: ahí llega la tecla.
      onCommit = () => {
        if (index.textContent === pending) return;
        onCommit = null;
        const until = performance.now() + 20;
        while (performance.now() < until);
        queueMicrotask(() => {
          press("Enter");
          resolve();
        });
      };
      type(option(1), "R");
    });
    await wait(30);
    expect(labels()).toEqual(["R", ""]);
    expect(document.activeElement).toBe(option(2));
    expect(seen).toEqual(["Opción 2"]);
  });

  it("while a late app has not answered, the focus stays in the field", async () => {
    await mount(hold);
    option(1).focus();
    press("Enter");
    await wait(30);
    expect(document.activeElement).toBe(option(1));
    answerNext();
    await focused(() => option(2));
  });

  it("the late answer to the letter before Enter is not the answer to Enter", async () => {
    await mount(hold);
    option(1).focus();
    const seen: string[] = [];
    document.addEventListener("focusin", (event) =>
      seen.push(
        (event.target as Element).getAttribute("aria-label") ?? (event.target as Element).textContent!
      )
    );
    type(option(1), "R");
    await wait(30);
    press("Enter");
    await wait(30);
    answerNext();
    await wait(30);
    expect(document.activeElement).toBe(option(1));
    answerNext();
    await focused(() => option(2));
    expect(seen).toEqual(["Opción 2"]);
  });

  it("another questionnaire that arrives after a rejected change does not take the focus", async () => {
    await mount(() => undefined);
    option(1).focus();
    press("Enter");
    await wait(30);
    load({ ...START, title: "Otro" });
    await wait(30);
    expect(document.activeElement).toBe(option(1));
  });

  it("a rejected change never moves the focus, not even with a later accepted one", async () => {
    let accept = false;
    await mount((run) => (accept ? run() : undefined));
    option(1).focus();
    press("Enter");
    await wait(30);
    expect(document.activeElement).toBe(option(1));
    accept = true;
    type(option(1), "R");
    await wait(30);
    expect(labels()).toEqual(["R"]);
    expect(document.activeElement).toBe(option(1));
  });

  it("a late answer does not take the focus back from where the person went", async () => {
    await mount(hold);
    option(1).focus();
    press("Enter");
    await wait(30);
    const preview = byName<HTMLButtonElement>("button", "Vista previa");
    preview.focus();
    answerNext();
    await vi.waitFor(() => expect(option(2)).toBeDefined());
    await wait(30);
    expect(document.activeElement).toBe(preview);
  });

  it("a late app: a removed option takes the focus to its neighbour once it is gone", async () => {
    await mount(hold);
    option(1).focus();
    press("Enter");
    await wait(30);
    answerNext();
    await focused(() => option(2));
    press("Backspace");
    await wait(30);
    expect(document.activeElement).toBe(option(2));
    answerNext();
    await vi.waitFor(() => expect(labels()).toEqual([""]));
    await focused(() => option(1));
  });
});
