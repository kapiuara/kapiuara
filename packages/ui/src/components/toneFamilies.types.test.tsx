import { describe, expectTypeOf, it } from "vitest";
import { defineToneFamilies } from "../hooks/toneFamilyLogic";
import type { KapiToneFamilies } from "../hooks/toneFamilyLogic";
import type { KapiFamilyTone, KapiTone, KapiToneName } from "./tone";
import { KapiAlert } from "./feedback/KapiAlert";
import { KapiBadge } from "./display/KapiBadge";
import { KapiButton } from "./inputs/KapiButton";
import { KapiRoot } from "./layout/KapiRoot";
import { KapiText } from "./display/KapiText";
import { KapiTitle } from "./display/KapiTitle";
import { KapiNavBadge } from "./navigation/KapiNavBadge";
import { KapiAvatar } from "./display/KapiAvatar";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { KapiMenuButton } from "./overlays/KapiMenuButton";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiTimeline } from "./display/KapiTimeline";

// Así declara una app sus familias. Se hace por el barril, que es lo que importa el consumidor
// (`declare module "@kapiuara/ui"`): si la ampliación no atravesara el re-export, esta línea fallaría.
// Es global al proyecto de tipos: `ucuBlue` y `ember` valen en todos los tests de este paquete.
const families = defineToneFamilies({
  ucuBlue: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } },
  ember: { color: "#a8431c" }
});

declare module "../index" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- así se declara en la app
  interface KapiCustomTones extends Record<keyof typeof families, true> {}
}

describe("tipos de las familias de tono", () => {
  it("`defineToneFamilies` conserva los nombres como literales", () => {
    expectTypeOf<keyof typeof families>().toEqualTypeOf<"ucuBlue" | "ember">();
  });

  it("las familias declaradas se suman a los seis tonos, sin perder ninguno", () => {
    expectTypeOf<"ucuBlue" | "ember">().toExtend<KapiFamilyTone>();
    expectTypeOf<KapiTone | "ucuBlue" | "ember">().toExtend<KapiToneName>();
    expectTypeOf<"danger">().toExtend<KapiToneName>();
  });

  it("`KapiTone` no cambia: sigue siendo el conjunto cerrado de la librería", () => {
    expectTypeOf<KapiTone>().toEqualTypeOf<
      "neutral" | "primary" | "success" | "info" | "warning" | "danger"
    >();
  });

  it("un tono propio compila en los componentes con familias, sin argumento de tipo", () => {
    expectTypeOf(KapiBadge).parameter(0).toHaveProperty("tone");
    void (<KapiBadge tone="ucuBlue" />);
    void (<KapiBadge tone="ember" variant="solid" />);
    void (<KapiButton tone="ucuBlue" variant="outline" />);
    void (<KapiAlert tone="ember" />);
    void (<KapiText tone="ucuBlue" />);
    void (<KapiTitle tone="ucuBlue" />);
    void (<KapiBadge tone="success" />);
    void (<KapiRoot toneFamilies={families} />);
  });

  it("un nombre que la app no declaró se rechaza", () => {
    // @ts-expect-error -- `ucuBlu` no está en `KapiCustomTones`
    void (<KapiBadge tone="ucuBlu" />);
    // @ts-expect-error -- ni en un botón
    void (<KapiButton tone="nope" />);
    // @ts-expect-error -- ni en un alert
    void (<KapiAlert tone="nope" />);
    // @ts-expect-error -- ni en un texto
    void (<KapiText tone="nope" />);
  });

  it("un tono POR ÍTEM también acepta familias, y no sólo el primer ítem", () => {
    void (<KapiAvatar name="Ana" tone="ucuBlue" />);
    void (
      <KapiTimeline
        items={[
          { text: "a", tone: "ucuBlue" },
          { text: "b", tone: "ember" },
          { text: "c", tone: "muted" }
        ]}
      />
    );
    void (
      <KapiSegmented aria-label="x" items={[{ id: "a", label: "A", tone: "ucuBlue", activeTone: "ember" }]} />
    );
  });

  it("un componente que todavía no acepta familias sigue rechazándolas, no las ignora", () => {
    // @ts-expect-error -- `KapiNavBadge` queda con el `KapiTone` cerrado: no compila, no se dibuja a ciegas
    void (<KapiNavBadge tone="ucuBlue" />);
  });

  it("un `tone` que NO es un color sigue rechazando familias, y es a propósito", () => {
    /* Estos tres no son una exclusión temporal: el valor elige un comportamiento, no una paleta.
       `KapiConfirm` mapea cada tono a un ícono y al texto por defecto del botón de confirmar
       (`Sí` / `Eliminar` / `Continuar`), y una familia no trae ninguno de los dos. Un ítem de
       menú sólo distingue la acción destructiva (`is-danger`), que es semántica, no color de
       marca. Si alguna vez entran, entran con una respuesta a eso, no ampliando el tipo. */
    // @ts-expect-error -- `KapiConfirm`: el tono elige ícono y texto del botón, no sólo color
    void (<KapiConfirm open tone="ucuBlue" onClose={() => undefined} onConfirm={() => undefined} />);
    void (
      <KapiMenuButton
        label="x"
        // @ts-expect-error -- un ítem de menú sólo marca la acción destructiva
        items={[{ id: "a", label: "A", tone: "ucuBlue" }]}
      />
    );
  });

  it("`toneFamilies` pide `{ color }` o `{ light, dark }`, no cualquier objeto", () => {
    expectTypeOf(families).toExtend<KapiToneFamilies>();
    // @ts-expect-error -- falta `color`
    const sinColor: KapiToneFamilies = { x: { bg: "#fff" } };
    void sinColor;
    // @ts-expect-error -- `color` es un texto
    const colorNumerico: KapiToneFamilies = { x: { color: 12 } };
    void colorNumerico;
  });
});
