import { createRef, type Ref } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { KapiSubmitShortcut } from "../display/commentLogic";
import { KapiComposer, type KapiComposerProps } from "./KapiComposer";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("KapiComposer · tipos", () => {
  it("onSubmit es requerido y recibe el texto; onChange recibe un string, no el evento", () => {
    expectTypeOf<KapiComposerProps["onSubmit"]>().toEqualTypeOf<
      (text: string) => void | PromiseLike<unknown>
    >();
    expectTypeOf<KapiComposerProps["onChange"]>().toEqualTypeOf<((text: string) => void) | undefined>();
    const ok = <KapiComposer onSubmit={(text) => void text.length} onChange={(text) => void text} />;
    const asyncOk = <KapiComposer onSubmit={async () => {}} />;
    // @ts-expect-error `onSubmit` es requerido.
    const noSubmit = <KapiComposer />;
    // @ts-expect-error `onChange` recibe el texto, no el evento.
    const badChange = <KapiComposer onSubmit={() => {}} onChange={(e: Event) => void e} />;
    expect([ok, asyncOk, noSubmit, badChange]).toHaveLength(4);
  });

  it("submitOn es 'enter' | 'modifier' y las props opcionales aceptan undefined", () => {
    expectTypeOf<KapiComposerProps["submitOn"]>().toEqualTypeOf<KapiSubmitShortcut | undefined>();
    expectTypeOf<KapiSubmitShortcut>().toEqualTypeOf<"modifier" | "enter">();
    expectTypeOf<KapiComposerProps["maxRows"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<KapiComposerProps["loading"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<KapiComposerProps["invalid"]>().toEqualTypeOf<boolean | undefined>();
    const ok = <KapiComposer onSubmit={() => {}} submitOn="modifier" maxRows={undefined} />;
    // @ts-expect-error `submitOn` debe ser un atajo conocido.
    const badShortcut = <KapiComposer onSubmit={() => {}} submitOn="shift" />;
    expect([ok, badShortcut]).toHaveLength(2);
  });

  it("leading/trailing aceptan nodos; ref apunta al textarea; labels es parcial", () => {
    expectTypeOf<KapiComposerProps["ref"]>().toEqualTypeOf<Ref<HTMLTextAreaElement> | undefined>();
    const ref = createRef<HTMLTextAreaElement>();
    const ok = (
      <KapiComposer
        onSubmit={() => {}}
        ref={ref}
        leading={<button type="button">+</button>}
        trailing="x"
        labels={{ send: "Send" }}
      />
    );
    // @ts-expect-error el ref es de un textarea, no de un div.
    const badRef = <KapiComposer onSubmit={() => {}} ref={createRef<HTMLDivElement>()} />;
    // @ts-expect-error una clave de labels es texto.
    const badLabels = <KapiComposer onSubmit={() => {}} labels={{ send: 1 }} />;
    expect([ok, badRef, badLabels]).toHaveLength(3);
  });
});
