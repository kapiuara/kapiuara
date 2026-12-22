import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiConstantSum } from "./KapiConstantSum";
import type { KapiFieldHelpPosition } from "./fieldLogic";
import { KapiMatrix } from "./KapiMatrix";
import { KapiRankList } from "./KapiRankList";

type GroupProps = {
  help?: string;
  error?: string;
  helpPosition?: KapiFieldHelpPosition;
};

const OPTIONS = [
  { id: "a", label: "Uno" },
  { id: "b", label: "Dos" }
];

/** Each survey group with the same question, and the slot of the part its help sits next to. */
const GROUPS: [name: string, body: string, render: (props: GroupProps) => ReactElement][] = [
  [
    "KapiMatrix",
    "matrix-table",
    (props) => <KapiMatrix label="Pregunta" rows={OPTIONS} columns={OPTIONS} {...props} />
  ],
  [
    "KapiRankList",
    "rankList-lists",
    (props) => <KapiRankList label="Pregunta" options={OPTIONS} {...props} />
  ],
  [
    "KapiConstantSum",
    "constantSum-rows",
    (props) => <KapiConstantSum label="Pregunta" options={OPTIONS} total={100} {...props} />
  ]
];

describe("`helpPosition` on the survey groups that draw their own help", () => {
  for (const [name, bodySlot, render] of GROUPS) {
    const body = (container: HTMLElement) => container.querySelector(`[data-slot="${bodySlot}"]`)!;

    it(`${name}: the help stays below the control by default`, () => {
      const { container } = renderKapi(render({ help: "Una ayuda" }));
      const help = screen.getByText("Una ayuda");
      expect(body(container).compareDocumentPosition(help)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(help.previousElementSibling?.tagName).not.toBe("LEGEND");
      expect(screen.getByRole("group", { name: "Pregunta" })).toHaveAccessibleDescription("Una ayuda");
    });

    it(`${name}: helpPosition="above" puts the help between the legend and the control, still describing the group`, () => {
      const { container } = renderKapi(render({ help: "Una ayuda", helpPosition: "above" }));
      const help = screen.getByText("Una ayuda");
      expect(help.previousElementSibling?.tagName).toBe("LEGEND");
      expect(help.nextElementSibling).toBe(body(container));
      expect(screen.getByRole("group", { name: "Pregunta" })).toHaveAccessibleDescription("Una ayuda");
    });

    it(`${name}: with helpPosition="above" the error message still goes below the control`, () => {
      const { container } = renderKapi(
        render({ help: "Una ayuda", error: "Falta responder", helpPosition: "above" })
      );
      const help = screen.getByText("Una ayuda");
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Falta responder");
      expect(help.previousElementSibling?.tagName).toBe("LEGEND");
      expect(body(container).compareDocumentPosition(alert)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      const described =
        screen.getByRole("group", { name: "Pregunta" }).getAttribute("aria-describedby") ?? "";
      expect(described.split(" ")).toEqual(expect.arrayContaining([help.id, alert.id]));
    });
  }
});
